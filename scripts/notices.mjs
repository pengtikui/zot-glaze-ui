import { appendFile, readFile, writeFile } from 'node:fs/promises'

const { version } = JSON.parse(await readFile('package.json', 'utf8'))
await writeFile('build/ui-version.txt', version + '\n')
// Vite collects JavaScript notices. Keep CSS, font and project notices with the UI.
for (const [title, file] of [
  ['Tailwind CSS (MIT)', 'node_modules/tailwindcss/LICENSE'],
  ['Inter (SIL Open Font License)', 'node_modules/@fontsource-variable/inter/LICENSE'],
  ['Zot Glaze UI (MIT)', 'LICENSE'],
  ['Project credits', 'NOTICE'],
]) {
  await appendFile('build/THIRD-PARTY.md', `\n\n## ${title}\n\n` + await readFile(file, 'utf8'))
}
