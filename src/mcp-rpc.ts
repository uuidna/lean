// mcp-rpc — JSON-RPC 2.0 MCP. Workers-safe. Stdio and HTTP share this handler.
// One handler for every host: lean serves its own catalog through it, and an occupancy (unreal) passes its own.
import { QPU_TOOLS, qpuMcpCall, qpuMcpToolNames } from './mcp-catalog.js'
import type { QpuEnv } from './bindings/env.js'
import { QPU_HOST } from './hologram.js'
import { QPU_MCP_NAME, QPU_MCP_PROTOCOL, QPU_VERSION } from './version.js'

export type JsonId = string | number | null

export interface McpRpc {
  jsonrpc?: string
  id?: JsonId
  method?: string
  params?: { protocolVersion?: string; name?: string; arguments?: Record<string, unknown> }
}

export interface QpuMcpTool {
  readonly name: string
  readonly description: string
  readonly inputSchema: unknown
}

/** What a host brings to the shared handler: its catalog, its name and version, and how it introduces itself. */
export interface QpuMcpHost {
  readonly name: string
  readonly version: string
  readonly tools: readonly QpuMcpTool[]
  readonly toolNames: () => readonly string[]
  readonly call: (name: string, args: Record<string, unknown>, env?: QpuEnv) => unknown
  readonly instructions: string
  readonly transport: string
  readonly note: string
}

/** The one tool a --cursor client sees: every catalog tool behind a single involution door. */
export const qpuMcpCursorToolOf = () => ({
  name: 'qpu',
  description: 'One involution for every constructor. {name} is qpu_seat, qpu_experience, qpu_hologram, …. Optional {arguments}. Do not read source.',
  inputSchema: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      arguments: { type: 'object' },
    },
    required: ['name'],
  },
})

/** Unwraps a cursor call to the catalog tool it names; any other call passes through. */
export const qpuMcpCursorCallOf = (
  params: NonNullable<McpRpc['params']>,
): { name: string; arguments: Record<string, unknown> } => {
  const name = String(params.name ?? '')
  const args = params.arguments ?? {}
  if (name !== 'qpu') return { name, arguments: args }
  const inner = String(args.name ?? '')
  const innerArgs = (args.arguments as Record<string, unknown> | undefined) ?? {}
  if (!inner || inner === 'qpu') throw new Error('qpu: name a catalog tool')
  return { name: inner, arguments: innerArgs }
}

/** The handler and discovery document for one host. `hostOf` is read per call: the catalog may still be loading when this runs (scale imports the handler). */
export const qpuMcpRpcOf = (hostOf: () => QpuMcpHost) => {
  // The cursor wording names the host's own first tools rather than a hand-kept list.
  const cursorInstructions = (host: QpuMcpHost) => [
    'Call qpu with {name} for constructors. Inner and outer are one involution.',
    `Names: ${host.toolNames().slice(0, 5).join(', ')}, …`,
    'Do not read source. Seat stays empty.',
  ].join(' ')
  const listed = (host: QpuMcpHost) => host.tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }))

  const discoveryOf = (origin: string) => {
    const host = hostOf()
    return {
      server: host.name,
      transport: host.transport,
      protocolVersion: QPU_MCP_PROTOCOL,
      endpoint: `${origin}/mcp`,
      tools: host.toolNames(),
      note: host.note,
      websocket: `${origin}/ws`,
      sse: `${origin}/sse`,
      scale: `${origin}/scale`,
      fractal: `${origin}/fractal`,
    }
  }

  async function handle(msg: McpRpc, env?: QpuEnv, opts?: { cursor?: boolean }): Promise<object | null> {
    const host = hostOf()
    const id = msg.id
    const method = msg.method
    const params = msg.params ?? {}
    if (!method) {
      if (id === undefined) return null
      return { jsonrpc: '2.0', id, error: { code: -32600, message: 'missing method' } }
    }
    if (method === 'notifications/initialized' || method === 'initialized' || method === 'notifications/cancelled')
      return null
    if (id === undefined && method.startsWith('notifications/')) return null

    const result = async (r: unknown) => ({ jsonrpc: '2.0', id, result: r })
    const error = (code: number, message: string) => ({ jsonrpc: '2.0', id, error: { code, message } })

    if (method === 'initialize') {
      return result({
        protocolVersion: params.protocolVersion || QPU_MCP_PROTOCOL,
        capabilities: { tools: {}, resources: {}, prompts: {} },
        serverInfo: { name: host.name, version: host.version },
        instructions: opts?.cursor ? cursorInstructions(host) : host.instructions,
      })
    }
    if (method === 'ping') return result({})
    if (method === 'tools/list') return result({ tools: opts?.cursor ? [qpuMcpCursorToolOf()] : listed(host) })
    if (method === 'resources/list') return result({ resources: [] })
    if (method === 'prompts/list') return result({ prompts: [] })
    if (method === 'resources/templates/list') return result({ resourceTemplates: [] })
    if (method === 'tools/call') {
      try {
        const call = qpuMcpCursorCallOf(params)
        const out = await host.call(call.name, call.arguments, env)
        const text = typeof out === 'string' ? out : JSON.stringify(out)
        return result({ content: [{ type: 'text', text }] })
      } catch (e) {
        return error(-32602, String((e as Error).message || e))
      }
    }
    return error(-32601, `method not found: ${method}`)
  }

  return { handle, discoveryOf }
}

const lean = qpuMcpRpcOf(() => ({
  name: QPU_MCP_NAME,
  version: QPU_VERSION,
  tools: QPU_TOOLS,
  toolNames: qpuMcpToolNames,
  call: qpuMcpCall,
  instructions: [
    'QPU — three readings of one machine: empty seat, BindingPoint width, hologram.',
    'Tools return constructors. Seat stays empty. Lean proofs live on uuidna.',
    'Live JSON: https://lean.uuidna.com  Stdio: node dist/mcp.js (bin: lean)',
  ].join(' '),
  transport: 'streamable-http (JSON-RPC 2.0)',
  note: 'POST initialize · tools/list · tools/call · ping. Same catalog as the stdio bin lean. Scale: /ws /sse /scale /fractal.',
}))

export const handleQpuMcpRpc = lean.handle
export const qpuMcpDiscoveryOf = lean.discoveryOf

export const qpuMcpHost = QPU_HOST
