import { Network } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/feature-placeholder'

export default function ProxiesPage() {
  return (
    <FeaturePlaceholder
      icon={Network}
      title="代理"
      description="浏览代理组与节点，按延迟挑选最快的线路。"
      plans={[
        '代理组卡片与节点网格视图',
        '单节点 / 整组延迟测试',
        '按延迟、名称筛选与排序',
        '键盘快速切换节点',
      ]}
    />
  )
}
