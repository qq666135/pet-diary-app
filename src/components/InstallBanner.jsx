// PWA 安装引导条 — 仅浏览器模式显示，引导用户添加到桌面
import { useState, useEffect } from 'react'

export default function InstallBanner() {
  const [show, setShow] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [isIOS, setIsIOS] = useState(false)

  useEffect(() => {
    // 已在 App 中（PWA standalone 或 Capacitor 原生）→ 不显示
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches
    const isCapacitor = !!(window.Capacitor?.isNativePlatform?.())
    if (isStandalone || isCapacitor) return

    // 检测 iOS
    const ios = /iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase())
    setIsIOS(ios)

    // Android/桌面 Chrome: 监听 beforeinstallprompt
    const handler = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShow(true)
    }
    window.addEventListener('beforeinstallprompt', handler)

    // iOS 或已显示过 → 3秒后显示引导
    const dismissed = localStorage.getItem('pwa-banner-dismissed')
    if (ios && !dismissed) {
      setTimeout(() => setShow(true), 3000)
    }

    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === 'accepted') setShow(false)
      setDeferredPrompt(null)
    }
  }

  const dismiss = () => {
    setShow(false)
    localStorage.setItem('pwa-banner-dismissed', '1')
  }

  if (!show) return null

  return (
    <div style={{
      position: 'fixed', bottom: 80, left: '50%', transform: 'translateX(-50%)',
      zIndex: 350, width: 'calc(100% - 40px)', maxWidth: 440,
      background: 'linear-gradient(135deg, #FF8C42, #E6752E)',
      color: '#fff', borderRadius: 16, padding: '14px 18px',
      display: 'flex', alignItems: 'center', gap: 12,
      boxShadow: '0 8px 30px rgba(255,140,66,0.4)',
      animation: 'slideUp 0.3s ease',
    }}>
      <span style={{ fontSize: 32, flexShrink: 0 }}>📲</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 2 }}>
          {isIOS ? '添加到桌面' : '一键安装App'}
        </div>
        <div style={{ fontSize: 12, opacity: 0.9 }}>
          {isIOS
            ? '点击分享按钮 → 添加到主屏幕 → 像App一样使用'
            : '安装后无需下载，桌面直达'}
        </div>
      </div>
      {!isIOS && (
        <button onClick={handleInstall}
          style={{
            padding: '8px 16px', borderRadius: 20, border: 'none',
            background: '#fff', color: '#FF8C42', fontSize: 14, fontWeight: 700,
            cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
          }}>
          安装
        </button>
      )}
      <button onClick={dismiss}
        style={{
          position: 'absolute', top: 6, right: 10, background: 'none',
          border: 'none', color: 'rgba(255,255,255,0.7)', fontSize: 16, cursor: 'pointer',
          padding: 0, width: 24, height: 24,
        }}>
        ✕
      </button>
    </div>
  )
}
