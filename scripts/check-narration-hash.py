#!/usr/bin/env python3
"""校验 Python 与 JS 两端的旁白文案指纹完全一致（生成与播放共用同一指纹）。"""
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("generate_narration", ROOT / "scripts" / "generate-narration.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
speech_hash = mod.speech_hash

lines = json.loads((ROOT / "src" / "core" / "narration-lines.json").read_text(encoding="utf-8"))
texts = []
for gid, g in lines["lines"].items():
    texts.extend(g.get("texts", []))
# 边界样本：全角/半角混排、省略号、破折号、弯引号、换行、数字
texts += ["先从花盆里挑一个宝贝，做完之后点“完成花园”！", "ABC 123……你好——world", "多行\n文本 \t测试"]

js = subprocess.run(
    ["node", "--input-type=module", "-e",
     f"""
     import {{ speechHash }} from {str(ROOT / 'src' / 'core' / 'speech-hash.js')!r};
     const texts = {json.dumps(texts, ensure_ascii=False)};
     for (const t of texts) console.log(speechHash(t));
     """],
    capture_output=True, text=True)
if js.returncode != 0:
    sys.exit("node 运行失败:\n" + js.stderr)

py = [speech_hash(t) for t in texts]
js_hashes = js.stdout.split()
bad = [(t, a, b) for t, a, b in zip(texts, py, js_hashes) if a != b]
if bad:
    for t, a, b in bad:
        print(f"✗ 不一致: {t[:30]}…\n   py={a}\n   js={b}")
    sys.exit(f"{len(bad)}/{len(texts)} 条不一致")
print(f"✓ {len(texts)} 条文案指纹，Python 与 JS 完全一致")
