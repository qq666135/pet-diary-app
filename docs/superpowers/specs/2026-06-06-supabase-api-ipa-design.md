# 毛孩子成长记 — Supabase API 迁移 + IPA 打包设计

## 目标

1. 底层从 localStorage 迁移到 Supabase（云端认证+数据库+图片存储），UI 不变
2. IPA 打包（iOS 安装包），走 GitHub Actions macOS runner
3. GitHub 私有仓库，同时部署 PWA 到 GitHub Pages

## 一、Supabase Auth（useAuth.js 改造）

**原则：AuthPage、App.jsx 零改动，useAuth 接口签名不变**

| 现状 | 改造后 |
|------|--------|
| localStorage 存用户+密码哈希 | Supabase Auth email/password |
| signUp(username, password) | 自动生成虚拟邮箱 `用户名@user.petdiary.app` 注册 |
| signIn(username, password) | 用虚拟邮箱+密码登录 |
| signOut() | supabase.auth.signOut() |
| 无跨设备同步 | 登录后数据云端可用 |

外部完全感知不到变化，仍输入用户名密码。

## 二、数据层（usePetData.js 改造）

**原则：所有方法签名不变，底层切到 Supabase**

| 函数 | 底层替换 |
|------|----------|
| loadData() | `supabase.from('pets').select('*, entries(*)').eq('user_id', uid)` |
| addPet(pet) | `supabase.from('pets').insert(...)` |
| addEntry(petId, entry) | `supabase.from('entries').insert(...)` + 图片上传 Storage |
| updateEntry/deleteEntry | supabase update/delete |
| updatePet/deletePet | supabase update/delete |
| addAiPhoto(petId, dataUrl, styleId) | 图片先上传 Storage，再 insert entry |

**图片存储：** base64 → Supabase Storage `pet-photos/{user_id}/{pet_id}/{entry_id}.jpg`，数据库存 URL

**离线兜底：** usePetData 检测网络状态，离线时自动使用 localStorage 缓存 + 在线后同步

**已准备好的 Supabase 资源：**
- `supabase/migration.sql` — 完整的表结构（pets/entries/profiles/sync_meta）+ RLS策略 + Storage策略 + 触发器
- `src/supabase/client.js` — Supabase 客户端已初始化，替换 `.env` 密钥即用

**.env 配置：**
```
VITE_SUPABASE_URL=https://你的项目.supabase.co
VITE_SUPABASE_ANON_KEY=你的anon-key
```

## 三、IPA 打包（GitHub Actions）

Windows 上无法本地构建 IPA，走 CI/CD：

```
推送代码 → GitHub Actions (macOS runner) → 构建 IPA → 下载 artifact
```

- 使用免费 Apple ID（Personal Team）签名
- IPA 可装到该 Apple ID 绑定的设备
- 证书 7 天过期，重新打即可

**CI 触发方式：** 推送 tag（如 `ios-v1.0.0`）时触发构建

## 四、GitHub 私有仓库 + PWA 部署（最终方案：双仓库免费）

**私有仓库** `pet-diary-app` — 存放全部源码，GitHub 免费无限私有仓库  
**公开仓库** `pet-diary-pwa` — 只放 dist/ 构建产物，GitHub Pages 部署（100G/月带宽免费）

```
源码推送: git push origin main (私有仓库)
PWA 发布: 构建 → 复制 dist/ → 推送 pet-diary-pwa → Pages 自动部署
```

成本：$0。

## 五、不改的文件清单

以下文件完全不动：
- `src/App.jsx`、`src/App.css`、`src/index.css`
- `src/pages/*` — 6 个页面组件
- `src/components/*` — 4 个组件（BottomNav/TagSystem/PhotoUploader/ShareCardModal）
- `src/utils/helpers.js`、`aiApi.js`、`petVoice.js`、`pdfGenerator.js`、`shareGenerator.js`
- `src/context/ThemeContext.jsx`
- `src/hooks/` — 仅 useAuth.js、usePetData.js 改造，接口不变

## 六、改动文件清单

| 文件 | 改动内容 |
|------|----------|
| `.env` | 填入真实 Supabase URL + anon key |
| `src/hooks/useAuth.js` | localStorage → Supabase Auth，接口不变 |
| `src/hooks/usePetData.js` | localStorage → Supabase CRUD + Storage，接口不变 |
| `.github/workflows/build-ipa.yml` | 新建，iOS 构建流水线 |
| `capacitor.config.json` | 可能需要调整 iOS 配置 |
| `ios/` | `npx cap add ios` 生成 |

## 七、构建与部署命令

```
npm run build              # Web 构建到 dist/
npm run build:android      # Android APK 调试版
npm run build:android:release  # Android APK 正式版
# IPA 通过 GitHub Actions 构建，本地不构建
```

## 八、成本汇总

| 服务 | 免费额度 | 够用？ |
|------|---------|--------|
| GitHub 私有仓库 | 无限 | ✅ |
| GitHub Pages（公开部署仓库） | 100GB/月带宽 | ✅ 够几万人 |
| GitHub Actions（私有仓库） | 2000分钟/月 | ✅ |
| Supabase | 500MB 库 + 1GB Storage + 50K MAU | ✅ 初期够用 |
| Apple ID 开发者 | 免费 | ✅ (7天重签) |
| 阿里云百炼 AI API | 按量付费 | 已有 key |

**总计：$0**

## 九、数据库 Schema（已就绪）

`supabase/migration.sql` 中已有的表：
- `profiles` — 用户资料（关联 auth.users）
- `pets` — 宠物档案（关联 user_id）
- `entries` — 成长记录（关联 pet_id, 含照片URL/标签/风格）
- `sync_meta` — 同步元数据
- 全部配置 RLS 行级安全策略
- `handle_new_user()` 触发器自动创建 profile
