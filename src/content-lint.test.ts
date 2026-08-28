import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const BANNED_PHRASES = [
  'we sell not only',
  'unique, authentic',
  'quality products',
  'nice and easy',
  'happy hour and more',
  'as an ai',
]

function collectSourceFiles(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.endsWith('.test.ts') || entry.name.endsWith('.test.tsx')) {
      continue
    }
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      collectSourceFiles(fullPath, files)
    } else if (/\.(tsx?|md)$/.test(entry.name)) {
      files.push(fullPath)
    }
  }
  return files
}

describe('site copy', () => {
  it('contains none of the generic placeholder phrases from the old static site', () => {
    const files = collectSourceFiles(path.join(process.cwd(), 'src'))
    for (const file of files) {
      const content = readFileSync(file, 'utf-8').toLowerCase()
      for (const phrase of BANNED_PHRASES) {
        expect(content, `${file} should not contain "${phrase}"`).not.toContain(phrase)
      }
    }
  })
})
