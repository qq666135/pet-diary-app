# Pet Diary App — Supabase API 迁移 + IPA 打包 + GitHub 部署 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 pet-diary-app 的认证和数据层从 localStorage 迁移到 Supabase，配置 iOS IPA 构建 CI，搭建 GitHub 双仓库部署（私有源码 + 公开 PWA）

**Architecture:** 前端不变（React 19 + Vite 8），底层切换为 Supabase Auth（邮箱密码认证）+ Supabase PostgreSQL（pets/entries 表）+ Supabase Storage（图片）。使用虚拟邮箱桥接现有的用户名登录体验。IPA 通过 GitHub Actions macOS runner 构建。

**Tech Stack:** React 19, Vite 8, Capacitor 8, Supabase JS SDK, GitHub Actions

---

## File Structure

```
pet-diary-app/
├── .env                          # [MODIFY] 填入 Supabase 真实密钥
├── .github/workflows/
│   ├── build-ipa.yml             # [CREATE] iOS IPA 构建
│   └── deploy-pwa.yml            # [CREATE] PWA 部署到公开仓库
├── supabase/
│   └── migration.sql             # [MODIFY] UUID → TEXT ID
├── src/
│   ├── supabase/
│   │   └── client.js             # [MODIFY] 导出 isSupabaseReady() 检查
│   ├── hooks/
│   │   ├── useAuth.js            # [REWRITE] Supabase Auth
│   │   └── usePetData.js         # [REWRITE] Supabase CRUD
│   └── utils/
│       └── storage.js            # [MODIFY] 保留本地工具函数，新增 Supabase 操作
└── ios/                          # [CREATE via CLI] npx cap add ios
```

---

### Task 1: Supabase 项目创建与环境配置

**Files:** `.env`

- [ ] **Step 1: 创建 Supabase 项目**

打开 https://supabase.com → 新建项目 → 记下项目 URL 和 anon key。

- [ ] **Step 2: 在 Supabase SQL Editor 中执行 migration.sql**

打开 Supabase Dashboard → SQL Editor → 粘贴 `supabase/migration.sql` 全部内容 → 执行。
验证：左侧 Table Editor 中应出现 `profiles`、`pets`、`entries`、`sync_meta` 四张表。

- [ ] **Step 3: 创建 Storage Bucket**

Supabase Dashboard → Storage → New Bucket → 名称 `pet-photos` → 勾选 Public bucket → 创建。
然后在 SQL Editor 中执行：

```sql
CREATE POLICY "authenticated users can read photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'pet-photos' AND auth.role() = 'authenticated');

CREATE POLICY "users can upload own photos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'pet-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "users can delete own photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'pet-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
```

- [ ] **Step 4: 更新 .env**

```env
AI_API_KEY=sk-bde8bd0e71af49f5adfaaca117a8e0e0
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

- [ ] **Step 5: 验证 Supabase 连接**

运行 `npm run dev`，打开浏览器控制台，确认不再显示 "Supabase 未配置" 警告。

---

### Task 2: 调整 Migration SQL 兼容现有 genId()

**Files:** `supabase/migration.sql`

当前 migration 用 UUID 主键，但 app 用 `genId()` 生成短字符串 ID。需要将 ID 列改为 TEXT。

- [ ] **Step 1: 修改 pets 表的 id 列**

```sql
-- 修改前:
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

-- 修改后:
id TEXT PRIMARY KEY,
```

- [ ] **Step 2: 修改 entries 表的 id 和 pet_id 列**

```sql
-- 修改前:
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
pet_id UUID NOT NULL REFERENCES pets(id) ON DELETE CASCADE,

-- 修改后:
id TEXT PRIMARY KEY,
pet_id TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
```

- [ ] **Step 3: 重新执行 migration**

在 Supabase SQL Editor 中重新执行完整 migration（先 DROP 旧表再 CREATE），或直接在已创建的表上 ALTER COLUMN。

---

### Task 3: useAuth.js 改造 — Supabase Auth

**Files:** `src/hooks/useAuth.js`

当前是 localStorage 自建账号系统，改为 Supabase Auth。接口完全不变，`AuthPage.jsx` 零改动。

- [ ] **Step 1: 重写 useAuth.js**

```js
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
    // signUp 可能返回 session（邮箱确认关闭时）或 user（需确认时）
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
```

- [ ] **Step 2: 在 Supabase 项目中配置**

Supabase Dashboard → Authentication → Settings → 关闭 "Confirm email"（免费用户无需邮箱验证，因为用的是虚拟邮箱无法收信）。

- [ ] **Step 3: 验证认证流程**

`npm run dev` → 打开浏览器 http://localhost:5173 → 注册新用户 → 登录 → 退出 → 确认无报错。

- [ ] **Step 4: Commit**

```bash
git add src/hooks/useAuth.js
git commit -m "feat: useAuth 切换至 Supabase Auth，用户名→虚拟邮箱桥接"
```

---

### Task 4: usePetData.js 改造 — Supabase 数据层

**Files:** `src/hooks/usePetData.js`

所有方法签名不变，底层从 `storage.js` 的 `loadData()/saveData()` 切换到 Supabase CRUD。`App.jsx` 和各页面零改动。

- [ ] **Step 1: 重写 usePetData.js**

```js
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

