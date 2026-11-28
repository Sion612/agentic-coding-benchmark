import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const host = '127.0.0.1'
const port = 4387
const page = new URL('../dist/index.html', import.meta.url)

async function start() {
  const html = await readFile(page)
  const server = createServer((request, response) => {
    if (!['GET', 'HEAD'].includes(request.method) || !['/', '/index.html'].includes(request.url?.split('?')[0])) {
      response.writeHead(404)
      return response.end()
    }
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Content-Length': html.byteLength })
    response.end(request.method === 'HEAD' ? undefined : html)
  })
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? '本地端口 4387 正在使用，请先检查已启动的工作台。' : error.message)
    process.exitCode = 1
  })
  server.listen(port, host, () => console.log('Agent Benchmark Studio  http://' + host + ':' + port + '/  (Ctrl+C 停止)'))
}

start().catch(error => {
  console.error(error.code === 'ENOENT' ? '缺少 dist/index.html，请先运行 npm run build。' : error.message)
  process.exitCode = 1
})
