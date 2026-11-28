import { cashDeltaCents, checkBook, tradeCents } from './ledger.ts'
import { isTrade, today, typeNames } from './model.ts'
import type { Book, Entry } from './model.ts'

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name.replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-')
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}
export function backup(book: Book) {
  download(
    'Folio-' + book.name + '-' + today() + '.json',
    JSON.stringify(
      { format: 'folio.portfolio', version: 1, exportedAt: new Date().toISOString(), book },
      null,
      2,
    ),
    'application/json',
  )
}
export async function importBook(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error('请选择小于 20 MB 的 Folio JSON 备份。')
  let data
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('文件不是有效的 JSON。')
  }
  if (data?.format !== 'folio.portfolio' || data.version !== 1) throw new Error('仅支持 Folio v1 组合备份。')
  return checkBook(data.book)
}
function cell(value: string | number) {
  if (typeof value === 'number') return String(value)
  // Protect user-controlled text when the CSV is opened in a spreadsheet.
  const safe = /^\s*[=+\-@]/.test(value) || /^[\t\r\n]/.test(value) ? "'" + value : value
  return '"' + safe.replace(/"/g, '""') + '"'
}
export function makeCsv(entries: Entry[]) {
  const rows: (string | number)[][] = [
    [
      '日期',
      '类型',
      '资产代码',
      '数量',
      '成交价 (USD)',
      '成交金额 (USD)',
      '费用 (USD)',
      '现金变动 (USD)',
      '备注',
    ],
  ]
  for (const t of entries) {
    const trade = isTrade(t.type)
    rows.push([
      t.date,
      typeNames[t.type],
      t.symbol,
      trade ? t.units : '',
      trade ? t.price : '',
      trade ? tradeCents(t.units, t.price) / 100 : t.amount,
      t.fee,
      cashDeltaCents(t) / 100,
      t.memo,
    ])
  }
  return '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n')
}
export function exportCsv(book: Book) {
  download(
    'Folio-' + book.name + '-交易流水-' + today() + '.csv',
    makeCsv([...book.entries].sort((a, b) => a.date.localeCompare(b.date))),
    'text/csv;charset=utf-8',
  )
}
