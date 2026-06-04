// 宠物数据管理 Hook — 文件存储（Electron）/ Preferences（Capacitor）/ localStorage（Web）
import { useState, useCallback, useEffect } from 'react'
import { loadData, saveData, genId, AI_STYLES_DATA, saveEntryPhotos } from '../utils/storage'

export default function usePetData() {
  const [data, setData] = useState(null) // null = 加载中
  const [toast, setToast] = useState(null)
  const [toastType, setToastType] = useState('info')

  // 异步加载数据
  useEffect(() => {
    let cancelled = false
    loadData().then(d => {
      if (!cancelled) setData(d)
    })
    return () => { cancelled = true }
  }, [])

  const toastIt = useCallback((msg, type = 'info') => {
    setToast(msg); setToastType(type)
    setTimeout(() => setToast(null), 2200)
  }, [])

  const save = useCallback(async (newData) => {
    setData(newData)
    await saveData(newData)
  }, [])

  // ====== 数据操作 ======

  const addPet = useCallback(async (pet) => {
    // 数据未加载完成时，等一帧再试
    const currentData = data || await loadData()
    if (!currentData) return toastIt('⚠️ 数据加载中，请稍后再试', 'error')
    const newData = { ...currentData, pets: [...currentData.pets, { ...pet, id: genId(), entries: [] }] }
    await save(newData)
    toastIt('✅ 毛孩子添加成功！', 'success')
  }, [data, save, toastIt])

  const addEntry = useCallback(async (petId, entry) => {
    const currentData = data || await loadData()
    if (!currentData) return toastIt('⚠️ 数据加载中，请稍后再试', 'error')
    const processed = await saveEntryPhotos(entry, petId)
    const newData = { ...currentData, pets: currentData.pets.map(p =>
      p.id === petId ? { ...p, entries: [{ ...processed, id: genId() }, ...p.entries] } : p
    )}
    await save(newData)
    toastIt('✅ 记录保存成功！', 'success')
  }, [data, save, toastIt])

  const updateEntry = useCallback(async (petId, entryId, updates) => {
    const currentData = data || await loadData()
    if (!currentData) return toastIt('⚠️ 数据加载中，请稍后再试', 'error')
    const processed = await saveEntryPhotos(updates, petId)
    const newData = { ...currentData, pets: currentData.pets.map(p =>
      p.id === petId ? { ...p, entries: p.entries.map(e =>
        e.id === entryId ? { ...e, ...processed } : e
      )} : p
    )}
    await save(newData)
    toastIt('✅ 记录已更新！')
  }, [data, save, toastIt])

  const deleteEntry = useCallback(async (petId, entryId) => {
    const currentData = data || await loadData()
    if (!currentData) return toastIt('⚠️ 数据加载中，请稍后再试', 'error')
    const newData = { ...currentData, pets: currentData.pets.map(p =>
      p.id === petId ? { ...p, entries: p.entries.filter(e => e.id !== entryId) } : p
    )}
    await save(newData)
    toastIt('🗑️ 已删除')
  }, [data, save, toastIt])

  const deletePet = useCallback(async (petId) => {
    const currentData = data || await loadData()
    if (!currentData) return toastIt('⚠️ 数据加载中，请稍后再试', 'error')
    const newData = { ...currentData, pets: currentData.pets.filter(p => p.id !== petId) }
    await save(newData)
    toastIt('已删除宠物档案')
  }, [data, save, toastIt])

  const addAiPhoto = useCallback(async (petId, dataUrl, styleId) => {
    const currentData = data || await loadData()
    if (!currentData) return toastIt('⚠️ 数据加载中，请稍后再试', 'error')
    const style = AI_STYLES_DATA.find(s => s.id === styleId)
    const entry = {
      id: genId(), date: new Date().toISOString().slice(0, 10),
      photos: [dataUrl], content: `🤖 AI写真 · ${style?.name || styleId}`,
      type: 'ai-photo', styleId, tags: ['AI写真'],
    }
    const processed = await saveEntryPhotos(entry, petId)
    const newData = { ...currentData, pets: currentData.pets.map(p =>
      p.id === petId ? { ...p, entries: [processed, ...p.entries] } : p
    )}
    await save(newData)
    toastIt('🎉 AI写真已保存！')
  }, [data, save, toastIt])

  const importData = useCallback(async (imported) => {
    await save(imported)
    toastIt('✅ 数据导入成功！', 'success')
  }, [save, toastIt])

  // Computed values
  const totalEntries = data ? data.pets.reduce((sum, p) => sum + p.entries.length, 0) : 0
  const totalAi = data ? data.pets.reduce((sum, p) => sum + p.entries.filter(e => e.type === 'ai-photo').length, 0) : 0

  return {
    data: data || { pets: [] }, toast, toastType,
    addPet, addEntry, updateEntry, deleteEntry, deletePet, addAiPhoto, importData,
    totalEntries, totalAi,
  }
}
