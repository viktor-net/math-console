import { existsSync, readdirSync, statSync } from 'node:fs'
import type { Plugin } from 'vite'

function stale() {
  const path = 'dist/print/course.pdf'
  if (!existsSync(path)) return true
  const mtime = statSync(path).mtimeMs
  return ['src', 'scripts', 'static/sheets', 'public/materials', 'print.html'].some((dir) =>
    statSync(dir).isFile()
      ? statSync(dir).mtimeMs > mtime
      : readdirSync(dir, { recursive: true }).some((file) => statSync(dir + '/' + file).mtimeMs > mtime),
  )
}

// В dev переиспользуем готовые файлы. Обычная статическая сборка обходится без сервера.
export function printPreview(): Plugin {
  let pending: Promise<void> | undefined
  return {
    name: 'print-preview',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, _res, next) => {
        if (!/^\/print\/(course|notation|chapter-([1-9]|1[0-2]))\.pdf$/.test(req.url ?? ''))
          return next()
        try {
          if (!pending && (!existsSync('dist' + req.url) || stale())) {
            pending = import('../scripts/print.ts')
              .then(({ makeBooks }) => makeBooks())
              .finally(() => {
                pending = undefined
              })
          }
          await pending
          req.url = '/dist' + req.url
          next()
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
