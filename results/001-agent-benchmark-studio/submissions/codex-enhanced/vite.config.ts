import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    viteSingleFile(),
    {
      name: 'bundled-license-notices',
      apply: 'build',
      transformIndexHtml() {
        const packages = ['react', 'react-dom', 'scheduler', 'lucide-react', '@fontsource-variable/inter', '@fontsource/ibm-plex-mono']
        const notices = packages.map(name => {
          const license = new URL('./node_modules/' + name + '/LICENSE', import.meta.url)
          return name + '\n' + readFileSync(license, 'utf8')
        })
        return [{ tag: 'script', attrs: { type: 'text/plain', id: 'third-party-notices' }, children: notices.join('\n\n'), injectTo: 'body' }]
      },
    },
  ],
  build: { target: 'es2022' },
})
