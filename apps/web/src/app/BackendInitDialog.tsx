import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import PressSpinner from '@/components/PressSpinner'

interface Props {
  /** 加载中：显示转圈对话框 */
  open: boolean
  /** 启动失败：显示错误 + 重试按钮 */
  failed?: boolean
  /** 失败原因（来自 useCheckBackend.lastError） */
  lastError?: string | null
  /** 重新走一遍 useCheckBackend 的轮询 */
  onRetry?: () => void
}

// 加载中 + 启动失败两个状态合并在一个 dialog 里。
// 失败态比加载态更紧急：用户能看到具体原因 + 重试，而不是面对一个永远转圈的对话框。
function BackendInitDialog({ open, failed = false, lastError = null, onRetry }: Props) {
  // 任一态需要展示就保持 dialog 开着，关掉只在两个 flag 都熄灭时发生
  const isOpen = open || failed

  if (failed) {
    return (
      <Dialog open={isOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              后端启动失败
            </DialogTitle>
            <DialogDescription className="sr-only">后端启动失败的状态与处理建议</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-2 text-sm">
            <p className="text-muted-foreground">
              {lastError || '后端在预计时间内未就绪。'}
            </p>
            <div className="text-xs text-muted-foreground space-y-1">
              <p>常见原因：</p>
              <ul className="list-disc list-inside space-y-0.5 pl-1">
                <li>后端没有启动，或端口 8483 被占用</li>
                <li>Python 虚拟环境缺失或依赖损坏（apps/api/.venv）</li>
                <li>后端启动过程中抛出异常</li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                onClick={() => onRetry?.()}
                className="press-btn is-dark"
              >
                <RotateCcw className="w-4 h-4" />
                重试
              </Button>
            </div>
            <p className="text-xs text-muted-foreground pt-2">
              仍然无法解决？请查看 <code>runtime/logs/</code> 下的启动日志定位原因。
            </p>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  // 默认加载态
  return (
    <Dialog open={isOpen}>
      <DialogContent className="text-center">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2">
            <PressSpinner className="size-5" />
            后端正在初始化中…
          </DialogTitle>
          <DialogDescription className="sr-only">后端正在启动，请稍候</DialogDescription>
        </DialogHeader>
        <p className="text-muted-foreground mt-2">
          请稍候，系统正在启动后端服务。首次启动可能需要 10-30 秒解压依赖。
        </p>
      </DialogContent>
    </Dialog>
  )
}

export default BackendInitDialog
