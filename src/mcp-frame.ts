// mcp-frame — the stdio framing and CLI helpers mcp.ts runs on. JSON-RPC 2.0; also --list · --call <tool> [json]
import type { McpRpc } from './mcp-rpc.js'
// Cursor speaks Content-Length (LSP). Newline JSON still holds for humans.

export const qpuMcpFrameOf = (msg: unknown): string => {
  const body = JSON.stringify(msg)
  return `Content-Length: ${Buffer.byteLength(body, 'utf8')}\r\n\r\n${body}`
}

export const qpuMcpTakeOf = (buf: string): { msgs: McpRpc[]; rest: string } => {
  const msgs: McpRpc[] = []
  let rest = buf
  for (;;) {
    const headed = /^\s*Content-Length:/i.test(rest)
    if (headed) {
      const crlf = rest.indexOf('\r\n\r\n')
      const lf = rest.indexOf('\n\n')
      const useCrlf = crlf >= 0 && (lf < 0 || crlf <= lf)
      const at = useCrlf ? crlf : lf
      const sep = useCrlf ? 4 : 2
      if (at < 0) return { msgs, rest }
      const n = Number(/Content-Length:\s*(\d+)/i.exec(rest.slice(0, at))?.[1])
      if (!Number.isFinite(n) || n < 0) return { msgs, rest: rest.slice(at + sep) }
      const start = at + sep
      if (rest.length < start + n) return { msgs, rest }
      try { msgs.push(JSON.parse(rest.slice(start, start + n)) as McpRpc) } catch { /* skip */ }
      rest = rest.slice(start + n)
      continue
    }
    const i = rest.indexOf('\n')
    if (i < 0) return { msgs, rest }
    const line = rest.slice(0, i).trim()
    rest = rest.slice(i + 1)
    if (!line) continue
    try { msgs.push(JSON.parse(line) as McpRpc) } catch { /* skip */ }
  }
}

export type QpuMcpCli =
  | { kind: 'list' }
  | { kind: 'call'; name: string; json?: string }
  | { kind: 'stdio' }
  | { kind: 'usage' }

/** `npm run qpu -- *` / `npm run unreal -- *` / `npm run lean -- *` — any MCP tool on any hardware. */
export const qpuMcpCliArgvOf = (argv: readonly string[]): QpuMcpCli => {
  const args = argv.filter((a) => a !== '--cursor')
  if (args.length === 0) return { kind: 'stdio' }
  if (args[0] === '--list') return { kind: 'list' }
  if (args[0] === '--call') {
    if (!args[1]) return { kind: 'usage' }
    return { kind: 'call', name: args[1], json: args[2] }
  }
  if (args[0]!.startsWith('-')) return { kind: 'usage' }
  return { kind: 'call', name: args[0]!, json: args[1] }
}

export const qpuMcpCliRunOf = async (
  argv: readonly string[],
  call: (name: string, args: Record<string, unknown>) => unknown | Promise<unknown>,
  names: () => string[],
  usage: string,
): Promise<boolean> => {
  const cli = qpuMcpCliArgvOf(argv)
  if (cli.kind === 'stdio') return false
  if (cli.kind === 'list') {
    process.stdout.write(`${names().join('\n')}\n`)
    return true
  }
  if (cli.kind === 'usage') {
    process.stderr.write(`usage: ${usage}\n`)
    process.exitCode = 1
    return true
  }
  let args: Record<string, unknown> = {}
  if (cli.json) {
    try { args = JSON.parse(cli.json) as Record<string, unknown> } catch {
      process.stderr.write(`${usage.split(' ')[0]}: arguments must be JSON\n`)
      process.exitCode = 1
      return true
    }
  }
  const out = await call(cli.name, args)
  process.stdout.write(`${typeof out === 'string' ? out : JSON.stringify(out, null, 2)}\n`)
  return true
}

