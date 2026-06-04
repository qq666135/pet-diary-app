// Create pet page
import { useState, useRef } from 'react'
import { getEmoji } from '../utils/storage'
import { compressImage } from '../utils/helpers'

const BREEDS = ['橘猫','英短','美短','布偶','暹罗','金毛','柯基','泰迪','柴犬','二哈','比熊','边牧','拉布拉多','兔子','仓鼠','龙猫','鹦鹉','乌龟','其他']

export default function CreatePage({ onSave, onBack }) {
  const [name, setName] = useState('')
  const [breed, setBreed] = useState('')
  const [birthday, setBirthday] = useState('')
  const [photo, setPhoto] = useState('')
  const [preview, setPreview] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handlePhoto = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    const r = new FileReader()
    r.onload = async () => {
      const compressed = await compressImage(r.result, { maxSize: 800, quality: 0.75 })
      setPhoto(compressed); setPreview(compressed)
    }
    r.readAsDataURL(f)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSubmitting(true)
    try {
      await onSave({ name: name.trim(), breed: breed.trim(), birthday, photo })
    } catch (err) {
      // 错误已在 onSave 内部处理
    }
    setSubmitting(false)
  }

  return (
    <div className="page">
      <header className="header-sub">
        <button className="btn-back" onClick={onBack}>←</button>
        <h2>✨ 添加毛孩子</h2>
      </header>

      <form className="form-create" onSubmit={handleSubmit}>
        {/* 照片区域：支持拍照 + 相册 */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <div
            className="photo-upload"
            onClick={() => document.getElementById('pic-input').click()}
            style={{ flex: 1 }}
          >
            {preview ? <img src={preview} alt="preview" />
              : <div className="photo-placeholder"><span>🖼️</span><p>从相册选择</p></div>}
            <input id="pic-input" type="file" accept="image/*" hidden onChange={handlePhoto} />
          </div>
          <div
            className="photo-upload"
            onClick={() => document.getElementById('camera-input').click()}
            style={{ flex: 1 }}
          >
            {preview ? <img src={preview} alt="preview" />
              : <div className="photo-placeholder"><span>📸</span><p>拍照</p></div>}
            <input
              id="camera-input"
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={handlePhoto}
            />
          </div>
        </div>

        <div className="form-group">
          <label>🐾 名字 <span className="req">*</span></label>
          <input type="text" placeholder="比如：小橘、旺财、咪咪..." value={name}
            onChange={e => setName(e.target.value)} maxLength={20} autoFocus />
        </div>

        <div className="form-group">
          <label>🐕 品种</label>
          <div className="breed-tags">
            {BREEDS.map(b => (
              <button key={b} type="button" className={`breed-tag ${breed === b ? 'on' : ''}`}
                onClick={() => setBreed(breed === b ? '' : b)}>{getEmoji(b)} {b}</button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label>🎂 生日 / 到家日</label>
          <input type="date" value={birthday} onChange={e => setBirthday(e.target.value)}
            max={new Date().toISOString().slice(0, 10)} />
        </div>

        <button type="submit" className="btn-primary" disabled={!name.trim() || submitting}>
          {submitting ? '⏳ 创建中...' : '✅ 创建档案'}
        </button>
      </form>
    </div>
  )
}
