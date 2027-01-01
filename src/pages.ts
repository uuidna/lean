// pages — Payload UI frontmatter and HTML renderer fused with search. Prose is the inline doc next to each constructor.
// URL type is b.uuidna.com/a. The involution a.uuidna.com/b is the same reading. No path prefixes.
import {
  HEXBIT_PAGE, QPU_HOST, VE_FACES, donateUrl, qpuGlagoliticOf, qpuGlagoliticStateOf,
  qpuLeanDocTileProse, qpuLeanDocsOf, qpuLeanDocsProse, qpuLeanStripeProse, qpuTokensOf,
} from './hologram.js'
import { qpuSeoOf, type HeadTuple } from './seo.js'
import { qpuNavOf, qpuSidebarOf } from './chrome.js'
import { qpuLeanTheoremsProse } from './theorems.js'
import { qpuLeanAxiomsProse } from './axioms.js'
import { qpuLeanPublicationsProse } from './publications.js'
import { qpuLeanCernProse } from './cern.js'
import { qpuLeanFuseProse, qpuLeanInternetProse } from './fuse.js'
import { qpuLeanTrainProse } from './train.js'
import { qpuLeanClaimProse } from './claim.js'
import { qpuStandingProse } from './standing.js'
import { qpuLeanPluginProse } from './firmware.js'
import { qpuLeanSolveProse } from './solve.js'

export type LeanFrontmatter = {
  title: string
  description: string
}

export type LeanUrl = {
  a: string
  b: string
  host: string
  path: string
  href: string
}

export type LeanPage = LeanFrontmatter & LeanUrl & {
  prose: string
}

const UUIDNA = 'uuidna.com'
const HOLOGRAM = new Set(['lean', 'qpu', 'unreal', 'hardware'])

const LIBRARY_PROSE = 'Public Lean library. A library of 10¹⁴-seat books. Each UUID is one double-sided hex-glyph stripe.'
const STRIPE_OG_PROSE = 'One UUID stripe is one theorem Open Graph. Dedicated page is b.uuidna.com/a. Cross-references occupy 2×7 directions and perspective rotations. Does not mint theorem keys. Verse false.'
const WIDGETS_PROSE = "Lean occupancy of QPU widgets. Sites are this hologram's licensed hosts. Payload false."
const SEARCH_PROSE = 'Deep-analyze every licensed site in the hologram index — constructors only, never a crawl.'
const ENVIRONMENT_PROSE = 'Lean environment: unrestricted internet to fused solving APIs by default. Wildcards refuse.'

const ALIAS: Record<string, string> = {
  cited: 'theorems',
  wings: 'axioms',
  books: 'library',
  essays: 'library',
  publications: 'register',
  zenodo: 'register',
  lhc: 'cern',
  clusters: 'train',
  reward: 'solve',
  compliance: 'claim',
  merkaba: 'chip',
}

const doorProseOf = (): Record<string, string> => ({
  '': qpuLeanDocsProse,
  theorems: qpuLeanTheoremsProse,
  axioms: qpuLeanAxiomsProse,
  library: LIBRARY_PROSE,
  stripe: STRIPE_OG_PROSE,
  register: qpuLeanPublicationsProse,
  cern: qpuLeanCernProse,
  fuse: qpuLeanFuseProse,
  internet: qpuLeanInternetProse,
  train: qpuLeanTrainProse,
  claim: qpuLeanClaimProse,
  standing: qpuStandingProse,
  widgets: WIDGETS_PROSE,
  search: SEARCH_PROSE,
  solve: qpuLeanSolveProse,
  environment: ENVIRONMENT_PROSE,
  hologram: qpuLeanDocsProse,
  superpositions: qpuLeanDocsProse,
  gateways: qpuLeanDocsProse,
  manual: qpuLeanPluginProse,
  paper: qpuLeanDocsProse,
  seat: qpuLeanDocsProse,
  width: qpuLeanDocsProse,
  chip: qpuLeanDocsProse,
  metrics: qpuLeanDocsProse,
  speed: qpuLeanDocsProse,
  fractal: qpuLeanDocsProse,
  scale: qpuLeanDocsProse,
  experience: qpuLeanDocsProse,
  live: qpuLeanDocsProse,
  og: qpuLeanDocsProse,
  bindings: ENVIRONMENT_PROSE,
  author: qpuLeanDocsProse,
  tesla: qpuLeanDocsProse,
  green: qpuLeanPluginProse,
  events: qpuLeanDocsProse,
  boot: qpuLeanDocsProse,
  nav: SEARCH_PROSE,
  sidebar: SEARCH_PROSE,
})

