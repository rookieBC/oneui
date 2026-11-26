import { ListChecks } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/feature-placeholder'

export default function RulesPage() {
  return (
    <FeaturePlaceholder
      icon={ListChecks}
      title="规则"
      description="查看命中顺序与规则集，理解流量为什么走这条链路。"
      plans={[
        '完整规则列表与即时搜索',
        '按规则类型与策略筛选',
        '规则集来源与更新时间',
        '规则 Provider 一键更新',
      ]}
    />
  )
}
