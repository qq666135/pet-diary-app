// 认证状态管理 Hook — 本地账号系统（localStorage），无外部依赖
import { useState, useEffect, useCallback } from 'react'

const USERS_KEY = 'pet-diary-users'
const SESSION_KEY = 'pet-diary-session'

// 简单 SHA-256 哈希（浏览器 Web Crypto API）
async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(message)
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || {}
  } catch { return {} }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY)) || null
  } catch { return null }
}

function saveSession(user) {
  if (user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  } else {
    localStorage.removeItem(SESSION_KEY)
  }
}

export default function useAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // 启动时恢复会话
  useEffect(() => {
    const session = loadSession()
    if (session) setUser(session)
    setLoading(false)
  }, [])

  const signUp = useCallback(async (username, password) => {
    setError(null)

    // 验证
    if (!username || username.trim().length < 2) {
      setError('用户名至少2个字符')
      return { success: false, error: '用户名至少2个字符' }
    }
    if (!password || password.length < 6) {
      setError('密码至少6位')
      return { success: false, error: '密码至少6位' }
    }

    const users = loadUsers()
    const name = username.trim()

    // 检查用户名是否已存在
    if (users[name]) {
      setError('用户名已被注册，请换一个')
      return { success: false, error: '用户名已被注册' }
    }

    // 创建用户
    const passwordHash = await sha256(password)
    const newUser = {
      username: name,
      passwordHash,
      createdAt: Date.now(),
    }
    users[name] = newUser
    saveUsers(users)

    // 自动登录
    const sessionUser = { user_metadata: { username: name } }
    saveSession(sessionUser)
    setUser(sessionUser)
    return { success: true }
  }, [])

  const signIn = useCallback(async (username, password) => {
    setError(null)

    if (!username || !password) {
      setError('请输入用户名和密码')
      return { success: false, error: '请输入用户名和密码' }
    }

    const users = loadUsers()
    const name = username.trim()
    const found = users[name]

    if (!found) {
      setError('用户名不存在，请先注册')
      return { success: false, error: '用户名不存在' }
    }

    const passwordHash = await sha256(password)
    if (found.passwordHash !== passwordHash) {
      setError('密码错误')
      return { success: false, error: '密码错误' }
    }

    // 登录成功
    const sessionUser = { user_metadata: { username: name } }
    saveSession(sessionUser)
    setUser(sessionUser)
    return { success: true }
  }, [])

  const signOut = useCallback(async () => {
    saveSession(null)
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