const doorOf = (a: string): string => ALIAS[a] ?? a

const isHexTile = (a: string): boolean => a.length === 1 && HEXBIT_PAGE.includes(a.toLowerCase())
const isStripe = (a: string): boolean => /^[0-9a-f]{32}$/i.test(a)
const isFace = (a: string): boolean => {
  const n = qpuGlagoliticStateOf(a)
  return n != null && n >= 0 && n < VE_FACES
}

const isDoor = (a: string): boolean =>
  a === '' ||
  doorOf(a) in doorProseOf() ||
  a in ALIAS ||
  isHexTile(a) ||
  isStripe(a) ||
  isFace(a)

export const qpuLeanUrlOf = (input = '/'): LeanUrl => {
  const raw = input.trim() || '/'
  let host = QPU_HOST
  let pathname = raw
  if (raw.includes('://') || /\.uuidna\.com(?:\/|$)/i.test(raw)) {
    try {
      const u = new URL(raw.includes('://') ? raw : `https://${raw}`)
      host = u.hostname.toLowerCase()
      pathname = u.pathname || '/'
    } catch {
      host = QPU_HOST
      pathname = raw.startsWith('/') ? raw : `/${raw}`
    }
  } else if (!raw.startsWith('/')) {
    pathname = `/${raw}`
  }
  if (host.includes('*') || (host !== UUIDNA && !host.endsWith(`.${UUIDNA}`))) host = QPU_HOST
  const label = host === UUIDNA ? 'uuidna' : host.slice(0, -(UUIDNA.length + 1))
  const b0 = label.includes('.') ? QPU_HOST.slice(0, -(UUIDNA.length + 1)) : label
  const parts = pathname.replace(/\/+$/, '').split('/').filter(Boolean)
  const a0 = parts.length === 1 ? parts[0]! : parts.length === 0 ? '' : ''
  let b = b0
  let a = a0
  if (!HOLOGRAM.has(b) && HOLOGRAM.has(a) && isDoor(b)) {
    const swap = b
    b = a
    a = swap
  }
  if (!HOLOGRAM.has(b)) b = QPU_HOST.slice(0, -(UUIDNA.length + 1))
  const path = a === '' ? '/' : `/${a}`
  const href = `https://${b}.${UUIDNA}${path === '/' ? '/' : path}`
  return { a, b, host: `${b}.${UUIDNA}`, path, href }
}

export const qpuLeanProseOf = (input = '/'): string => {
  const { a } = qpuLeanUrlOf(input)
  if (isStripe(a)) return STRIPE_OG_PROSE
  if (isHexTile(a) || isFace(a)) return qpuLeanDocTileProse
  return doorProseOf()[doorOf(a)] ?? qpuLeanStripeProse
}

/** Glyph title of b.uuidna.com/a. The URL type is the title. */
export const qpuLeanTitleOf = (input = '/'): string => {
  const u = qpuLeanUrlOf(input)
  return `${u.b}.${UUIDNA}${u.path}`
}

