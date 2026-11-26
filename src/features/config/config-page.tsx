import { FileCode2 } from 'lucide-react'

import { FeaturePlaceholder } from '@/components/feature-placeholder'

export default function ConfigPage() {
  return (
    <FeaturePlaceholder
      icon={FileCode2}
      title="配置"
      description="读取并修改运行时配置，重载或重启内核。"
      plans={[
        '读取当前运行时配置',
        'YAML 编辑器与语法校验（按需加载）',
        '热重载配置与重启内核',
        'Geo 数据更新与操作确认',
      ]}
    />
  )
}
