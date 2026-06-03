// 共享工具函数 — loadImage, mulberry32, wrapText, petType

// 异步加载图片，失败返回null不阻塞
export function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

// 种子随机数生成器
export function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

// Canvas文字换行
export function wrapText(ctx, text, maxWidth) {
  const lines = []
  let current = ''
  for (let i = 0; i < text.length; i++) {
    const test = current + text[i]
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current)
      current = text[i]
    } else { current = test }
  }
  if (current) lines.push(current)
  return lines
}

// 品种→宠物类型
const CAT_BREEDS = ['橘猫', '英短', '美短', '布偶', '暹罗', '狸花', '加菲', '折耳', '缅因', '无毛']
const DOG_BREEDS = ['金毛', '柯基', '泰迪', '柴犬', '二哈', '比熊', '边牧', '拉布拉多', '雪纳瑞', '萨摩耶', '博美', '法斗', '德牧']
const RABBIT_BREEDS = ['兔子', '垂耳兔', '侏儒兔', '安哥拉兔', '荷兰侏儒兔']
const BIRD_BREEDS = ['鹦鹉', '玄凤', '虎皮', '牡丹鹦鹉', '文鸟', '金丝雀']
const SMALL_BREEDS = ['仓鼠', '龙猫', '荷兰猪', '豚鼠', '乌龟', '刺猬', '松鼠', '花枝鼠']

export function getPetType(breed) {
  if (CAT_BREEDS.includes(breed)) return 'cat'
  if (DOG_BREEDS.includes(breed)) return 'dog'
  if (RABBIT_BREEDS.includes(breed)) return 'rabbit'
  if (BIRD_BREEDS.includes(breed)) return 'bird'
  if (SMALL_BREEDS.includes(breed)) return 'small'
  return 'general'
}

// 图片压缩 — 限制最大尺寸和JPEG质量
export function compressImage(dataUrl, opts = {}) {
  const { maxSize = 1200, quality = 0.8 } = opts
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      let { width, height } = img
      if (width <= maxSize && height <= maxSize) {
        // 无需缩放，仅转格式压缩
        const canvas = document.createElement('canvas')
        canvas.width = width; canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        resolve(canvas.toDataURL('image/jpeg', quality))
        return
      }
      // 等比缩放到maxSize以内
      const ratio = Math.min(maxSize / width, maxSize / height)
      width = Math.round(width * ratio)
      height = Math.round(height * ratio)
      const canvas = document.createElement('canvas')
      canvas.width = width; canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      resolve(canvas.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => resolve(dataUrl)  // 失败返回原图
    img.src = dataUrl
  })
}

export function getPetVoiceLabel(breed) {
  const labels = { cat: '🐱 喵言喵语', dog: '🐶 汪言汪语', rabbit: '🐰 兔言兔语', bird: '🐦 鸟言鸟语', small: '🐹 萌宠碎碎念' }
  return labels[getPetType(breed)] || '💕 崽言崽语'
}
