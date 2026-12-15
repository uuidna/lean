// pqc — NSA PP-26-4956 / CNSA 2.0 edge verification, SP 800-208 OTS monotonicity,
// TLS 1.3 inspection, and unitary (referrer, nextSuperposition) direction check.
// Workers-safe: zero Node builtins, zero external dependencies.
import { VE_FACES } from './hologram.js'

/** Approved NSA CNSA 2.0 / PP-26-4956 cryptographic suite. */
export const CNSA2_ALGORITHMS = [
  'ML-KEM-1024',
  'ML-DSA-87',
  'LMS',
  'XMSS',
  'AES-256-GCM',
  'SHA-384',
  'SHA-512',
] as const

/** Legacy / non-CNSA-2.0 algorithms and pre-1.3 TLS versions refused by PP-26-4956. */
export const CNSA2_PROHIBITED_ALGORITHMS = [
  'DSA',
  'ECDSA-P256',
  'ECDH-P256',
  'Ed25519',
  'Ed448',
  'EdDSA',
  'RSA-2048',
  'DH-2048',
  'BLS12-381',
  'BN254',
  'SHA-1',
  'SHA-256',
  'TLSv1.0',
  'TLSv1.1',
  'TLSv1.2',
] as const

export const CNSA2_MIN_TLS_VERSION = 'TLSv1.3'
export const CNSA2_HASH_FLOOR_BITS = 128
export const UUID_FREE_PAYLOAD_BITS = 122
export const UUID_GROVER_BITS = 61
export const SHA384_GROVER_BITS = 192
export const SHA512_GROVER_BITS = 256

export type Cnsa2Algorithm = (typeof CNSA2_ALGORITHMS)[number]

const ALLOWED_SET: ReadonlySet<string> = new Set(CNSA2_ALGORITHMS)

/** Returns true iff algorithm is in the NSA PP-26-4956 / CNSA 2.0 allowlist. */
export const isCnsa2Allowed = (algorithm: string): algorithm is Cnsa2Algorithm =>
  ALLOWED_SET.has(algorithm)

export interface TlsInspection {
  tlsVersion: string | null
  tlsCipher: string | null
  compliant: boolean
  weak: boolean
}

type RequestWithCf = Request & { cf?: { tlsVersion?: string; tlsCipher?: string } }

/** Inspects Cloudflare Workers request.cf TLS telemetry for CNSA 2.0 TLS 1.3 compliance. */
export const inspectTlsRequest = (request: Request): TlsInspection => {
  const cf = (request as RequestWithCf).cf
  const rawVersion = typeof cf?.tlsVersion === 'string' && cf.tlsVersion.trim() !== '' ? cf.tlsVersion.trim() : null
  const tlsCipher = typeof cf?.tlsCipher === 'string' && cf.tlsCipher.trim() !== '' ? cf.tlsCipher.trim() : null
  const weak = rawVersion !== null && rawVersion !== CNSA2_MIN_TLS_VERSION
  return {
    tlsVersion: rawVersion,
    tlsCipher,
    compliant: !weak,
    weak,
  }
}

export interface WebCryptoPqcProbe {
  sha384: boolean
  sha512: boolean
  aes256Gcm: boolean
  mlKem1024: boolean
  mlDsa87: boolean
}

/** Probes globalThis.crypto.subtle for CNSA 2.0 digest, symmetric, and PQ capabilities without throwing. */
export async function probeWebCryptoPqc(): Promise<WebCryptoPqcProbe> {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) {
    return { sha384: false, sha512: false, aes256Gcm: false, mlKem1024: false, mlDsa87: false }
  }
  const probeInput = new Uint8Array(0)
  const check = async (fn: () => Promise<unknown>): Promise<boolean> => {
    try {
      await fn()
      return true
    } catch {
      return false
    }
  }
  const [sha384, sha512, aes256Gcm, mlKem1024, mlDsa87] = await Promise.all([
    check(() => subtle.digest('SHA-384', probeInput)),
    check(() => subtle.digest('SHA-512', probeInput)),
    check(() => subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])),
    check(() => subtle.generateKey({ name: 'ML-KEM-1024' } as never, false, ['encapsulateBits', 'decapsulateBits'] as never)),
    check(() => subtle.generateKey({ name: 'ML-DSA-87' } as never, false, ['sign', 'verify'])),
  ])
  return { sha384, sha512, aes256Gcm, mlKem1024, mlDsa87 }
}

export interface OtsState {
  nextIndex: number
  maxLeaves: number
}

export type OtsAdvanceResult =
  | { ok: true; nextState: OtsState }
  | { ok: false; reason: 'OTS_INDEX_REUSE' | 'OTS_INDEX_OUT_OF_RANGE' }

