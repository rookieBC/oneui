import { Compass } from 'lucide-react'
import { Link } from 'react-router'

import { EmptyState } from '@/components/empty-state'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/cn'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <EmptyState
        className="w-full max-w-md"
        icon={<Compass className="size-5" />}
        title="页面不存在"
        description="你访问的地址没有对应的页面。"
        actions={
          <Link to="/" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
            返回概览
          </Link>
        }
      />
    </div>
  )
}
