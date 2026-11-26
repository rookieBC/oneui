import { TriangleAlert } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router'

import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'

export function RouteErrorPage() {
  const error = useRouteError()

  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : '页面渲染时发生未知错误。'

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4">
      <EmptyState
        className="w-full max-w-md"
        icon={<TriangleAlert className="size-5" />}
        title="出了点问题"
        description={message}
        actions={
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            重新加载
          </Button>
        }
      />
    </div>
  )
}
