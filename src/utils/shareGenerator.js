// Share card - canvas-based card generator
import { SHARE_STYLES, formatDate, getEmoji } from './storage'
import { wrapText } from './helpers'

export function generateShareCard({ pet, entry, styleId = 'warm' }) {
  const style = SHARE_STYLES.find(s => s.id === styleId) || SHARE_STYLES[0]
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const W = 1080, H = 1350  // 4:5 portrait for social

  canvas.width = W
  canvas.height = H

  // Background
  ctx.fillStyle = style.bg
  ctx.fillRect(0, 0, W, H)

  // Top accent bar
  ctx.fillStyle = style.accent
  ctx.fillRect(0, 0, W, 8)

  // Paw prints decoration
  drawPawPrints(ctx, style.accent)

  // Date
  ctx.fillStyle = style.accent
  ctx.globalAlpha = 0.7
  ctx.font = '32px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText(formatDate(entry.date), 80, 140)
  ctx.globalAlpha = 1

  // Content text
  const text = entry.content || '记录与毛孩子的温暖瞬间'
  ctx.fillStyle = style.font
  ctx.font = 'bold 48px "PingFang SC", "Microsoft YaHei", sans-serif'
  const lines = wrapText(ctx, text, W - 160)
  lines.forEach((line, i) => {
    ctx.fillText(line, 80, 220 + i * 66)
  })

  // Entry type badge
  const typeBadge = entry.type === 'diary' ? '📝 成长日记' : entry.type === 'milestone' ? '🎯 里程碑' : '🤖 AI写真'
  ctx.fillStyle = style.accent
  ctx.globalAlpha = 0.15
  ctx.fillRect(80, 220 + lines.length * 66 + 30, 200, 50)
  ctx.globalAlpha = 1
  ctx.fillStyle = style.accent
  ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText(typeBadge, 100, 220 + lines.length * 66 + 64)

  // Pet info
  const petY = 220 + lines.length * 66 + 130
  ctx.fillStyle = style.font
  ctx.globalAlpha = 0.6
  ctx.font = '28px "PingFang SC", "Microsoft YaHei", sans-serif'
  const breedEmoji = getEmoji(pet.breed)
  ctx.fillText(`${breedEmoji} ${pet.name} · ${pet.breed}`, 80, petY)
  ctx.globalAlpha = 1

  // Tags
  if (entry.tags && entry.tags.length > 0) {
    const tagY = petY + 40
    ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif'
    let tagX = 80
    entry.tags.forEach(tag => {
      const tw = ctx.measureText(`#${tag} `).width
      ctx.fillStyle = style.accent
      ctx.globalAlpha = 0.5
      ctx.fillText(`#${tag}`, tagX, tagY)
      tagX += tw + 10
    })
    ctx.globalAlpha = 1
  }

  // Brand watermark
  ctx.fillStyle = style.font
  ctx.globalAlpha = 0.15
  ctx.font = '22px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText('🐾 毛孩子成长记', 80, H - 60)
  ctx.globalAlpha = 1

  return canvas.toDataURL('image/jpeg', 0.92)
}

function drawPawPrints(ctx, color) {
  ctx.fillStyle = color
  ctx.globalAlpha = 0.08
  const paws = [
    [800, 100], [900, 180], [780, 280], [200, 1100], [300, 1200],
    [850, 1150], [920, 1080], [150, 1150]
  ]
  paws.forEach(([x, y]) => {
    drawPaw(ctx, x, y, 30)
  })
  ctx.globalAlpha = 1
}

function drawPaw(ctx, x, y, size) {
  // Main pad
  ctx.beginPath()
  ctx.ellipse(x, y, size * 0.45, size * 0.35, 0, 0, Math.PI * 2)
  ctx.fill()
  // Toes
  const toes = [
    [-0.35, -0.45], [0, -0.55], [0.35, -0.45],
  ]
  toes.forEach(([dx, dy]) => {
    ctx.beginPath()
    ctx.ellipse(x + dx * size, y + dy * size, size * 0.18, size * 0.22, 0, 0, Math.PI * 2)
    ctx.fill()
  })
}

export function generateShareText(pet, entry) {
  const templates = [
    `关于${pet.name}的一件小事 ✨`,
    `养${pet.breed}的快乐，谁养谁知道 💕`,
    `记录${pet.name}的温暖瞬间 🐾`,
    `${pet.name}带来的每一天都值得纪念 📝`,
    `这大概就是养宠物的意义吧 ❤️`,
  ]
  return templates[Math.floor(Math.random() * templates.length)]
}
