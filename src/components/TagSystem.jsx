// Tag system component - preset + custom, for entry tagging
import { useState } from 'react'
import { PRESET_TAGS } from '../utils/storage'

export default function TagSelector({ selected = [], onChange }) {
  const [custom, setCustom] = useState('')
  const [showAdd, setShowAdd] = useState(false)

  const toggle = (tag) => {
    if (selected.includes(tag)) {
      onChange(selected.filter(t => t !== tag))
    } else {
      if (selected.length >= 5) return  // max 5 tags
      onChange([...selected, tag])
    }
  }

  const addCustom = () => {
    const t = custom.trim()
    if (!t || t.length > 8) return
    if (selected.includes(t)) { setCustom(''); setShowAdd(false); return }
    if (selected.length >= 5) return
    onChange([...selected, t])
    setCustom('')
    setShowAdd(false)
  }

  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
        {[...PRESET_TAGS, ...selected.filter(t => !PRESET_TAGS.includes(t))].map(tag => (
          <button key={tag} type="button" onClick={() => toggle(tag)}
            style={{
              padding: '4px 10px', borderRadius: 14, fontSize: 12, border: '1.5px solid',
              background: selected.includes(tag) ? 'var(--primary-light)' : 'transparent',
              borderColor: selected.includes(tag) ? 'var(--primary)' : 'var(--border)',
              color: selected.includes(tag) ? 'var(--primary)' : 'var(--text-muted)',
              fontWeight: selected.includes(tag) ? 600 : 400,
              cursor: 'pointer', transition: 'all 0.15s',
            }}>
            {selected.includes(tag) ? '✓ ' : ''}#{tag}
          </button>
        ))}
        {!showAdd && (
          <button type="button" onClick={() => setShowAdd(true)}
            style={{ padding: '4px 10px', borderRadius: 14, fontSize: 12, background: 'var(--border-light)',
              color: 'var(--text-muted)', border: '1.5px dashed var(--border)', cursor: 'pointer' }}>
            + 自定义
          </button>
        )}
      </div>
      {showAdd && (
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input type="text" value={custom} onChange={e => setCustom(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addCustom()}
            placeholder="输入标签名（最多8字）" maxLength={8} autoFocus
            style={{ flex: 1, padding: '6px 12px', borderRadius: 10, border: '1px solid var(--primary)',
              fontSize: 13, background: 'var(--bg-card)' }} />
          <button type="button" onClick={addCustom}
            style={{ padding: '6px 14px', borderRadius: 10, background: 'var(--primary)', color: '#fff',
              fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer' }}>
            添加
          </button>
          <button type="button" onClick={() => setShowAdd(false)}
            style={{ padding: '6px 10px', borderRadius: 10, background: 'transparent', color: 'var(--text-muted)',
              fontSize: 13, border: 'none', cursor: 'pointer' }}>
            取消
          </button>
        </div>
      )}
    </div>
  )
}

// Tag filter bar for timeline
export function TagFilter({ tags = [], active = null, onChange, allCount = 0 }) {
  if (tags.length === 0) return null

  return (
    <div style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '0 0 8px', scrollbarWidth: 'none' }}>
      <button onClick={() => onChange(null)}
        style={{
          padding: '4px 12px', borderRadius: 14, fontSize: 12, whiteSpace: 'nowrap',
          border: '1.5px solid', cursor: 'pointer', flexShrink: 0,
          background: !active ? 'var(--primary)' : 'transparent',
          borderColor: !active ? 'var(--primary)' : 'var(--border)',
          color: !active ? '#fff' : 'var(--text-muted)',
          fontWeight: !active ? 600 : 400,
        }}>
        全部 ({allCount})
      </button>
      {tags.map(tag => (
        <button key={tag} onClick={() => onChange(active === tag ? null : tag)}
          style={{
            padding: '4px 12px', borderRadius: 14, fontSize: 12, whiteSpace: 'nowrap',
            border: '1.5px solid', cursor: 'pointer', flexShrink: 0,
            background: active === tag ? 'var(--primary-light)' : 'transparent',
            borderColor: active === tag ? 'var(--primary)' : 'var(--border)',
            color: active === tag ? 'var(--primary)' : 'var(--text-muted)',
            fontWeight: active === tag ? 600 : 400,
          }}>
          #{tag}
        </button>
      ))}
    </div>
  )
}
