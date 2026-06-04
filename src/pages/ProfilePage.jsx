// 我的页面 - 主题设置、背景图、数据管理、关于
import { useState, useCallback, useRef } from 'react'
import { useTheme } from '../context/ThemeContext'
import { exportBackupToDesktop } from '../utils/storage'

export default function ProfilePage({ data, onImport, petCount = 0, entryCount = 0, aiCount = 0, isLoggedIn, user, onGoAuth, onSignOut }) {
  const { themeId, setTheme, themes, bgImage, setBackground } = useTheme()
  const [showTheme, setShowTheme] = useState(false)
  const [showBg, setShowBg] = useState(false)
  const [showApiKey, setShowApiKey] = useState(false)
  const [apiKey, setApiKey] = useState(() => {
    try { return localStorage.getItem('pet-api-key') || '' } catch { return '' }
  })
  const [apiKeyVisible, setApiKeyVisible] = useState(false)

  // 轻量 toast（复用 App.css 的 .toast 样式）
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(0)
  const showToast = useCallback((msg, type = 'info') => {
    setToast({ msg, type })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2200)
  }, [])

  // 确认弹窗（替代原生 confirm）
  const [confirmState, setConfirmState] = useState(null)
  const askConfirm = useCallback((msg, onOk) => {
    setConfirmState({ msg, onOk })
  }, [])

  // 处理自定义背景图上传
  const handleBgUpload = (e) => {
    const f = e.target.files[0]
    if (!f) return
    const r = new FileReader()
    r.onload = () => setBackground(r.result)
    r.readAsDataURL(f)
  }

  return (
    <div className="page">
      <header className="header-sub">
        <h2>👤 我的</h2>
      </header>

      {/* Toast 通知 */}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}

      {/* 确认弹窗 */}
      {confirmState && (
        <div className="modal-mask" onClick={() => setConfirmState(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3>⚠️ 确认操作</h3>
            <p style={{ whiteSpace: 'pre-line' }}>{confirmState.msg}</p>
            <div className="modal-btns">
              <button className="btn-ghost" onClick={() => setConfirmState(null)}>取消</button>
              <button className="btn-danger" onClick={() => { confirmState.onOk(); setConfirmState(null) }}>确认</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ padding: '16px 20px' }}>
        {/* 用户区域 */}
        <div style={{
          background: 'var(--bg-card)', borderRadius: 16, padding: 18, marginBottom: 16,
          border: '1px solid var(--border-light)', display: 'flex',
          alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 36 }}>{isLoggedIn ? '🐾' : '👤'}</span>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
                {isLoggedIn ? (user?.user_metadata?.username || '已登录用户') : '未登录'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {isLoggedIn ? '已登录，数据存储在本机 💾' : '登录后可在多设备间同步数据'}
              </div>
            </div>
          </div>
          {isLoggedIn ? (
            <button onClick={onSignOut}
              style={{
                padding: '8px 16px', borderRadius: 10, border: '1px solid var(--border)',
                background: 'var(--bg)', color: 'var(--text-secondary)',
                fontSize: 13, fontWeight: 600, cursor: 'pointer',
              }}>
              退出
            </button>
          ) : (
            <button onClick={() => onGoAuth('login')}
              style={{
                padding: '8px 16px', borderRadius: 10, border: 'none',
                background: 'var(--primary)', color: '#fff',
                fontSize: 13, fontWeight: 600, cursor: 'pointer',
              }}>
              登录
            </button>
          )}
        </div>

        {/* 数据统计卡片 */}
        <div style={{
          background: 'var(--bg-card)', borderRadius: 16, padding: 20, marginBottom: 16,
          border: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-around',
          textAlign: 'center',
        }}>
          <div>
            <div style={{ fontSize: 32, marginBottom: 4 }}>🐾</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)' }}>{petCount}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>毛孩子</div>
          </div>
          <div>
            <div style={{ fontSize: 32, marginBottom: 4 }}>📝</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)' }}>{entryCount}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>条记录</div>
          </div>
          <div>
            <div style={{ fontSize: 32, marginBottom: 4 }}>🤖</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)' }}>{aiCount}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>AI写真</div>
          </div>
        </div>

        {/* 主题设置 */}
        <div style={{ background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border-light)',
          marginBottom: 12, overflow: 'hidden' }}>
          <button onClick={() => setShowTheme(!showTheme)}
            style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '16px 18px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text)',
              fontSize: 15, fontWeight: 600 }}>
            <span>🎨 主题配色</span>
            <span style={{ color: 'var(--text-muted)' }}>{themes.find(t => t.id === themeId)?.emoji} {themes.find(t => t.id === themeId)?.name} {showTheme ? '▲' : '▼'}</span>
          </button>
          {showTheme && (
            <div style={{ padding: '0 18px 16px', display: 'flex', gap: 10 }}>
              {themes.map(t => (
                <button key={t.id} onClick={() => setTheme(t.id)}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                    padding: '10px 14px', borderRadius: 14, border: '2px solid',
                    background: themeId === t.id ? 'var(--primary-light)' : 'var(--bg)',
                    borderColor: themeId === t.id ? 'var(--primary)' : 'var(--border)',
                    cursor: 'pointer', transition: 'all 0.2s',
                  }}>
                  <span style={{ fontSize: 24 }}>{t.emoji}</span>
                  <span style={{ fontSize: 11, fontWeight: themeId === t.id ? 600 : 400,
                    color: themeId === t.id ? 'var(--primary)' : 'var(--text-secondary)' }}>
                    {t.name}
                  </span>
                  {themeId === t.id && <span style={{ fontSize: 10, color: 'var(--primary)' }}>✓ 当前</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 背景图设置 */}
        <div style={{ background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border-light)',
          marginBottom: 12, overflow: 'hidden' }}>
          <button onClick={() => setShowBg(!showBg)}
            style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '16px 18px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text)',
              fontSize: 15, fontWeight: 600 }}>
            <span>🖼️ 背景图片</span>
            <span style={{ color: 'var(--text-muted)' }}>{bgImage ? '已设置' : '未设置'} {showBg ? '▲' : '▼'}</span>
          </button>
          {showBg && (
            <div style={{ padding: '0 18px 16px' }}>
              {bgImage && (
                <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', marginBottom: 10 }}>
                  <img src={bgImage} alt="背景" style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 10 }} />
                  <button onClick={() => setBackground('')}
                    style={{ position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: '50%',
                      background: 'rgba(0,0,0,0.5)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 14 }}>
                    ✕
                  </button>
                </div>
              )}
              <label style={{ display: 'block', textAlign: 'center', padding: '12px',
                background: 'var(--border-light)', borderRadius: 10, cursor: 'pointer', fontSize: 14, color: 'var(--text-secondary)' }}>
                📷 {bgImage ? '更换背景图' : '选择背景图'}
                <input type="file" accept="image/*" hidden onChange={handleBgUpload} />
              </label>
            </div>
          )}
        </div>

        {/* 数据管理 */}
        {onImport && (
          <div style={{ background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border-light)',
            marginBottom: 12, padding: '16px 18px' }}>
            <h4 style={{ fontSize: 15, fontWeight: 600, marginBottom: 10 }}>💾 数据管理</h4>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12, lineHeight: 1.6 }}>
              导出数据备份到本地，或从备份文件恢复
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={async () => {
                const result = await exportBackupToDesktop()
                if (result.success) {
                  showToast('✅ 备份已保存！', 'success')
                } else {
                  showToast('⚠️ 导出失败：' + (result.error || '未知错误'), 'error')
                }
              }}
                style={{
                  flex: 1, padding: '10px 14px', borderRadius: 12, border: '1.5px solid var(--primary)',
                  background: 'var(--primary-light)', color: 'var(--primary)', fontSize: 14, fontWeight: 600,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}>
                📤 导出备份
              </button>
              <label style={{
                flex: 1, padding: '10px 14px', borderRadius: 12, border: '1.5px solid var(--success)',
                background: '#ECFDF5', color: '#059669', fontSize: 14, fontWeight: 600,
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}>
                📥 导入恢复
                <input type="file" accept=".json" hidden onChange={(e) => {
                  const f = e.target.files[0]
                  if (!f) return
                  const reader = new FileReader()
                  reader.onload = () => {
                    try {
                      const imported = JSON.parse(reader.result)
                      if (!imported.pets || !Array.isArray(imported.pets)) {
                        showToast('⚠️ 无效的备份文件：缺少 pets 数据', 'error')
                        return
                      }
                      askConfirm(`确认从备份恢复？\n将替换当前所有数据（${petCount}个宠物，${entryCount}条记录）\n此操作不可撤销！`, () => {
                        onImport(imported)
                        showToast('✅ 数据导入成功！', 'success')
                      })
                    } catch (err) {
                      showToast('⚠️ 文件格式错误，请选择正确的备份文件', 'error')
                    }
                  }
                  reader.readAsText(f)
                  e.target.value = ''
                }} />
              </label>
            </div>
          </div>
        )}

        {/* API Key 设置（手机版需要，桌面版可选） */}
        <div style={{ background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border-light)',
          marginBottom: 12, overflow: 'hidden' }}>
          <button onClick={() => setShowApiKey(!showApiKey)}
            style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '16px 18px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text)',
              fontSize: 15, fontWeight: 600 }}>
            <span>🔑 AI API Key</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              {apiKey ? '已设置' : '未设置'} {showApiKey ? '▲' : '▼'}
            </span>
          </button>
          {showApiKey && (
            <div style={{ padding: '0 18px 16px' }}>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, lineHeight: 1.6 }}>
                输入阿里云百炼 API Key 以使用 AI 写真和文案功能。
                <br />Key 仅存储在本机，不会上传。
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type={apiKeyVisible ? 'text' : 'password'}
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                  placeholder="sk-xxxxxxxxxxxxxxxx"
                  style={{
                    flex: 1, padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)',
                    fontSize: 13, background: 'var(--bg)', color: 'var(--text)',
                  }} />
                <button onClick={() => setApiKeyVisible(!apiKeyVisible)}
                  style={{
                    padding: '10px 12px', borderRadius: 12, border: '1px solid var(--border)',
                    background: 'var(--bg)', cursor: 'pointer', fontSize: 16,
                  }}>
                  {apiKeyVisible ? '🙈' : '👁️'}
                </button>
                <button onClick={() => {
                  localStorage.setItem('pet-api-key', apiKey.trim())
                  showToast(apiKey.trim() ? '✅ API Key 已保存' : '🗑️ API Key 已清除', 'success')
                }}
                  style={{
                    padding: '10px 14px', borderRadius: 12, border: 'none',
                    background: 'var(--primary)', color: '#fff', fontSize: 13, fontWeight: 600,
                    cursor: 'pointer', whiteSpace: 'nowrap',
                  }}>
                  保存
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 关于 */}
        <div style={{ background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border-light)',
          padding: '16px 18px', marginBottom: 12 }}>
          <h4 style={{ fontSize: 15, fontWeight: 600, marginBottom: 10 }}>ℹ️ 关于</h4>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
            🐾 <strong>毛孩子成长记</strong> v1.0<br />
            记录与你家宝贝的每一个温暖瞬间<br />
            精美模板 · AI写真 · 一键分享朋友圈
          </p>
          <div style={{ marginTop: 12, padding: 12, background: 'var(--border-light)', borderRadius: 10, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.8 }}>
            📲 <strong>安装到手机：</strong><br />
            浏览器打开 → 点右上角「添加到桌面」<br />
            即可像App一样使用，无需下载！
          </div>
        </div>

        <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 20 }}>
          Made with ❤️ for all the furry friends
        </p>
      </div>
    </div>
  )
}
