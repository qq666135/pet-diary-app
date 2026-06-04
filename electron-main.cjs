const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const http = require('http')
const fs = require('fs')
const os = require('os')

// ── Data storage paths (Documents/毛孩子成长记/) ──
const DATA_DIR = path.join(os.homedir(), 'Documents', '毛孩子成长记')
const DATA_FILE = path.join(DATA_DIR, 'data.json')
const BACKUP_DIR = path.join(DATA_DIR, 'backups')
const PHOTOS_DIR = path.join(DATA_DIR, 'photos')
const MAX_BACKUPS = 10

// ── Read API key from .env file (NOT bundled into Vite JS) ──
let _apiKey = ''
try {
  const envPath = path.join(__dirname, '.env')
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf-8')
    const match = envContent.match(/AI_API_KEY=(.+)/)
    if (match) _apiKey = match[1].trim()
  }
} catch (e) { /* .env not found, user can set key in app */ }

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.mkdirSync(BACKUP_DIR, { recursive: true })
  fs.mkdirSync(PHOTOS_DIR, { recursive: true })
}

// 原子写入：先写临时文件，验证后再重命名，断电/崩溃不会损坏数据
function atomicWrite(filePath, data) {
  const tmp = filePath + '.tmp'
  fs.writeFileSync(tmp, data, 'utf-8')
  const written = fs.readFileSync(tmp, 'utf-8')
  if (written !== data) throw new Error('写入验证失败，数据不匹配')
  fs.renameSync(tmp, filePath)
}

// ── IPC: 保存数据 ──
ipcMain.handle('save-data', (_event, data) => {
  try {
    ensureDirs()
    const json = JSON.stringify(data, null, 2)

    // 旧数据先备份
    if (fs.existsSync(DATA_FILE)) {
      const ts = new Date().toISOString().replace(/[:.]/g, '-')
      fs.copyFileSync(DATA_FILE, path.join(BACKUP_DIR, `data-${ts}.json`))

      // 只保留最近10个备份
      const backups = fs.readdirSync(BACKUP_DIR)
        .filter(f => f.startsWith('data-') && f.endsWith('.json'))
        .sort()
      while (backups.length > MAX_BACKUPS) {
        fs.unlinkSync(path.join(BACKUP_DIR, backups.shift()))
      }
    }

    atomicWrite(DATA_FILE, json)
    return { success: true }
  } catch (e) {
    console.error('保存数据失败:', e.message)
    return { success: false, error: e.message }
  }
})

// ── IPC: 加载数据 ──
ipcMain.handle('load-data', () => {
  try {
    ensureDirs()
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'))
    }
  } catch (e) {
    console.error('主数据文件损坏，尝试从备份恢复...')
    // 数据损坏 → 自动从最近备份恢复
    try {
      const backups = fs.readdirSync(BACKUP_DIR)
        .filter(f => f.startsWith('data-') && f.endsWith('.json'))
        .sort().reverse()
      for (const backup of backups) {
        try {
          const recovered = JSON.parse(fs.readFileSync(path.join(BACKUP_DIR, backup), 'utf-8'))
          console.log('已从备份恢复:', backup)
          // 恢复后立即写回主文件
          atomicWrite(DATA_FILE, JSON.stringify(recovered, null, 2))
          return recovered
        } catch (e2) {
          console.error('备份也损坏:', backup)
        }
      }
    } catch (e3) {
      console.error('所有备份读取失败:', e3.message)
    }
  }
  return null
})

// ── IPC: 导出备份到桌面 ──
ipcMain.handle('export-backup', () => {
  try {
    ensureDirs()
    if (!fs.existsSync(DATA_FILE)) return { success: false, error: '没有数据可导出' }

    const desktop = path.join(os.homedir(), 'Desktop')
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const exportFile = path.join(desktop, `毛孩子成长记-备份-${ts}.json`)
    fs.copyFileSync(DATA_FILE, exportFile)
    return { success: true, path: exportFile }
  } catch (e) {
    return { success: false, error: e.message }
  }
})

// ── IPC: 获取数据存储路径 ──
ipcMain.handle('get-data-path', () => DATA_FILE)

// ── IPC: 获取 API Key（安全：从 .env 文件读取，不打包进 JS）──
ipcMain.handle('get-api-key', () => _apiKey)

