// 底部标签导航 - 始终显示文字，当前页高亮
import { useTheme } from '../context/ThemeContext'

export default function BottomNav({ active, onChange }) {
  const { themeId } = useTheme()

  // 四个Tab：首页、模板、AI写真、我的
  const tabs = [
    { id: 'home', label: '首页', icon: '🏠' },
    { id: 'templates', label: '模板', icon: '✨' },
    { id: 'ai-studio', label: 'AI写真', icon: '🤖' },
    { id: 'profile', label: '我的', icon: '👤' },
  ]

  // 每个主题对应的激活色
  const activeColors = {
    orange: '#FF8C42', pink: '#F472B6', green: '#34D399', blue: '#60A5FA', purple: '#A78BFA',
  }

  return (
    <nav style={{
      position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
      width: '100%', maxWidth: 480, background: 'var(--bg-card)',
      borderTop: '2px solid var(--border)', display: 'flex', justifyContent: 'space-around',
      padding: '8px 0 max(8px, env(safe-area-inset-bottom))', zIndex: 200,
      boxShadow: '0 -2px 12px rgba(0,0,0,0.06)', // 顶部阴影让导航更明显
    }}>
      {tabs.map(tab => {
        const isActive = active === tab.id
        const activeColor = activeColors[themeId] || '#FF8C42'
        return (
          <button key={tab.id} onClick={() => onChange(tab.id)}
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
              padding: '4px 14px', background: 'none', border: 'none', cursor: 'pointer',
              transition: 'all 0.2s', minWidth: 56,
              color: isActive ? activeColor : 'var(--text-muted)',
              fontWeight: isActive ? 700 : 500,
            }}>
            <span style={{ fontSize: 24, lineHeight: 1 }}>{tab.icon}</span>
            <span style={{ fontSize: 11, lineHeight: 1 }}>{tab.label}</span>
            {isActive && (
              <span style={{
                width: 20, height: 3, borderRadius: 2,
                background: activeColor, marginTop: 1,
              }} />
            )}
          </button>
        )
      })}
    </nav>
  )
}
