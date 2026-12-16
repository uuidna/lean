import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { QPU_COMPATIBILITY_DATE, QPU_COMPATIBILITY_FLAGS } from './config.js'
import { VE_FACES, QPU_HOST } from './hologram.js'
import { handleQpuFetch } from './edge.js'
import {
  CNSA2_ALGORITHMS,
  CNSA2_HASH_FLOOR_BITS,
  CNSA2_MIN_TLS_VERSION,
  CNSA2_PROHIBITED_ALGORITHMS,
  SHA384_GROVER_BITS,
  SHA512_GROVER_BITS,
  UUID_FREE_PAYLOAD_BITS,
  UUID_GROVER_BITS,
  inspectTlsRequest,
  isCnsa2Allowed,
  probeWebCryptoPqc,
  qpuOtsAdvance,
  qpuPqcHolds,
  qpuPqcOf,
  qpuUnitaryDirectionOf,
} from './pqc.js'

const ROOT = join(import.meta.dirname, '..')

test('wrangler.toml configures CNSA 2.0 Web Crypto compatibility', () => {
  const wrangler = readFileSync(join(ROOT, 'wrangler.toml'), 'utf8')
  assert.equal(QPU_COMPATIBILITY_DATE, '2026-12-01')
  assert.deepEqual([...QPU_COMPATIBILITY_FLAGS], ['webcrypto_modern_algorithms'])
  assert.match(wrangler, new RegExp(`^compatibility_date = "${QPU_COMPATIBILITY_DATE}"$`, 'm'))
  assert.match(wrangler, /^compatibility_flags = \["webcrypto_modern_algorithms"\]$/m)
})

test('CNSA 2.0 hash floor separates 122-bit UUID (Grover 61) from SHA-384/512', () => {
  assert.equal(qpuPqcHolds(), true)
  const reading = qpuPqcOf()
  assert.equal(reading.holds, true)
  assert.equal(reading.minTlsVersion, CNSA2_MIN_TLS_VERSION)
  assert.equal(reading.hashFloorBits, 128)
  assert.equal(UUID_FREE_PAYLOAD_BITS, 122)
  assert.equal(UUID_GROVER_BITS, 61)
  assert.ok(UUID_GROVER_BITS < CNSA2_HASH_FLOOR_BITS)
  assert.equal(reading.singleUuidClearsPqFloor, false)
  assert.ok(SHA384_GROVER_BITS >= CNSA2_HASH_FLOOR_BITS)
  assert.ok(SHA512_GROVER_BITS >= CNSA2_HASH_FLOOR_BITS)
})

test('NSA PP-26-4956 allowlist accepts CNSA 2.0 and rejects prohibited legacy suites', () => {
  assert.equal(CNSA2_ALGORITHMS.length, 7)
  for (const alg of CNSA2_ALGORITHMS) {
    assert.equal(isCnsa2Allowed(alg), true, alg)
  }
  for (const legacy of CNSA2_PROHIBITED_ALGORITHMS) {
    assert.equal(isCnsa2Allowed(legacy), false, legacy)
  }
  assert.equal(isCnsa2Allowed('UNKNOWN-CIPHER'), false)
})

test('probeWebCryptoPqc verifies SHA-384, SHA-512, AES-256-GCM and FIPS 180-4 SHA-384 empty KAT', async () => {
  const probe = await probeWebCryptoPqc()
  assert.equal(probe.sha384, true)
  assert.equal(probe.sha512, true)
  assert.equal(probe.aes256Gcm, true)
  assert.equal(typeof probe.mlKem1024, 'boolean')
  assert.equal(typeof probe.mlDsa87, 'boolean')

  const digest = new Uint8Array(await crypto.subtle.digest('SHA-384', new Uint8Array(0)))
  const hex = Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('')
  assert.equal(
    hex,
    '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b',
  )
})

test('SP 800-208 OTS monotonicity accepts strictly increasing indices and rejects reuse/bounds', () => {
  let state = { nextIndex: 0, maxLeaves: 4 }
  for (const idx of [0, 1, 2]) {
    const step = qpuOtsAdvance(state, idx)
    assert.equal(step.ok, true)
    if (step.ok) state = step.nextState
  }
  assert.equal(state.nextIndex, 3)

  const reuse = qpuOtsAdvance(state, 2)
  assert.deepEqual(reuse, { ok: false, reason: 'OTS_INDEX_REUSE' })

  const oobNeg = qpuOtsAdvance(state, -1)
  assert.deepEqual(oobNeg, { ok: false, reason: 'OTS_INDEX_OUT_OF_RANGE' })

  const oobMax = qpuOtsAdvance(state, 4)
  assert.deepEqual(oobMax, { ok: false, reason: 'OTS_INDEX_OUT_OF_RANGE' })
})

test('unitary (referrer, nextSuperposition) direction is reversible across all VE_FACES pairs', () => {
  for (let referrer = 0; referrer < VE_FACES; referrer++) {
    for (let nextSuperposition = 0; nextSuperposition < VE_FACES; nextSuperposition++) {
      const r = qpuUnitaryDirectionOf(referrer, nextSuperposition, VE_FACES)
      assert.equal(r.reversible, true)
      assert.equal(r.recoveredReferrer, referrer)
      assert.equal((referrer + r.direction) % VE_FACES, nextSuperposition)
    }
  }
})

test('GET /pqc serves verification reading and TLS inspection warns or enforces 1.3', async () => {
  const res = await handleQpuFetch(new Request(`https://${QPU_HOST}/pqc`))
  assert.equal(res.status, 200)
  const body = (await res.json()) as ReturnType<typeof qpuPqcOf>
  assert.equal(body.kind, 'pqc')
  assert.equal(body.holds, true)
  assert.equal(body.singleUuidClearsPqFloor, false)

  const okReq = new Request(`https://${QPU_HOST}/seat`)
  Object.defineProperty(okReq, 'cf', { value: { tlsVersion: 'TLSv1.3', tlsCipher: 'AEAD-AES256-GCM-SHA384' } })
  assert.deepEqual(inspectTlsRequest(okReq), {
    tlsVersion: 'TLSv1.3',
    tlsCipher: 'AEAD-AES256-GCM-SHA384',
    compliant: true,
    weak: false,
  })
  const okRes = await handleQpuFetch(okReq)
  assert.equal(okRes.status, 200)

  const weakReq = new Request(`https://${QPU_HOST}/seat`)
  Object.defineProperty(weakReq, 'cf', { value: { tlsVersion: 'TLSv1.2', tlsCipher: 'ECDHE-RSA-AES128-GCM-SHA256' } })
  assert.equal(inspectTlsRequest(weakReq).weak, true)

  const warnRes = await handleQpuFetch(weakReq)
  assert.equal(warnRes.status, 200)

  const strictRes = await handleQpuFetch(weakReq, { ENFORCE_TLS_13: '1' })
  assert.equal(strictRes.status, 426)
  assert.equal(strictRes.headers.get('upgrade'), 'TLS/1.3')
})