// ── IPC: 保存照片文件 → 返回相对路径 ──
ipcMain.handle('save-photo', (_event, { petId, dataUrl, filename }) => {
  try {
    ensureDirs()
    const petDir = path.join(PHOTOS_DIR, petId || 'shared')
    fs.mkdirSync(petDir, { recursive: true })
    // 从 data URL 提取 base64 数据
    const matches = dataUrl.match(/^data:image\/(\w+);base64,(.+)$/)
    if (!matches) throw new Error('无效的图片数据')
    const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1]
    const name = filename || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.${ext}`
    const filePath = path.join(petDir, name)
    fs.writeFileSync(filePath, Buffer.from(matches[2], 'base64'))
    // 返回相对路径（用于 HTTP 访问）
    return { success: true, path: `photos/${petId || 'shared'}/${name}` }
  } catch (e) {
    return { success: false, error: e.message }
  }
})

// ── IPC: 删除照片文件 ──
ipcMain.handle('delete-photo', (_event, relPath) => {
  try {
    const filePath = path.join(PHOTOS_DIR, '..', relPath)
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
    return { success: true }
  } catch (e) {
    return { success: false, error: e.message }
  }
})

// ── IPC: 读取照片为 data URL（兼容旧数据）──
ipcMain.handle('read-photo', (_event, relPath) => {
  try {
    const filePath = path.join(PHOTOS_DIR, '..', relPath)
    if (!fs.existsSync(filePath)) return null
    const buf = fs.readFileSync(filePath)
    const ext = path.extname(filePath).slice(1)
    const mime = ext === 'jpg' ? 'jpeg' : ext
    return `data:image/${mime};base64,${buf.toString('base64')}`
  } catch (e) {
    return null
  }
})

// ── GPU Cache Fix ──
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache')
app.commandLine.appendSwitch('disk-cache-dir', path.join(os.tmpdir(), 'petdiary-cache'))
app.commandLine.appendSwitch('disk-cache-size', '5242880')

const cacheDir = path.join(os.tmpdir(), 'petdiary-cache')
try { fs.mkdirSync(cacheDir, { recursive: true }) } catch (e) {}

const DIST = path.join(__dirname, 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
}

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = req.url.split('?')[0]

      // ── 照片文件路由：/photos/... → Documents/毛孩子成长记/photos/... ──
      if (urlPath.startsWith('/photos/')) {
        const safePath = path.normalize(urlPath).replace(/^[/\\]/, '')
        const filePath = path.join(DATA_DIR, safePath)
        // 安全检查：确保不逃逸出 DATA_DIR
        if (!filePath.startsWith(DATA_DIR)) {
          res.writeHead(403)
          return res.end('Forbidden')
        }
        try {
          const ext = path.extname(filePath).toLowerCase()
          const content = fs.readFileSync(filePath)
          res.writeHead(200, { 'Content-Type': MIME[ext] || 'image/jpeg', 'Cache-Control': 'max-age=31536000' })
          return res.end(content)
        } catch (e) {
          res.writeHead(404)
          return res.end('Not found')
        }
      }

      let filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath)
      const ext = path.extname(filePath)

      if (!fs.existsSync(filePath)) {
        filePath = path.join(DIST, 'index.html')
      }

      try {
        const content = fs.readFileSync(filePath)
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
        res.end(content)
      } catch (e) {
        res.writeHead(404)
        res.end('Not found')
      }
    })

    // 固定端口 → localStorage 跨重启保持一致（数据迁移依赖此行为）
    const PREFERRED_PORT = 25189
    server.listen(PREFERRED_PORT, '127.0.0.1', () => {
      resolve({ server, port: PREFERRED_PORT })
    })

    server.on('error', (e) => {
      if (e.code === 'EADDRINUSE') {
        // 首选端口被占用 → 降级到随机端口
        console.warn(`端口 ${PREFERRED_PORT} 被占用，使用随机端口`)
        server.listen(0, '127.0.0.1', () => {
          resolve({ server, port: server.address().port })
        })
      } else {
        reject(e)
      }
    })
  })
}

async function createWindow() {
  const { server, port } = await startServer()

  const win = new BrowserWindow({
    width: 420,
    height: 820,
    minWidth: 360,
    minHeight: 600,
    title: '🐾 毛孩子成长记',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
    autoHideMenuBar: true,
    show: false,
  })

  const url = `http://127.0.0.1:${port}/index.html`
  win.loadURL(url)

  win.once('ready-to-show', () => {
    win.show()
  })

  win.webContents.on('did-fail-load', () => {
    win.show()
  })

  win.on('closed', () => {
    server.close()
  })
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  app.quit()
})
