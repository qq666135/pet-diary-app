const { app, BrowserWindow } = require('electron')
const path = require('path')
const http = require('http')
const fs = require('fs')
const os = require('os')

// ── GPU Cache Fix: redirect to system temp & disable shader cache ──
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache')
app.commandLine.appendSwitch('disk-cache-dir', path.join(os.tmpdir(), 'petdiary-cache'))
app.commandLine.appendSwitch('disk-cache-size', '5242880') // 5MB

// Ensure writable cache directory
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

// ── HTTP server on dynamic port (0 = OS assigns free port, no conflict ever) ──
function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = req.url.split('?')[0]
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

    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port
      resolve({ server, port })
    })

    server.on('error', reject)
  })
}

// ── Create window after server is guaranteed ready ──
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
    },
    autoHideMenuBar: true,
    show: false,
  })

  const url = `http://127.0.0.1:${port}/index.html`
  win.loadURL(url)

  win.once('ready-to-show', () => {
    win.show()
  })

  // If page fails to load, show window anyway so user sees something
  win.webContents.on('did-fail-load', () => {
    win.show()
  })

  // Cleanup on close
  win.on('closed', () => {
    server.close()
  })
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  app.quit()
})
