// PDF纪念册生成器 — Canvas逐页绘制 + jsPDF合成（懒加载避免影响启动）
import { getEmoji, getAge, formatDate } from './storage'
import { loadImage, mulberry32, wrapText } from './helpers'

// A4竖版 @150dpi
const W = 1240, H = 1754
const MARGIN = 80       // 页边距
const FONT = '"PingFang SC", "Microsoft YaHei", sans-serif'
const ACCENT = '#FF8C42'
const BG = '#FFFBF7'
const TEXT = '#1F2937'
const MUTED = '#9CA3AF'

// ====== 页面绘制函数 ======

// 每页通用背景（装饰圆点+底部水印）
function drawBackground(ctx, pageNum, total) {
  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W, H)

  // 装饰圆点
  const rng = mulberry32(pageNum * 137 + total * 7)
  ctx.fillStyle = ACCENT
  for (let i = 0; i < 10; i++) {
    ctx.globalAlpha = 0.04
    ctx.beginPath()
    ctx.arc(rng() * W, rng() * H, 25 + rng() * 40, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // 底部水印
  ctx.fillStyle = MUTED
  ctx.globalAlpha = 0.15
  ctx.font = `22px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('🐾 毛孩子成长记', W / 2, H - 40)
  ctx.textAlign = 'start'
  ctx.globalAlpha = 1

  // 页码
  ctx.fillStyle = MUTED
  ctx.font = `20px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText(`${pageNum} / ${total}`, W / 2, H - 80)
  ctx.textAlign = 'start'
}

// 第1页：封面
async function drawCover(pet) {
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')

  // 背景渐变色
  const grad = ctx.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, '#FFF5ED')
  grad.addColorStop(0.5, '#FFFBF7')
  grad.addColorStop(1, '#FFF0E8')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)

  // 顶部装饰色条
  ctx.fillStyle = ACCENT
  ctx.fillRect(0, 0, W, 10)

  // 装饰圆点
  const rng = mulberry32(pet.name.length)
  for (let i = 0; i < 15; i++) {
    ctx.fillStyle = ACCENT
    ctx.globalAlpha = 0.05
    ctx.beginPath()
    ctx.arc(rng() * W, rng() * H, 30 + rng() * 50, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // 大标题
  ctx.fillStyle = ACCENT
  ctx.font = `bold 80px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('成长纪念册', W / 2, 400)
  ctx.textAlign = 'start'

  // 宠物照片（如果有的话）
  if (pet.photo) {
    const img = await loadImage(pet.photo)
    if (img) {
      const photoSize = 360, cx = (W - photoSize) / 2, cy = 500
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(cx, cy, photoSize, photoSize, 180) // 圆形
      ctx.clip()
      ctx.drawImage(img, cx, cy, photoSize, photoSize)
      ctx.restore()

      // 照片圆环边框
      ctx.strokeStyle = ACCENT
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.arc(W / 2, cy + photoSize / 2, photoSize / 2 + 3, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  // 宠物名
  const emoji = getEmoji(pet.breed)
  ctx.fillStyle = TEXT
  ctx.font = `bold 56px ${FONT}`
  ctx.textAlign = 'center'
  const nameY = pet.photo ? 940 : 650
  ctx.fillText(`${emoji} ${pet.name}`, W / 2, nameY)

  // 品种+日期
  ctx.fillStyle = MUTED
  ctx.font = `32px ${FONT}`
  const infoParts = [pet.breed]
  if (pet.birthday) infoParts.push(getAge(pet.birthday))
  ctx.fillText(infoParts.join(' · '), W / 2, nameY + 60)
  ctx.textAlign = 'start'

  // 底部生成日期
  ctx.fillStyle = MUTED
  ctx.globalAlpha = 0.4
  ctx.font = `24px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText(`生成于 ${new Date().toLocaleDateString('zh-CN')}`, W / 2, H - 140)
  ctx.textAlign = 'start'
  ctx.globalAlpha = 1

  return canvas
}

// 第2页：档案页
async function drawProfile(pet) {
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  drawBackground(ctx, 2, 4)

  // 标题
  ctx.fillStyle = ACCENT
  ctx.fillRect(MARGIN - 20, 80, 8, 50)
  ctx.fillStyle = TEXT
  ctx.font = `bold 48px ${FONT}`
  ctx.fillText('📋 宠物档案', MARGIN + 10, 120)

  // 头像
  if (pet.photo) {
    const img = await loadImage(pet.photo)
    if (img) {
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(MARGIN, 180, 200, 200, 20)
      ctx.clip()
      ctx.drawImage(img, MARGIN, 180, 200, 200)
      ctx.restore()
    }
  }

  // 档案信息
  const infoX = pet.photo ? MARGIN + 240 : MARGIN
  const info = [
    { label: '🐾 名字', value: pet.name },
    { label: '🐕 品种', value: pet.breed },
    { label: '🎂 生日', value: pet.birthday ? formatDate(pet.birthday) : '未设置' },
    { label: '📅 年龄', value: pet.birthday ? getAge(pet.birthday) : '未知' },
    { label: '📝 记录数', value: `${pet.entries.length} 条` },
    { label: '🤖 AI写真', value: `${pet.entries.filter(e => e.type === 'ai-photo').length} 张` },
  ]
  info.forEach((item, i) => {
    const y = 190 + i * 90
    ctx.fillStyle = MUTED
    ctx.font = `26px ${FONT}`
    ctx.fillText(item.label, infoX, y + 30)
    ctx.fillStyle = TEXT
    ctx.font = `bold 34px ${FONT}`
    ctx.fillText(item.value, infoX + 170, y + 30)
  })

  // 分隔线
  const sepY = 190 + info.length * 90 + 40
  ctx.strokeStyle = ACCENT
  ctx.globalAlpha = 0.2
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(MARGIN, sepY)
  ctx.lineTo(W - MARGIN, sepY)
  ctx.stroke()
  ctx.globalAlpha = 1

  // 标签统计
  const allTags = [...new Set(pet.entries.flatMap(e => e.tags || []))]
  if (allTags.length > 0) {
    ctx.fillStyle = TEXT
    ctx.font = `bold 36px ${FONT}`
    ctx.fillText('🏷️ 常用标签', MARGIN, sepY + 70)
    ctx.fillStyle = MUTED
    ctx.font = `28px ${FONT}`
    let tagX = MARGIN, tagY = sepY + 120
    allTags.slice(0, 12).forEach((tag, i) => {
      const tw = ctx.measureText(`#${tag}`).width + 30
      if (tagX + tw > W - MARGIN) { tagX = MARGIN; tagY += 50 }
      ctx.fillStyle = ACCENT + '20'
      ctx.beginPath()
      ctx.roundRect(tagX, tagY - 26, tw - 10, 44, 14)
      ctx.fill()
      ctx.fillStyle = ACCENT
      ctx.fillText(`#${tag}`, tagX + 15, tagY + 6)
      ctx.fillStyle = MUTED
      tagX += tw + 15
    })
  }

  return canvas
}

// 第3页：时间线记录
async function drawTimeline(pet) {
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  drawBackground(ctx, 3, 4)

  ctx.fillStyle = ACCENT
  ctx.fillRect(MARGIN - 20, 80, 8, 50)
  ctx.fillStyle = TEXT
  ctx.font = `bold 48px ${FONT}`
  ctx.fillText('📅 成长记录', MARGIN + 10, 120)

  const entries = [...pet.entries].sort((a, b) => a.date.localeCompare(b.date))
  const slice = entries.slice(0, 8)  // 最多8条

  if (slice.length === 0) {
    ctx.fillStyle = MUTED
    ctx.font = `36px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('还没有成长记录 🌱', W / 2, H / 2)
    ctx.textAlign = 'start'
    return canvas
  }

  // 加载照片
  const photos = await Promise.all(
    slice.map(e => {
      const url = e.photos?.[0] || e.photo || null
      return url ? loadImage(url) : Promise.resolve(null)
    })
  )

  // 绘制每条记录
  const startY = 190, itemH = (H - 340) / Math.min(slice.length, 5)
  slice.forEach((entry, i) => {
    const y = startY + i * itemH

    // 时间线竖线
    ctx.strokeStyle = ACCENT
    ctx.globalAlpha = 0.3
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(MARGIN + 24, y - 10,)
    ctx.lineTo(MARGIN + 24, y + itemH + 10)
    ctx.stroke()
    ctx.globalAlpha = 1

    // 圆点
    ctx.fillStyle = ACCENT
    ctx.beginPath()
    ctx.arc(MARGIN + 24, y + 28, 12, 0, Math.PI * 2)
    ctx.fill()

    // 日期
    const dateX = MARGIN + 60
    ctx.fillStyle = MUTED
    ctx.font = `22px ${FONT}`
    ctx.fillText(formatDate(entry.date), dateX, y + 36)

    // 类型标签
    const typeLabel = entry.type === 'diary' ? '📝 日常' : entry.type === 'milestone' ? '🎯 里程碑' : '🤖 AI写真'
    const typeW = ctx.measureText(typeLabel).width
    ctx.fillText(typeLabel, dateX + 200, y + 36)

    // 内容文字
    if (entry.content) {
      ctx.fillStyle = TEXT
      ctx.font = `26px ${FONT}`
      const text = entry.content.length > 50 ? entry.content.slice(0, 50) + '...' : entry.content
      ctx.fillText(text, dateX, y + 72)
    }

    // 缩略图
    if (photos[i]) {
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(W - MARGIN - 120, y + 5, 110, 110, 12)
      ctx.clip()
      ctx.drawImage(photos[i], W - MARGIN - 120, y + 5, 110, 110)
      ctx.restore()
    }
  })

  return canvas
}

// 第4页：尾页
function drawBackCover(pet) {
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')

  const grad = ctx.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, '#FFF5ED')
  grad.addColorStop(1, '#FFFBF7')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = ACCENT
  ctx.fillRect(0, H - 10, W, 10)

  // 大图标
  ctx.font = '140px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🐾', W / 2, 500)
  ctx.textAlign = 'start'

  // 结束语
  ctx.fillStyle = ACCENT
  ctx.font = `bold 64px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText(`谢谢你，${pet.name}`, W / 2, 700)
  ctx.textAlign = 'start'

  ctx.fillStyle = TEXT
  ctx.font = `36px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('每一天的陪伴都是最好的礼物', W / 2, 780)
  ctx.textAlign = 'start'

  ctx.fillStyle = MUTED
  ctx.globalAlpha = 0.5
  ctx.font = `28px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('🐾 毛孩子成长记 · 记录温暖瞬间', W / 2, 880)
  ctx.textAlign = 'start'
  ctx.globalAlpha = 1

  return canvas
}

// ====== 主导出函数 ======

export async function generatePetPDF(pet) {
  // 逐页绘制（Canvas生成）
  const pages = [
    await drawCover(pet),
    await drawProfile(pet),
    await drawTimeline(pet),
    drawBackCover(pet),
  ]

  // 生成长图（手机端优先使用）
  const longImageUrl = generateLongImage(pages)

  // 懒加载jsPDF（避免启动时加载影响app渲染）
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pdfW = 210, pdfH = 297

  pages.forEach((canvas, i) => {
    if (i > 0) pdf.addPage()
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    pdf.addImage(dataUrl, 'JPEG', 0, 0, pdfW, pdfH)
  })

  // Blob URL 方式下载（比 pdf.save() 手机兼容性更好）
  const filename = `${pet.name}_成长纪念册.pdf`
  const pdfBlob = pdf.output('blob')
  const blobUrl = URL.createObjectURL(pdfBlob)
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  // 延迟释放 Blob URL，确保下载触发
  setTimeout(() => URL.revokeObjectURL(blobUrl), 3000)

  return { longImageUrl, filename }
}

// 将所有页面垂直拼接成一张长图（适合手机分享）
function generateLongImage(pages) {
  const totalH = pages.reduce((sum, c) => sum + c.height, 0)
  const maxW = Math.max(...pages.map(c => c.width))
  const canvas = document.createElement('canvas')
  canvas.width = maxW
  canvas.height = totalH
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#FFFBF7'
  ctx.fillRect(0, 0, maxW, totalH)

  let y = 0
  pages.forEach(pageCanvas => {
    ctx.drawImage(pageCanvas, 0, y)
    y += pageCanvas.height
  })

  return canvas.toDataURL('image/jpeg', 0.85)
}
