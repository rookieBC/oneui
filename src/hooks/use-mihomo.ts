import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'

import { DEFAULT_TEST_URL } from '@/lib/constants'
import { getDemoClient } from '@/lib/demo/demo-client'
import { MihomoClient, type MihomoClientOptions } from '@/lib/mihomo/client'
import type { ConfigSummary, Proxy, ProxyMode, ReloadConfigOptions } from '@/lib/mihomo/types'
import { useDemoStore } from '@/stores/demo'
import { useSettingsStore } from '@/stores/settings'

export const mihomoKeys = {
  all: ['mihomo'] as const,
  version: (baseUrl: string) => [...mihomoKeys.all, baseUrl, 'version'] as const,
  configs: (baseUrl: string) => [...mihomoKeys.all, baseUrl, 'configs'] as const,
  proxies: (baseUrl: string) => [...mihomoKeys.all, baseUrl, 'proxies'] as const,
  proxyProviders: (baseUrl: string) => [...mihomoKeys.all, baseUrl, 'proxyProviders'] as const,
  rules: (baseUrl: string) => [...mihomoKeys.all, baseUrl, 'rules'] as const,
  ruleProviders: (baseUrl: string) => [...mihomoKeys.all, baseUrl, 'ruleProviders'] as const,
  connections: (baseUrl: string) => [...mihomoKeys.all, baseUrl, 'connections'] as const,
}

/**
 * The single API client for the current mode: a real HTTP client for the
 * configured endpoint, or the in-memory demo client when `?demo` is active.
 */
export function useMihomoClient(): MihomoClient {
  const endpoint = useSettingsStore((state) => state.endpoint)
  const secret = useSettingsStore((state) => state.secret)
  const demo = useDemoStore((state) => state.active)

  return useMemo<MihomoClient>(() => {
    if (demo) return getDemoClient()
    const options: MihomoClientOptions = { endpoint, secret }
    return new MihomoClient(options)
  }, [demo, endpoint, secret])
}

export function useVersionQuery() {
  const client = useMihomoClient()

  return useQuery({
    queryKey: mihomoKeys.version(client.baseUrl),
    queryFn: ({ signal }) => client.version({ signal }),
    retry: false,
    staleTime: 15_000,
    // Poll slowly while connected, faster while waiting for the core to appear.
    refetchInterval: (query) => (query.state.data ? 60_000 : 15_000),
    refetchOnWindowFocus: 'always',
  })
}

export interface CoreStatus {
  online: boolean
  loading: boolean
  version: string | null
  error: unknown
}

/** Normalized connection status shared by the shell and pages. */
export function useCoreStatus(): CoreStatus {
  const query = useVersionQuery()
  return {
    online: query.isSuccess,
    loading: query.isPending,
    version: query.data?.version ?? null,
    error: query.error,
  }
}

export function useIsOnline(): boolean {
  return useVersionQuery().isSuccess
}

export function useConfigsQuery() {
  const client = useMihomoClient()
  const online = useIsOnline()

  return useQuery({
    queryKey: mihomoKeys.configs(client.baseUrl),
    queryFn: ({ signal }) => client.configs({ signal }),
    enabled: online,
    staleTime: 30_000,
  })
}

export function useProxiesQuery() {
  const client = useMihomoClient()
  const online = useIsOnline()

  return useQuery({
    queryKey: mihomoKeys.proxies(client.baseUrl),
    queryFn: ({ signal }) => client.proxies({ signal }),
    enabled: online,
  })
}

export function useProxyProvidersQuery() {
  const client = useMihomoClient()
  const online = useIsOnline()

  return useQuery({
    queryKey: mihomoKeys.proxyProviders(client.baseUrl),
    queryFn: ({ signal }) => client.proxyProviders({ signal }),
    enabled: online,
    staleTime: 30_000,
  })
}

export function useRulesQuery() {
  const client = useMihomoClient()
  const online = useIsOnline()

  return useQuery({
    queryKey: mihomoKeys.rules(client.baseUrl),
    queryFn: ({ signal }) => client.rules({ signal }),
    enabled: online,
    staleTime: 60_000,
  })
}

export function useRuleProvidersQuery() {
  const client = useMihomoClient()
  const online = useIsOnline()

  return useQuery({
    queryKey: mihomoKeys.ruleProviders(client.baseUrl),
    queryFn: ({ signal }) => client.ruleProviders({ signal }),
    enabled: online,
    staleTime: 60_000,
  })
}

export function useConnectionsQuery() {
  const client = useMihomoClient()
  const online = useIsOnline()

  return useQuery({
    queryKey: mihomoKeys.connections(client.baseUrl),
    queryFn: ({ signal }) => client.connections({ signal }),
    enabled: online,
    refetchInterval: 10_000,
  })
}

