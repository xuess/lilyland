#!/usr/bin/env python3
"""
莉莉兰 · 角色旁白音频生成（小米 MiMo TTS）

用法（项目根目录）:
  python3 scripts/generate-narration.py --dry-run                     # 只统计
  python3 scripts/generate-narration.py --dry-run --show-text         # 看发给模型的指令与文本
  python3 scripts/generate-narration.py --key-file ../honglou-graph/.env.mimo --limit 2   # 先试两条
  python3 scripts/generate-narration.py                               # 补全缺失/失败的
  python3 scripts/generate-narration.py --force                       # 全部重做
  python3 scripts/generate-narration.py --prune                       # 清理清单外的孤儿 mp3

Key（不写进代码）:
  读取环境变量 MIMO_API_KEY（逗号分隔或换行分隔）、项目根目录 .env.mimo、以及 --key-file 指定的文件，
  合并去重。sk- 开头走按量付费接口，tp- 开头走 Token Plan 接口；开始前逐个探测，401/402 自动跳过。

设计:
  · 文案与音色登记在 src/core/narration-lines.json（唯一事实来源，前端 pickNarration 也读它）。
  · 每条文案按指纹命名成 public/narration/<hash>.mp3；指纹算法与 src/core/audio.js 的
    speechHash 完全一致（NFKC + 去空白/标点 + 双通道 FNV-1a），改文案 → 新指纹 → 前端自动命中新文件，
    旧的 miss 掉、退回系统语音，永远不会哑火。脚本侧只补缺失的条目，增量重生成。
  · 生成时 user 消息 = 朗读指令（角色人设 + 儿童旁白要求，模型不会读出来），assistant = 待读文本。
  · MiMo 偶发在句间生成几十秒空白，这里做 MPEG-2 帧级静音压缩（--max-pause）。
"""
import argparse
import base64
import concurrent.futures
import json
import os
import re
import sys
import threading
import time
import unicodedata
from datetime import datetime
from pathlib import Path
from urllib import error, request

try:  # 输出重定向到文件时也保持行缓冲，方便实时看进度
    sys.stdout.reconfigure(line_buffering=True)
    sys.stderr.reconfigure(line_buffering=True)
except Exception:
    pass

ROOT_DIR = Path(__file__).resolve().parent.parent
LINES_FILE = ROOT_DIR / "src" / "core" / "narration-lines.json"
OUT_DIR = ROOT_DIR / "public" / "narration"
MANIFEST_FILE = OUT_DIR / "manifest.json"

PAYG_BASE_URL = "https://api.xiaomimimo.com/v1"
TOKEN_PLAN_BASE_URL = "https://token-plan-cn.xiaomimimo.com/v1"
MODEL = "mimo-v2.5-tts"
MAX_RETRIES = 3
SAVE_EVERY = 20

# ─── 指纹（务必与 src/core/audio.js 的 speechHash 一致） ──────────────────────

def speech_hash(text):
    normalized = unicodedata.normalize("NFKC", text or "")
    kept = []
    for ch in normalized:
        if ch.isspace():
            continue
        if unicodedata.category(ch).startswith(("P", "Z")):
            continue
        kept.append(ch)
    h1 = 0x811C9DC5
    h2 = 0xC2B2AE3D
    for ch in kept:
        cp = ord(ch)
        h1 = ((h1 ^ cp) * 0x01000193) & 0xFFFFFFFF
        h2 = ((h2 ^ ((cp + 0x9E3779B9) & 0xFFFFFFFF)) * 0x85EBCA6B) & 0xFFFFFFFF
    return f"{h1:08x}{h2:08x}"


# ─── Key ─────────────────────────────────────────────────────────────────────

def load_keys(extra_files):
    parts = [os.environ.get("MIMO_API_KEY", "")]
    for f in [ROOT_DIR / ".env.mimo", *extra_files]:
        p = Path(f).expanduser()
        if p.exists():
            parts.append(p.read_text(encoding="utf-8"))
    seen, keys = set(), []
    for k in re.findall(r"\b(?:sk|tp)-[A-Za-z0-9]{20,}", "\n".join(parts)):
        if k not in seen:
            seen.add(k)
            keys.append(k)
    return keys


def base_url_for(key):
    return TOKEN_PLAN_BASE_URL if key.startswith("tp-") else PAYG_BASE_URL


# ─── 文本与指令 ───────────────────────────────────────────────────────────────

def build_instruction(data, group_def):
    persona = data["personas"].get(group_def["character"], "")
    style = data["instruction"]["styles"].get(group_def.get("style", ""), "")
    return f"{data['instruction']['global']} {persona} {style}".strip()


