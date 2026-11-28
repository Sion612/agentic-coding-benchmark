import { spawn } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import { createServer, request as httpRequest } from 'node:http'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const host = '127.0.0.1'
const signature = 'folio-local-v1'
const mediaTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.webmanifest': 'application/manifest+json',
}

function options(args) {
  const config = { port: 4173, open: false, help: false }
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--help' || arg === '-h') config.help = true
    else if (arg === '--open') config.open = true
    else if (arg === '--port' || arg.startsWith('--port=')) {
      const raw = arg === '--port' ? args[++i] : arg.slice('--port='.length)
      if (!/^\d+$/.test(raw ?? '') || Number(raw) < 1 || Number(raw) > 65535) {
        throw new Error('端口必须为 1 至 65535 之间的整数。')
      }
      config.port = Number(raw)
    } else throw new Error('无法识别参数 ' + arg + '。运行 node start.mjs --help 查看用法。')
  }
  return config
}

function openBrowser(url) {
  const [command, args] =
    process.platform === 'win32'
      ? ['rundll32.exe', ['url.dll,FileProtocolHandler', url]]
      : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]]
  const browser = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: true })
  browser.on('error', () => console.error('请在浏览器中打开 ' + url))
  browser.unref()
}

function isRunningFolio(port) {
  return new Promise((done) => {
    const probe = httpRequest({ host, port, method: 'HEAD', path: '/', agent: false }, (result) => {
      result.resume()
      done(result.statusCode === 200 && result.headers['x-folio-server'] === signature)
    })
    probe.setTimeout(1500, () => {
      probe.destroy()
      done(false)
    })
    probe.on('error', () => done(false))
    probe.end()
  })
}

function message(req, res, status, body) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(req.method === 'HEAD' ? undefined : body)
}

async function serve(root, originHosts, req, res) {
  if (!originHosts.has(req.headers.host?.toLowerCase())) return message(req, res, 403, '仅限本机访问。')
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD')
    return message(req, res, 405, '只接受 GET 和 HEAD。')
  }
  let path
  try {
    path = decodeURIComponent((req.url ?? '/').split('?', 1)[0])
  } catch {
    return message(req, res, 400, '请求路径格式有误。')
  }
  const parts = path.split('/').filter(Boolean)
  if (
    !path.startsWith('/') ||
    path.startsWith('//') ||
    /[\\:\x00-\x1f\x7f]/.test(path) ||
    parts.some((part) => part.startsWith('.') || /[. ]$/.test(part))
  ) {
    return message(req, res, 403, '无法访问该路径。')
  }
  const requested = resolve(root, ...parts)
  let file
  try {
    file = await realpath(parts.length ? requested : resolve(root, 'index.html'))
  } catch (error) {
    const htmlRoute =
      error.code === 'ENOENT' &&
      parts[0] !== 'assets' &&
      !extname(path) &&
      req.headers.accept?.includes('text/html')
    if (!htmlRoute) return message(req, res, 404, '文件不存在。')
    file = await realpath(resolve(root, 'index.html'))
  }
  const inside = relative(root, file)
  if (isAbsolute(inside) || inside === '..' || inside.startsWith('..' + sep)) {
    return message(req, res, 403, '无法访问该路径。')
  }
  const info = await stat(file)
  if (!info.isFile()) return message(req, res, 404, '文件不存在。')
  res.writeHead(200, {
    'Content-Type': mediaTypes[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': info.size,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Folio-Server': signature,
    'Referrer-Policy': 'no-referrer',
  })
  if (req.method === 'HEAD') return res.end()
  const stream = createReadStream(file)
  res.on('close', () => stream.destroy())
  stream.on('error', () => res.destroy())
  stream.pipe(res)
}

async function main() {
  const config = options(process.argv.slice(2))
  if (config.help) {
    console.log('node start.mjs [--open] [--port 4173]\n--open  打开默认浏览器\n--port  指定本机端口')
    return
  }
  let root
  try {
    root = await realpath(fileURLToPath(new URL('./dist/', import.meta.url)))
    if (!(await stat(resolve(root, 'index.html'))).isFile()) throw new Error()
  } catch {
    throw new Error(
      '缺少预构建网页 dist/index.html。请使用完整发行包，或在本目录执行 npm ci 和 npm run build。',
    )
  }
  const authority = host + ':' + config.port
  const url = 'http://' + authority + '/'
  const originHosts = new Set([authority, 'localhost:' + config.port])
  if (config.port === 80) {
    originHosts.add(host)
    originHosts.add('localhost')
  }
  const server = createServer((req, res) => {
    serve(root, originHosts, req, res).catch(() => {
      if (res.headersSent) res.destroy()
      else message(req, res, 500, '读取本机网页时出现错误。')
    })
  })
  server.on('error', async (error) => {
    if (error.code === 'EADDRINUSE' && (await isRunningFolio(config.port))) {
      console.log('Folio 已在 ' + url + ' 运行。')
      if (config.open) openBrowser(url)
      return
    }
    console.error(
      error.code === 'EADDRINUSE'
        ? '端口 ' +
            config.port +
            ' 已被其他程序使用。关闭占用进程，或用 --port 明确指定其他端口。浏览器按地址与端口区分存档。'
        : 'Folio 启动失败。' + error.message,
    )
    process.exitCode = 1
  })
  server.listen(config.port, host, () => {
    console.log('Folio 正在 ' + url + ' 运行。按 Ctrl+C 停止。')
    if (config.open) openBrowser(url)
  })
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