export function useSetMode() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (mode: ProxyMode) => client.patchConfigs({ mode }),
    onMutate: (mode) => {
      const key = mihomoKeys.configs(client.baseUrl)
      const previous = queryClient.getQueryData<ConfigSummary>(key)
      queryClient.setQueryData<ConfigSummary>(key, (old) => (old ? { ...old, mode } : old))
      return { previous, key }
    },
    onError: (_error, _mode, context) => {
      if (context?.previous) queryClient.setQueryData(context.key, context.previous)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.configs(client.baseUrl) })
    },
  })
}

export function useSetAllowLan() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (allow: boolean) => client.patchConfigs({ 'allow-lan': allow }),
    onMutate: (allow) => {
      const key = mihomoKeys.configs(client.baseUrl)
      const previous = queryClient.getQueryData<ConfigSummary>(key)
      queryClient.setQueryData<ConfigSummary>(key, (old) =>
        old ? { ...old, 'allow-lan': allow } : old,
      )
      return { previous, key }
    },
    onError: (_error, _allow, context) => {
      if (context?.previous) queryClient.setQueryData(context.key, context.previous)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.configs(client.baseUrl) })
    },
  })
}

export function useSetTun() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (enable: boolean) => client.patchConfigs({ tun: { enable } }),
    onMutate: (enable) => {
      const key = mihomoKeys.configs(client.baseUrl)
      const previous = queryClient.getQueryData<ConfigSummary>(key)
      queryClient.setQueryData<ConfigSummary>(key, (old) =>
        old ? { ...old, tun: { ...old.tun, enable } } : old,
      )
      return { previous, key }
    },
    onError: (_error, _enable, context) => {
      if (context?.previous) queryClient.setQueryData(context.key, context.previous)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.configs(client.baseUrl) })
    },
  })
}

export function useSelectProxy() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ group, name }: { group: string; name: string }) =>
      client.selectProxy(group, name),
    onMutate: async ({ group, name }) => {
      const key = mihomoKeys.proxies(client.baseUrl)
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Record<string, Proxy>>(key)
      queryClient.setQueryData<Record<string, Proxy>>(key, (old) => {
        const target = old?.[group]
        if (!old || !target) return old
        return { ...old, [group]: { ...target, now: name } }
      })
      return { previous, key }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(context.key, context.previous)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.proxies(client.baseUrl) })
    },
  })
}

export function useGroupDelay() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      group,
      url = DEFAULT_TEST_URL,
      timeout = 5000,
    }: {
      group: string
      url?: string
      timeout?: number
    }) => client.groupDelay(group, { url, timeout }),
    onSuccess: (delays, { group }) => {
      const key = mihomoKeys.proxies(client.baseUrl)
      const time = new Date().toISOString()
      queryClient.setQueryData<Record<string, Proxy>>(key, (old) => {
        if (!old) return old
        const next = { ...old }
        for (const [name, delay] of Object.entries(delays)) {
          const node = next[name]
          if (!node) continue
          next[name] = {
            ...node,
            alive: delay > 0,
            history: [...(node.history ?? []).slice(-9), { time, delay }],
          }
        }
        const target = next[group]
        if (target?.now) {
          const current = next[target.now]
          if (current) next[group] = { ...target, history: current.history }
        }
        return next
      })
    },
  })
}

export function useCloseConnection() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => client.closeConnection(id),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.connections(client.baseUrl) })
    },
  })
}

export function useCloseAllConnections() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => client.closeAllConnections(),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.connections(client.baseUrl) })
    },
  })
}

export function useUpdateProxyProvider() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (name: string) => client.updateProxyProvider(name),
    onSuccess: () => {
      // A provider update replaces its node list, so proxies and delays both go stale.
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.proxyProviders(client.baseUrl) })
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.proxies(client.baseUrl) })
    },
  })
}

export function useHealthCheckProxyProvider() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (name: string) => client.healthCheckProxyProvider(name),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.proxyProviders(client.baseUrl) })
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.proxies(client.baseUrl) })
    },
  })
}

export function useUpdateRuleProvider() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (name: string) => client.updateRuleProvider(name),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.ruleProviders(client.baseUrl) })
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.rules(client.baseUrl) })
    },
  })
}

export function useReloadConfig() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (options: ReloadConfigOptions) => client.reloadConfig(options),
    onSuccess: () => {
      // A reload can change anything: mode, ports, proxies, rules.
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.all })
    },
  })
}

export function useRestartCore() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => client.restart(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.all })
    },
  })
}

export function useUpgradeGeo() {
  const client = useMihomoClient()

  return useMutation({
    mutationFn: () => client.upgradeGeo(),
  })
}