def split_text(text, max_len=500):
    if len(text) <= max_len:
        return [text]
    chunks, cur = [], ""
    for s in re.split(r"(?<=[。！？；\n])", text):
        if not s.strip():
            continue
        if len(cur) + len(s) > max_len and cur:
            chunks.append(cur)
            cur = ""
        cur += s
    if cur.strip():
        chunks.append(cur)
    return chunks


# ─── 静音压缩 ─────────────────────────────────────────────────────────────────
# MiMo 返回 MPEG-2 Layer III、24 kHz、单声道的 VBR MP3，每帧固定 576 采样 = 24 ms；
# 静音段被编码成 8 kbps 的最小帧。模型偶尔会在停顿处生成几十秒空白，
# 这里把连续静音帧压到 --max-pause 以内（保留段尾若干帧，避免位池引用丢失产生杂音）。

_MPEG2_BITRATES = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
_MPEG2_RATES = [22050, 24000, 16000]
FRAME_MS = 24


def mp3_frames_vbr(data):
    frames, i, n = [], 0, len(data)
    while i + 4 <= n:
        b1, b2 = data[i + 1], data[i + 2]
        if data[i] == 0xFF and (b1 & 0xE0) == 0xE0 and ((b1 >> 3) & 3) == 2:
            br = _MPEG2_BITRATES[(b2 >> 4) & 15]
            sri = (b2 >> 2) & 3
            if br and sri < 3:
                length = 72 * br * 1000 // _MPEG2_RATES[sri] + ((b2 >> 1) & 1)
                frames.append((i, length, br))
                i += length
                continue
        i += 1
    return frames


def compress_silence(data, max_pause_ms, keep_tail=12):
    """返回 (新音频, 原时长秒, 新时长秒)。无法解析时原样返回。"""
    frames = mp3_frames_vbr(data)
    if not frames or max_pause_ms <= 0:
        dur = len(frames) * FRAME_MS / 1000
        return data, dur, dur
    limit = max(keep_tail + 2, round(max_pause_ms / FRAME_MS))
    keep = [True] * len(frames)
    i = 0
    while i < len(frames):
        if frames[i][2] <= 8:
            start = i
            while i < len(frames) and frames[i][2] <= 8:
                i += 1
            if i - start > limit:
                for k in range(start + limit - keep_tail, i - keep_tail):
                    keep[k] = False
        else:
            i += 1
    out = bytearray(data[:frames[0][0]])
    for (off, length, _), k in zip(frames, keep):
        if k:
            out += data[off:off + length]
    return bytes(out), len(frames) * FRAME_MS / 1000, sum(keep) * FRAME_MS / 1000


# ─── 调用 ─────────────────────────────────────────────────────────────────────

class FatalAPIError(Exception):
    """Key 无效或余额不足：继续请求没有意义。"""


def gen_one(text, key, voice, instruction, timeout=120):
    payload = json.dumps({
        "model": MODEL,
        "modalities": ["text", "audio"],
        "audio": {"voice": voice, "format": "mp3"},
        "messages": [
            {"role": "user", "content": instruction},
            {"role": "assistant", "content": text},
        ],
    }).encode("utf-8")
    for attempt in range(MAX_RETRIES + 1):
        req = request.Request(
            f"{base_url_for(key)}/chat/completions", data=payload,
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        )
        try:
            with request.urlopen(req, timeout=timeout) as resp:
                body = json.loads(resp.read())
            if "error" in body:
                raise RuntimeError(str(body["error"])[:200])
            return base64.b64decode(body["choices"][0]["message"]["audio"]["data"])
        except error.HTTPError as e:
            detail = e.read()[:300].decode("utf-8", "ignore")
            if e.code in (401, 402, 403):
                raise FatalAPIError(f"HTTP {e.code}: {detail}")
            if attempt < MAX_RETRIES and (e.code == 429 or e.code >= 500):
                time.sleep(2 ** (attempt + 1))
                continue
            raise RuntimeError(f"HTTP {e.code}: {detail}")
        except (error.URLError, TimeoutError) as e:
            if attempt < MAX_RETRIES:
                time.sleep(2 ** (attempt + 1))
                continue
            raise RuntimeError(f"{type(e).__name__}: {e}")