/** Enforces strictly increasing leaf-index allocation for stateful SP 800-208 LMS/XMSS trees. */
export const qpuOtsAdvance = (state: OtsState, leafIndex: number): OtsAdvanceResult => {
  if (!Number.isInteger(leafIndex) || leafIndex < 0 || !Number.isInteger(state.maxLeaves) || leafIndex >= state.maxLeaves) {
    return { ok: false, reason: 'OTS_INDEX_OUT_OF_RANGE' }
  }
  if (!Number.isInteger(state.nextIndex) || leafIndex < state.nextIndex) {
    return { ok: false, reason: 'OTS_INDEX_REUSE' }
  }
  return {
    ok: true,
    nextState: { nextIndex: leafIndex + 1, maxLeaves: state.maxLeaves },
  }
}

export interface UnitaryDirectionReading {
  referrer: number
  nextSuperposition: number
  direction: number
  recoveredReferrer: number
  modulus: number
  reversible: boolean
}

/** Computes oriented modular transition direction from (referrer, nextSuperposition) and verifies exact inverse recovery. */
export const qpuUnitaryDirectionOf = (
  referrer: number,
  nextSuperposition: number,
  modulus = VE_FACES,
): UnitaryDirectionReading => {
  if (!Number.isInteger(modulus) || modulus <= 0) {
    throw new Error('qpuUnitaryDirectionOf: modulus must be a positive integer')
  }
  const mod = (n: number): number => ((n % modulus) + modulus) % modulus
  const ref = mod(Math.trunc(referrer))
  const next = mod(Math.trunc(nextSuperposition))
  const direction = mod(next - ref)
  const forward = mod(ref + direction)
  const recoveredReferrer = mod(next - direction)
  return {
    referrer: ref,
    nextSuperposition: next,
    direction,
    recoveredReferrer,
    modulus,
    reversible: forward === next && recoveredReferrer === ref,
  }
}

const verifyOtsMonotonicity = (): boolean => {
  const s0: OtsState = { nextIndex: 0, maxLeaves: 4 }
  const r0 = qpuOtsAdvance(s0, 0)
  if (!r0.ok) return false
  const reuse = qpuOtsAdvance(r0.nextState, 0)
  if (reuse.ok || reuse.reason !== 'OTS_INDEX_REUSE') return false
  const oob = qpuOtsAdvance(r0.nextState, 4)
  if (oob.ok || oob.reason !== 'OTS_INDEX_OUT_OF_RANGE') return false
  return true
}

const verifyUnitaryDirections = (): boolean => {
  for (let r = 0; r < VE_FACES; r++) {
    for (let n = 0; n < VE_FACES; n++) {
      if (!qpuUnitaryDirectionOf(r, n, VE_FACES).reversible) return false
    }
  }
  return true
}

/** Synchronous CNSA 2.0 / PP-26-4956 & unitary-direction verification reading for GET /pqc. */
export const qpuPqcOf = () => {
  const singleUuidClearsPqFloor = UUID_GROVER_BITS >= CNSA2_HASH_FLOOR_BITS
  const sha384ClearsPqFloor = SHA384_GROVER_BITS >= CNSA2_HASH_FLOOR_BITS
  const sha512ClearsPqFloor = SHA512_GROVER_BITS >= CNSA2_HASH_FLOOR_BITS
  const allowlistSound =
    CNSA2_ALGORITHMS.every((a) => isCnsa2Allowed(a)) &&
    CNSA2_PROHIBITED_ALGORITHMS.every((a) => !isCnsa2Allowed(a))
  const otsMonotonic = verifyOtsMonotonicity()
  const unitaryDirectionReversible = verifyUnitaryDirections()
  const holds =
    !singleUuidClearsPqFloor &&
    sha384ClearsPqFloor &&
    sha512ClearsPqFloor &&
    allowlistSound &&
    otsMonotonic &&
    unitaryDirectionReversible

  return {
    kind: 'pqc' as const,
    standard: 'NSA PP-26-4956 / CNSA 2.0',
    algorithms: [...CNSA2_ALGORITHMS],
    prohibitedCount: CNSA2_PROHIBITED_ALGORITHMS.length,
    minTlsVersion: CNSA2_MIN_TLS_VERSION,
    hashFloorBits: CNSA2_HASH_FLOOR_BITS,
    uuidFreePayloadBits: UUID_FREE_PAYLOAD_BITS,
    uuidGroverBits: UUID_GROVER_BITS,
    singleUuidClearsPqFloor,
    sha384GroverBits: SHA384_GROVER_BITS,
    sha512GroverBits: SHA512_GROVER_BITS,
    otsMonotonic,
    unitaryDirectionReversible,
    holds,
  }
}

export const qpuPqcHolds = (): boolean => qpuPqcOf().holds === true
