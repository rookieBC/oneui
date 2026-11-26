import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'

import { MihomoClient, type MihomoClientOptions } from '@/lib/mihomo/client'
import type { ConfigSummary, ProxyMode } from '@/lib/mihomo/types'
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

/** The single API client for the currently configured endpoint. */
export function useMihomoClient(): MihomoClient {
  const endpoint = useSettingsStore((state) => state.endpoint)
  const secret = useSettingsStore((state) => state.secret)

  return useMemo<MihomoClient>(() => {
    const options: MihomoClientOptions = { endpoint, secret }
    return new MihomoClient(options)
  }, [endpoint, secret])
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

export function useSelectProxy() {
  const client = useMihomoClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ group, name }: { group: string; name: string }) =>
      client.selectProxy(group, name),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: mihomoKeys.proxies(client.baseUrl) })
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
