import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  className?: string
  /** Edge the drawer is anchored to. */
  side?: 'left' | 'right'
}

/** An edge-anchored drawer: navigation on small screens, detail panels on any size. */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  side = 'left',
}: SheetProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="ui-overlay fixed inset-0 z-50 bg-overlay backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          className={cn(
            'fixed inset-y-0 z-50 flex flex-col border-border bg-card shadow-popover outline-none',
            side === 'left'
              ? 'ui-drawer left-0 w-[320px] max-w-[86vw] border-r'
              : 'ui-drawer-right right-0 w-[440px] max-w-[92vw] border-l',
            className,
          )}
        >
          <div className="flex items-start justify-between gap-3 p-6 pb-2">
            <div className="flex flex-col gap-1">
              <DialogPrimitive.Title className="text-lg font-semibold">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="text-xs text-muted-foreground">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <DialogPrimitive.Close
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="关闭菜单"
            >
              <X className="size-[18px]" />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
