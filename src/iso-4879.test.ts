import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

// ISO/IEC 4879:2024: a quantum computer (3.4.10) and a quantum processor (3.4.8) are physical apparatus whose qubits
// (3.3.3) show quantum-mechanical behaviour, which is measured, not proved. The theorems here prove the design; this
// repository computes it classically and runs no device. So a line that names either term must say it is not one.
const ROOT = join(import.meta.dirname, '..')
const SELF = 'iso-4879.test.ts'
const TERM = /quantum\s+(computer|processor)s?\b/i
// the denial must come before the term it denies: "not a quantum processor", never "the quantum computer, not an invoice"
const DENIED = /\b(not|no|never|without|none)\b[^.;]*quantum\s+(computer|processor)/i

const filesOf = (dir: string, ext: RegExp): string[] =>
  existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir)).filter((f) => ext.test(f) && f !== SELF).map((f) => join(dir, f)) : []

test('ISO/IEC 4879: no line presents this classical computation as a quantum computer or processor', () => {
  const files = [...filesOf('src', /\.ts$/), ...filesOf('.', /\.md$/), ...filesOf('docs', /\.md$/)]
  const offending = files.flatMap((f) =>
    readFileSync(join(ROOT, f), 'utf8')
      .split('\n')
      .map((line, i) => ({ at: `${f}:${i + 1}`, line }))
      .filter(({ line }) => TERM.test(line) && !DENIED.test(line)),
  )
  assert.deepEqual(offending, [])
})
