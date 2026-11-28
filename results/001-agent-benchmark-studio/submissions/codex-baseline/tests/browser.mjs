import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const file = process.env.BENCH_APP_FILE || fileURLToPath(new URL('../dist/index.html', import.meta.url))
const url = pathToFileURL(resolve(file)).href
const candidates = [
  process.env.BENCH_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
]
const executablePath = candidates.find((p) => p && existsSync(p))
assert.ok(existsSync(file), '请先运行 npm run build')
assert.ok(executablePath, '请将 BENCH_BROWSER 设为已安装的 Chromium 浏览器路径')
const screenshots = process.env.BENCH_EVIDENCE_DIR
if (screenshots) mkdirSync(screenshots, { recursive: true })
const browser = await chromium.launch({ executablePath, headless: true })
const failures = [],
  warnings = [],
  remoteRequests = []
let count = 0
console.log('Browser', browser.version(), '·', executablePath)
async function check(label, verify) {
  await verify()
  count++
  console.log('PASS', count, label)
}
function observe(ctx) {
  ctx.on('page', (p) => {
    p.setDefaultTimeout(6500)
    p.on('pageerror', (e) => failures.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') failures.push(m.text())
      if (m.type() === 'warning') warnings.push(m.text())
    })
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) remoteRequests.push(r.url())
    })
  })
  return ctx
}
async function isolated(options = {}) {
  return observe(
    await browser.newContext({
      viewport: { width: 1536, height: 1024 },
      deviceScaleFactor: 2,
      locale: 'zh-CN',
      offline: true,
      ...options,
    }),
  )
}
async function open(ctx) {
  const p = await ctx.newPage()
  await p.goto(url)
  await p.getByRole('heading', { name: '评测总览', exact: true }).waitFor()
  await p.locator('main[data-ready="true"]').waitFor()
  await p.evaluate(() => document.fonts.ready)
  return p
}
async function shot(p, filename, fullPage = false) {
  if (!screenshots) return
  await p.mouse.move(0, 0)
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: join(screenshots, filename + '.png'), fullPage, animations: 'disabled' })
}
async function pageNav(p, name) {
  await p.getByRole('link', { name, exact: true }).click()
  await p.getByRole('heading', { name, exact: true }).waitFor()
}
function button(p, name) {
  return p.getByRole('button', { name, exact: true })
}
const dialog = (p) => p.getByRole('dialog')
async function closeDialog(p) {
  await dialog(p).getByRole('button', { name: '关闭窗口' }).click()
}
async function select(p, name, value) {
  await p.getByRole('combobox', { name, exact: true }).selectOption(value)
}
async function metrics(p, expected) {
  await p.waitForFunction(
    (values) => {
      const rendered = Array.from(document.querySelectorAll('.metric-value'), (el) => el.textContent)
      return rendered.length === values.length && rendered.every((v, i) => v === values[i])
    },
    expected,
    { timeout: 6500 },
  )
  assert.deepEqual(await p.locator('.metric-value').allTextContents(), expected)
}
async function storedDocument(p, replacement) {
  return p.evaluate(
    ({ write, replacement }) =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('agent-benchmark-studio', 1)
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction('workspaces', write ? 'readwrite' : 'readonly')
          const store = tx.objectStore('workspaces')
          const op = write ? store.put(replacement, 'primary') : store.get('primary')
          tx.oncomplete = () => {
            db.close()
            resolve(op.result)
          }
          tx.onabort = () => {
            db.close()
            reject(tx.error)
          }
        }
      }),
    { write: replacement !== undefined, replacement },
  )
}
async function storage(p) {
  return (await storedDocument(p)).records
}
async function bounded(p) {
  const size = await p.evaluate(() => [innerWidth, document.documentElement.scrollWidth])
  assert.ok(size[1] <= size[0] + 1, '页面存在横向溢出 ' + JSON.stringify(size))
}
async function recordOpen(p, title) {
  await button(p, '查看详情 · ' + title).click()
  await dialog(p).getByRole('heading', { name: '评测详情' }).waitFor()
}
async function addForm(p, r) {
  await button(p, '添加记录').first().click()
  const d = dialog(p)
  await d.getByLabel('任务名称', { exact: true }).fill(r.title)
  await d.getByLabel('Agent 名称', { exact: true }).fill(r.agent)
  await d.getByLabel('模型', { exact: true }).fill(r.model)
  await d.getByLabel('任务类型', { exact: true }).selectOption(r.type)
  await d.getByLabel('评测日期', { exact: true }).fill(r.date)
  await d.getByLabel('耗时（分钟）', { exact: true }).fill(r.duration)
  await d.getByLabel('人工干预（次）', { exact: true }).fill(r.interventions)
  await d.getByLabel('验收状态', { exact: true }).selectOption(r.status)
  await d.getByLabel('质量评分（0–100）', { exact: true }).fill(r.score)
  await d.getByLabel('评测备注', { exact: true }).fill(r.notes)
}
async function submit(p) {
  await button(dialog(p), '保存记录').click()
  await dialog(p).getByRole('heading', { name: '评测详情' }).waitFor()
}
async function confirmDelete(p, touch = false) {
  const control = button(dialog(p), '确认删除')
  if (touch) await control.tap()
  else await control.click()
  await dialog(p).waitFor({ state: 'detached' })
}
const alpha = {
  title: '离线验收 · 游标分页',
  agent: 'Codex',
  model: 'Local A',
  type: '后端开发',
  date: '2026-11-27',
  duration: '20',
  interventions: '3',
  status: '通过',
  score: '70',
  notes: '第一次记录；刷新后核对。',
}
const beta = {
  ...alpha,
  title: '离线验收 · 请求队列',
  agent: 'Antigravity',
  model: 'Local B',
  date: '2026-11-26',
  duration: '80',
  interventions: '1',
  status: '未通过',
  score: '90',
}
try {
  const desktop = await isolated()
  const p = await open(desktop)
  await check('离线入口、页面标识、初始持久化及四项指标', async () => {
    assert.equal(await p.title(), '评测总览 · Agent Benchmark Studio')
    assert.equal(p.url(), url)
    assert.equal(await p.locator('vite-error-overlay').count(), 0)
    await metrics(p, ['24', '83.3%', '40.9分钟', '1.5次'])
    const rows = await storage(p)
    assert.equal(rows.length, 24)
    assert.equal(new Set(rows.map((r) => r.agent)).size, 3)
    assert.equal(new Set(rows.map((r) => r.type)).size, 5)
    assert.ok(rows.every((r) => r.source === 'sample'))
    assert.equal(await p.locator('.recent .tag.sample').count(), 5)
    await bounded(p)
    await shot(p, '桌面总览')
  })
  await check('周/月趋势、月均值、键盘提示及图例切换', async () => {
    assert.equal(await p.locator('.hit-area').count(), 8)
    await select(p, '趋势时间粒度', 'month')
    assert.equal(await p.locator('.hit-area').count(), 2)
    const nov = p.getByRole('button', { name: /^2026-11-01，Codex 91\.5/ })
    await nov.focus()
    assert.match(await p.locator('.chart-tooltip').innerText(), /91\.5/)
    await p.keyboard.press('Escape')
    assert.equal(await p.locator('.chart-tooltip').count(), 0)
    await button(p, 'Codex').click()
    assert.equal(await p.locator('g[data-series="Codex"]').count(), 0)
    await button(p, 'Codex').click()
    assert.equal(await p.locator('g[data-series="Codex"]').count(), 1)
    await select(p, '趋势时间粒度', 'week')
  })
  await check('全局来源筛选和零样本显示', async () => {
    await select(p, '数据来源筛选', 'measured')
    await metrics(p, ['0', '—', '—', '—'])
    assert.equal(await p.locator('.plot').count(), 0)
    await select(p, '数据来源筛选', 'all')
  })
  await check('多词检索、组合筛选、数值排序和无结果恢复', async () => {
    await button(p, '查看全部').click()
    await p.getByRole('heading', { name: '评测记录', exact: true }).waitFor()
    const search = p.getByRole('searchbox')
    await search.fill('响应式  命令')
    assert.equal(await p.locator('.row-title').count(), 1)
    await search.fill('GeMiNi pro')
    await select(p, '筛选 Agent', 'Antigravity')
    await select(p, '筛选任务类型', '前端开发')
    await select(p, '筛选验收状态', '通过')
    await select(p, '记录排序', 'score-desc')
    assert.deepEqual(await p.locator('tbody .score-cell').allTextContents(), ['92', '91', '89', '75'])
    await select(p, '记录排序', 'duration-asc')
    assert.deepEqual(await p.locator('tbody tr td:nth-child(4) span').allTextContents(), [
      '32',
      '35',
      '37',
      '39',
    ])
    await select(p, '筛选验收状态', '未通过')
    await p.getByText('没有匹配的评测记录').waitFor()
    await button(p, '清除筛选').click()
    assert.equal(await p.locator('.row-title').count(), 10)
    await shot(p, '评测记录')
  })
  await check('分页、任务详情、键盘关闭与焦点归还', async () => {
    await button(p, '下一页').click()
    await button(p, '下一页').click()
    assert.equal(await p.locator('.row-title').count(), 4)
    assert.ok(await button(p, '下一页').isDisabled())
    const item = p.locator('.row-title').first()
    const title = await item.textContent()
    await item.focus()
    await p.keyboard.press('Enter')
    await dialog(p).getByRole('heading', { name: title, exact: true }).waitFor()
    assert.match(await dialog(p).innerText(), /模拟数据/)
    await p.keyboard.press('Escape')
    assert.equal(await dialog(p).count(), 0)
    assert.ok(await item.evaluate((el) => el === document.activeElement))
  })
  await check('双 Agent 选择、互换、分类型对照和图表指标切换', async () => {
    await pageNav(p, 'Agent 对比')
    assert.deepEqual(await p.locator('[data-compare=avgScore] td').allTextContents(), [
      '87.9 分',
      '83.4 分',
      '+4.5 分',
    ])
    await select(p, '对比 Agent B', 'Claude Code')
    assert.deepEqual(await p.locator('[data-compare=avgScore] td').allTextContents(), [
      '87.9 分',
      '82.6 分',
      '+5.3 分',
    ])
    await shot(p, 'Agent对比', true)
    await button(p, '交换对比顺序').click()
    assert.equal(await p.locator('#pick-0').inputValue(), 'Claude Code')
    assert.deepEqual(await p.locator('[data-compare=avgScore] td').allTextContents(), [
      '82.6 分',
      '87.9 分',
      '-5.3 分',
    ])
    await select(p, '对比任务类型', '前端开发')
    assert.deepEqual(await p.locator('[data-compare=avgScore] td').allTextContents(), [
      '84 分',
      '78 分',
      '+6 分',
    ])
    await select(p, '分类型对比指标', 'avgMinutes')
    assert.deepEqual(await p.locator('.paired-bar strong').allTextContents(), ['46 分钟', '49 分钟'])
    assert.deepEqual(await p.locator('.paired-bar small').allTextContents(), ['1 条', '1 条'])
    const proportions = await p.locator('.bar-bed').evaluateAll((beds) =>
      beds.map((bed) => bed.firstElementChild.getBoundingClientRect().width / bed.getBoundingClientRect().width),
    )
    assert.ok(Math.abs(proportions[0] - 46 / 49) < 0.002)
    assert.ok(Math.abs(proportions[1] - 1) < 0.002)
    await select(p, '对比 Agent A', 'Codex')
    assert.equal(await p.locator('#pick-1').inputValue(), 'Claude Code')
    await pageNav(p, '评测总览')
  })
  await check('新增两条实测记录、数值校验、保存详情和总览重算', async () => {
    await addForm(p, alpha)
    const score = dialog(p).getByLabel('质量评分（0–100）', { exact: true })
    await score.fill('101')
    await button(dialog(p), '保存记录').click()
    assert.ok(await score.evaluate((e) => e.validity.rangeOverflow))
    assert.equal((await storage(p)).length, 24)
    await score.fill(alpha.score)
    await submit(p)
    assert.match(await dialog(p).innerText(), /实测数据/)
    await closeDialog(p)
    await addForm(p, beta)
    await submit(p)
    await closeDialog(p)
    await select(p, '数据来源筛选', 'measured')
    await metrics(p, ['2', '50%', '50分钟', '2次'])
    assert.equal(await p.locator('.hit-area').count(), 1)
    assert.ok(await p.getByRole('button', { name: /Codex 70，Antigravity 90/ }).isVisible())
    await pageNav(p, 'Agent 对比')
    assert.deepEqual(await p.locator('[data-compare=avgMinutes] td').allTextContents(), [
      '20 分钟',
      '80 分钟',
      '-60 分钟',
    ])
    await pageNav(p, '评测总览')
  })
  await check('编辑到零分后更新均值、刷新和重开页面保留修改', async () => {
    const dot = p.locator('g[data-series="Antigravity"] circle').first()
    const before = Number(await dot.getAttribute('cy'))
    await recordOpen(p, alpha.title)
    await button(dialog(p), '编辑记录').click()
    await dialog(p).getByLabel('耗时（分钟）', { exact: true }).fill('40')
    await dialog(p).getByLabel('人工干预（次）', { exact: true }).fill('2')
    await dialog(p).getByLabel('质量评分（0–100）', { exact: true }).fill('0')
    await dialog(p).getByLabel('验收状态', { exact: true }).selectOption('未通过')
    await submit(p)
    await closeDialog(p)
    await metrics(p, ['2', '0%', '60分钟', '1.5次'])
    assert.ok(await p.getByRole('button', { name: /Codex 0，Antigravity 90/ }).isVisible())
    assert.ok(Number(await dot.getAttribute('cy')) < before, '纵轴范围随新增的零分扩展，90 分点应向上移动')
    await p.reload()
    await select(p, '数据来源筛选', 'measured')
    await metrics(p, ['2', '0%', '60分钟', '1.5次'])
    const reopened = await open(desktop)
    await select(reopened, '数据来源筛选', 'measured')
    await recordOpen(reopened, alpha.title)
    assert.match(await dialog(reopened).innerText(), /40\s*分钟/)
    assert.match(await dialog(reopened).innerText(), /第一次记录/)
    await reopened.close()
  })
  await check('取消删除、确认删除、刷新后保留删除结果', async () => {
    await recordOpen(p, beta.title)
    await button(dialog(p), '删除记录').click()
    await button(dialog(p), '取消').click()
    assert.match(await dialog(p).innerText(), /评测详情/)
    assert.equal((await storage(p)).length, 26)
    await button(dialog(p), '删除记录').click()
    await confirmDelete(p)
    await metrics(p, ['1', '0%', '40分钟', '2次'])
    await p.reload()
    assert.equal(
      (await storage(p)).some((r) => r.title === beta.title),
      false,
    )
    assert.equal((await storage(p)).length, 25)
  })
  await desktop.close()
  await check('手机三页布局、底部导航、窄屏表单及触屏增删', async () => {
    const ctx = await isolated({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    })
    const mobile = await open(ctx)
    await bounded(mobile)
    assert.ok(await mobile.locator('.mobile-nav').isVisible())
    await shot(mobile, '手机总览')
    await pageNav(mobile, '评测记录')
    await bounded(mobile)
    await shot(mobile, '手机记录')
    await pageNav(mobile, 'Agent 对比')
    await select(mobile, '对比 Agent B', 'Claude Code')
    await bounded(mobile)
    await shot(mobile, '手机对比')
    const custom = {
      ...alpha,
      title: '窄屏测试 · 架构读写分离',
      agent: 'Local Runner',
      type: '架构设计',
      score: '',
      status: '待验收',
    }
    await addForm(mobile, custom)
    await bounded(mobile)
    const bounds = await dialog(mobile).boundingBox()
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 391 && bounds.height <= 844)
    await submit(mobile)
    assert.match(await dialog(mobile).innerText(), /Local Runner/)
    await closeDialog(mobile)
    await select(mobile, '对比 Agent A', custom.agent)
    await select(mobile, '数据来源筛选', 'measured')
    assert.deepEqual(await mobile.locator('[data-compare=avgScore] td').allTextContents(), ['—', '—', '—'])
    assert.deepEqual(await mobile.locator('[data-compare=rate] td').allTextContents(), ['—', '—', '—'])
    await pageNav(mobile, '评测总览')
    await metrics(mobile, ['1', '—', '20分钟', '3次'])
    await recordOpen(mobile, custom.title)
    await button(dialog(mobile), '编辑记录').tap()
    await dialog(mobile).getByLabel('评测备注', { exact: true }).fill('手机编辑成功')
    await submit(mobile)
    assert.match(await dialog(mobile).innerText(), /手机编辑成功/)
    await button(dialog(mobile), '删除记录').tap()
    await confirmDelete(mobile, true)
    await metrics(mobile, ['0', '—', '—', '—'])
    await ctx.close()
  })
  await check('320、768、1024、1280 像素宽下三个页面均无全页横向溢出', async () => {
    const ctx = await isolated()
    const page = await open(ctx)
    for (const [width, height] of [
      [320, 640],
      [768, 1024],
      [1024, 768],
      [1280, 800],
    ]) {
      await page.setViewportSize({ width, height })
      for (const name of ['评测总览', '评测记录', 'Agent 对比']) {
        await pageNav(page, name)
        await bounded(page)
      }
    }
    await ctx.close()
  })
  await check('仅剩一位 Agent、删除最后一条及空库刷新', async () => {
    const ctx = await isolated()
    const page = await open(ctx)
    const [last] = await storage(page)
    await storedDocument(page, { version: 1, records: [last] })
    await page.reload()
    await pageNav(page, 'Agent 对比')
    await page.getByText('对比需要两个不同的 Agent').waitFor()
    await pageNav(page, '评测总览')
    await recordOpen(page, last.title)
    await button(dialog(page), '删除记录').click()
    await confirmDelete(page)
    await page.reload()
    await metrics(page, ['0', '—', '—', '—'])
    assert.deepEqual(await storage(page), [])
    await ctx.close()
  })
  await check('双标签并发新增不会丢行，过期编辑会显示冲突', async () => {
    const ctx = await isolated()
    const a = await open(ctx),
      b = await open(ctx)
    await Promise.all([addForm(a, alpha), addForm(b, beta)])
    await Promise.all([submit(a), submit(b)])
    assert.equal((await storage(a)).length, 26)
    await Promise.all([closeDialog(a), closeDialog(b)])
    await Promise.all([recordOpen(a, alpha.title), recordOpen(b, alpha.title)])
    await Promise.all([button(dialog(a), '编辑记录').click(), button(dialog(b), '编辑记录').click()])
    await dialog(a).getByLabel('评测备注', { exact: true }).fill('来自第一个标签的更新')
    await submit(a)
    await dialog(b).getByLabel('评测备注', { exact: true }).fill('尝试覆盖旧版本')
    await button(dialog(b), '保存记录').click()
    await dialog(b).getByRole('alert').waitFor()
    assert.match(await dialog(b).getByRole('alert').innerText(), /其他页面变更/)
    assert.equal((await storage(b)).find((r) => r.title === alpha.title).notes, '来自第一个标签的更新')
    await closeDialog(a)
    await closeDialog(b)
    await closeDialog(b)
    for (let run = 1; run <= 3; run++) {
      await Promise.all([
        addForm(a, { ...alpha, title: alpha.title + run }),
        addForm(b, { ...beta, title: beta.title + run }),
      ])
      await Promise.all([submit(a), submit(b)])
      assert.equal((await storage(a)).length, 26 + 2 * run)
      await Promise.all([closeDialog(a), closeDialog(b)])
    }
    await ctx.close()
  })
  await check('写入失败保留表单、重试成功、损坏数据得到保护', async () => {
    const ctx = await isolated()
    const page = await open(ctx)
    await page.evaluate(() => {
      window.savedPut = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function () {
        throw new DOMException('测试写入失败', 'QuotaExceededError')
      }
    })
    await addForm(page, alpha)
    await button(dialog(page), '保存记录').click()
    await dialog(page).getByRole('alert').waitFor()
    assert.match(await dialog(page).getByRole('alert').innerText(), /存储/)
    assert.equal(await dialog(page).getByLabel('任务名称', { exact: true }).inputValue(), alpha.title)
    assert.equal((await storage(page)).length, 24)
    await page.evaluate(() => {
      IDBObjectStore.prototype.put = window.savedPut
      delete window.savedPut
    })
    await submit(page)
    assert.equal((await storage(page)).length, 25)
    await storedDocument(page, '{broken')
    await page.reload()
    await page.getByRole('alert').waitFor()
    assert.match(await page.getByRole('alert').innerText(), /原有内容已保留/)
    assert.equal(await storedDocument(page), '{broken')
    await ctx.close()
  })
  await check('关闭整个浏览器后，用同一独立配置重新打开仍能读取已保存的记录', async () => {
    const base = await realpath(process.env.BENCH_QA_TMP || tmpdir())
    const folder = await mkdtemp(join(base, 'benchmark-studio-test-'))
    const options = { executablePath, headless: true, offline: true, locale: 'zh-CN' }
    let persistent
    try {
      persistent = observe(await chromium.launchPersistentContext(folder, options))
      const first = await open(persistent)
      await addForm(first, alpha)
      await submit(first)
      await persistent.close()
      persistent = observe(await chromium.launchPersistentContext(folder, options))
      const next = await open(persistent)
      await select(next, '数据来源筛选', 'measured')
      await metrics(next, ['1', '100%', '20分钟', '3次'])
      await recordOpen(next, alpha.title)
      assert.match(await dialog(next).innerText(), /第一次记录/)
    } finally {
      await persistent?.close()
      const created = await realpath(folder)
      if (dirname(created) === base && basename(created).startsWith('benchmark-studio-test-'))
        await rm(created, { recursive: true, force: true, maxRetries: 3 })
    }
  })
  await check('离线全流程无外部网络请求、页面异常及控制台错误或警告', async () => {
    assert.deepEqual(remoteRequests, [])
    assert.deepEqual(failures, [])
    assert.deepEqual(warnings, [])
  })
  console.log('Verified', count, 'browser scenarios.')
} finally {
  await browser.close()
}
