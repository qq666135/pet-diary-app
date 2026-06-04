// 模板广场 - 选模板→选宠物→自动生成分享图→保存
import { useState, useMemo } from 'react'
import { getEmoji, formatDate, getPhotoSrc, saveImageToGallery } from '../utils/storage'
import { loadImage, mulberry32 } from '../utils/helpers'

// 模板分类
const CATEGORIES = [
  { id: 'all', name: '全部', emoji: '🔥' },
  { id: 'compare', name: '对比照', emoji: '📸' },
  { id: 'collage', name: '拼贴', emoji: '🖼️' },
  { id: 'poster', name: '海报', emoji: '🎨' },
  { id: 'review', name: '回顾', emoji: '📊' },
]

// 模板数据
const TEMPLATES = [
  { id: 't1', cat: 'compare', name: '成长对比', desc: '选两张照片生成"那时→现在"', icon: '📸', color: '#FF8C42' },
  { id: 't2', cat: 'compare', name: '年度变化', desc: '每年一张看成长轨迹', icon: '📅', color: '#F472B6' },
  { id: 't16', cat: 'compare', name: '时间胶囊', desc: '同角度不同时光的对比', icon: '⏳', color: '#14B8A6' },
  { id: 't3', cat: 'collage', name: '杂志风拼贴', desc: '高级杂志排版多图组合', icon: '📰', color: '#6366F1' },
  { id: 't4', cat: 'collage', name: '手账风拼贴', desc: '可爱胶带贴纸风格', icon: '📒', color: '#34D399' },
  { id: 't5', cat: 'collage', name: '胶片电影感', desc: '复古胶片故事感拉满', icon: '🎞️', color: '#D4A574' },
  { id: 't11', cat: 'collage', name: '九宫格', desc: '经典3×3照片排列', icon: '🔲', color: '#8B5CF6' },
  { id: 't6', cat: 'poster', name: '纪念日海报', desc: '生日/到家纪念专属海报', icon: '🎂', color: '#EC4899' },
  { id: 't7', cat: 'poster', name: '明星写真海报', desc: '让毛孩子变成大明星', icon: '🌟', color: '#8B5CF6' },
  { id: 't8', cat: 'poster', name: '名言金句海报', desc: '治愈文案直击人心', icon: '💬', color: '#10B981' },
  { id: 't12', cat: 'poster', name: '电影台词', desc: '专属毛孩的经典台词', icon: '🎬', color: '#EF4444' },
  { id: 't13', cat: 'poster', name: '表情包', desc: '搞笑配文表情包风', icon: '😂', color: '#F59E0B' },
  { id: 't14', cat: 'poster', name: '治愈四格', desc: '四格漫画记录日常', icon: '🖍️', color: '#EC4899' },
  { id: 't17', cat: 'poster', name: '证件照', desc: '正经又不失可爱的证件照', icon: '📷', color: '#3B82F6' },
  { id: 't18', cat: 'poster', name: '明信片', desc: '旅行明信片寄给你', icon: '💌', color: '#F97316' },
  { id: 't9', cat: 'review', name: '月度回顾', desc: '一键汇总本月成长记录', icon: '📊', color: '#3B82F6' },
  { id: 't10', cat: 'review', name: '年度报告', desc: '生成年度总结长图', icon: '📋', color: '#F59E0B' },
  { id: 't15', cat: 'review', name: '朋友圈长图', desc: '适配朋友圈的长图卡片', icon: '📱', color: '#06B6D4' },
]

// 获取条目的第一张照片URL（兼容 base64 和文件路径）
function getPhotoUrl(entry) {
  const raw = (entry.photos && entry.photos.length > 0) ? entry.photos[0] : (entry.photo || '')
  return getPhotoSrc(raw)
}

