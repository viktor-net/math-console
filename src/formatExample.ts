type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

const width = 80

// Длинный список переносим только между значениями. Учитываем запятую в конце строки.
function wrapValues(values: string[], indent: string) {
  const available = width - indent.length
  const rows: string[][] = []
  let row: string[] = []
  let used = 0
  for (const [i, value] of values.entries()) {
    const comma = i < values.length - 1 ? 1 : 0
    if (row.length && used + value.length + comma > available) {
      rows.push(row)
      row = []
      used = 0
    }
    row.push(value)
    used += value.length + 2
  }
  // По возможности оставляем хотя бы два значения на последней строке.
  const prev = rows.at(-1)
  if (
    row.length === 1 &&
    prev &&
    prev.length > 2 &&
    prev.at(-1)!.length + 2 + row[0].length <= available
  ) {
    row.unshift(prev.pop()!)
  }
  rows.push(row)
  return rows.map((items) => items.join(', '))
}

function format(value: Json, indent: string, arrayItem: boolean): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)

  const next = indent + '  '
  const array = Array.isArray(value)
  const [open, close] = array ? ['[', ']'] : ['{', '}']
  const parts = array
    ? value.map((item) => format(item, next, true))
    : Object.entries(value).map(([key, item]) => JSON.stringify(key) + ': ' + format(item, next, false))
  if (!parts.length) return open + close

  // Каждая строка матрицы и каждая запись в массиве начинаются с новой строки.
  const flat = array && value.every((item) => item === null || typeof item !== 'object')
  if (flat || (!array && arrayItem)) {
    const row = open + parts.join(', ') + close
    if (row.length <= width && !row.includes('\n')) return row
  }
  const rows = flat ? wrapValues(parts, next) : parts
  return open + '\n' + next + rows.join(',\n' + next) + '\n' + indent + close
}

export function formatExample(value: Json) {
  return format(value, '', false)
}
