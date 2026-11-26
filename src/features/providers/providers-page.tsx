import { Layers } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/feature-placeholder'

export default function ProvidersPage() {
  return (
    <FeaturePlaceholder
      icon={Layers}
      title="订阅"
      description="管理代理集合与规则集合，查看流量、到期时间并手动更新。"
      plans={[
        '代理 Provider 流量与到期信息',
        '一键更新订阅与健康检查',
        '规则 Provider 独立更新',
        '更新结果与耗时反馈',
      ]}
    />
  )
}
