import { ScrollText } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/feature-placeholder'

export default function LogsPage() {
  return (
    <FeaturePlaceholder
      icon={ScrollText}
      title="日志"
      description="订阅内核日志流，排查连接与规则问题。"
      plans={[
        '实时日志流与自动滚动',
        '级别过滤与关键字搜索',
        '暂停、清空与环形缓冲',
        '一键复制与导出',
      ]}
    />
  )
}
