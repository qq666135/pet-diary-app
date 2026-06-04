// Timeline page - diary entries, multi-photo, tags, pet voice, share
import { useState } from 'react'
import { formatDate, getAge, getEmoji } from '../utils/storage'
import TagSelector, { TagFilter } from '../components/TagSystem'
import PhotoUploader, { PhotoGrid } from '../components/PhotoUploader'
import ShareCardModal from '../components/ShareCardModal'
import { rewritePetVoice, getPetVoiceTone } from '../utils/petVoice'
import { generatePetPDF } from '../utils/pdfGenerator'

export default function TimelinePage({ pet, onBack, onAddEntry, onDeleteEntry, onUpdateEntry, onDeletePet, onAiStudio }) {
  const [text, setText] = useState('')
  const [photos, setPhotos] = useState([])
  const [type, setType] = useState('diary')
  const [tags, setTags] = useState([])
  const [petVoice, setPetVoice] = useState(false)
  const [showDel, setShowDel] = useState(false)
  const [search, setSearch] = useState('')
  const [tagFilter, setTagFilter] = useState(null)
  const [shareEntry, setShareEntry] = useState(null)     // 要分享的记录
  const [editingId, setEditingId] = useState(null)        // 正在编辑的记录id（null=新增模式）
  const [pdfGenerating, setPdfGenerating] = useState(false) // PDF纪念册生成中
  const [deleteEntryId, setDeleteEntryId] = useState(null)  // 待删除记录确认

  // 编辑模式：填充表单
  const startEdit = (entry) => {
    setEditingId(entry.id)
    setText(entry.content || '')
    setPhotos(entry.photos || (entry.photo ? [entry.photo] : []))
    setType(entry.type || 'diary')
    setTags(entry.tags || [])
    setPetVoice(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 取消编辑
  const cancelEdit = () => {
    setEditingId(null)
    setText(''); setPhotos([]); setType('diary'); setTags([]); setPetVoice(false)
  }

  // 提交：新增或更新
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!text.trim() && photos.length === 0) return
    let content = text.trim()
    if (petVoice && content) {
      content = await rewritePetVoice(content, pet.breed)
    }
    if (editingId) {
      onUpdateEntry(editingId, { content, photos, type, tags })
    } else {
      onAddEntry({ date: new Date().toISOString().slice(0, 10), content, photos, type, tags })
    }
    setText(''); setPhotos([]); setType('diary'); setTags([]); setPetVoice(false)
    setEditingId(null)
  }

  // Sorting & filtering
  let entries = [...pet.entries].sort((a, b) => b.date.localeCompare(a.date))
  if (search) {
    const q = search.toLowerCase()
    entries = entries.filter(e => e.content?.toLowerCase().includes(q) || e.tags?.some(t => t.toLowerCase().includes(q)))
  }
  if (tagFilter) {
    entries = entries.filter(e => e.tags?.includes(tagFilter))
  }

  // All unique tags across entries
  const allTags = [...new Set(pet.entries.flatMap(e => e.tags || []))]

  return (
    <div className="page">
      <header className="header-sub header-timeline">
        <button className="btn-back" onClick={onBack}>←</button>
        <div className="header-pet">
          <div className="header-pet-icon">
            {pet.photo ? <img src={pet.photo} alt="" /> : <span>{getEmoji(pet.breed)}</span>}
          </div>
          <div>
            <h2>{pet.name}</h2>
            <span className="header-pet-sub">{pet.breed}{pet.birthday ? ` · ${getAge(pet.birthday)}` : ''}</span>
          </div>
        </div>
        <div className="header-btns">
          <button className="btn-ai-sm" onClick={onAiStudio}>🤖 AI写真</button>
          <button
            onClick={async () => {
              if (pdfGenerating) return
              setPdfGenerating(true)
              try {
                const result = await generatePetPDF(pet)
                // 手机端：同时生成长图方便分享朋友圈
                if (result?.longImageUrl && window.Capacitor?.isNativePlatform?.()) {
                  const { saveImageToGallery } = await import('../utils/storage')
                  await saveImageToGallery(result.longImageUrl, `${pet.name}_纪念长图.jpg`)
                }
              } catch (e) { console.error('PDF生成失败:', e) }
              setPdfGenerating(false)
            }}
            style={{
              background: pdfGenerating ? 'var(--text-muted)' : 'linear-gradient(135deg, #F59E0B, #D97706)',
              color: '#fff', padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700,
              whiteSpace: 'nowrap', border: 'none', cursor: pdfGenerating ? 'wait' : 'pointer',
              display: 'flex', alignItems: 'center', gap: 4,
            }}
            disabled={pdfGenerating}>
            {pdfGenerating ? '⏳ 生成中' : '📕 纪念册'}
          </button>
          <button className="btn-del-pet" onClick={() => setShowDel(true)}>🗑️</button>
        </div>
      </header>

      {/* Delete pet confirm modal */}
      {showDel && (
        <div className="modal-mask" onClick={() => setShowDel(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3>⚠️ 删除{pet.name}的档案？</h3>
            <p>所有记录和照片将被永久删除</p>
            <div className="modal-btns">
              <button className="btn-ghost" onClick={() => setShowDel(false)}>取消</button>
              <button className="btn-danger" onClick={onDeletePet}>确认删除</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete entry confirm modal */}
      {deleteEntryId && (
        <div className="modal-mask" onClick={() => setDeleteEntryId(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3>🗑️ 删除这条记录？</h3>
            <p>记录删除后无法恢复</p>
            <div className="modal-btns">
              <button className="btn-ghost" onClick={() => setDeleteEntryId(null)}>取消</button>
              <button className="btn-danger" onClick={() => { onDeleteEntry(deleteEntryId); setDeleteEntryId(null) }}>确认删除</button>
            </div>
          </div>
        </div>
      )}

      {/* Share card modal */}
      {shareEntry && (
        <ShareCardModal pet={pet} entry={shareEntry} onClose={() => setShareEntry(null)} />
      )}

      <div className="timeline-body">
        {/* Quick add card */}
        <form className="card-add" onSubmit={handleSubmit}>
          <div className="card-add-top">
            <h3>{editingId ? '✏️ 编辑记录' : '📝 记录今天'}</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              {editingId && (
                <button type="button" onClick={cancelEdit}
                  style={{ padding: '4px 12px', borderRadius: 18, fontSize: 12, background: 'var(--border-light)',
                    color: 'var(--text-secondary)', border: 'none', cursor: 'pointer' }}>
                  取消
                </button>
              )}
              <div className="type-switch">
                <button type="button" className={type === 'diary' ? 'on' : ''} onClick={() => setType('diary')}>📝 日常</button>
                <button type="button" className={type === 'milestone' ? 'on' : ''} onClick={() => setType('milestone')}>🎯 里程碑</button>
              </div>
            </div>
          </div>

          {/* Pet voice toggle */}
          <button type="button" onClick={() => setPetVoice(!petVoice)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px',
              borderRadius: 14, fontSize: 12, fontWeight: petVoice ? 600 : 400, marginBottom: 8,
              background: petVoice ? 'var(--ai-light)' : 'var(--border-light)',
              border: `1.5px solid ${petVoice ? 'var(--ai)' : 'var(--border)'}`,
              color: petVoice ? 'var(--ai)' : 'var(--text-muted)', cursor: 'pointer',
            }}>
            {petVoice ? '🐾 毛孩视角 ON' : `🐾 ${getPetVoiceTone(pet.breed)}`}
          </button>

          <textarea placeholder={petVoice ? '写下来，毛孩子帮你改成它的口吻...' : type === 'diary' ? '今天发生了什么有趣的事...' : '比如：第一次打疫苗、学会了坐下...'}
            value={text} onChange={e => setText(e.target.value)} rows={2} />

          {/* Multi photo upload */}
          <div style={{ marginTop: 10 }}>
            <PhotoUploader photos={photos} onChange={setPhotos} max={9} />
          </div>

          {/* Tags */}
          <div style={{ marginTop: 10 }}>
            <TagSelector selected={tags} onChange={setTags} />
          </div>

          <div className="card-add-foot">
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>📷 {photos.length ? `${photos.length}张` : '选照片'}</span>
            <button type="submit" className="btn-submit" disabled={!text.trim() && photos.length === 0}>{editingId ? '更新 →' : '记录 →'}</button>
          </div>
        </form>

        {/* AI banner */}
        <div className="banner-ai" onClick={onAiStudio}>
          <div className="banner-ai-left">
            <span>🎨</span>
            <div><strong>AI 宠物写真馆</strong><p>8种风格，让毛孩子变身小明星！</p></div>
          </div>
          <span className="banner-ai-arrow">→</span>
        </div>

        {/* Timeline */}
        <div className="timeline-sec">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 className="sec-title" style={{ marginBottom: 0 }}>📅 成长记录 ({entries.length})</h3>
            <input type="text" placeholder="🔍 搜索..." value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: 130, padding: '6px 10px', borderRadius: 10, border: '1px solid var(--border)',
                fontSize: 12, background: 'var(--bg-card)',
              }} />
          </div>

          {/* Tag filter */}
          <TagFilter tags={allTags} active={tagFilter} onChange={setTagFilter} allCount={pet.entries.length} />

          {entries.length === 0 ? (
            <div className="empty-timeline"><p>🌱 {search ? '没找到匹配的记录' : '还没有记录，快写下第一条吧！'}</p></div>
          ) : (
            <div className="tl-list">
              {entries.map(entry => (
                <div key={entry.id} className={`tl-item type-${entry.type}`}>
                  <div className="tl-dot">{entry.type === 'diary' ? '📝' : entry.type === 'milestone' ? '🎯' : '🤖'}</div>
                  <div className="tl-card">
                    <span className="tl-date">{formatDate(entry.date)}</span>

                    {/* Tags */}
                    {entry.tags && entry.tags.length > 0 && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 4 }}>
                        {entry.tags.map(t => (
                          <span key={t} style={{ fontSize: 11, color: 'var(--primary)', background: 'var(--primary-light)',
                            padding: '1px 7px', borderRadius: 10 }}>#{t}</span>
                        ))}
                      </div>
                    )}

                    {entry.content && <p className="tl-text">{entry.content}</p>}

                    {/* Multi-photo grid */}
                    <PhotoGrid photos={entry.photos} />

                    {entry.photo && (  // Backward compat: single photo
                      <div className={`tl-photo ${entry.type === 'ai-photo' ? 'ai' : ''}`}>
                        <img src={entry.photo} alt="" />
                        {entry.type === 'ai-photo' && <span className="ai-tag">AI</span>}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      {/* 编辑按钮 */}
                      <button onClick={() => startEdit(entry)}
                        style={{
                          fontSize: 11, padding: '3px 8px', borderRadius: 10, border: '1px solid var(--border)',
                          background: 'var(--bg-card)', color: 'var(--text-secondary)', cursor: 'pointer',
                          opacity: 0, transition: 'opacity 0.2s',
                        }}
                        className="tl-share-btn">
                        ✏️ 编辑
                      </button>
                      {/* 分享按钮 */}
                      <button onClick={() => setShareEntry(entry)}
                        style={{
                          fontSize: 11, padding: '3px 8px', borderRadius: 10, border: '1px solid var(--border)',
                          background: 'var(--bg-card)', color: 'var(--text-secondary)', cursor: 'pointer',
                          opacity: 0, transition: 'opacity 0.2s',
                        }}
                        className="tl-share-btn">
                        📤 分享
                      </button>
                      <button className="tl-del" onClick={() => setDeleteEntryId(entry.id)}>🗑️</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