// Canvas生成各类型模板（异步版本，先加载图片再绘制）
async function generateTemplateCard(templateId, pet, entries) {
  const canvas = document.createElement('canvas')
  const W = 1080, H = 1350
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  const t = TEMPLATES.find(x => x.id === templateId) || TEMPLATES[0]

  // 所有有照片的条目
  const photoEntries = entries.filter(e => e.photos?.length > 0 || e.photo)

  // ---- 背景 ----
  ctx.fillStyle = '#FFFBF7'
  ctx.fillRect(0, 0, W, H)

  // 装饰圆点
  const rng = mulberry32(templateId.charCodeAt(0) + entries.length) // 种子随机，同模板同宠物结果一致
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = t.color
    ctx.globalAlpha = 0.06
    ctx.beginPath()
    ctx.arc(rng() * W, rng() * H, 20 + rng() * 40, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // ---- 顶部色条 ----
  ctx.fillStyle = t.color
  ctx.fillRect(0, 0, W, 6)

  // ---- 标题 ----
  ctx.fillStyle = t.color
  ctx.font = 'bold 52px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(`${t.icon} ${t.name}`, W / 2, 120)
  ctx.textAlign = 'start'

  // ---- 宠物信息 ----
  const petEmoji = getEmoji(pet.breed)
  ctx.fillStyle = '#9CA3AF'
  ctx.font = '30px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(`${petEmoji} ${pet.name} · ${pet.breed}`, W / 2, 170)
  ctx.textAlign = 'start'

  // ---- 根据模板类型绘制内容 ----
  if (templateId.startsWith('t1') || templateId.startsWith('t2') || templateId === 't16') {
    // 对比照模板：加载两张照片
    const photos = photoEntries.slice(0, 2)
    if (photos.length >= 2) {
      const [img1, img2] = await Promise.all([
        loadImage(getPhotoUrl(photos[0])),
        loadImage(getPhotoUrl(photos[1])),
      ])
      if (img1) drawLoadedImage(ctx, img1, 80, 220, 440, 440)
      else drawPlaceholder(ctx, 80, 220, 440, 440, '暂无照片')
      ctx.fillStyle = t.color
      ctx.font = 'bold 40px "PingFang SC", "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'center'
      const labelL = templateId === 't16' ? '过去' : '那时'
      const labelR = templateId === 't16' ? '如今' : '现在'
      ctx.fillText(labelL, 300, 700)
      if (img2) drawLoadedImage(ctx, img2, 560, 220, 440, 440)
      else drawPlaceholder(ctx, 560, 220, 440, 440, '暂无照片')
      ctx.fillText(labelR, 780, 700)
      ctx.textAlign = 'start'
    } else {
      ctx.fillStyle = '#9CA3AF'
      ctx.font = '30px "PingFang SC", "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('需要至少两条有照片的记录才能生成对比照哦~', W / 2, 500)
      ctx.fillText('先去记录一些带照片的日常吧 📸', W / 2, 550)
      ctx.textAlign = 'start'
    }
  } else if (templateId === 't11') {
    // 九宫格：3×3网格
    const photos = photoEntries.slice(0, 9)
    if (photos.length > 0) {
      const imgs = await Promise.all(photos.map(p => loadImage(getPhotoUrl(p))))
      const gridSize = 280, gap = 15, startX = (W - gridSize * 3 - gap * 2) / 2, startY = 230
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const idx = row * 3 + col
          const x = startX + col * (gridSize + gap), y = startY + row * (gridSize + gap)
          if (idx < imgs.length && imgs[idx]) {
            drawLoadedImage(ctx, imgs[idx], x, y, gridSize, gridSize)
          } else {
            drawPlaceholder(ctx, x, y, gridSize, gridSize, '📷')
          }
        }
      }
    } else {
      ctx.fillStyle = '#9CA3AF'
      ctx.font = '30px "PingFang SC", "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('需要至少一条有照片的记录来填充九宫格哦~', W / 2, 600)
      ctx.textAlign = 'start'
    }
  } else if (templateId.startsWith('t3') || templateId.startsWith('t4') || templateId.startsWith('t5')) {
    // 拼贴模板：加载最多4张
    const photos = photoEntries.slice(0, 4)
    if (photos.length > 0) {
      const imgs = await Promise.all(photos.map(p => loadImage(getPhotoUrl(p))))
      const positions = getCollageLayout(imgs.filter(Boolean).length)
      let imgIdx = 0
      positions.forEach(pos => {
        if (imgIdx < imgs.length && imgs[imgIdx]) {
          drawLoadedImage(ctx, imgs[imgIdx], pos.x, pos.y, pos.w, pos.h)
          imgIdx++
        } else {
          drawPlaceholder(ctx, pos.x, pos.y, pos.w, pos.h, '📷')
        }
      })
    } else {
      ctx.fillStyle = '#9CA3AF'
      ctx.font = '30px "PingFang SC", "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('需要至少一条有照片的记录哦~', W / 2, 500)
      ctx.textAlign = 'start'
    }
  } else if (templateId === 't13') {
    // 表情包：大图居中 + 顶部底部大字
    const photoUrl = photoEntries[0] ? getPhotoUrl(photoEntries[0]) : null
    const img = photoUrl ? await loadImage(photoUrl) : null
    const imgY = 280, imgH = 700
    if (img) {
      drawLoadedImage(ctx, img, 80, imgY, 920, imgH)
    } else {
      drawPlaceholder(ctx, 80, imgY, 920, imgH, '🐾')
    }
    // 顶行大字（白色描边效果）
    ctx.fillStyle = '#000'
    ctx.globalAlpha = 0.08
    ctx.fillRect(0, imgY + 20, W, 70)
    ctx.globalAlpha = 1
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 6
    ctx.font = 'bold 46px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    const topText = entries[0]?.content ? entries[0].content.slice(0, 15) : '当我看到零食时'
    ctx.strokeText(topText, W / 2, imgY + 72)
    ctx.fillText(topText, W / 2, imgY + 72)
    // 底部大字
    const botY = imgY + imgH - 60
    ctx.fillStyle = '#000'
    ctx.globalAlpha = 0.1
    ctx.fillRect(0, botY - 40, W, 90)
    ctx.globalAlpha = 1
    const botText = '你懂这种感觉吗 😂'
    ctx.strokeText(botText, W / 2, botY + 20)
    ctx.fillText(botText, W / 2, botY + 20)
    ctx.textAlign = 'start'
  } else if (templateId === 't14') {
    // 治愈四格：2×2 四格漫画
    const photos = photoEntries.slice(0, 4)
    const panelW = 440, panelH = 330, gap = 15
    const gridX = (W - panelW * 2 - gap) / 2, gridY = 220
    if (photos.length > 0) {
      const imgs = await Promise.all(photos.map(p => loadImage(getPhotoUrl(p))))
      for (let i = 0; i < 4; i++) {
        const col = i % 2, row = Math.floor(i / 2)
        const x = gridX + col * (panelW + gap), y = gridY + row * (panelH + gap)
        if (i < imgs.length && imgs[i]) {
          drawLoadedImage(ctx, imgs[i], x, y, panelW, panelH)
        } else {
          drawPlaceholder(ctx, x, y, panelW, panelH, '🐾')
        }
      }
    } else {
      drawPlaceholder(ctx, gridX, gridY, panelW * 2 + gap, panelH * 2 + gap, '请添加照片记录 🐾')
    }
    // 四格编号
    ctx.fillStyle = '#fff'
    ctx.globalAlpha = 0.9
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif'
    for (let i = 0; i < 4; i++) {
      const col = i % 2, row = Math.floor(i / 2)
      const x = gridX + col * (panelW + gap) + 12, y = gridY + row * (panelH + gap) + 40
      ctx.fillText(['①', '②', '③', '④'][i], x, y)
    }
    ctx.globalAlpha = 1
  } else if (templateId === 't17') {
    // 证件照：居中正方形照片 + 白边 + 底部信息
    const photoUrl = photoEntries[0] ? getPhotoUrl(photoEntries[0]) : null
    const img = photoUrl ? await loadImage(photoUrl) : null
    const photoSize = 600, cx = (W - photoSize) / 2, cy = 260
    // 白底背景
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(80, 180, W - 160, 850)
    // 照片
    if (img) {
      drawLoadedImage(ctx, img, cx, cy, photoSize, photoSize)
    } else {
      drawPlaceholder(ctx, cx, cy, photoSize, photoSize, '🐾 请添加照片')
    }
    // 底部信息栏
    ctx.fillStyle = '#F8F8F8'
    ctx.fillRect(80, cy + photoSize + 20, W - 160, 100)
    ctx.fillStyle = '#333'
    ctx.font = 'bold 32px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`${pet.name} · ${pet.breed}`, W / 2, cy + photoSize + 70)
    ctx.fillStyle = '#999'
    ctx.font = '22px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText('毛孩子成长记 · 证件照', W / 2, cy + photoSize + 100)
    ctx.textAlign = 'start'
  } else if (templateId === 't18') {
    // 明信片：大图 + 邮票框 + 虚线地址栏
    const photoUrl = photoEntries[0] ? getPhotoUrl(photoEntries[0]) : null
    const img = photoUrl ? await loadImage(photoUrl) : null
    if (img) {
      drawLoadedImage(ctx, img, 60, 200, 960, 650)
    } else {
      drawPlaceholder(ctx, 60, 200, 960, 650, '📷 添加旅行照片')
    }
    // 邮票框（右上角）
    ctx.strokeStyle = t.color
    ctx.lineWidth = 4
    ctx.setLineDash([8, 4])
    ctx.strokeRect(W - 200, 220, 120, 80)
    ctx.setLineDash([])
    ctx.fillStyle = t.color
    ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('POST', W - 140, 255)
    ctx.fillText('CARD', W - 140, 280)
    ctx.textAlign = 'start'
    // 邮票内小图
    if (img) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(W - 194, 224, 108, 72)
      ctx.clip()
      ctx.drawImage(img, W - 194, 224, 108, 72)
      ctx.restore()
    }
    // 虚线分隔
    ctx.strokeStyle = '#CCC'
    ctx.lineWidth = 2
    ctx.setLineDash([6, 8])
    ctx.beginPath()
    ctx.moveTo(60, 890)
    ctx.lineTo(W - 60, 890)
    ctx.stroke()
    ctx.setLineDash([])
    // 地址栏
    ctx.fillStyle = '#999'
    ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText('To: 最爱的家人', 80, 940)
    ctx.fillText('From: 🐾 毛孩子成长记', 80, 980)
    ctx.fillText(`「${pet.name}寄来的明信片」`, 80, 1020)
  } else if (templateId === 't12') {
    // 电影台词：海报 + 电影字幕遮幅
    const photoUrl = photoEntries[0] ? getPhotoUrl(photoEntries[0]) : null
    const img = photoUrl ? await loadImage(photoUrl) : null
    if (img) {
      drawLoadedImage(ctx, img, 80, 180, 920, 680)
    } else {
      drawPlaceholder(ctx, 80, 180, 920, 680, '🎬')
    }
    // 电影黑边遮幅
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 180, W, 80)
    ctx.fillRect(0, 780, W, 150)
    // 字幕
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 34px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    const quote = entries[0]?.content ? `"${entries[0].content.slice(0, 30)}"` : `"和${pet.name}在一起的每一天都是大片"`
    ctx.fillText(quote, W / 2, 850)
    ctx.fillStyle = '#FFD700'
    ctx.font = '22px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText(`—— ${pet.name} 领衔主演 ——`, W / 2, 895)
    ctx.textAlign = 'start'
  } else if (templateId.startsWith('t6') || templateId.startsWith('t7') || templateId.startsWith('t8')) {
    // 海报模板：加载一张大图
    const photoUrl = photoEntries[0] ? getPhotoUrl(photoEntries[0]) : null
    const img = photoUrl ? await loadImage(photoUrl) : null
    if (img) {
      drawLoadedImage(ctx, img, 80, 220, 920, 700)
    } else {
      // 无图片时用纯色背景 + emoji
      ctx.fillStyle = t.color + '20'
      ctx.fillRect(80, 220, 920, 700)
      ctx.fillStyle = t.color
      ctx.globalAlpha = 0.3
      ctx.font = '120px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('🐾', W / 2, 620)
      ctx.globalAlpha = 1
      ctx.textAlign = 'start'
    }
    // 底部文字遮罩
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(80, 650, 920, 270)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 36px "PingFang SC", "Microsoft YaHei", sans-serif'
    const entry = entries[0]
    if (entry?.content) {
      const text = entry.content.length > 40 ? entry.content.slice(0, 40) + '...' : entry.content
      ctx.fillText(text, 120, 730)
    } else {
      ctx.fillText(`${pet.name}，永远的小可爱 💕`, 120, 730)
    }
    ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText(`—— ${formatDate(entry?.date || new Date().toISOString().slice(0, 10))}`, 120, 790)
  } else if (templateId.startsWith('t9') || templateId.startsWith('t10') || templateId === 't15') {
    // 回顾模板：纯数据展示，不需要图片
    ctx.fillStyle = t.color
    ctx.globalAlpha = 0.08
    ctx.fillRect(80, 220, 920, 80)
    ctx.globalAlpha = 1
    ctx.fillStyle = t.color
    ctx.font = 'bold 36px "PingFang SC", "Microsoft YaHei", sans-serif'
    const reviewTitle = templateId === 't15' ? '📱 成长长图' : '📊 成长数据'
    ctx.fillText(reviewTitle, 120, 278)

    const diaryCount = entries.filter(e => e.type === 'diary').length
    const milestoneCount = entries.filter(e => e.type === 'milestone').length
    const stats = [
      { label: '📝 日记', value: diaryCount },
      { label: '🎯 里程碑', value: milestoneCount },
      { label: '📸 照片', value: photoEntries.length },
      { label: '📅 总记录', value: entries.length },
    ]
    stats.forEach((s, i) => {
      const x = 120 + (i % 2) * 420, y = 360 + Math.floor(i / 2) * 180
      ctx.fillStyle = t.color + '15'
      ctx.fillRect(x, y, 380, 140)
      ctx.fillStyle = t.color
      ctx.font = 'bold 56px "PingFang SC", "Microsoft YaHei", sans-serif'
      ctx.fillText(String(s.value), x + 30, y + 90)
      ctx.fillStyle = '#6B7280'
      ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif'
      ctx.fillText(s.label, x + 30, y + 120)
    })

    // 最近记录时间线
    const recent = entries.slice(0, 5)
    recent.forEach((e, i) => {
      const y = 680 + i * 70
      ctx.fillStyle = t.color
      ctx.globalAlpha = 0.5
      ctx.beginPath()
      ctx.arc(130, y + 20, 8, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.fillStyle = '#374151'
      ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif'
      const label = e.content ? (e.content.length > 30 ? e.content.slice(0, 30) + '...' : e.content) : '(图片记录)'
      ctx.fillText(`${formatDate(e.date)}  ${label}`, 160, y + 30)
    })
  }

  // ---- 底部水印 ----
  ctx.fillStyle = '#9CA3AF'
  ctx.globalAlpha = 0.2
  ctx.font = '22px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🐾 毛孩子成长记', W / 2, H - 40)
  ctx.textAlign = 'start'
  ctx.globalAlpha = 1

  return canvas.toDataURL('image/jpeg', 0.92)
}