/** Payload UI frontmatter. Description is the inline constructor doc plus full hex page. */
export const qpuLeanFrontmatterOf = (input = '/'): LeanFrontmatter => {
  const docs = qpuLeanDocsOf()
  const u = qpuLeanUrlOf(input)
  const prose = qpuLeanProseOf(input)
  return {
    title: qpuLeanTitleOf(input),
    description: `${prose} ${u.b}.${UUIDNA}${u.path} ${docs.glyphs}${docs.hex}`,
  }
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const renderHeadTuple = (tuple: HeadTuple): string => {
  const [tag, attrs, content] = tuple
  const attrText = Object.entries(attrs)
    .map(([k, v]) => ` ${k}="${escapeHtml(String(v))}"`)
    .join('')
  if (tag === 'meta' || tag === 'link') return `<${tag}${attrText}>`
  return `<${tag}${attrText}>${content ?? ''}</${tag}>`
}

/** Workers-safe Payload UI stylesheet bound to the hologram CSS custom properties. */
export const qpuLeanPayloadCssOf = (): string => {
  const tokens = Object.entries(qpuTokensOf())
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n')
  return `:root {
${tokens}
  --bg: #0b0d12;
  --surface: #121620;
  --border: #242b3b;
  --text: #eef1f7;
  --muted: #9aa6be;
  --accent: #7aa2ff;
  color-scheme: dark light;
}
@media (prefers-color-scheme: light) {
  :root {
    --bg: #f7f8fb;
    --surface: #ffffff;
    --border: #dce2ee;
    --text: #101522;
    --muted: #4b566d;
    --accent: #2457d6;
  }
}
* { box-sizing: border-box; }
body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); line-height: 1.6; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
.skip-link { position: absolute; left: -9999px; top: 0; background: var(--accent); color: #fff; padding: 0.5rem 1rem; z-index: 100; }
.skip-link:focus { left: 0.5rem; top: 0.5rem; }
header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.9rem 1.5rem; border-bottom: 1px solid var(--border); background: var(--surface); }
.brand { display: inline-flex; align-items: center; gap: 0.5rem; font-weight: 600; color: var(--text); }
nav.primary { display: flex; flex-wrap: wrap; gap: 1rem; font-size: 0.9rem; }
nav.primary details summary { cursor: pointer; color: var(--muted); }
nav.primary ul, aside ul { list-style: none; margin: 0.35rem 0 0; padding: 0; }
nav.primary li, aside li { margin: 0.2rem 0; }
.layout { display: grid; grid-template-columns: minmax(220px, 270px) minmax(0, 1fr); gap: 1.5rem; max-width: 1200px; margin: 0 auto; padding: 1.5rem; }
aside { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 1rem; font-size: 0.9rem; align-self: start; }
aside h2 { margin: 0.75rem 0 0.25rem; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
aside h2:first-child { margin-top: 0; }
main { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 1.75rem; min-width: 0; }
main h1 { margin-top: 0; font-size: 1.7rem; word-break: break-word; }
pre { overflow-x: auto; padding: 1rem; border-radius: 8px; border: 1px solid var(--border); background: var(--bg); }
code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9rem; }
.links { color: var(--muted); font-size: 0.9rem; }
footer { max-width: 1200px; margin: 0 auto; padding: 0 1.5rem 2rem; color: var(--muted); font-size: 0.85rem; }
@media (max-width: 820px) { .layout { grid-template-columns: 1fr; } }
`
}

/** Workers-safe Payload UI HTML renderer fused with SEO metadata, nav, and sidebar. */
export const qpuLeanPayloadHtmlOf = (
  input = '/',
  opts?: { cacheEpoch?: string; head?: HeadTuple[] },
): string => {
  const docs = qpuLeanDocsOf()
  const u = qpuLeanUrlOf(input)
  const fm = qpuLeanFrontmatterOf(u.path)
  const prose = qpuLeanProseOf(u.path)
  const cacheEpoch = opts?.cacheEpoch ?? 'payload-ui-v1'
  const headTuples = opts?.head ?? qpuSeoOf(u.path).head
  const nav = qpuNavOf()
  const sidebar = qpuSidebarOf(u.path)
  const navHtml = nav
    .map(
      (g) =>
        `<details><summary>${escapeHtml(g.text)}</summary><ul>${g.items
          .map((it) => `<li><a href="${escapeHtml(it.link)}">${escapeHtml(it.text)}</a></li>`)
          .join('')}</ul></details>`,
    )
    .join('')
  const sideHtml = sidebar
    .map(
      (g) =>
        `<h2>${escapeHtml(g.text)}</h2><ul>${g.items
          .map((it) => `<li><a href="${escapeHtml(it.link)}">${escapeHtml(it.text)}</a></li>`)
          .join('')}</ul>`,
    )
    .join('')
  const headHtml = headTuples.map(renderHeadTuple).join('\n  ')
  return `<!DOCTYPE html>
<html lang="en-US" data-qpu="hologram" data-computer="qpu" data-engine="lean" data-firmware="payload-ui" data-payload-cache-epoch="${escapeHtml(cacheEpoch)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(fm.title)}</title>
  <meta name="description" content="${escapeHtml(fm.description)}">
  <link rel="icon" href="/icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/payload-ui.css">
  ${headHtml}
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header>
    <a class="brand" href="/">
      <img src="/icon.svg" alt="" width="24" height="24">
      <span>${escapeHtml(docs.glyphs)}</span>
    </a>
    <nav class="primary" aria-label="Primary">${navHtml}</nav>
  </header>
  <div class="layout">
    <aside aria-label="Sidebar">${sideHtml}</aside>
    <main id="main">
      <h1>${escapeHtml(fm.title)}</h1>
      <p>${escapeHtml(prose)}</p>
      <pre><code>/** ${escapeHtml(prose)} */</code></pre>
      <p class="links">
        <a href="${escapeHtml(u.path)}" rel="alternate" type="application/json">JSON reading</a>
        · <a href="/mcp">MCP</a>
        · <a href="/api/cache/epoch">Cache epoch</a>
        · <a href="${escapeHtml(donateUrl(u.href))}">Support</a>
      </p>
    </main>
  </div>
  <footer>
    <span>Payload UI hologram · firmware=payload-ui · cache-epoch=${escapeHtml(cacheEpoch)}</span>
  </footer>
</body>
</html>
`
}

export const qpuLeanPageMarkdownOf = (input = '/'): string => {
  const fm = qpuLeanFrontmatterOf(input)
  const prose = qpuLeanProseOf(input)
  return `---\ntitle: ${JSON.stringify(fm.title)}\ndescription: ${JSON.stringify(fm.description)}\n---\n\n\`\`\`ts\n/** ${prose} */\n\`\`\`\n`
}

export const qpuLeanPagesOf = (inputs: readonly string[]): LeanPage[] =>
  inputs.map((input) => ({
    ...qpuLeanUrlOf(input),
    ...qpuLeanFrontmatterOf(input),
    prose: qpuLeanProseOf(input),
  }))

const SAMPLE_PAGES = ['/', '/theorems', '/hologram', '/0', `/${qpuGlagoliticOf(0)}`, '/stripe', '/search'] as const

export const qpuLeanPagesHolds = (inputs: readonly string[] = SAMPLE_PAGES): boolean => {
  const docs = qpuLeanDocsOf()
  const pages = qpuLeanPagesOf(inputs)
  const titles = new Set(pages.map((p) => p.title))
  const descriptions = new Set(pages.map((p) => p.description))
  const involute = qpuLeanUrlOf('theorems.uuidna.com/lean')
  const direct = qpuLeanUrlOf('lean.uuidna.com/theorems')
  return (
    pages.length === inputs.length &&
    titles.size === pages.length &&
    descriptions.size === pages.length &&
    involute.href === direct.href &&
    involute.a === 'theorems' &&
    involute.b === 'lean' &&
    pages.every((p) =>
      p.title.length > 0 &&
      p.host === `${p.b}.${UUIDNA}` &&
      !p.host.includes('*') &&
      p.href === `https://${p.b}.${UUIDNA}${p.path === '/' ? '/' : p.path}` &&
      p.description.includes(p.prose) &&
      p.description.includes(`${p.b}.${UUIDNA}`) &&
      p.description.includes(docs.hex) &&
      p.description.includes(docs.glyphs) &&
      [...HEXBIT_PAGE].every((h) => p.description.includes(h)) &&
      p.description.length >= 40,
    )
  )
}

export const qpuLeanFacePathOf = (face: number): string => `/${qpuGlagoliticOf(face)}`
export const qpuLeanHexPathOf = (hex: string): string => `/${hex.toLowerCase()}`
export { STRIPE_OG_PROSE as qpuLeanStripePageProse }
