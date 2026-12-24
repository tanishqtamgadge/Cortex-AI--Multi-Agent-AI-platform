import { cp, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.join(root, 'landing', 'dist')
const target = path.join(root, 'frontend', 'dist', 'welcome')

await stat(path.join(source, 'index.html'))
await rm(target, { recursive: true, force: true })
await cp(source, target, { recursive: true })

const built = await stat(path.join(target, 'index.html'))
console.log(`Copied landing build to frontend/dist/welcome (${built.size} bytes)`)
