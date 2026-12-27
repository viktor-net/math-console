import { inlinePdfs } from './vite-plugins/inline-pdfs.ts'
import { printPreview } from './vite-plugins/print-preview.ts'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'

const notices = [
  'hyphen',
  'katex',
  '@fontsource-variable/inter',
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/manrope',
  '@fontsource-variable/jetbrains-mono',
]
  .map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n\n')

export default defineConfig({
  publicDir: 'static',
  base: './',
  // На Windows при сохранении большого файла наблюдатель может увидеть пустой модуль.
  server: {
    watch: { awaitWriteFinish: { stabilityThreshold: 120, pollInterval: 30 } },
  },
  plugins: [
    react(),
    inlinePdfs(),
    printPreview(),
    {
      name: 'inline-kit-icons',
      enforce: 'pre',
      transformIndexHtml(html) {
        return html.replace('</body>', '<!--\n' + notices.replaceAll('--', '- -') + '\n-->\n</body>')
      },
      transform(code, id) {
        if (id.endsWith('Dropdown.module.css')) return code.replaceAll('.svg?no-inline', '.svg?inline')
      },
    },
    viteSingleFile(),
  ],
  build: { target: 'es2022' },
})
