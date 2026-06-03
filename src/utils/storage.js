const STORAGE_KEY = 'pet-diary-data'

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) {}
  saveData(DEMO_DATA)
  return JSON.parse(JSON.stringify(DEMO_DATA))
}

export function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

export function formatDate(dateStr) {
  const d = new Date(dateStr)
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

export function getAge(birthday) {
  if (!birthday) return ''
  const birth = new Date(birthday)
  const now = new Date()
  const months = (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth()
  if (months < 12) return `${months}个月大`
  const years = Math.floor(months / 12)
  const rm = months % 12
  return rm > 0 ? `${years}岁${rm}个月` : `${years}岁`
}

export const breedEmoji = {
  '橘猫': '🐱', '英短': '😺', '美短': '🐈', '布偶': '😻', '暹罗': '🐱',
  '金毛': '🐕', '柯基': '🐶', '泰迪': '🐩', '柴犬': '🦊', '二哈': '🐺',
  '比熊': '🐻‍❄️', '边牧': '🐑', '拉布拉多': '🐕‍🦺', '雪纳瑞': '🐕',
  '兔子': '🐰', '仓鼠': '🐹', '龙猫': '🐭', '鹦鹉': '🦜', '乌龟': '🐢',
}

export function getEmoji(breed) { return breedEmoji[breed] || '❤️' }

export const DEMO_DATA = {
  pets: [
    {
      id: '1',
      name: '小橘',
      breed: '橘猫',
      birthday: '2024-03-01',
      photo: '',
      entries: [
        { id: 'e1', date: '2026-06-01', photos: [], content: '今天小橘学会了开柜子偷零食，太聪明了！🐱', type: 'diary', tags: ['搞笑'] },
        { id: 'e2', date: '2026-05-28', photos: [], content: '第一次洗澡，叫得跟杀猪一样 😂', type: 'diary', tags: ['第一次'] },
        { id: 'e3', date: '2026-05-20', photos: [], content: '🎉 小橘2岁生日！', type: 'milestone', tags: ['纪念日'] },
        { id: 'e4', date: '2026-05-15', photos: [], content: '打了今年的疫苗，很乖没有闹', type: 'milestone', tags: ['健康'] },
      ]
    }
  ]
}

// ── AI写真风格数据（统一来源，App/AiStudioPage共用）──
export const AI_STYLES_DATA = [
  { id: 'van-gogh', name: '梵高星空', emoji: '🌌', desc: '流动的星空笔触' },
  { id: 'ghibli', name: '宫崎骏风', emoji: '🍃', desc: '温暖治愈动画风' },
  { id: 'cyberpunk', name: '赛博朋克', emoji: '💜', desc: '霓虹灯未来感' },
  { id: 'oil', name: '古典油画', emoji: '👑', desc: '贵族肖像画风' },
  { id: 'watercolor', name: '水彩清新', emoji: '🌸', desc: '温柔透明水彩' },
  { id: 'tang', name: '盛唐风华', emoji: '🏮', desc: '国风工笔重彩' },
  { id: 'pixel', name: '像素游戏', emoji: '🎮', desc: '复古8-bit风' },
  { id: 'sketch', name: '素描线稿', emoji: '📐', desc: '精致铅笔素描' },
  { id: 'monet', name: '莫奈印象', emoji: '🎨', desc: '朦胧光影睡莲' },
  { id: 'pop-art', name: '波普艺术', emoji: '🟦', desc: '大胆撞色安迪风' },
  { id: 'japan', name: '日系清新', emoji: '🍙', desc: '通透过曝胶片感' },
  { id: 'film', name: '胶片复古', emoji: '📷', desc: '怀旧暖调颗粒感' },
  { id: 'gothic', name: '哥特暗黑', emoji: '🦇', desc: '暗黑系低饱和' },
  { id: 'ink', name: '水墨丹青', emoji: '🖌️', desc: '中国水墨晕染' },
  { id: 'ukiyoe', name: '浮世绘', emoji: '🌊', desc: '神奈川冲浪里' },
  { id: 'fairy', name: '童话绘本', emoji: '🧚', desc: '梦幻柔焦故事书' },
  { id: 'neon', name: '霓虹夜城', emoji: '🌃', desc: '东京雨夜霓虹' },
  { id: 'bw', name: '极简黑白', emoji: '⬛', desc: '永不过时黑白照' },
  { id: 'candy', name: '糖果甜心', emoji: '🍬', desc: '甜到爆炸糖果色' },
  { id: 'polaroid', name: '宝丽莱', emoji: '📸', desc: '褪色拍立得质感' },
]

export const AI_STYLE_FILTERS = {
  'van-gogh': 'contrast(1.3) saturate(2) hue-rotate(-15deg) brightness(1.1)',
  'ghibli': 'contrast(1.1) saturate(1.6) brightness(1.15) hue-rotate(10deg)',
  'cyberpunk': 'contrast(1.5) saturate(2.5) brightness(0.9) hue-rotate(-30deg)',
  'oil': 'contrast(1.2) saturate(1.4) brightness(1.05) sepia(0.2)',
  'watercolor': 'contrast(0.9) saturate(1.3) brightness(1.2)',
  'tang': 'contrast(1.15) saturate(1.6) brightness(1.05) sepia(0.3) hue-rotate(-5deg)',
  'pixel': 'contrast(1.8) saturate(2) brightness(1.1)',
  'sketch': 'grayscale(1) contrast(1.5) brightness(1.1)',
  'monet': 'contrast(0.85) saturate(1.5) brightness(1.15) hue-rotate(-5deg) blur(0.8px)',
  'pop-art': 'contrast(1.8) saturate(3) brightness(1.05)',
  'japan': 'contrast(0.9) saturate(0.7) brightness(1.3) hue-rotate(3deg)',
  'film': 'contrast(1.05) saturate(0.85) brightness(1.05) sepia(0.35) hue-rotate(-5deg)',
  'gothic': 'contrast(1.5) saturate(0.4) brightness(0.65) hue-rotate(-15deg)',
  'ink': 'grayscale(1) contrast(1.4) brightness(0.95) blur(0.5px)',
  'ukiyoe': 'contrast(1.15) saturate(1.4) brightness(1.0) sepia(0.1) hue-rotate(-10deg)',
  'fairy': 'contrast(0.85) saturate(1.3) brightness(1.25) blur(0.6px) hue-rotate(10deg)',
  'neon': 'contrast(1.7) saturate(2.8) brightness(0.85) hue-rotate(-25deg)',
  'bw': 'grayscale(1) contrast(1.3) brightness(1.05)',
  'candy': 'contrast(0.8) saturate(2) brightness(1.3) hue-rotate(15deg)',
  'polaroid': 'contrast(0.9) saturate(0.8) brightness(1.1) sepia(0.2)',
}

export const AI_STYLE_OVERLAYS = {
  'van-gogh': 'rgba(255,200,50,0.15)',
  'ghibli': 'rgba(150,220,255,0.15)',
  'cyberpunk': 'rgba(255,0,150,0.2)',
  'oil': 'rgba(180,130,80,0.2)',
  'watercolor': 'rgba(200,220,255,0.2)',
  'tang': 'rgba(200,170,100,0.25)',
  'pixel': 'rgba(0,0,0,0.08)',
  'sketch': 'transparent',
  'monet': 'rgba(180,200,150,0.15)',
  'pop-art': 'rgba(255,255,0,0.1)',
  'japan': 'rgba(200,230,255,0.12)',
  'film': 'rgba(200,160,100,0.15)',
  'gothic': 'rgba(20,0,30,0.3)',
  'ink': 'rgba(0,0,0,0.1)',
  'ukiyoe': 'rgba(180,150,120,0.15)',
  'fairy': 'rgba(255,200,220,0.12)',
  'neon': 'rgba(200,0,255,0.15)',
  'bw': 'transparent',
  'candy': 'rgba(255,150,200,0.15)',
  'polaroid': 'rgba(240,220,180,0.18)',
}

// ── Tags ──
export const PRESET_TAGS = ['搞笑', '第一次', '纪念日', '健康', '美食', '旅行', '搞破坏', '撒娇', '睡觉', '玩耍']

// ── Share templates ──
export const SHARE_STYLES = [
  { id: 'warm', name: '温暖日常', emoji: '📝', bg: '#FFF8F0', accent: '#FF8C42', font: '#2D1B00' },
  { id: 'fresh', name: '小清新', emoji: '🌿', bg: '#F5FDF6', accent: '#34D399', font: '#1B3A1B' },
  { id: 'dream', name: '梦幻紫', emoji: '💜', bg: '#F9F5FF', accent: '#A78BFA', font: '#1E1040' },
  { id: 'retro', name: '复古胶片', emoji: '🎞️', bg: '#FFFDF5', accent: '#D4A574', font: '#3D2B1F' },
  { id: 'night', name: '暗夜星空', emoji: '🌙', bg: '#1E1B2E', accent: '#C4B5FD', font: '#E8E0F0' },
]

// ── Pet voice presets ──
export const PET_VOICE_PRESETS = {
  cat: {
    emoji: '😼',
    tones: [
      '今天那个两脚兽{action}，笑死本喵了😂',
      '铲屎官今天{action}，行吧，勉强给你记一功 🙄',
      '喵生艰难...今天{action}，但为了罐头我忍了',
      '两脚兽的迷惑行为：{action}。不理解但尊重吧。',
      '本喵宣布：今天{action}，是喵生中值得纪念的一天！',
      '报告！本喵刚刚{action}，铲屎官在一旁疯狂拍照 📸 不懂人类',
      '我就趴着看铲屎官{action}，顺便思考一下喵生哲学 🤔',
      '今天{action}之后，全家都在夸我。这很正常，我是猫。',
      '深夜巡逻报告：{action}。本喵视察完毕，一切正常 🌙',
      '刚才{action}的时候不小心打翻了东西...一定是桌子先动手的！',
      '铲屎官回家第一件事就是{action}，看来这个家没我得散 😌',
      '新玩具！不对...原来是铲屎官在{action}。无聊，但陪一下吧。',
    ]
  },
  dog: {
    emoji: '🐶',
    tones: [
      '今天主人{action}，我疯狂摇尾巴！！！🐕',
      '世界上最幸福的事就是{action}！不服来辩！',
      '汪！今日播报：{action}～开心到飞起～',
      '主人今天{action}，我全程围观并表示支持 ✨',
      '又是被爱的一天！主人{action}，我觉得我是全世界最幸福的狗狗 🥰',
      '等等我！！主人{action}怎么不叫我！我跑得可快了！🏃‍♂️',
      '主人出门时说了"很快回来"，然后{action}...人类的很快和我的很快不一样 😢',
      '重大发现：主人{action}的时候会偷偷给我零食！这个秘密我守不住了 🦴',
      '今天我保护了主人！虽然只是{action}的时候站在旁边...但心意到了！',
      '汪汪队立大功！和主人一起{action}，完美搭档就是我俩 🦸',
      '下雨天窝在家里{action}，主人的脚边是全宇宙最舒服的地方 💤',
      '今天散步的时候{action}，遇到了隔壁的小白，它说它家主人从来不给加餐...我真幸福',
    ]
  },
  rabbit: {
    emoji: '🐰',
    tones: [
      '蹦蹦跳跳～今天{action}，草草特别香！',
      '主人{action}的时候我偷偷啃了一根草，嘿嘿 🌿',
      '小鼻子抽抽：{action}？有好吃的吗？？',
      '今天{action}，兔兔觉得这个世界真美好呀 🌸',
      '主人摸摸头的时候{action}，兔兔幸福得快睡着了 😴',
      '报告兔兔新闻：{action}！本台记者独家报道 📡',
      '转圈圈转圈圈～因为{action}太开心了！这是兔兔的庆祝舞 💃',
      '用脑袋顶了顶主人表示：{action}做得不错，批准了 ✅',
    ]
  },
  bird: {
    emoji: '🐦',
    tones: [
      '叽叽喳喳！今天{action}，本鸟觉得很有趣 🎵',
      '站在主人肩膀上围观了全程：{action}。评语：还不错 👀',
      '今天{action}的时候，我即兴演唱了一首鸟语歌～好听吗？🎤',
      '报告塔台！刚刚{action}，一切正常，请求投喂瓜子 over 📻',
      '主人{action}的时候我在旁边梳了半小时羽毛，美美哒 💅',
      '会说话的了不起之处：可以精准评价{action}——"不错！不错！" 🦜',
    ]
  },
  small: {
    emoji: '🐹',
    tones: [
      '窸窸窣窣...今天{action}，腮帮子塞得满满的 🐹',
      '小短腿狂奔：{action}！！虽然只有5cm但我尽力了！',
      '在小窝里听到主人{action}，探出脑袋看了一眼，然后继续睡 💤',
      '今日囤货记录：趁着主人{action}，藏了三颗瓜子进窝 🌰',
      '转轮跑到一半停下来，因为主人{action}实在太有趣了 👀',
      '缩成一团毛球静静观察：{action}。嗯，一切安全 ✅',
    ]
  },
  general: {
    emoji: '💕',
    tones: [
      '哈哈哈今天{action}，必须记下来！📝',
      '今日成就解锁：{action} 🌟',
      '谁能想到呢，今天{action}，这大概就是养宠物的意义吧 ❤️',
      '记录一件小事：{action}，但我觉得好幸福 🥹',
      '啊啊啊啊今天{action}！太可爱了我想告诉全世界！！',
      '今日份治愈：{action}。养宠物真是这个世界上最正确的决定 ✨',
      '翻开今日日记本：{action}。嗯，又是充满爱的一天 📖',
      '朋友问我为什么总是傻笑，我说你不懂，因为{action} 💕',
      '我的小宝贝今天{action}，老母亲/老父亲的心都要化了 🥰',
      'mark一下！{action}，多年后回看一定很怀念吧～',
      '养宠第N天：{action}。怀疑自己养的不是宠物，是来报恩的小天使 👼',
      '今天{action}之后，手机相册又多了100张照片...内存告急！📸',
    ]
  }
}
