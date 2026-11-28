import { readFile, writeFile } from 'node:fs/promises'

// Keep dependency notices with the offline HTML when it is copied on its own.
const packages = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/geist',
  '@fontsource/ibm-plex-mono',
]
const notices = await Promise.all(
  packages.map(async (name) => {
    const license = await readFile(new URL('../node_modules/' + name + '/LICENSE', import.meta.url), 'utf8')
    return name + '\n\n' + license.trim()
  }),
)
const target = new URL('../dist/index.html', import.meta.url)
const html = await readFile(target, 'utf8')
const content = JSON.stringify(notices).replaceAll('<', '\\u003c')
await writeFile(
  target,
  html.replace(
    '</body>',
    () => '<script type="application/json" id="third-party-notices">' + content + '</script>\n</body>',
  ),
)
