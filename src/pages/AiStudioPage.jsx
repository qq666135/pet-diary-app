// AI Studio page
import { useState, useRef, useEffect } from 'react'
import { aiGenerateImage } from '../utils/aiApi'
import { AI_STYLES_DATA, AI_STYLE_FILTERS, AI_STYLE_OVERLAYS, saveImageToGallery } from '../utils/storage'
import { compressImage } from '../utils/helpers'

export default function AiStudioPage({ pet, onBack, onSave }) {
  const [photo, setPhoto] = useState(null)
  const [style, setStyle] = useState(null)
  const [generated, setGenerated] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [saved, setSaved] = useState(false)
  const [stylizedUrl, setStylizedUrl] = useState(null)
  const [shareCopied, setShareCopied] = useState(false)
  const [aiImage, setAiImage] = useState(null)
  const [aiGenerating, setAiGenerating] = useState(false)
  const [aiProgress, setAiProgress] = useState('')
  const aiAbortRef = useRef(null)

  // 组件卸载时取消进行中的AI请求
  useEffect(() => {
    return () => { if (aiAbortRef.current) aiAbortRef.current.abort() }
  }, [])

  const handleUpload = (e) => {
    const f = e.target.files[0]
    if (!f) return
    const r = new FileReader()
    r.onload = () => {
      compressImage(r.result, { maxSize: 1200, quality: 0.8 }).then(compressed => {
        setPhoto(compressed); setGenerated(null); setSaved(false)
      })
    }
    r.readAsDataURL(f)
  }

  // 快速滤镜：Canvas渲染（与保存逻辑一致，预览即所得）
  const handleGenerate = () => {
    if (!photo || !style) return
    setGenerating(true)
    // 用RAF让loading状态先渲染一帧，再执行Canvas绘制
    requestAnimationFrame(() => {
      const img = new Image()
      img.onload = () => {
        const c = document.createElement('canvas')
        c.width = img.width; c.height = img.height
        const ctx = c.getContext('2d')
        ctx.filter = AI_STYLE_FILTERS[style] || 'none'
        ctx.drawImage(img, 0, 0, c.width, c.height)
        if (AI_STYLE_OVERLAYS[style] && AI_STYLE_OVERLAYS[style] !== 'transparent') {
          ctx.filter = 'none'
          ctx.fillStyle = AI_STYLE_OVERLAYS[style]
          ctx.fillRect(0, 0, c.width, c.height)
        }
        const url = c.toDataURL('image/jpeg', 0.9)
        setStylizedUrl(url)
        setGenerated({ dataUrl: url, styleId: style, ts: Date.now() })
        setGenerating(false)
      }
      img.onerror = () => {
        // 加载失败时用原图兜底
        setStylizedUrl(photo)
        setGenerated({ dataUrl: photo, styleId: style, ts: Date.now() })
        setGenerating(false)
      }
      img.src = photo
    })
  }

  // AI生图（带取消机制）
  const handleAiGenerate = async () => {
    if (!photo || !style || aiGenerating) return
    // 取消上一次未完成的请求
    if (aiAbortRef.current) aiAbortRef.current.abort()
    const controller = new AbortController()
    aiAbortRef.current = controller

    setAiGenerating(true)
    setAiImage(null)
    setAiProgress('正在提交AI任务...')
    try {
      const result = await new Promise((resolve) => {
        let dots = 0
        const timer = setInterval(() => {
          dots = (dots + 1) % 4
          setAiProgress(`AI创作中${'.'.repeat(dots)}`)
        }, 800)
        aiGenerateImage(pet.breed, pet.name, style, controller.signal)
          .then(res => resolve(res))
          .catch(() => resolve(null))
          .finally(() => clearInterval(timer))
      })
      if (result) {
        setAiImage(result)
        setAiProgress('')
      } else {
        setAiProgress('AI生成失败，请重试')
      }
    } catch (e) {
      if (e.name !== 'AbortError') {
        console.error('AI生图异常:', e)
        setAiProgress('网络错误，请重试')
      }
    }
    aiAbortRef.current = null
    setAiGenerating(false)
  }

  // 保存AI图片
  const handleSaveAi = () => {
    if (!aiImage) return
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      setStylizedUrl(aiImage)
      onSave(aiImage, style)
      setSaved(true)
    }
    img.src = aiImage
  }

  const handleSave = () => {
    if (!generated) return
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.width; c.height = img.height
      const ctx = c.getContext('2d')
      ctx.filter = AI_STYLE_FILTERS[style] || 'none'
      ctx.drawImage(img, 0, 0, c.width, c.height)
      if (AI_STYLE_OVERLAYS[style] && AI_STYLE_OVERLAYS[style] !== 'transparent') {
        ctx.filter = 'none'
        ctx.fillStyle = AI_STYLE_OVERLAYS[style]
        ctx.fillRect(0, 0, c.width, c.height)
      }
      const url = c.toDataURL('image/jpeg', 0.9)
      setStylizedUrl(url)  // 保存风格化图片用于分享
      onSave(url, style)
      setSaved(true)
    }
    img.src = photo
  }

  // 保存风格化图片到本地/相册
  const handleDownload = async () => {
    const url = stylizedUrl || aiImage
    if (!url) return
    const filename = `${pet.name}_AI写真_${AI_STYLES_DATA.find(s=>s.id===style)?.name || 'style'}.jpg`
    await saveImageToGallery(url, filename)
  }

  // 复制分享文案
  const handleCopyShare = async () => {
    const styleName = AI_STYLES_DATA.find(s => s.id === style)?.name || ''
    const text = `🤖 AI魔法！${pet.name}变身${styleName}风格写真～太可爱了吧！✨ #毛孩子成长记`
    try { await navigator.clipboard.writeText(text) }
    catch {
      const ta = document.createElement('textarea')
      ta.value = text; document.body.appendChild(ta)
      ta.select(); document.execCommand('copy'); document.body.removeChild(ta)
    }
    setShareCopied(true)
    setTimeout(() => setShareCopied(false), 2000)
  }

  return (
    <div className="page">
      <header className="header-sub">
        <button className="btn-back" onClick={onBack}>←</button>
        <h2>🤖 AI 写真馆</h2>
        <span className="header-pet-sub">{pet.name}的写真</span>
      </header>

      <div className="studio-body">
        <div className="studio-step">
          <h3>📷 1. 选择照片</h3>
          <div className="studio-upload" onClick={() => document.getElementById('stu-pic').click()}>
            {photo ? <img src={photo} alt="" />
              : <div className="studio-upload-empty"><span>🐾</span><p>点击上传{pet.name}的照片</p><small>正面清晰照效果最佳</small></div>}
            <input id="stu-pic" type="file" accept="image/*" hidden onChange={handleUpload} />
          </div>
          {photo && <button className="btn-link" onClick={() => { setPhoto(null); setGenerated(null); setSaved(false) }}>🔄 换一张</button>}
        </div>

        <div className="studio-step">
          <h3>🎨 2. 选择风格</h3>
          <div className="style-grid">
            {AI_STYLES_DATA.map(s => (
              <div key={s.id} className={`style-card ${style === s.id ? 'on' : ''}`}
                onClick={() => { setStyle(s.id); setGenerated(null); setSaved(false) }}>
                <span className="style-emoji">{s.emoji}</span>
                <span className="style-name">{s.name}</span>
                <span className="style-desc">{s.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {photo && style && (
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-gen" onClick={handleGenerate} disabled={generating || aiGenerating}
              style={{ flex: 1 }}>
              {generating ? <><span className="spinner" /> 处理中...</> : '🎨 快速滤镜'}
            </button>
            <button className="btn-gen" onClick={handleAiGenerate} disabled={generating || aiGenerating}
              style={{ flex: 1, background: 'linear-gradient(135deg, #7C3AED, #A855F7)', boxShadow: '0 4px 16px rgba(124,58,237,0.35)' }}>
              {aiGenerating ? <><span className="spinner" /> AI生成中</> : '✨ AI生成'}
            </button>
          </div>
        )}

        {/* AI进度提示 */}
        {aiGenerating && (
          <div className="gen-loading" style={{ marginTop: 12 }}>
            <span className="spinner big" />
            <p>{aiProgress}</p>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>AI正在根据你的宠物和风格创作专属写真，请耐心等待～</p>
          </div>
        )}

        {/* AI生成结果 */}
        {aiImage && !aiGenerating && (
          <div className="studio-step" style={{ marginTop: 12 }}>
            <h3>🤖 AI生成结果</h3>
            <div className="preview-box">
              <div className="preview-compare">
                <div className="preview-side">
                  <span className="preview-label">原图</span>
                  <img src={photo} alt="" />
                </div>
                <span className="preview-vs">→</span>
                <div className="preview-side">
                  <span className="preview-label">✨ AI {AI_STYLES_DATA.find(s => s.id === style)?.name}</span>
                  <img src={aiImage} alt="AI生成" style={{ borderRadius: 10 }} />
                </div>
              </div>
              {!saved ? (
                <button className="btn-save" onClick={handleSaveAi} style={{ marginTop: 12 }}>💾 保存到成长记录</button>
              ) : (
                <div>
                  <div className="saved-tag">✅ 已保存到成长记录！</div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                    <button onClick={handleCopyShare}
                      style={{
                        flex: 1, padding: 12, borderRadius: 12, border: 'none', cursor: 'pointer',
                        background: shareCopied ? '#10B981' : 'var(--ai)', color: '#fff',
                        fontSize: 14, fontWeight: 600,
                      }}>
                      {shareCopied ? '✅ 已复制' : '📋 复制文案'}
                    </button>
                    <button onClick={handleDownload}
                      style={{
                        flex: 2, padding: 12, borderRadius: 12, border: 'none', cursor: 'pointer',
                        background: 'var(--primary)', color: '#fff', fontSize: 14, fontWeight: 700,
                      }}>
                      💾 保存图片到相册
                    </button>
                  </div>
                  <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                    保存后 → 微信朋友圈 → 选图+粘贴文案 → 发送 ✨
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {(generated || generating) && (
          <div className="studio-step">
            <h3>🖼️ 3. 预览结果</h3>
            <div className="preview-box">
              <div className="preview-compare">
                <div className="preview-side">
                  <span className="preview-label">原图</span>
                  <img src={photo} alt="" />
                </div>
                <span className="preview-vs">→</span>
                <div className="preview-side">
                  <span className="preview-label">{AI_STYLES_DATA.find(s => s.id === style)?.emoji} {AI_STYLES_DATA.find(s => s.id === style)?.name}</span>
                  {generating ? (
                    <div className="gen-loading"><span className="spinner big" /> <p>AI正在创作...</p></div>
                  ) : (
                    <div className="styled-img">
                      <img src={stylizedUrl || generated?.dataUrl || photo} alt="" />
                    </div>
                  )}
                </div>
              </div>
              {generated && !saved && (
                <button className="btn-save" onClick={handleSave}>💾 保存到成长记录</button>
              )}
              {saved && (
                <div>
                  <div className="saved-tag">✅ 已保存到成长记录！</div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                    <button onClick={handleCopyShare}
                      style={{
                        flex: 1, padding: 12, borderRadius: 12, border: 'none', cursor: 'pointer',
                        background: shareCopied ? '#10B981' : 'var(--ai)', color: '#fff',
                        fontSize: 14, fontWeight: 600,
                      }}>
                      {shareCopied ? '✅ 已复制' : '📋 复制文案'}
                    </button>
                    <button onClick={handleDownload}
                      style={{
                        flex: 2, padding: 12, borderRadius: 12, border: 'none', cursor: 'pointer',
                        background: 'var(--primary)', color: '#fff', fontSize: 14, fontWeight: 700,
                      }}>
                      💾 保存图片到相册
                    </button>
                  </div>
                  <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                    保存后 → 微信朋友圈 → 选图+粘贴文案 → 发送 ✨
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="studio-tips">
          <h4>💡 小贴士</h4>
          <ul>
            <li>上传清晰正面照，AI效果最佳</li>
            <li>生成的写真会自动存入{pet.name}的成长记录</li>
            <li>每种风格反复尝试，效果因照片而异</li>
            <li>正式版将接入真实AI绘画模型，效果更惊艳 ✨</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
