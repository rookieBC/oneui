import { MihomoClient } from '@/lib/mihomo/client'

import { demoFetch } from './demo-fetch'

const DEMO_BASE_URL = 'http://demo.oneui.local'

/** Same client as production, backed by the in-memory demo API. */
class DemoMihomoClient extends MihomoClient {
  override readonly kind = 'demo' as const

  constructor() {
    super({ endpoint: DEMO_BASE_URL, fetchImpl: demoFetch })
  }
}

let instance: DemoMihomoClient | null = null

export function getDemoClient(): DemoMihomoClient {
  if (!instance) instance = new DemoMihomoClient()
  return instance
}
