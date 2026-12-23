import { mkdirSync, renameSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const at = p => fileURLToPath(new URL(p, import.meta.url))
// The scripts, styles and fonts are served as static files. The page itself is
// kept out of public/, because src/app/island/route.ts decides who may have it.
const keepPagePrivate = {
  name: 'keep-page-private',
  closeBundle() { mkdirSync(at('dist'), { recursive: true }); renameSync(at('../public/island-app/index.html'), at('dist/index.html')) },
}
export default defineConfig({
  server: { port: 5196, strictPort: true }, // only for looking at island/dev/look.html
  root: at('.'), base: '/island-app/', plugins: [keepPagePrivate],
  build: { outDir: at('../public/island-app'), emptyOutDir: true, chunkSizeWarningLimit: 1200 },
})
