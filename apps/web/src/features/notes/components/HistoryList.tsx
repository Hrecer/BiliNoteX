import { useTaskStore } from '@/stores/taskStore'
import { cn } from '@/lib/utils'
import { Inbox, Trash } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import LazyImage from '@/components/LazyImage'
import { FC, useState, useEffect, useMemo } from 'react'
import Fuse from 'fuse.js'
import { useUiStateStore } from '@/stores/uiStateStore'

interface HistoryListProps {
  onSelect: (taskId: string) => void
  selectedId: string | null
}

const HistoryList: FC<HistoryListProps> = ({ onSelect, selectedId }) => {
  const tasks = useTaskStore(state => state.tasks)
  const removeTask = useTaskStore(state => state.removeTask)
  const baseURL = (String(import.meta.env.VITE_API_BASE_URL || 'api')).replace(/\/$/, '')
  const rawSearch = useUiStateStore(state => state.historySearch)
  const setRawSearch = useUiStateStore(state => state.setHistorySearch)
  const [search, setSearch] = useState(rawSearch)
  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null)
  const fuse = useMemo(
    () =>
      new Fuse(tasks, {
        keys: ['audioMeta.title'],
        threshold: 0.4,
      }),
    [tasks],
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      if (rawSearch === '') {
        setSearch('')
        return
      }
      setSearch(rawSearch)
    }, 300)

    return () => clearTimeout(timer)
  }, [rawSearch])

  const filteredTasks = search.trim() ? fuse.search(search).map(result => result.item) : tasks

  return (
    <>
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-3 shrink-0">
        <input
          type="text"
          placeholder="搜索笔记标题..."
          className="press-history-search"
          value={rawSearch}
          onChange={e => setRawSearch(e.target.value)}
        />
      </div>

      {filteredTasks.length === 0 ? (
        <div className="press-history-empty">
          <span className="press-history-empty-icon">
            <Inbox className="h-4 w-4" />
          </span>
          <p className="press-history-empty-title">暂无记录</p>
          <p className="press-history-empty-sub">生成笔记后会显示在这里</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {filteredTasks.map(task => {
            const selected = selectedId === task.id
            const statusText =
              task.status === 'SUCCESS'
                ? '已完成'
                : task.status === 'FAILED'
                  ? '失败'
                  : '进行中'
            const statusTone =
              task.status === 'SUCCESS'
                ? 'is-success'
                : task.status === 'FAILED'
                  ? 'is-failed'
                  : 'is-pending'

            return (
              <div
                key={task.id}
                onClick={() => onSelect(task.id)}
                className={cn('press-history-card', selected && 'is-selected')}
              >
                <div className="flex items-start gap-3">
                  <LazyImage
                    className="shrink-0"
                    src={
                      task.audioMeta.cover_url
                        ? task.platform === 'local'
                          ? `${task.audioMeta.cover_url}`
                          : `${baseURL}/image_proxy?url=${encodeURIComponent(task.audioMeta.cover_url)}`
                        : '/placeholder.svg'
                    }
                    alt="封面"
                  />

                  <div className="min-w-0 flex-1">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="line-clamp-2 text-[13px] font-bold leading-snug">
                            {task.audioMeta.title || '未命名笔记'}
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{task.audioMeta.title || '未命名笔记'}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className={cn('press-history-status', statusTone)}>
                        {statusText}
                      </span>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation()
                                setPendingDelete({
                                  id: task.id,
                                  title: task.audioMeta.title || '未命名笔记',
                                })
                              }}
                              className="press-history-delete flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-ink/10 hover:text-ink"
                            >
                              <Trash className="h-3.5 w-3.5" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>删除</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>

    <Dialog
      open={Boolean(pendingDelete)}
      onOpenChange={open => {
        if (!open) setPendingDelete(null)
      }}
    >
      <DialogContent className="max-w-md p-6">
        <DialogHeader>
          <DialogTitle>删除笔记</DialogTitle>
          <DialogDescription>
            确认删除笔记「{pendingDelete?.title}」？删除后无法恢复。
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-end gap-3 pt-1">
          <Button
            type="button"
            className="press-btn is-outline min-w-[96px]"
            onClick={() => setPendingDelete(null)}
          >
            取消
          </Button>
          <Button
            type="button"
            className="press-btn is-danger min-w-[96px]"
            onClick={async () => {
              if (!pendingDelete) return
              const id = pendingDelete.id
              setPendingDelete(null)
              await removeTask(id)
            }}
          >
            删除
          </Button>
        </div>
      </DialogContent>
    </Dialog>
    </>
  )
}

export default HistoryList