def check_keys(keys, voice):
    """用一句短文本逐个探测 Key，返回 (可用 Key 列表, [(Key 尾号, 原因)])。
    探测超时 25 秒、不重试：坏 Key 快速淘汰，不让整个流程卡住。"""
    def probe(key):
        try:
            gen_one("测试", key, voice, "朗读", timeout=25)
            return key, None
        except FatalAPIError as e:
            return key, str(e).replace("\n", " ")[:90]
        except Exception as e:
            return key, f"{type(e).__name__}: {str(e)[:80]}"

    good, bad = [], []
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, len(keys))) as pool:
        for key, err in pool.map(probe, keys):
            (bad.append((f"{key[:3]}…{key[-6:]}", err)) if err else good.append(key))
    return good, bad


# ─── 清单 ─────────────────────────────────────────────────────────────────────

def load_manifest():
    if MANIFEST_FILE.exists():
        return json.loads(MANIFEST_FILE.read_text(encoding="utf-8"))
    return {
        "model": MODEL, "promptVersion": "", "textHashAlgorithm": "nfkc-strip-punct-fnv1a-64",
        "generatedAt": None, "entries": {},
    }


def save_manifest(data, total):
    data["generatedAt"] = datetime.now().isoformat(timespec="seconds")
    data["entriesCount"] = len(data.get("entries", {}))
    data["totalTexts"] = total
    tmp = MANIFEST_FILE.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, MANIFEST_FILE)


# ─── 主流程 ───────────────────────────────────────────────────────────────────

