// Share card modal - generate & share flow
import { useState } from 'react'
import { generateShareCard, generateShareText } from '../utils/shareGenerator'
import { SHARE_STYLES } from '../utils/storage'

export default function ShareCardModal({ pet, entry, onClose }) {
  const [styleId, setStyleId] = useState('warm')
  const [cardUrl, setCardUrl] = useState(null)
  const [shareText, setShareText] = useState('')
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleGenerate = () => {
    const url = generateShareCard({ pet, entry, styleId })
    setCardUrl(url)
    setShareText(generateShareText(pet, entry))
    setSaved(false)
    setCopied(false)
  }

  const handleSave = () => {
    if (!cardUrl) return
    const a = document.createElement('a')
    a.href = cardUrl
    a.download = `${pet.name}_${entry.date}_成长记.jpg`
    a.click()
    setSaved(true)
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback
      const ta = document.createElement('textarea')
      ta.value = shareText
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  // Generate on mount
  if (!cardUrl) {
    handleGenerate()
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 400,
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
    }} onClick={onClose}>
      <div style={{
        background: 'var(--bg)', borderRadius: '20px 20px 0 0', padding: '20px 20px 30px',
        width: '100%', maxWidth: 480, maxHeight: '90vh', overflow: 'auto',
      }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700 }}>📤 分享到朋友圈</h3>
          <button onClick={onClose} style={{
            width: 32, height: 32, borderRadius: '50%', background: 'var(--border-light)',
            border: 'none', fontSize: 16, cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
          }}>✕</button>
        </div>

        {/* Style picker */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 16, paddingBottom: 4 }}>
          {SHARE_STYLES.map(s => (
            <button key={s.id} onClick={() => { setStyleId(s.id); setCardUrl(null) }}
              style={{
                padding: '6px 14px', borderRadius: 20, fontSize: 12, whiteSpace: 'nowrap',
                border: '2px solid', cursor: 'pointer', flexShrink: 0,
                background: styleId === s.id ? s.accent + '20' : 'var(--bg-card)',
                borderColor: styleId === s.id ? s.accent : 'var(--border)',
                color: styleId === s.id ? s.accent : 'var(--text-secondary)',
                fontWeight: styleId === s.id ? 600 : 400,
              }}>
              {s.emoji} {s.name}
            </button>
          ))}
        </div>

        {/* Card preview */}
        <div style={{
          borderRadius: 14, overflow: 'hidden', marginBottom: 16,
          boxShadow: '0 4px 20px rgba(0,0,0,0.12)', background: '#fff',
        }}>
          {cardUrl ? (
            <img src={cardUrl} alt="分享卡片" style={{ width: '100%', display: 'block' }} />
          ) : (
            <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
              <span style={{ fontSize: 32, display: 'block', marginBottom: 8 }}>🎨</span>生成中...
            </div>
          )}
        </div>

        {/* Share text */}
        <div style={{
          background: 'var(--border-light)', borderRadius: 12, padding: '12px 14px', marginBottom: 16,
          position: 'relative',
        }}>
          <textarea value={shareText} onChange={e => setShareText(e.target.value)}
            style={{
              width: '100%', border: 'none', background: 'transparent', fontSize: 14,
              color: 'var(--text)', resize: 'none', outline: 'none', lineHeight: 1.6, minHeight: 40,
            }} rows={2} />
          <button onClick={handleCopy}
            style={{
              padding: '6px 12px', borderRadius: 16, fontSize: 12, fontWeight: 600,
              background: copied ? '#10B981' : 'var(--primary)', color: '#fff',
              border: 'none', cursor: 'pointer', marginTop: 8,
            }}>
            {copied ? '✅ 已复制' : '📋 复制文案'}
          </button>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => { setStyleId(styleId); setCardUrl(null) }}
            style={{
              flex: 1, padding: 14, borderRadius: 14, border: 'none', cursor: 'pointer',
              background: 'var(--border-light)', color: 'var(--text)', fontSize: 15, fontWeight: 600,
            }}>
            🔄 换模板
          </button>
          <button onClick={handleSave}
            style={{
              flex: 2, padding: 14, borderRadius: 14, border: 'none', cursor: 'pointer',
              background: saved ? '#10B981' : 'var(--primary)',
              color: '#fff', fontSize: 15, fontWeight: 700,
            }}>
            {saved ? '✅ 已保存' : '💾 保存图片到相册'}
          </button>
        </div>

        <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}>
          保存图片后 → 打开微信 → 朋友圈 → 选图+粘贴文案 → 发送 ✨
        </p>
      </div>
    </div>
  )
}
