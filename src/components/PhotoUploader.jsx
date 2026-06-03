// Multi-photo upload & preview component
import { useRef, useState } from 'react'
import { compressImage } from '../utils/helpers'

export default function PhotoUploader({ photos = [], onChange, max = 9 }) {
  const inputRef = useRef(null)

  const handleSelect = (e) => {
    const files = Array.from(e.target.files).slice(0, max - photos.length)
    const readers = files.map(f => new Promise((resolve) => {
      const r = new FileReader()
      r.onload = () => compressImage(r.result, { maxSize: 1200, quality: 0.75 }).then(resolve)
      r.readAsDataURL(f)
    }))
    Promise.all(readers).then(newPhotos => {
      onChange([...photos, ...newPhotos])
    })
    e.target.value = ''
  }

  const remove = (idx) => {
    onChange(photos.filter((_, i) => i !== idx))
  }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {photos.map((url, idx) => (
          <div key={idx} style={{
            position: 'relative', borderRadius: 10, overflow: 'hidden',
            aspectRatio: '1', background: '#f0f0f0'
          }}>
            <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <button type="button" onClick={() => remove(idx)}
              style={{
                position: 'absolute', top: 4, right: 4, width: 22, height: 22,
                borderRadius: '50%', background: 'rgba(0,0,0,0.5)', color: '#fff',
                border: 'none', fontSize: 12, cursor: 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center', lineHeight: 1,
              }}>
              ✕
            </button>
          </div>
        ))}
        {photos.length < max && (
          <button type="button" onClick={() => inputRef.current?.click()}
            style={{
              aspectRatio: '1', borderRadius: 10, border: '2px dashed var(--border)',
              background: 'var(--border-light)', cursor: 'pointer',
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', gap: 4, fontSize: 13, color: 'var(--text-muted)',
            }}>
            <span style={{ fontSize: 24 }}>📷</span>
            <span>{photos.length === 0 ? '添加照片' : `${photos.length}/${max}`}</span>
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={handleSelect} />
    </div>
  )
}

// Photo grid for timeline display
export function PhotoGrid({ photos = [] }) {
  const [lightbox, setLightbox] = useState(null)  // 灯箱当前图片URL

  if (!photos || photos.length === 0) return null

  const count = photos.length
  const cols = count === 1 ? 1 : count === 2 ? 2 : 3

  return (
    <>
      <div style={{
        display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 4,
        marginTop: 10
      }}>
        {photos.map((url, idx) => (
          <div key={idx} style={{
            borderRadius: 8, overflow: 'hidden', aspectRatio: '1',
            background: '#f0f0f0', cursor: 'pointer',
            ...(count === 1 ? { maxHeight: 300, aspectRatio: 'auto' } : {})
          }}>
            <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onClick={() => setLightbox(url)} />
          </div>
        ))}
      </div>

      {/* 灯箱弹窗 */}
      {lightbox && (
        <div onClick={() => setLightbox(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 500,
            background: 'rgba(0,0,0,0.92)', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            padding: 20, cursor: 'pointer',
          }}>
          <img src={lightbox} alt=""
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: '90vw', maxHeight: '85vh', objectFit: 'contain',
              borderRadius: 8, boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
            }} />
          <button onClick={() => setLightbox(null)}
            style={{
              position: 'absolute', top: 16, right: 20,
              width: 36, height: 36, borderRadius: '50%',
              background: 'rgba(255,255,255,0.15)', color: '#fff',
              fontSize: 18, display: 'flex', alignItems: 'center',
              justifyContent: 'center', border: 'none', cursor: 'pointer',
            }}>
            ✕
          </button>
        </div>
      )}
    </>
  )
}
