# Phase 1 设计文档：用户名登录 + 云同步

> 日期：2026-06-04 | 状态：待审核

## 一、概述

将"毛孩子成长记"从纯本地 App 升级为**有登录态的全栈 App**。

**范围：**
- 用户名 + 密码注册/登录（不需要邮箱、手机、第三方授权）
- 本地数据迁移引导（用户选择是否上传）
- 数据云端存储（Supabase PostgreSQL）
- 照片云存储（Supabase Storage）
- 多端同步（同一账号登录后数据一致）
- 不登录仍可使用（向下兼容，本地 localStorage 模式不变）

**不做的事：**
- ❌ 好友体系（Phase 2）
- ❌ 社区广场（Phase 3）
- ❌ 微信/手机登录（后续版本）
- ❌ 邮件验证 / 找回密码（V1 不做，用户名就是你记住的唯一凭证）

---

## 二、技术选型

| 层 | 方案 | 原因 |
|---|------|------|
| 数据库 | Supabase PostgreSQL | 免费额度友好，自带 Auth + Storage + Realtime |
| 认证 | Supabase Auth（自定义 provider） | 用 username 做 sign-in identifier，密码哈希由 Supabase 处理 |
| 文件存储 | Supabase Storage | 照片存 bucket，通过 RLS 控制访问权限 |
| 客户端 | @supabase/supabase-js | 浏览器端直接调 Supabase API，不需要中间服务器 |
| 密码安全 | bcrypt / Supabase 内置 | 客户端不存明文，传输走 HTTPS |

**Supabase 免费额度：**
- 数据库 500MB
- 存储 5GB + 5GB 带宽/月
- 50,000 月活用户
- 足够支撑到几千用户规模

---

## 三、数据模型

### 3.1 现有本地结构（保留不动）

本地存储仍用 `localStorage` / `Capacitor Preferences`，Key 为 `pet-diary-data`。不登录时全部走本地。

### 3.2 云端数据库表

```sql
-- 用户表（由 Supabase Auth 自动生成 auth.users，扩展字段用 profiles）
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,         -- 用户名（登录凭证）
  display_name TEXT,                     -- 显示昵称（默认=用户名，可修改）
  avatar_url TEXT,                       -- 头像 URL
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 宠物档案
CREATE TABLE pets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  breed TEXT,
  birthday TEXT,
  photo_url TEXT,                        -- 云端照片路径
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 成长记录
CREATE TABLE entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  type TEXT DEFAULT 'diary',             -- 'diary' | 'milestone' | 'ai-photo'
  date TEXT NOT NULL,
  content TEXT,
  tags TEXT[],
  photos TEXT[],                          -- 云端照片 URL 数组
  style_id TEXT,                          -- AI 写真风格 id
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 同步状态标记
CREATE TABLE sync_meta (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  last_sync_at TIMESTAMPTZ DEFAULT now(),
  sync_version INTEGER DEFAULT 1
);
```

### 3.3 RLS 策略

每条记录通过 `user_id` / `pet_id → user_id` 关联到所属用户：
```sql
-- profiles: 用户只能读写自己的
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users own profiles" ON profiles
  FOR ALL USING (auth.uid() = id);

-- pets: 用户只能操作自己的宠物
ALTER TABLE pets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users own pets" ON pets
  FOR ALL USING (auth.uid() = user_id);

-- entries: 通过 pet_id 追溯所有权
ALTER TABLE entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users own entries" ON entries
  FOR ALL USING (
    auth.uid() = (SELECT user_id FROM pets WHERE pets.id = entries.pet_id)
  );
```

### 3.4 Supabase Storage Bucket

```
bucket: pet-photos
  ├── {user_id}/
  │   ├── {pet_id}/
  │   │   ├── avatar.jpg
  │   │   └── entry_{entry_id}.jpg
  │   └── ...
  └── ...
```

RLS: 用户只能访问自己目录下的照片。

---

## 四、认证流程

### 4.1 注册

```
[输入用户名] → 查重（profiles.username）
  → 重名 → 提示"该用户名已被使用"
  → 不重名 → [输入密码（≥6位）]
    → Supabase Auth signUp(username + password)
    → 自动创建 profiles 记录
    → 保存 session 到本地 → 自动登录
```

### 4.2 登录

```
[输入用户名] → [输入密码]
  → Supabase Auth signIn(username + password)
  → 成功 → 保存 session → 进入首页
  → 失败 → 提示"用户名或密码错误"
```

### 4.3 Session 管理

- Supabase 自动管理 JWT token，存在 localStorage 中
- 每次打开 App，`supabase.auth.getSession()` 自动恢复登录态
- 登录态过期（JWT 默认 1 小时）→ Supabase 自动 refresh

### 4.4 用户名规则

- 支持中文、英文、数字、下划线
- 长度 2-20 个字符
- 唯一约束（数据库层 + 前端查重）

---

## 五、数据同步方案

### 5.1 同步时机

| 时机 | 动作 |
|------|------|
| 已登录 + App 启动 | 从云端拉取最新数据，与本地合并 |
| 已登录 + 用户操作（添加/修改/删除） | 同时写入本地 + 云端 |
| 已登录 + 切后台回来 | 静默拉取云端更新 |
| 不登录 | 只读写本地，与云端无关 |

### 5.2 同步策略

