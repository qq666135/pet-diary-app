// 宠物数据管理 Hook — Supabase 云端存储
import { useState, useCallback, useEffect } from 'react'
import { supabase, isSupabaseReady } from '../supabase/client'
import { AI_STYLES_DATA, DEMO_DATA, genId } from '../utils/storage'

// base64 → Blob (for Supabase Storage upload)
function dataUrlToBlob(dataUrl) {
  const mime = (dataUrl.match(/^data:(image\/\w+);base64,/) || [, 'image/jpeg'])[1]
  const raw = atob(dataUrl.split(',')[1])
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return { blob: new Blob([bytes], { type: mime }), ext: mime === 'image/jpeg' ? 'jpg' : 'png' }
}

// 上传照片到 Supabase Storage，返回公开 URL
async function uploadPhoto(dataUrl, userId, petId) {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl
  try {
    const { blob, ext } = dataUrlToBlob(dataUrl)
    const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.${ext}`
    const path = `${userId}/${petId}/${name}`
    const { data, error } = await supabase.storage.from('pet-photos').upload(path, blob, {
      contentType: ext === 'jpg' ? 'image/jpeg' : 'image/png',
      upsert: true,
    })
    if (error) {
      console.warn('图片上传失败，保留 base64:', error.message)
      return dataUrl
    }
    const { data: { publicUrl } } = supabase.storage.from('pet-photos').getPublicUrl(path)
    return publicUrl
  } catch (e) {
    console.warn('图片上传异常，保留 base64:', e.message)
    return dataUrl
  }
}

// 批量上传照片
async function uploadPhotos(photos, userId, petId) {
  return await Promise.all(photos.map(p => uploadPhoto(p, userId, petId)))
}

export default function usePetData() {
  const [data, setData] = useState(null)
  const [toast, setToast] = useState(null)
  const [toastType, setToastType] = useState('info')
  const [userId, setUserId] = useState(null)

  // 获取当前用户 ID
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id ?? null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  const toastIt = useCallback((msg, type = 'info') => {
    setToast(msg); setToastType(type)
    setTimeout(() => setToast(null), 2200)
  }, [])

  // 异步加载数据：从 Supabase 读取 pets + entries
  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!userId || !isSupabaseReady()) {
        if (!cancelled) setData(JSON.parse(JSON.stringify(DEMO_DATA)))
        return
      }
      const { data: pets, error } = await supabase
        .from('pets')
        .select('*, entries(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      if (error) {
        console.error('数据加载失败:', error.message)
        if (!cancelled) setData({ pets: [] })
        return
      }
      const formatted = (pets || []).map(p => ({
        ...p,
        entries: (p.entries || []).map(e => ({
          ...e,
          photos: e.photos || [],
        })),
      }))
      if (!cancelled) setData({ pets: formatted })
    }
    load()
    return () => { cancelled = true }
  }, [userId])

  // ====== 数据操作 ======

  const addPet = useCallback(async (pet) => {
    if (!userId || !isSupabaseReady()) return toastIt('请先登录', 'error')
    const newPet = { ...pet, id: genId(), user_id: userId }
    const { error } = await supabase.from('pets').insert(newPet)
    if (error) { toastIt('添加失败', 'error'); return { success: false, error: error.message } }
    setData(prev => ({ pets: [newPet, ...(prev?.pets || [])] }))
    toastIt('✅ 毛孩子添加成功！', 'success')
    return { success: true }
  }, [userId, toastIt])

  const addEntry = useCallback(async (petId, entry) => {
    if (!userId || !isSupabaseReady()) return toastIt('请先登录', 'error')
    const photos = await uploadPhotos(entry.photos || [], userId, petId)
    const newEntry = { ...entry, id: genId(), pet_id: petId, photos }
    const { error } = await supabase.from('entries').insert(newEntry)
    if (error) { toastIt('保存失败', 'error'); return { success: false, error: error.message } }
    setData(prev => ({
      pets: (prev?.pets || []).map(p =>
        p.id === petId ? { ...p, entries: [newEntry, ...p.entries] } : p
      ),
    }))
    toastIt('✅ 记录保存成功！', 'success')
    return { success: true }
  }, [userId, toastIt])

  const updateEntry = useCallback(async (petId, entryId, updates) => {
    if (!userId || !isSupabaseReady()) return toastIt('请先登录', 'error')
    const hasNewPhotos = updates.photos?.some(p => typeof p === 'string' && p.startsWith('data:'))
    let photos = updates.photos
    if (hasNewPhotos) {
      photos = await uploadPhotos(updates.photos, userId, petId)
    }
    const payload = { ...updates, photos: photos || updates.photos }
    const { error } = await supabase.from('entries').update(payload).eq('id', entryId)
    if (error) { toastIt('更新失败', 'error'); return { success: false, error: error.message } }
    setData(prev => ({
      pets: (prev?.pets || []).map(p =>
        p.id === petId ? { ...p, entries: p.entries.map(e => e.id === entryId ? { ...e, ...payload } : e) } : p
      ),
    }))
    toastIt('✅ 记录已更新！')
    return { success: true }
  }, [userId, toastIt])

  const deleteEntry = useCallback(async (petId, entryId) => {
    if (!userId || !isSupabaseReady()) return toastIt('请先登录', 'error')
    const { error } = await supabase.from('entries').delete().eq('id', entryId)
    if (error) { toastIt('删除失败', 'error'); return { success: false, error: error.message } }
    setData(prev => ({
      pets: (prev?.pets || []).map(p =>
        p.id === petId ? { ...p, entries: p.entries.filter(e => e.id !== entryId) } : p
      ),
    }))
    toastIt('🗑️ 已删除')
    return { success: true }
  }, [userId, toastIt])

  const updatePet = useCallback(async (petId, updates) => {
    if (!userId || !isSupabaseReady()) return toastIt('请先登录', 'error')
    const { error } = await supabase.from('pets').update(updates).eq('id', petId)
    if (error) { toastIt('更新失败', 'error'); return { success: false, error: error.message } }
    setData(prev => ({
      pets: (prev?.pets || []).map(p => p.id === petId ? { ...p, ...updates } : p),
    }))
    toastIt('✅ 宠物信息已更新！')
    return { success: true }
  }, [userId, toastIt])

  const deletePet = useCallback(async (petId) => {
    if (!userId || !isSupabaseReady()) return toastIt('请先登录', 'error')
    const { error } = await supabase.from('pets').delete().eq('id', petId)
    if (error) { toastIt('删除失败', 'error'); return { success: false, error: error.message } }
    setData(prev => ({ pets: (prev?.pets || []).filter(p => p.id !== petId) }))
    toastIt('已删除宠物档案')
    return { success: true }
  }, [userId, toastIt])

  const addAiPhoto = useCallback(async (petId, dataUrl, styleId) => {
    if (!userId || !isSupabaseReady()) return toastIt('请先登录', 'error')
    const photoUrl = await uploadPhoto(dataUrl, userId, petId)
    const style = AI_STYLES_DATA.find(s => s.id === styleId)
    const entry = {
      id: genId(), pet_id: petId,
      date: new Date().toISOString().slice(0, 10),
      photos: [photoUrl],
      content: `🤖 AI写真 · ${style?.name || styleId}`,
      type: 'ai-photo', style_id: styleId, tags: ['AI写真'],
    }
    const { error } = await supabase.from('entries').insert(entry)
    if (error) { toastIt('AI写真保存失败', 'error'); return { success: false, error: error.message } }
    setData(prev => ({
      pets: (prev?.pets || []).map(p =>
        p.id === petId ? { ...p, entries: [entry, ...p.entries] } : p
      ),
    }))
    toastIt('🎉 AI写真已保存！')
    return { success: true }
  }, [userId, toastIt])

  const importData = useCallback(async (imported) => {
    if (!userId || !isSupabaseReady()) return toastIt('请先登录', 'error')
    const pets = imported.pets || []
    for (const pet of pets) {
      const { entries = [], ...petData } = pet
      const petId = pet.id || genId()
      const { error: petErr } = await supabase.from('pets').upsert({ ...petData, id: petId, user_id: userId })
      if (petErr) continue
      for (const entry of entries) {
        const photos = await uploadPhotos(entry.photos || [], userId, petId)
        await supabase.from('entries').upsert({ ...entry, id: entry.id || genId(), pet_id: petId, photos })
      }
    }
    const { data: reloaded } = await supabase.from('pets').select('*, entries(*)').eq('user_id', userId)
    setData({ pets: (reloaded || []).map(p => ({ ...p, entries: p.entries || [] })) })
    toastIt(`✅ 已导入 ${pets.length} 只宠物`, 'success')
    return { success: true }
  }, [userId, toastIt])

  const totalEntries = data ? data.pets.reduce((sum, p) => sum + p.entries.length, 0) : 0
  const totalAi = data ? data.pets.reduce((sum, p) => sum + p.entries.filter(e => e.type === 'ai-photo').length, 0) : 0

  return {
    data: data || { pets: [] }, toast, toastType,
    addPet, addEntry, updateEntry, deleteEntry, updatePet, deletePet, addAiPhoto, importData,
    totalEntries, totalAi,
  }
}
