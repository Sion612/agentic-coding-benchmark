import http from 'node:http'
import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'

const host = '127.0.0.1'
const port = Number(process.env.FOLIO_PORT || 4317)
const openBrowser = process.argv.includes('--open')
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('FOLIO_PORT 必须是有效端口。')
const url = 'http://' + host + ':' + port + '/'
const root = await realpath(fileURLToPath(new URL('./dist', import.meta.url))).catch(() => {
  console.error('找不到 dist。请使用完整的发布包，或先运行 npm ci 和 npm run build。')
  process.exit(1)
})
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
}
function open() {
  const executable =
    process.platform === 'win32' ? 'rundll32.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open'
  const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', url] : [url]
  const child = spawn(executable, args, { detached: true, stdio: 'ignore', windowsHide: true })
  child.on('error', () => console.log('请在浏览器打开 ' + url))
  child.unref()
}
const server = http.createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('Referrer-Policy', 'no-referrer')
  response.setHeader('X-Folio-App', 'folio-local-v1')
  if (request.headers.host !== host + ':' + port) {
    response.writeHead(403).end()
    return
  }
  if (request.method !== 'HEAD' && request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  try {
    const pathname = decodeURIComponent(new URL(request.url, url).pathname)
    const target = await realpath(path.join(root, pathname === '/' ? 'index.html' : pathname))
    const relative = path.relative(root, target)
    if (relative.startsWith('..') || path.isAbsolute(relative) || !(await stat(target)).isFile()) {
      response.writeHead(404).end()
      return
    }
    response.setHeader('Cache-Control', 'no-cache')
    response.setHeader('Content-Type', mime[path.extname(target)] || 'application/octet-stream')
    if (request.method === 'HEAD') {
      response.end()
      return
    }
    createReadStream(target)
      .on('error', () => response.destroy())
      .pipe(response)
  } catch {
    response.writeHead(404).end()
  }
})
server.on('error', async (err) => {
  if (err.code === 'EADDRINUSE') {
    try {
      const running = await fetch(url, {
        method: 'HEAD',
        signal: AbortSignal.timeout(2000),
        redirect: 'error',
      })
      if (running.headers.get('x-folio-app') === 'folio-local-v1') {
        console.log('Folio 已在运行：' + url)
        if (openBrowser) open()
        return
      }
    } catch {
      /* The occupied port belongs to a different or unavailable service. */
    }
    console.error('端口 ' + port + ' 已被占用。请释放该端口，或通过 FOLIO_PORT 指定其他端口。')
  } else console.error(err.message)
  process.exitCode = 1
})
server.listen(port, host, () => {
  console.log('Folio · 个人投资组合\n' + url + '\n按 Ctrl+C 关闭服务。')
  if (openBrowser) open()
})