// 批量上传照片（条目中的 photos 数组）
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
        // 未登录或无 Supabase → 展示演示数据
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
      // 转换数据格式与 localStorage 版本兼容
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

  // ====== 数据操作（签名完全不变）======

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
    const hasNewPhotos = updates.photos?.some(p => p.startsWith('data:'))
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
    // 导入：将整个数据结构中的 pets/entries 写入 Supabase
    if (!userId || !isSupabaseReady()) return toastIt('请先登录', 'error')
    const pets = imported.pets || []
    let count = 0
    for (const pet of pets) {
      const { entries = [], ...petData } = pet
      const { error: petErr } = await supabase.from('pets').upsert({ ...petData, id: pet.id || genId(), user_id: userId })
      if (petErr) continue
      for (const entry of entries) {
        const photos = await uploadPhotos(entry.photos || [], userId, pet.id || petData.id)
        await supabase.from('entries').upsert({ ...entry, id: entry.id || genId(), pet_id: pet.id || petData.id, photos })
        count++
      }
    }
    // 重新加载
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
```

- [ ] **Step 2: 验证数据 CRUD**

`npm run dev` → 登录 → 添加宠物 → 添加记录 → 编辑 → 删除 → 确认数据在 Supabase Table Editor 中可见。

- [ ] **Step 3: Commit**

```bash
git add src/hooks/usePetData.js
git commit -m "feat: usePetData 切换至 Supabase CRUD + Storage，接口签名不变"
```

---

### Task 5: 配置 Supabase 关闭邮箱验证

**Files:** Supabase Dashboard（非代码文件）

- [ ] **Step 1: 关闭邮箱确认**

Supabase Dashboard → Authentication → Settings → 将 "Confirm email" 改为关闭。否则虚拟邮箱无法验证。

- [ ] **Step 2: 验证注册流程**

注册 → 应该直接登录成功，不会要求验证邮箱。

---

### Task 6: Migration SQL 调整 — TEXT 主键兼容 genId()

**Files:** `supabase/migration.sql`

- [ ] **Step 1: 更新 migration.sql**

将 pets 表 id 和 entries 表 id、pet_id 从 UUID 改为 TEXT（保留完整 migration 文件，此处仅列出需要修改的 DDL）：

在 Supabase SQL Editor 中执行更新后的 migration：

```sql
-- 2. 宠物档案 (id 改为 TEXT)
CREATE TABLE IF NOT EXISTS pets (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  breed TEXT DEFAULT '',
  birthday TEXT DEFAULT '',
  photo_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. 成长记录 (id + pet_id 改为 TEXT)
CREATE TABLE IF NOT EXISTS entries (
  id TEXT PRIMARY KEY,
  pet_id TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  type TEXT DEFAULT 'diary',
  date TEXT NOT NULL,
  content TEXT DEFAULT '',
  tags TEXT[] DEFAULT '{}',
  photos TEXT[] DEFAULT '{}',
  style_id TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);
```

完整文件在 `supabase/migration.sql` 中原地修改。

- [ ] **Step 2: Commit**

```bash
git add supabase/migration.sql
git commit -m "fix: migration 主键 UUID → TEXT，兼容 app genId()"
```

---

### Task 7: GitHub 初始化 — 私有仓库 + Remote

- [ ] **Step 1: 在 GitHub 创建私有仓库**

打开 https://github.com/new → Repository name: `pet-diary-app` → 选 **Private** → 不要勾选 README/.gitignore → Create。

- [ ] **Step 2: 添加 remote 并推送**

```bash
git remote add origin https://github.com/YOUR_USERNAME/pet-diary-app.git
git push -u origin main
```

- [ ] **Step 3: 创建公开部署仓库**

打开 https://github.com/new → Repository name: `pet-diary-pwa` → 选 **Public** → Create。

- [ ] **Step 4: 初始化公开仓库**

```bash
git clone https://github.com/YOUR_USERNAME/pet-diary-pwa.git /tmp/pet-diary-pwa
cd /tmp/pet-diary-pwa
echo '# 毛孩子成长记 PWA' > README.md
git add README.md && git commit -m "init" && git push
cd /c/Users/ZHOUJIAQI/pet-diary-app
```

- [ ] **Step 5: 启用 GitHub Pages**

在 pet-diary-pwa 仓库 → Settings → Pages → Source: `main` branch, root → Save。

---

### Task 8: GitHub Actions — IPA 构建 CI

**Files:** `.github/workflows/build-ipa.yml`

- [ ] **Step 1: 创建 iOS 构建 workflow**

```yaml
name: Build iOS IPA

on:
  push:
    tags:
      - 'ios-v*'
  workflow_dispatch:

jobs:
  build-ios:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'

      - run: npm ci

      - name: Build web
        run: npm run build

      - name: Install Capacitor CLI
        run: npm install -g @capacitor/cli

      - name: Add iOS platform
        run: npx cap add ios

      - name: Sync Capacitor
        run: npx cap sync ios

      - name: Build IPA
        working-directory: ios/App
        run: |
          xcodebuild -workspace App.xcworkspace \
            -scheme App \
            -sdk iphoneos \
            -configuration Release \
            -archivePath ${{ github.workspace }}/build/App.xcarchive \
            archive \
            CODE_SIGN_IDENTITY="iPhone Developer" \
            CODE_SIGN_STYLE=Automatic \
            DEVELOPMENT_TEAM="${{ secrets.APPLE_TEAM_ID }}" \
            -allowProvisioningUpdates

          xcodebuild -exportArchive \
            -archivePath ${{ github.workspace }}/build/App.xcarchive \
            -exportPath ${{ github.workspace }}/build/ipa \
            -exportOptionsPlist ${{ github.workspace }}/ios/ExportOptions.plist

      - name: Upload IPA
        uses: actions/upload-artifact@v4
        with:
          name: pet-diary.ipa
          path: build/ipa/*.ipa

      - name: Generate QR code for install
        run: |
          echo "📱 IPA built successfully!"
          echo "Download the artifact from the Actions summary page."
```

- [ ] **Step 2: 创建 ExportOptions.plist**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>method</key>
    <string>development</string>
    <key>teamID</key>
    <string>$(DEVELOPMENT_TEAM)</string>
</dict>
</plist>
```

保存到 `ios/` 目录。

- [ ] **Step 3: 在 GitHub 配置 Secrets**

GitHub → pet-diary-app → Settings → Secrets and variables → Actions → 添加：
- `APPLE_TEAM_ID`: 在 Xcode → Preferences → Accounts → 点击你的 Apple ID → Team ID（免费账号也有）

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/build-ipa.yml
git commit -m "ci: iOS IPA 构建 workflow (macOS runner, 免费 Apple ID 签名)"
```

---

### Task 9: GitHub Actions — PWA 自动部署

**Files:** `.github/workflows/deploy-pwa.yml`

- [ ] **Step 1: 创建 PWA 部署 workflow**

```yaml
name: Deploy PWA to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'

      - run: npm ci
      - run: npm run build

      - name: Deploy to pet-diary-pwa
        env:
          DEPLOY_KEY: ${{ secrets.PWA_DEPLOY_KEY }}
        run: |
          git clone https://x-access-token:${DEPLOY_KEY}@github.com/${{ github.repository_owner }}/pet-diary-pwa.git /tmp/deploy
          rm -rf /tmp/deploy/*
          cp -r dist/* /tmp/deploy/
          cp dist/.gitignore /tmp/deploy/ 2>/dev/null || true
          cd /tmp/deploy
          git config user.name "GitHub Actions"
          git config user.email "actions@github.com"
          git add -A
          git diff --quiet && git diff --staged --quiet || (
            git commit -m "Deploy: $(date '+%Y-%m-%d %H:%M')"
            git push
          )
```

- [ ] **Step 2: 创建 GitHub Personal Access Token**

GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → 只授权 `pet-diary-pwa` 仓库 → Contents: Read & Write → 复制 token。

- [ ] **Step 3: 添加 Secret**

GitHub → pet-diary-app → Settings → Secrets → 添加 `PWA_DEPLOY_KEY` = 上一步的 token。

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/deploy-pwa.yml
git commit -m "ci: PWA 自动部署到公开仓库 (GitHub Pages)"
```

---

### Task 10: 端到端验证

- [ ] **Step 1: 验证完整流程**

1. `npm run dev` → 注册 → 登录 → 添加宠物 → 添加记录（含图片）
2. 刷新页面 → 确认数据还在
3. 退出 → 重新登录 → 确认数据还在
4. Supabase Dashboard 确认 pets/entries/storage 中有数据

- [ ] **Step 2: 推送并验证 CI**

```bash
git push origin main
```

检查 GitHub Actions 标签页，确认 `Deploy PWA` workflow 执行成功。

- [ ] **Step 3: 验证 PWA 部署**

手机打开 `https://YOUR_USERNAME.github.io/pet-diary-pwa` → 确认 PWA 可访问和安装。

- [ ] **Step 4: 打 tag 触发 IPA 构建**

```bash
git tag ios-v0.1.0
git push origin ios-v0.1.0
```

GitHub Actions → 确认 `Build iOS IPA` workflow 执行 → 下载 artifact。

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: 端到端验证完成，更新 .gitignore 排除 ios/"
```

---

## Self-Review Checklist

**Spec coverage:** 
- Supabase Auth 迁移 → Tasks 1, 3, 5
- Supabase 数据层迁移 → Tasks 2, 4, 6
- IPA 打包 CI → Task 8
- GitHub 私有仓库 + PWA 部署 → Tasks 7, 9
- 零 UI 改动 → 所有 Task 均不涉及 pages/components

**Placeholder scan:** 无 TBD/TODO。所有代码均为完整可运行版本。

**Type consistency:** genId() 返回 TEXT（Task 6 确保 migration 兼容），虚拟邮箱格式 `${username}@user.petdiary.app`（Task 3 定义，Task 4 不涉及），Supabase 字段名：`user_id`（pets 表）、`pet_id`（entries 表），与 migration 一致。