// 绘制已加载的图片（保持比例，居中裁剪）
function drawLoadedImage(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height)
  const sw = w / scale, sh = h / scale
  const sx = (img.width - sw) / 2, sy = (img.height - sh) / 2
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 12)
  ctx.clip()
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
  ctx.restore()
}

// 占位图
function drawPlaceholder(ctx, x, y, w, h, text) {
  ctx.fillStyle = '#F0F0F0'
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 12)
  ctx.fill()
  ctx.fillStyle = '#CCC'
  ctx.font = '40px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(text, x + w / 2, y + h / 2 + 14)
  ctx.textAlign = 'start'
}

function getCollageLayout(count) {
  const W = 1080
  if (count === 1) return [{ x: 80, y: 220, w: 920, h: 700 }]
  if (count === 2) return [
    { x: 80, y: 220, w: 450, h: 700 },
    { x: 550, y: 220, w: 450, h: 700 },
  ]
  if (count === 3) return [
    { x: 80, y: 220, w: 920, h: 400 },
    { x: 80, y: 640, w: 450, h: 280 },
    { x: 550, y: 640, w: 450, h: 280 },
  ]
  return [
    { x: 80, y: 220, w: 450, h: 350 },
    { x: 550, y: 220, w: 450, h: 350 },
    { x: 80, y: 590, w: 450, h: 330 },
    { x: 550, y: 590, w: 450, h: 330 },
  ]
}

