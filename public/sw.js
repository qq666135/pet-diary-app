// PWA Service Worker — 离线缓存（缓存优先，网络兜底）
const CACHE = 'petdiary-v2'

// 安装：预缓存核心入口文件
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(cache =>
      cache.addAll(['/', '/index.html', '/manifest.json', '/app-icon.png'])
    )
  )
  self.skipWaiting()
})

// 激活：清理旧版本缓存
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  )
  self.clients.claim()
})

// 请求：缓存优先策略 — 所有同源资源自动缓存，离线可用
self.addEventListener('fetch', (e) => {
  // 跳过非 GET 请求和浏览器扩展请求
  if (e.request.method !== 'GET') return
  // 跳过 chrome-extension: 等非 http(s) 请求
  if (!e.request.url.startsWith('http')) return

  e.respondWith(
    caches.match(e.request).then(cached => {
      // 缓存命中 → 返回缓存，同时后台更新
      if (cached) {
        const fetchPromise = fetch(e.request).then(res => {
          if (res.ok) {
            const clone = res.clone()
            caches.open(CACHE).then(cache => cache.put(e.request, clone))
          }
          return res
        }).catch(() => { /* 离线时网络失败正常 */ })
        // 不等待后台更新
        return cached
      }
      // 缓存未命中 → 网络请求，成功后缓存
      return fetch(e.request).then(res => {
        if (res.ok) {
          const clone = res.clone()
          caches.open(CACHE).then(cache => cache.put(e.request, clone))
        }
        return res
      }).catch(() => {
        // 网络失败且无缓存 → 对于导航请求返回 index.html (SPA fallback)
        if (e.request.mode === 'navigate') {
          return caches.match('/index.html')
        }
        // 对于其他资源，返回离线提示
        return new Response('Offline', { status: 503 })
      })
    })
  )
})
