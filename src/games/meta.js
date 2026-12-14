export const GAME_ORDER = ['rhythm', 'treasure', 'paint', 'puzzle', 'build', 'race'];

export const GAMES = {
  rhythm: {
    id: 'rhythm', character: 'tian', characterName: '甜甜', area: '蜜糖舞台', short: '蜜糖节奏',
    title: '甜甜的蜜糖节奏', subtitle: '跟着花朵的节拍，接住从藤蔓上滑下来的蜜糖。',
    signSub: '跟着节拍摇一摇', color: '#e3a12f', sticker: '节奏小明星',
    tagline: '音 乐 · 节 奏',
  },
  treasure: {
    id: 'treasure', character: 'shan', characterName: '闪闪', area: '萤光秘境', short: '萤光寻宝',
    title: '闪闪的萤光寻宝', subtitle: '天黑了，十只萤火虫藏进了花园。提着灯笼去找找看吧。',
    signSub: '夜里的小小光点', color: '#7765cf', sticker: '萤光小侦探',
    tagline: '观 察 · 探 索',
  },
  paint: {
    id: 'paint', character: 'juan', characterName: '卷卷', area: '彩虹画坊', short: '蝴蝶涂鸦',
    title: '卷卷的彩虹画坊', subtitle: '选一位小虫虫朋友，给它涂上颜色，让画飞起来。',
    signSub: '每一笔都独一无二', color: '#5aa892', sticker: '色彩小画家',
    tagline: '色 彩 · 创 作',
  },
  puzzle: {
    id: 'puzzle', character: 'fen', characterName: '粉宝', area: '泥土工坊', short: '花朵拼装',
    title: '粉宝的花朵拼装', subtitle: '把泥土里的根、茎、叶和花瓣拼成一朵会发光的花。',
    signSub: '泥土里的小秘密', color: '#d67f92', sticker: '小小植物家',
    tagline: '观 察 · 拼 图',
  },
  build: {
    id: 'build', character: 'mei', characterName: '美美', area: '蝴蝶花房', short: '花园建造',
    title: '美美的梦幻花园', subtitle: '种花、搭小屋、放灯笼，设计一座属于你的小花园。',
    signSub: '把想象种进土里', color: '#a776d3', sticker: '花园设计师',
    tagline: '创 造 · 想 象',
  },
  race: {
    id: 'race', character: 'dian', characterName: '点点', area: '树叶滑梯', short: '树叶冲浪',
    title: '点点的树叶冲浪', subtitle: '踩着叶子顺着彩虹小溪冲下去，躲开水花，收集露珠。',
    signSub: '小队长出发啦', color: '#e0606d', sticker: '勇敢小队长',
    tagline: '反 应 · 冒 险',
  },
  // Bonus game: unlocked after all six core stars, does not count as a seventh star.
  starlight: {
    id: 'starlight', character: 'shan', characterName: '闪闪', area: '心愿树灯会', short: '星光配对',
    title: '闪闪的星光配对', subtitle: '翻开小灯笼，找到一对好朋友，把心愿树点亮。',
    signSub: '六星之后的特别灯会', color: '#b8873c', sticker: '星光记忆大师',
    tagline: '记 忆 · 灯 会', bonus: true,
  },
};
