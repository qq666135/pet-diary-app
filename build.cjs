// Simple build script using electron-packager (no electron-builder)
// Avoids winCodeSign/rcedit/NSIS issues — no GitHub dependencies
const { execSync } = require('child_process')
const { packager } = require('@electron/packager')

async function main() {
  // Step 1: Build Vite app
  console.log('📦 Step 1/2: Building Vite app...')
  execSync('npx vite build', { stdio: 'inherit', cwd: __dirname })

  // Step 2: Package with electron-packager
  console.log('📦 Step 2/2: Packaging Electron app...')
  const appPaths = await packager({
    dir: '.',
    name: '毛孩子成长记',
    platform: 'win32',
    arch: 'x64',
    electronVersion: '42.3.1',
    out: 'release',
    overwrite: true,
    asar: false,
    ignore: [
      '/src',
      '/public',
      '/release',
      '/build.cjs',
      '/rcedit-stub.js',
      '/.git',
      '/.claude',
      '/node_modules/.cache',
    ],
    electronMirror: 'https://npmmirror.com/mirrors/electron/',
    quiet: false,
  })

  console.log('✅ Build complete!')
  console.log('App directory:', appPaths[0])
  console.log('Run:', appPaths[0] + '\\毛孩子成长记.exe')
}

main().catch(err => {
  console.error('Build failed:', err.message)
  process.exit(1)
})
