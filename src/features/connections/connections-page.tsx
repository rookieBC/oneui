import { Activity } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/feature-placeholder'

export default function ConnectionsPage() {
  return (
    <FeaturePlaceholder
      icon={Activity}
      title="连接"
      description="实时查看每一条连接，快速定位异常流量。"
      plans={[
        '虚拟滚动的实时连接列表',
        '按进程、域名、规则与链路过滤',
        '关闭单条连接或一键全部断开',
        '连接详情与代理链路查看',
      ]}
    />
  )
}
