// packages — Lean stamp. Zero runtime deps: nothing in src imports a sibling package, so none is declared. Auditor lives on this occupancy.
import { qpuPackagesHolds as packagesHolds, qpuPackagesOf as packagesOf, qpuPkgStampOf } from './packages-inner.js'

export { QPU_DEV_PACKAGES, qpuPkgOf, qpuPkgStampOf, type QpuPkg } from './packages-inner.js'

export const QPU_RUNTIME_PACKAGES = [] as const

export const QPU_PKG_STAMP = qpuPkgStampOf('@uuidna/lean', '0.3.1')

/** A package's stamp against the runtime packages it may import. Another occupancy (unreal) passes its own list. */
export const qpuPackagesOf = (pkg = QPU_PKG_STAMP, runtime: readonly string[] = QPU_RUNTIME_PACKAGES) => packagesOf(pkg, runtime)

export const qpuPackagesHolds = (pkg = QPU_PKG_STAMP, runtime: readonly string[] = QPU_RUNTIME_PACKAGES): boolean =>
  packagesHolds(pkg, runtime)
