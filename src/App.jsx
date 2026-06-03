// 主应用组件 - 路由、底部导航
import { useState } from 'react'
import { useTheme } from './context/ThemeContext'
import usePetData from './hooks/usePetData'
import HomePage from './pages/HomePage'
import CreatePage from './pages/CreatePage'
import TimelinePage from './pages/TimelinePage'
import AiStudioPage from './pages/AiStudioPage'
import TemplatesPage from './pages/TemplatesPage'
import ProfilePage from './pages/ProfilePage'
import BottomNav from './components/BottomNav'
import ErrorBoundary from './components/ErrorBoundary'
import './App.css'

export default function App() {
  const {
    data, toast, toastType,
    addPet, addEntry, updateEntry, deleteEntry, deletePet, addAiPhoto, importData,
    totalEntries, totalAi,
  } = usePetData()

  const [tab, setTab] = useState('home')
  const [page, setPage] = useState(null)
  const [currentPetId, setCurrentPetId] = useState(null)
  const { themeId, bgImage } = useTheme()

  const currentPet = data.pets.find(p => p.id === currentPetId)

  // 导航切换时清空子页面和选中宠物
  const switchTab = (t) => { setTab(t); setPage(null); setCurrentPetId(null) }

  return (
    <div className="app" style={bgImage ? {
      background: `url(${bgImage}) center/cover fixed`,
      backgroundSize: 'cover',
    } : {}}>
      {bgImage && <div style={{
        position: 'fixed', inset: 0, zIndex: 0,
        background: 'rgba(255,255,255,0.75)',
      }} />}

      {toast && <div className={`toast toast-${toastType}`}>{toast}</div>}

      <ErrorBoundary>
      <div style={{ position: 'relative', zIndex: 1, paddingBottom: 70 }}>

        {/* --- 首页 --- */}
        {tab === 'home' && !page && (
          <HomePage pets={data.pets}
            onAdd={() => setPage('create')}
            onSelect={(id) => { setCurrentPetId(id); setPage('timeline') }}
            themeId={themeId} />
        )}

        {/* --- 创建宠物 --- */}
        {page === 'create' && (
          <CreatePage onSave={(pet) => { addPet(pet); setPage(null); setTab('home') }}
            onBack={() => setPage(null)} />
        )}

        {/* --- 时间线 --- */}
        {page === 'timeline' && currentPet && (
          <TimelinePage pet={currentPet}
            onBack={() => setPage(null)}
            onAddEntry={(e) => addEntry(currentPet.id, e)}
            onUpdateEntry={(eid, updates) => updateEntry(currentPet.id, eid, updates)}
            onDeleteEntry={(eid) => deleteEntry(currentPet.id, eid)}
            onDeletePet={() => { deletePet(currentPet.id); setPage(null); setTab('home') }}
            onAiStudio={() => { setTab('ai-studio'); setPage(null) }} />
        )}

        {/* --- AI写真列表 --- */}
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

        {/* --- AI写真子页面 --- */}
        {page === 'ai-studio' && currentPet && (
          <AiStudioPage pet={currentPet}
            onBack={() => { setPage(null); setTab('home') }}
            onSave={(url, sid) => addAiPhoto(currentPet.id, url, sid)} />
        )}

        {/* --- 模板广场 --- */}
        {tab === 'templates' && (
          <TemplatesPage pets={data.pets} />
        )}

        {/* --- 我的 --- */}
        {tab === 'profile' && (
          <ProfilePage data={data} onImport={importData}
            petCount={data.pets.length} entryCount={totalEntries} aiCount={totalAi} />
        )}
      </div>
      </ErrorBoundary>

      <BottomNav active={tab} onChange={switchTab} />
    </div>
  )
}
