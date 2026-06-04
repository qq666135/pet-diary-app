// 欢迎引导卡片 — 首次使用弹窗显示
import { useState } from 'react'

export default function WelcomePage({ onGoAuth, onSkip }) {
  return (
    <div style={{
      background: 'var(--bg-card)', borderRadius: 20, padding: '32px 24px 24px',
      maxWidth: 360, width: '90vw', textAlign: 'center',
      boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
      maxHeight: '90vh', overflow: 'auto',
      position: 'relative',
    }}>
      {/* 关闭按钮 */}
      <button onClick={onSkip}
        style={{
          position: 'absolute', top: 12, right: 14,
          width: 32, height: 32, borderRadius: '50%',
          background: 'var(--border-light)', border: 'none',
          cursor: 'pointer', fontSize: 18, color: 'var(--text-muted)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
        ✕
      </button>

      {/* 品牌展示 */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 64, marginBottom: 8 }}>
          🐾
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text)', marginBottom: 6 }}>
          毛孩子成长记
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
          记录与你家宝贝的<br />每一个温暖瞬间
        </p>
      </div>

      {/* 功能亮点 */}
      <div style={{
        display: 'flex', gap: 16, marginBottom: 24,
        justifyContent: 'center',
      }}>
        {[
          { icon: '📝', label: '成长日记' },
          { icon: '🤖', label: 'AI写真' },
          { icon: '✨', label: '精美模板' },
          { icon: '📤', label: '一键分享' },
        ].map(item => (
          <div key={item.label} style={{
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', gap: 4,
          }}>
            <span style={{ fontSize: 28 }}>{item.icon}</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.label}</span>
          </div>
        ))}
      </div>

      {/* 操作按钮 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button onClick={() => onGoAuth('register')}
          style={{
            width: '100%', padding: 14, borderRadius: 14,
            background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))',
            color: '#fff', fontSize: 16, fontWeight: 700,
            border: 'none', cursor: 'pointer',
            boxShadow: '0 4px 16px rgba(255,140,66,0.35)',
          }}>
          🚀 注册账号，开启云同步
        </button>
        <button onClick={() => onGoAuth('login')}
          style={{
            width: '100%', padding: 14, borderRadius: 14,
            background: 'var(--bg)', border: '2px solid var(--primary)',
            color: 'var(--primary)', fontSize: 16, fontWeight: 700,
            cursor: 'pointer',
          }}>
          🔑 已有账号，立即登录
        </button>
        <button onClick={onSkip}
          style={{
            width: '100%', padding: 10, borderRadius: 14,
            background: 'transparent', border: 'none',
            color: 'var(--text-muted)', fontSize: 13,
            cursor: 'pointer',
          }}>
          先体验，稍后再说
        </button>
      </div>
    </div>
  )
}
