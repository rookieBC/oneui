import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useUiStore } from '@/stores/ui'

import { ConnectionForm } from './connection-form'

/** Global connection dialog, mounted once by the app shell. */
export function ConnectionDialog() {
  const open = useUiStore((state) => state.dialog === 'connection')
  const closeDialog = useUiStore((state) => state.closeDialog)

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : closeDialog())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>连接 mihomo 内核</DialogTitle>
          <DialogDescription>
            填入 external-controller 与密钥。配置只保存在当前浏览器中，不会上传到任何服务器。
          </DialogDescription>
        </DialogHeader>
        <ConnectionForm onDone={closeDialog} />
      </DialogContent>
    </Dialog>
  )
}
