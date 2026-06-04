// 登录/注册页
import { useState } from 'react'
import useAuth from '../hooks/useAuth'

export default function AuthPage({ mode: initialMode, onBack, onSuccess }) {
  const [mode, setMode] = useState(initialMode || 'login')
  const isRegister = mode === 'register'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { signUp, signIn, error, clearError } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault()
    clearError()
    if (username.trim().length < 2) return
    if (password.length < 6) return
    if (isRegister && password !== password2) return
    setSubmitting(true)
    const result = isRegister
      ? await signUp(username.trim(), password)
      : await signIn(username.trim(), password)
    setSubmitting(false)
    if (result.success) onSuccess?.()
  }

  const switchMode = () => {
    clearError()
    setMode(isRegister ? 'login' : 'register')
  }

  return (
    <div style={{
      background: 'var(--bg-card)', borderRadius: 20, padding: '28px 24px 24px',
      maxWidth: 360, width: '90vw', textAlign: 'center',
      boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
      maxHeight: '90vh', overflow: 'auto',
      position: 'relative',
    }}>
      {/* 关闭按钮 */}
      <button type="button" onClick={() => onBack()}
        style={{
          position: 'absolute', top: 12, right: 14,
          width: 32, height: 32, borderRadius: '50%',
          background: 'var(--border-light)', border: 'none',
          cursor: 'pointer', fontSize: 18, color: 'var(--text-muted)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
        ✕
      </button>

      <form onSubmit={handleSubmit}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <span style={{ fontSize: 48, display: 'block' }}>🐾</span>
          <h3 style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
            {isRegister ? '✨ 创建账号' : '🔑 欢迎回来'}
          </h3>
        </div>
        {error && <div style={{ background: '#FEF2F2', color: '#DC2626', padding: 10, borderRadius: 10, fontSize: 13, marginBottom: 16, textAlign: 'left' }}>⚠️ {error}</div>}
        <div className="form-group">
          <label>👤 用户名</label>
          <input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="起一个独特的名字" maxLength={20} autoFocus />
        </div>
        <div className="form-group">
          <label>🔒 密码</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={isRegister ? '至少6位' : '输入密码'} />
        </div>
        {isRegister && (
          <div className="form-group">
            <label>🔒 确认密码</label>
            <input type="password" value={password2} onChange={e => setPassword2(e.target.value)} placeholder="再次输入密码" />
          </div>
        )}
        <button type="submit" className="btn-primary" disabled={submitting || !username.trim() || !password}>
          {submitting ? '⏳ ...' : isRegister ? '🚀 注册并登录' : '🔑 登录'}
        </button>
        <div style={{ textAlign: 'center', marginTop: 18 }}>
          <button type="button" onClick={switchMode} style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
            {isRegister ? '已有账号？去登录 →' : '没有账号？去注册 →'}
          </button>
        </div>
      </form>
    </div>
  )
}
