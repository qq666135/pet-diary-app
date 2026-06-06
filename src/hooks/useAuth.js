// 认证状态管理 Hook — Supabase Auth（用户名→虚拟邮箱桥接）
import { useState, useEffect, useCallback } from 'react'
import { supabase, isSupabaseReady } from '../supabase/client'

function virtualEmail(username) {
  return `${username.trim()}@user.petdiary.app`
}

export default function useAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // 启动时恢复会话
  useEffect(() => {
    if (!isSupabaseReady()) {
      setLoading(false)
      return
    }
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  const signUp = useCallback(async (username, password) => {
    setError(null)
    if (!username || username.trim().length < 2) {
      const msg = '用户名至少2个字符'
      setError(msg)
      return { success: false, error: msg }
    }
    if (!password || password.length < 6) {
      const msg = '密码至少6位'
      setError(msg)
      return { success: false, error: msg }
    }
    if (!isSupabaseReady()) {
      const msg = '服务未配置，请联系开发者'
      setError(msg)
      return { success: false, error: msg }
    }
    const email = virtualEmail(username)
    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username: username.trim() } },
    })
    if (err) {
      const msg = err.message?.includes('already registered')
        ? '用户名已被注册，请换一个'
        : err.message || '注册失败'
      setError(msg)
      return { success: false, error: msg }
    }
    if (data.session) {
      setUser(data.session.user)
    }
    return { success: true }
  }, [])

  const signIn = useCallback(async (username, password) => {
    setError(null)
    if (!username || !password) {
      const msg = '请输入用户名和密码'
      setError(msg)
      return { success: false, error: msg }
    }
    if (!isSupabaseReady()) {
      const msg = '服务未配置，请联系开发者'
      setError(msg)
      return { success: false, error: msg }
    }
    const email = virtualEmail(username)
    const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err) {
      const msg = err.message?.includes('Invalid login credentials')
        ? '用户名或密码错误'
        : err.message || '登录失败'
      setError(msg)
      return { success: false, error: msg }
    }
    setUser(data.user)
    return { success: true }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setUser(null)
  }, [])

  return {
    user,
    loading,
    error,
    isLoggedIn: !!user,
    signUp,
    signIn,
    signOut,
    clearError: () => setError(null),
  }
}
