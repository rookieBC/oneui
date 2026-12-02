/**
 * Node aliases map kernel node names onto friendlier labels.
 *
 * Some desktop clients obfuscate proxy names before writing them into the mihomo
 * config (`node-<id prefix>`) and keep the readable label in their own store.
 * Importing that store here restores the names in every OneUI view.
 */
export type NodeAliases = Record<string, string>

interface StoreNode {
  id?: unknown
  name?: unknown
}

/** `node-1fd9461e1e58e8f6` for id `1fd9461e1e58e8f693bcfc4a37310180`. */
function aliasKeyForId(id: string): string {
  return `node-${id.slice(0, 16).toLowerCase()}`
}

function isStoreNode(value: unknown): value is StoreNode {
  return typeof value === 'object' && value !== null
}

/**
 * Accepts either a plain `{ kernelName: label }` map or a client store shaped
 * like `{ nodes: [{ id, name }] }`. Unknown shapes yield an empty map.
 */
export function parseAliases(input: unknown): NodeAliases {
  const aliases: NodeAliases = {}

  if (Array.isArray(input)) {
    for (const entry of input) {
      if (!isStoreNode(entry)) continue
      if (typeof entry.id === 'string' && typeof entry.name === 'string' && entry.name.trim()) {
        aliases[aliasKeyForId(entry.id)] = entry.name.trim()
      }
    }
    return aliases
  }

  if (!isStoreNode(input)) return aliases

  const store = input as { nodes?: unknown } & Record<string, unknown>
  if (Array.isArray(store.nodes)) return parseAliases(store.nodes)

  for (const [key, value] of Object.entries(store)) {
    if (typeof value === 'string' && value.trim() && key.trim()) {
      aliases[key.trim()] = value.trim()
    }
  }
  return aliases
}

/** Display label for a kernel node name; falls back to the original name. */
export function aliasName(aliases: NodeAliases, name: string | undefined): string | undefined {
  if (!name) return name
  return aliases[name] ?? name
}
