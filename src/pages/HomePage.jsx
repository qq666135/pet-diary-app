// Home page - pet list + header
import { getEmoji, getAge } from '../utils/storage'

function PetCard({ pet, onSelect }) {
  const diary = pet.entries.filter(e => e.type === 'diary').length
  const milestones = pet.entries.filter(e => e.type === 'milestone').length
  const aiPhotos = pet.entries.filter(e => e.type === 'ai-photo').length
  return (
    <div className="pet-card" onClick={() => onSelect(pet.id)}>
      <div className="pet-card-left">
        <div className="pet-card-avatar">
          {pet.photo ? <img src={pet.photo} alt={pet.name} />
            : <span className="pet-card-emoji">{getEmoji(pet.breed)}</span>}
        </div>
        <div className="pet-card-info">
          <h3>{pet.name}</h3>
          <span className="pet-card-breed">{pet.breed}</span>
          {pet.birthday && <span className="pet-card-age">🎂 {getAge(pet.birthday)}</span>}
        </div>
      </div>
      <div className="pet-card-stats">
        <span title="日记">📝{diary}</span>
        <span title="里程碑">🎯{milestones}</span>
        <span title="AI写真">🤖{aiPhotos}</span>
      </div>
    </div>
  )
}

export default function HomePage({ pets, onAdd, onSelect, themeId }) {
  return (
    <div className="page page-home">
      <header className="header-main">
        <div className="header-main-icon">🐾</div>
        <h1>毛孩子成长记</h1>
        <p>记录与你家宝贝的<br/>每一个温暖瞬间</p>
      </header>

      <div className="home-body">
        {pets.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">🐾</span>
            <h3>还没有添加毛孩子哦</h3>
            <p>点击下方按钮<br/>创建第一个宠物档案吧～</p>
          </div>
        ) : (
          <div className="pet-list">
            {pets.map(pet => (
              <PetCard key={pet.id} pet={pet} onSelect={onSelect} />
            ))}
          </div>
        )}

        <div className="home-cta" onClick={onAdd}>
          <span>＋ 添加毛孩子</span>
        </div>
      </div>
    </div>
  )
}
