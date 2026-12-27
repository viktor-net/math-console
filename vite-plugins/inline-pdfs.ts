import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

// Лекции и условия доступны внутри HTML. Чистовые листы из static загружаются отдельно.
const VIRTUAL_ID = 'virtual:pdf-data'
const RESOLVED_ID = '\0' + VIRTUAL_ID

export function inlinePdfs(publicDir = 'public/materials'): Plugin {
  let printing = false
  return {
    name: 'inline-pdfs',
    configResolved(config) {
      printing = config.mode === 'print'
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID
      return null
    },
    load(id) {
      if (id !== RESOLVED_ID) return null
      if (printing) return 'export default {}'

      let names: string[] = []
      try {
        names = readdirSync(publicDir)
          .filter((n) => n.toLowerCase().endsWith('.pdf'))
          .sort()
      } catch {
        this.warn(`inline-pdfs: папка ${publicDir} не найдена, PDF не вшиты`)
        return 'export default {}'
      }

      const entries = names.map((name) => {
        const path = join(publicDir, name)
        const bytes = readFileSync(path)
        const b64 = bytes.toString('base64')
        this.info(`${name}: ${(statSync(path).size / 1024 / 1024).toFixed(2)} МБ → вшито`)
        return `${JSON.stringify(name)}: ${JSON.stringify(`data:application/pdf;base64,${b64}`)}`
      })

      return `export default {\n${entries.join(',\n')}\n}`
    },
  }
}
