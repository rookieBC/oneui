/**
 * mihomo has no API to register a proxy provider at runtime — `PUT /configs`
 * only accepts `{ path }` (reload from file) or `{ payload }` (replace the whole
 * runtime config). The only way to add a subscription is a `proxy-providers:`
 * entry in the config file. These helpers produce that block so a user can
 * generate it from the UI, paste it into their config, and reload.
 */
export interface SubscriptionDraft {
  name: string
  url?: string
  /** Local path on the mihomo host, used with `type: file`. */
  path?: string
}

/** Derive a stable-ish provider name from a URL, e.g. `https://sub.example/x` → `sub`. */
export function providerNameFromUrl(url: string): string {
  try {
    const host = new URL(url.trim()).hostname
    const first = host.split('.')[0] ?? 'subscription'
    return first.replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 24) || 'subscription'
  } catch {
    return 'subscription'
  }
}

/** YAML fragment to append under your config's top level. */
export function buildProviderBlock(draft: SubscriptionDraft): string {
  const name = draft.name.trim() || 'subscription'
  const head = `proxy-providers:\n  ${JSON.stringify(name)}:\n`
  const indent = '    '

  if (draft.path) {
    return (
      head +
      `${indent}type: file\n` +
      `${indent}path: "${draft.path.replaceAll('"', '\\"')}"\n` +
      `${indent}health-check:\n` +
      `${indent}  enable: true\n` +
      `${indent}  url: https://www.gstatic.com/generate_204\n` +
      `${indent}  interval: 300\n`
    )
  }

  return (
    head +
    `${indent}type: http\n` +
    `${indent}url: "${draft.url?.trim() ?? ''}"\n` +
    `${indent}interval: 86400\n` +
    `${indent}path: ./providers/${name}.yaml\n` +
    `${indent}health-check:\n` +
    `${indent}  enable: true\n` +
    `${indent}  url: https://www.gstatic.com/generate_204\n` +
    `${indent}  interval: 300\n`
  )
}