**Last-Write-Wins (LWW)** + 本地优先：

1. 每条记录（pet/entry）都有 `updated_at` 时间戳
2. 同步时：比较本地和云端同一条记录的 `updated_at`，保留较新的
3. 本地的 `updated_at` 在保存时记录
4. 云端自动设 `updated_at` (PostgreSQL trigger)

### 5.3 冲突处理

如果同一记录在两边都被修改了（极端情况）：
- 以时间戳较新的为准
- 被覆盖的版本保存到 `sync_conflicts` 表（人工可恢复）

### 5.4 首次登录 — 数据迁移弹窗

```
用户登录成功后 → 检测本地是否有数据
  → 无数据 → 直接进入首页（展示云端数据或空状态）
  → 有数据 → 弹出迁移确认框：

  ┌─────────────────────────────┐
  │  🐾 发现本地数据             │
  │                             │
  │  检测到你之前在本机记录了：    │
  │    🐱 2 只毛孩子            │
  │    📝 15 条成长记录          │
  │    🤖 3 张AI写真             │
  │                             │
  │  是否同步到云端？            │
  │  同步后可在其他设备上查看     │
  │                             │
  │  [ 暂不同步 ]  [ 同步上传 ]  │
  └─────────────────────────────┘

  → 选择"同步上传"：本地数据写入云端（含照片），完成后提示成功
  → 选择"暂不同步"：数据保留在本地，云端为空，后续新增都存云端
```

### 5.5 注销

- 清除本地 session
- 云端数据保留不删
- 重新登录后云数据恢复
- 如果本地有未上传数据，注销前提示

---

## 六、UI 变更

### 6.1 新增页面

| 页面 | 路由 | 内容 |
|------|------|------|
| WelcomePage | `tab=welcome` | Logo + 登录/注册入口，首次打开显示，已有 session 跳过 |
| LoginPage | `tab=auth&mode=login` | 用户名 + 密码登录 |
| RegisterPage | `tab=auth&mode=register` | 用户名 + 密码注册 |

### 6.2 修改页面

| 页面 | 修改 |
|------|------|
| ProfilePage（我的） | 顶部显示用户名 + 登录状态；增加"退出登录"按钮；数据管理增加"同步状态"显示 |
| App.jsx | 新增 auth 状态管理；启动时判断是否需要显示 WelcomePage |

### 6.3 流程

```
App 启动
  → 检查 Supabase session
    → 已登录：加载云数据 → 弹迁移框（如有本地数据）→ 进入首页
    → 未登录：检查本地是否有数据
        → 有数据：直接进首页（本地模式）
        → 无数据：显示 WelcomePage（引导注册）
```

---

## 七、架构变更

### 7.1 新增文件

```
src/
  supabase/
    client.js              — Supabase 客户端初始化（URL + anonKey 从 .env 读）
  hooks/
    useAuth.js             — 认证状态管理 hook
    useCloudSync.js        — 云同步逻辑 hook
  pages/
    WelcomePage.jsx         — 欢迎/引导页
    AuthPage.jsx            — 登录/注册页（通过 mode 参数区分）
  utils/
    syncEngine.js          — 同步引擎（拉取、推送、合并、冲突处理）
```

### 7.2 修改文件

| 文件 | 改动 |
|------|------|
| `.env` | 新增 `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` |
| `App.jsx` | 集成 auth 状态，判断 Welcome / Home |
| `hooks/usePetData.js` | 已登录时双写（本地 + 云端）；未登录时只写本地 |
| `utils/storage.js` | 新增云端 CRUD 函数（pets, entries） |
| `ProfilePage.jsx` | 用户信息、登录/退出 |
| `BottomNav.jsx` | 不登录时仍显示 4 个 Tab |

### 7.3 依赖新增

```json
{
  "@supabase/supabase-js": "^2.x"
}
```

---

## 八、安全注意事项

- **密码：** 由 Supabase Auth 处理哈希，客户端不接触明文
- **API Key：** Supabase anon key 可公开（RLS 控制实际权限），不暴露 service_role key
- **数据隔离：** RLS 确保用户只能访问自己的 pets/entries
- **XSS：** 用户名限制长度 + 前端渲染用 React 默认转义
- **传输：** 全部走 HTTPS

---

## 九、实施步骤

| 步骤 | 内容 | 预估 |
|------|------|------|
| 1 | 创建 Supabase 项目 + 建表 + 配置 RLS | 0.5h |
| 2 | 安装 supabase-js + 编写 client.js | 0.25h |
| 3 | 实现 useAuth hook + WelcomePage + AuthPage | 1h |
| 4 | 实现 syncEngine.js（拉取/推送/合并） | 1.5h |
| 5 | 改造 usePetData.js（双写 + 同步） | 1h |
| 6 | 改造 ProfilePage（用户信息 + 退出登录） | 0.5h |
| 7 | 改造 App.jsx（auth 状态流 + 迁移弹窗） | 0.5h |
| 8 | 照片云端上传/下载 | 1h |
| 9 | 联调测试 | 1h |
| **总计** | | **~7h** |

---

## 十、未解决的问题（后续版本）

- 忘记密码（V1 不做，用户自行记住用户名密码）
- 修改密码
- 注销账号 / 删除云端数据
- 微信一键登录
- 多设备同时在线冲突处理优化