def main():
    p = argparse.ArgumentParser(description="莉莉兰角色旁白生成（MiMo TTS，增量）")
    p.add_argument("--groups", help="只生成这些组 id（逗号分隔），如 treasure_hints,rhythm_intro")
    p.add_argument("--limit", type=int, default=0, help="最多生成多少条（试听用）")
    p.add_argument("--force", action="store_true", help="忽略清单，全部重做")
    p.add_argument("--dry-run", action="store_true", help="只统计，不生成")
    p.add_argument("--show-text", action="store_true", help="配合 --dry-run 打印指令与文本")
    p.add_argument("--max-pause", type=int, default=900, help="静音最长保留毫秒（默认 900；0 不压缩）")
    p.add_argument("--concurrency", type=int, default=0, help="并发数（默认每个可用 Key 2 个）")
    p.add_argument("--skip-key-check", action="store_true", help="跳过开始前的 Key 探测")
    p.add_argument("--key-file", action="append", default=[], help="额外读取 Key 的文件（可多次）")
    p.add_argument("--prune", action="store_true", help="删除指纹清单之外的孤儿 mp3 后退出")
    args = p.parse_args()

    data = json.loads(LINES_FILE.read_text(encoding="utf-8"))
    voices = data["voices"]
    manifest = load_manifest()
    manifest.setdefault("entries", {})
    manifest["model"] = MODEL
    manifest["promptVersion"] = data.get("promptVersion", "")
    entries = manifest["entries"]

    # 1) 展开全部 (组, 文案) → (角色, 指纹)；同一句话由不同角色说 = 不同录音
    jobs = []
    seen_keys = set()
    for gid, gdef in data["lines"].items():
        if args.groups:
            wanted = {x.strip() for x in args.groups.split(",")}
            if gid not in wanted:
                continue
        character = gdef["character"]
        voice = voices[character]
        instruction = build_instruction(data, gdef)
        for text in gdef.get("texts", []):
            if not (text or "").strip():
                continue
            h = speech_hash(text)
            ck = f"{character}:{h}"
            seen_keys.add(ck)
            fpath = OUT_DIR / f"{character}_{h}.mp3"
            rec = entries.get(ck)
            if (not args.force and rec and rec.get("status") == "generated"
                    and fpath.exists() and fpath.stat().st_size > 1024):
                continue
            jobs.append({"group": gid, "character": character, "voice": voice, "key": ck,
                         "text": text, "hash": h, "fpath": fpath, "instruction": instruction})
    total_texts = len(seen_keys)
    # 同一 (角色, 文案) 可能登记在多个组里（如 hub_star 的闪闪），只生成一次
    deduped = {}
    for j in jobs:
        deduped.setdefault(j["key"], j)
    jobs = list(deduped.values())

    if args.prune:
        removed = 0
        for f in OUT_DIR.glob("*.mp3"):
            if f.stem not in seen_keys:
                f.unlink()
                removed += 1
                print(f"  删除孤儿 {f.name}")
        if removed:
            for ck in [ck for ck in list(entries) if ck not in seen_keys]:
                del entries[ck]
            save_manifest(manifest, total_texts)
        print(f"清理完成：删除 {removed} 个孤儿文件")
        return 0

    chars = sum(len(j["text"]) for j in jobs)
    print(f"文案组 {len(data['lines'])} · 去重后 {total_texts} 条 · 音色 {', '.join(sorted(set(voices.values())))}")
    print(f"待生成 {len(jobs)} 条，共 {chars} 字（已有 {total_texts - len(jobs)} 条命中清单）")
    if args.limit:
        jobs = jobs[: args.limit]
    if args.dry_run or not jobs:
        for j in jobs[:20]:
            print(f"  - [{j['group']}] {j['voice']}  {j['text'][:28]}…")
            if args.show_text:
                print(f"      user     : {j['instruction']}")
                print("      assistant: " + j["text"])
        if len(jobs) > 20:
            print(f"  … 另有 {len(jobs) - 20} 条")
        return 0

    keys = load_keys(args.key_file)
    if not keys:
        sys.exit("没有找到 Key：export MIMO_API_KEY=sk-xxx，或写入项目根目录 .env.mimo，或用 --key-file 指定")
    if not args.skip_key_check:
        print(f"探测 {len(keys)} 个 Key …")
        keys, bad = check_keys(keys, voices[data["lines"][list(data["lines"])[0]]["character"]])
        for tail, err in bad:
            print(f"  ✗ {tail}  {err}")
        print(f"  可用 {len(keys)} 个" + ("" if bad else "（全部可用）"))
        if not keys:
            print("没有可用的 Key：401 检查 Key 是否有效；402 对应账号需要充值。", file=sys.stderr)
            return 2
    concurrency = args.concurrency or max(1, 2 * len(keys))
    print(f"并发 {concurrency}")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    lock = threading.Lock()
    stop = threading.Event()
    state = {"done": 0, "ok": 0, "fail": 0, "fatal": None}
    failures = []
    start = time.time()

    def run(idx, job):
        if stop.is_set():
            return
        key = keys[idx % len(keys)]
        try:
            parts = [gen_one(c, key, job["voice"], job["instruction"]) for c in split_text(job["text"])]
            audio, raw_dur, dur = compress_silence(b"".join(parts), args.max_pause)
            tmp = job["fpath"].with_name(job["fpath"].name + ".part")
            tmp.write_bytes(audio)
            os.replace(tmp, job["fpath"])
            record = {"file": f"narration/{job['fpath'].name}", "status": "generated",
                      "durationSec": round(dur, 1), "rawDurationSec": round(raw_dur, 1)}
        except FatalAPIError as e:
            with lock:
                state["fatal"] = str(e)
            stop.set()
            return  # 不改清单：保留原记录，充值后重跑即可续上
        except Exception as e:
            record = {"file": None, "status": "failed", "error": str(e)[:200]}
        with lock:
            entries[job["key"]] = {
                **record, "group": job["group"], "character": job["character"], "voice": job["voice"],
                "text": job["text"], "model": MODEL, "prompt": data.get("promptVersion", ""),
                "generatedAt": datetime.now().isoformat(timespec="seconds"),
            }
            state["done"] += 1
            if record["status"] == "generated":
                state["ok"] += 1
            else:
                state["fail"] += 1
                failures.append((job["group"], job["voice"], record.get("error", "")[:120]))
            rate = state["done"] / max(time.time() - start, 1) * 60
            sys.stdout.write(f"\r  [{state['done']}/{len(jobs)}] ✅{state['ok']} ❌{state['fail']}  {rate:.0f}/min   ")
            sys.stdout.flush()
            if state["done"] % SAVE_EVERY == 0:
                save_manifest(manifest, total_texts)

    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=concurrency) as pool:
            list(pool.map(lambda a: run(*a), enumerate(jobs)))
    except KeyboardInterrupt:
        stop.set()
        print("\n已中断，进度已写入清单，重跑即可继续。")
    finally:
        save_manifest(manifest, total_texts)

    print(f"\n完成：✅{state['ok']} ❌{state['fail']}  耗时 {time.time() - start:.0f}s")
    if state["fatal"]:
        print(f"✗ 已停止：{state['fatal']}\n  401 检查 Key；402 账户余额不足，充值后重跑会从断点继续。")
    for gid, voice, err in failures[:30]:
        print(f"  - [{gid}] {voice}  {err}")
    total_mb = sum(f.stat().st_size for f in OUT_DIR.glob('*.mp3')) / 1048576
    print(f"public/narration/ 共 {len(list(OUT_DIR.glob('*.mp3')))} 个 mp3，约 {total_mb:.1f} MB")
    return 1 if (state["fail"] or state["fatal"]) else 0


if __name__ == "__main__":
    sys.exit(main())
