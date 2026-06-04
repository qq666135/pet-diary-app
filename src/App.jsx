// 主应用组件 - 路由、底部导航、认证
import { useState, Suspense, lazy, useEffect } from 'react'
import { useTheme } from './context/ThemeContext'
import usePetData from './hooks/usePetData'
import useAuth from './hooks/useAuth'
import BottomNav from './components/BottomNav'
import ErrorBoundary from './components/ErrorBoundary'
import InstallBanner from './components/InstallBanner'
import './App.css'

// 页面懒加载
const HomePage = lazy(() => import('./pages/HomePage'))
const CreatePage = lazy(() => import('./pages/CreatePage'))
const TimelinePage = lazy(() => import('./pages/TimelinePage'))
const AiStudioPage = lazy(() => import('./pages/AiStudioPage'))
const TemplatesPage = lazy(() => import('./pages/TemplatesPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const WelcomePage = lazy(() => import('./pages/WelcomePage'))
const AuthPage = lazy(() => import('./pages/AuthPage'))

function PageFallback() {
  return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <span className="spinner big" />
    </div>
  )
}

export default function App() {
  const {
    data, toast, toastType,
    addPet, addEntry, updateEntry, deleteEntry, deletePet, addAiPhoto, importData,
    totalEntries, totalAi,
  } = usePetData()

  const { user, loading: authLoading, isLoggedIn, signOut } = useAuth()

  const [tab, setTab] = useState('home')
  const [page, setPage] = useState(null)
  const [currentPetId, setCurrentPetId] = useState(null)
  const { themeId, bgImage } = useTheme()

  // 认证相关状态
  const [authMode, setAuthMode] = useState(null)  // 'login' | 'register' | null
  const [showWelcome, setShowWelcome] = useState(false)

  // 启动时：无本地数据 + 未登录 → 弹出欢迎引导
  useEffect(() => {
    if (authLoading) return
    if (!isLoggedIn && data.pets.length === 0) {
      setShowWelcome(true)
    }
  }, [authLoading, isLoggedIn, data.pets.length])

  // 离线检测
  const [isOnline, setIsOnline] = useState(() => typeof navigator !== 'undefined' ? navigator.onLine : true)
  useEffect(() => {
    const goOnline = () => setIsOnline(true)
    const goOffline = () => setIsOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => { window.removeEventListener('online', goOnline); window.removeEventListener('offline', goOffline) }
  }, [])

  const currentPet = data.pets.find(p => p.id === currentPetId)
  const switchTab = (t) => { setTab(t); setPage(null); setCurrentPetId(null) }

  // --- 主应用（始终显示，BottomNav 始终可见）---
  return (
    <div className="app">
      {bgImage && <>
        <div style={{
          position: 'fixed', inset: 0, zIndex: 0,
          background: `url(${bgImage}) center/cover fixed`,
        }} />
        <div style={{
          position: 'fixed', inset: 0, zIndex: 0,
          background: 'rgba(255,255,255,0.75)',
        }} />
      </>}

      {toast && <div className={`toast toast-${toastType}`}>{toast}</div>}

      {!isOnline && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 400,
          background: '#FEF3C7', color: '#92400E', textAlign: 'center',
          padding: '8px 16px', fontSize: 13, fontWeight: 600,
          borderBottom: '2px solid #F59E0B',
        }}>
          📡 当前处于离线模式，AI功能暂不可用
        </div>
      )}

      <ErrorBoundary>
      <Suspense fallback={<PageFallback />}>
      <div style={{ position: 'relative', zIndex: 1, paddingBottom: 70 }}>

        {tab === 'home' && !page && (
          <HomePage pets={data.pets}
            onAdd={() => setPage('create')}
            onSelect={(id) => { setCurrentPetId(id); setPage('timeline') }}
            themeId={themeId} />
        )}

        {page === 'create' && (
          <CreatePage onSave={async (pet) => { await addPet(pet); setPage(null); setTab('home') }}
            onBack={() => setPage(null)} />
        )}

        {page === 'timeline' && currentPet && (
          <TimelinePage pet={currentPet}
            onBack={() => setPage(null)}
            onAddEntry={(e) => addEntry(currentPet.id, e)}
            onUpdateEntry={(eid, updates) => updateEntry(currentPet.id, eid, updates)}
            onDeleteEntry={(eid) => deleteEntry(currentPet.id, eid)}
            onDeletePet={() => { deletePet(currentPet.id); setPage(null); setTab('home') }}
            onAiStudio={() => { setTab('ai-studio'); setPage(null) }} />
        )}

        {tab === 'ai-studio' && !page && (
          <div className="page">
            <header className="header-sub">
              <h2>🤖 AI 写真馆</h2>
              <span className="header-pet-sub">选择宠物开始创作</span>
            </header>
            <div style={{ padding: 20 }}>
              {data.pets.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">🐾</span>
                  <h3>还没有添加毛孩子</h3>
                  <p>先在首页添加宠物<br/>才能使用AI写真哦～</p>
                </div>
              ) : (
                <div className="pet-list">
                  {data.pets.map(pet => (
                    <div key={pet.id} className="pet-card" onClick={() => { setCurrentPetId(pet.id); setPage('ai-studio') }}>
                      <div className="pet-card-left">
                        <div className="pet-card-avatar">
                          {pet.photo ? <img src={pet.photo} alt={pet.name} /> : <span className="pet-card-emoji">🐾</span>}
                        </div>
                        <div className="pet-card-info">
                          <h3>{pet.name}</h3>
                          <span className="pet-card-breed">{pet.breed}</span>
                        </div>
                      </div>
                      <span style={{ color: 'var(--text-muted)' }}>→</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {page === 'ai-studio' && currentPet && (
          <AiStudioPage pet={currentPet}
            onBack={() => { setPage(null); setTab('home') }}
            onSave={(url, sid) => addAiPhoto(currentPet.id, url, sid)} />
        )}

        {tab === 'templates' && (
          <TemplatesPage pets={data.pets} />
        )}

        {tab === 'profile' && (
          <ProfilePage data={data} onImport={importData}
            petCount={data.pets.length} entryCount={totalEntries} aiCount={totalAi}
            isLoggedIn={isLoggedIn} user={user}
            onGoAuth={(mode) => setAuthMode(mode)}
            onSignOut={signOut} />
        )}
      </div>
      </Suspense>
      </ErrorBoundary>

      <BottomNav active={tab} onChange={switchTab} />

      {/* 欢迎引导浮层 */}
      {showWelcome && (
        <div className="modal-mask" style={{ zIndex: 500 }} onClick={() => setShowWelcome(false)}>
          <ErrorBoundary>
            <Suspense fallback={<PageFallback />}>
              <div onClick={e => e.stopPropagation()}>
                <WelcomePage
                  onGoAuth={(mode) => { setShowWelcome(false); setAuthMode(mode) }}
                  onSkip={() => setShowWelcome(false)}
                />
              </div>
            </Suspense>
          </ErrorBoundary>
        </div>
      )}

      {/* 登录/注册浮层 */}
      {authMode && (
        <div className="modal-mask" style={{ zIndex: 500 }} onClick={() => setAuthMode(null)}>
          <ErrorBoundary>
            <Suspense fallback={<PageFallback />}>
              <div onClick={e => e.stopPropagation()}>
                <AuthPage
                  mode={authMode}
                  onBack={() => setAuthMode(null)}
                  onSuccess={() => setAuthMode(null)}
                />
              </div>
            </Suspense>
          </ErrorBoundary>
        </div>
      )}

      <InstallBanner />
    </div>
  )
}