// ==================== 组件 ====================
export default function TemplatesPage({ pets = [] }) {
  const [activeCat, setActiveCat] = useState('all')
  const [showPicker, setShowPicker] = useState(null)     // 当前选中的template id
  const [generated, setGenerated] = useState(null)        // { dataUrl, templateId }
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)

  const filtered = useMemo(
    () => activeCat === 'all' ? TEMPLATES : TEMPLATES.filter(t => t.cat === activeCat),
    [activeCat]
  )

  // 点击模板卡片
  const handleTemplateClick = (templateId) => {
    if (pets.length === 0) return
    if (pets.length === 1) {
      startGenerate(pets[0], templateId)
    } else {
      setShowPicker(templateId)  // 多个宠物时先选
    }
  }

  // 选完宠物开始生成（异步加载图片后绘制）
  const startGenerate = async (pet, templateId) => {
    setShowPicker(null)
    setGenerating(true)
    setGenerated(null)
    try {
      const cardUrl = await generateTemplateCard(templateId, pet, pet.entries)
      setGenerated({ dataUrl: cardUrl, templateId, petName: pet.name })
    } catch (e) {
      console.error('模板生成失败:', e)
    }
    setGenerating(false)
  }

  // 保存图片到相册
  const handleSave = async () => {
    if (!generated) return
    await saveImageToGallery(generated.dataUrl, `${generated.petName}_模板分享.jpg`)
  }

  // 复制文案
  const handleCopy = async () => {
    const t = TEMPLATES.find(x => x.id === generated?.templateId)
    const text = `🐾 ${generated?.petName}的${t?.name || '精美'}卡片 ✨ #毛孩子成长记`
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="page">
      <header className="header-sub">
        <h2>✨ 模板广场</h2>
        <span className="header-pet-sub">一键生成，秒杀朋友圈</span>
      </header>

      <div style={{ padding: '16px 20px' }}>
        {/* 分类筛选 */}
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginBottom: 16, paddingBottom: 4, scrollbarWidth: 'none' }}>
          {CATEGORIES.map(c => (
            <button key={c.id} onClick={() => setActiveCat(c.id)}
              style={{
                padding: '6px 14px', borderRadius: 20, fontSize: 13, whiteSpace: 'nowrap', flexShrink: 0,
                border: '1.5px solid', cursor: 'pointer',
                background: activeCat === c.id ? 'var(--primary-light)' : 'var(--bg-card)',
                borderColor: activeCat === c.id ? 'var(--primary)' : 'var(--border)',
                color: activeCat === c.id ? 'var(--primary)' : 'var(--text-secondary)',
                fontWeight: activeCat === c.id ? 600 : 400,
              }}>
              {c.emoji} {c.name}
            </button>
          ))}
        </div>

        {/* 生成中的loading */}
        {generating && (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <span className="spinner big" />
            <p style={{ marginTop: 12, color: 'var(--text-muted)', fontSize: 14 }}>正在生成精美卡片...</p>
          </div>
        )}

        {/* 生成结果 */}
        {generated && !generating && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ borderRadius: 14, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.12)', marginBottom: 12 }}>
              <img src={generated.dataUrl} alt="生成卡片" style={{ width: '100%', display: 'block' }} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => { setGenerated(null); setGenerating(false) }}
                style={{
                  flex: 1, padding: 14, borderRadius: 14, border: 'none', cursor: 'pointer',
                  background: 'var(--border-light)', color: 'var(--text)', fontSize: 15, fontWeight: 600,
                }}>
                🔄 重新选择
              </button>
              <button onClick={handleCopy}
                style={{
                  flex: 1, padding: 14, borderRadius: 14, border: 'none', cursor: 'pointer',
                  background: copied ? '#10B981' : 'var(--ai)', color: '#fff', fontSize: 15, fontWeight: 600,
                }}>
                {copied ? '✅ 已复制' : '📋 复制文案'}
              </button>
              <button onClick={handleSave}
                style={{
                  flex: 2, padding: 14, borderRadius: 14, border: 'none', cursor: 'pointer',
                  background: 'var(--primary)', color: '#fff', fontSize: 15, fontWeight: 700,
                }}>
                💾 保存到相册
              </button>
            </div>
            <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 10 }}>
              保存后 → 微信朋友圈 → 选图+粘贴文案 → 发送 ✨
            </p>
          </div>
        )}

        {/* 模板网格 */}
        {!generating && !generated && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {filtered.map(t => (
              <div key={t.id} onClick={() => handleTemplateClick(t.id)}
                style={{
                  background: 'var(--bg-card)', borderRadius: 14, padding: 16, cursor: 'pointer',
                  border: '1px solid var(--border-light)', transition: 'all 0.2s',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  userSelect: 'none',
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.1)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.03)'; }}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: 14, marginBottom: 10,
                  background: t.color + '18', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 26,
                }}>
                  {t.icon}
                </div>
                <h4 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>{t.name}</h4>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>{t.desc}</p>
              </div>
            ))}
          </div>
        )}

        {pets.length === 0 && (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <span className="empty-icon">🐾</span>
            <h3>还没有毛孩子</h3>
            <p>先在首页添加宠物<br/>才能使用精美模板哦～</p>
          </div>
        )}
      </div>

      {/* 宠物选择弹窗 */}
      {showPicker && (
        <div className="modal-mask" onClick={() => setShowPicker(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 340 }}>
            <h3>选择毛孩子</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
              为哪个宝贝生成「{TEMPLATES.find(t => t.id === showPicker)?.name}」？
            </p>
            {pets.map(pet => (
              <div key={pet.id} onClick={() => startGenerate(pet, showPicker)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
                  marginBottom: 8, borderRadius: 12, cursor: 'pointer',
                  background: 'var(--border-light)', transition: 'background 0.2s',
                }}>
                <span style={{ fontSize: 28 }}>{getEmoji(pet.breed)}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{pet.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{pet.breed} · {pet.entries.length}条记录</div>
                </div>
                <span style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>→</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
