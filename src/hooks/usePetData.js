// 宠物数据管理 Hook — 从App.jsx抽取，统一管理数据状态和CRUD操作
import { useState, useCallback } from 'react'
import { loadData, saveData, genId, AI_STYLES_DATA } from '../utils/storage'

export default function usePetData() {
  const [data, setData] = useState(() => loadData())
  const [toast, setToast] = useState(null)
  const [toastType, setToastType] = useState('info')

  const toastIt = useCallback((msg, type = 'info') => {
    setToast(msg); setToastType(type)
    setTimeout(() => setToast(null), 2200)
  }, [])

  const save = useCallback((newData) => { setData(newData); saveData(newData) }, [])

  // ====== 数据操作 ======

  const addPet = useCallback((pet) => {
    const newData = { ...data, pets: [...data.pets, { ...pet, id: genId(), entries: [] }] }
    save(newData)
    toastIt('✅ 毛孩子添加成功！', 'success')
  }, [data, save, toastIt])

  const addEntry = useCallback((petId, entry) => {
    const newData = { ...data, pets: data.pets.map(p =>
      p.id === petId ? { ...p, entries: [{ ...entry, id: genId() }, ...p.entries] } : p
    )}
    save(newData)
    toastIt('✅ 记录保存成功！', 'success')
  }, [data, save, toastIt])

  const updateEntry = useCallback((petId, entryId, updates) => {
    const newData = { ...data, pets: data.pets.map(p =>
      p.id === petId ? { ...p, entries: p.entries.map(e =>
        e.id === entryId ? { ...e, ...updates } : e
      )} : p
    )}
    save(newData)
    toastIt('✅ 记录已更新！')
  }, [data, save, toastIt])

  const deleteEntry = useCallback((petId, entryId) => {
    const newData = { ...data, pets: data.pets.map(p =>
      p.id === petId ? { ...p, entries: p.entries.filter(e => e.id !== entryId) } : p
    )}
    save(newData)
    toastIt('🗑️ 已删除')
  }, [data, save, toastIt])

  const deletePet = useCallback((petId) => {
    const newData = { ...data, pets: data.pets.filter(p => p.id !== petId) }
    save(newData)
    toastIt('已删除宠物档案')
  }, [data, save, toastIt])

  const addAiPhoto = useCallback((petId, dataUrl, styleId) => {
    const style = AI_STYLES_DATA.find(s => s.id === styleId)
    const newData = { ...data, pets: data.pets.map(p =>
      p.id === petId ? { ...p, entries: [{
        id: genId(), date: new Date().toISOString().slice(0, 10),
        photos: [dataUrl], content: `🤖 AI写真 · ${style?.name || styleId}`,
        type: 'ai-photo', styleId, tags: ['AI写真'],
      }, ...p.entries] } : p
    )}
    save(newData)
    toastIt('🎉 AI写真已保存！')
  }, [data, save, toastIt])

  const importData = useCallback((imported) => {
    setData(imported); saveData(imported)
    toastIt('✅ 数据导入成功！', 'success')
  }, [save, toastIt])

  // Computed values
  const totalEntries = data.pets.reduce((sum, p) => sum + p.entries.length, 0)
  const totalAi = data.pets.reduce((sum, p) => sum + p.entries.filter(e => e.type === 'ai-photo').length, 0)

  return {
    data, toast, toastType,
    addPet, addEntry, updateEntry, deleteEntry, deletePet, addAiPhoto, importData,
    totalEntries, totalAi,
  }
}
