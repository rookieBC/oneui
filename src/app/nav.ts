import {
  Activity,
  FileCode2,
  Gauge,
  Layers,
  ListChecks,
  Network,
  ScrollText,
  Settings2,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Match the path exactly (used for the index route). */
  end?: boolean
}

export interface NavSection {
  title: string
  items: NavItem[]
}

export const navSections: NavSection[] = [
  {
    title: '监控',
    items: [
      { to: '/', label: '概览', icon: Gauge, end: true },
      { to: '/proxies', label: '代理', icon: Network },
      { to: '/connections', label: '连接', icon: Activity },
    ],
  },
  {
    title: '策略',
    items: [
      { to: '/providers', label: '订阅', icon: Layers },
      { to: '/rules', label: '规则', icon: ListChecks },
    ],
  },
  {
    title: '系统',
    items: [
      { to: '/logs', label: '日志', icon: ScrollText },
      { to: '/config', label: '配置', icon: FileCode2 },
      { to: '/settings', label: '设置', icon: Settings2 },
    ],
  },
]

export const navItems: NavItem[] = navSections.flatMap((section) => section.items)
