import { useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from 'react'
import { Bubble, Sender } from '@ant-design/x'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Trash2, ChevronDown, ChevronUp, BookOpen, UserRound, Bot, Maximize2, Minimize2 } from 'lucide-react'
import PressSpinner from '@/components/PressSpinner'
import { toast } from 'react-hot-toast'
import { useChatStore } from '@/stores/chatStore'
import { useTaskStore } from '@/stores/taskStore'
import { useUiStateStore } from '@/stores/uiStateStore'
import { askQuestion, getChatStatus, indexTask, type ChatSource, type IndexStatus } from '@/lib/api/chat'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

type ChatMode = 'half' | 'full'

// Bubble.List 的 items 类型（loading 项带有额外字段，库本身使用 any 无法直接推导）
type BubbleItem = {
  key: string
  role: 'user' | 'ai'
  content: string
  footer?: ReactNode
  loading?: boolean
  loadingRender?: () => ReactNode
}

interface ChatPanelProps {
  taskId: string
  conversationId?: string
  versionId?: string
  versionMarkdown?: string
  mode: ChatMode
  onModeChange: (mode: ChatMode) => void
}

function SourceBadges({ sources }: { sources: ChatSource[] }) {
  const [expanded, setExpanded] = useState(false)

  if (!sources || sources.length === 0) return null

  return (
    <div className="mt-1.5">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 text-xs text-neutral-400 hover:text-neutral-600"
      >
        <BookOpen className="h-3 w-3" />
        <span>引用来源 ({sources.length})</span>
        {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>
      {expanded && (
        <div className="mt-1 flex flex-wrap gap-1">
          {sources.map((s, i) => (
            <Badge key={i} variant="outline" className="text-xs font-normal">
              {s.source_type === 'markdown'
                ? s.section_title || '笔记'
                : `${(s.start_time ?? 0).toFixed(0)}s ~ ${(s.end_time ?? 0).toFixed(0)}s`}
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}

export default function ChatPanel({
  taskId,
  conversationId,
  versionId,
  versionMarkdown,
  mode,
  onModeChange,
}: ChatPanelProps) {
  const [loading, setLoading] = useState(false)
  const [indexStatus, setIndexStatus] = useState<IndexStatus | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  // 不同版本使用独立的问答会话，历史消息按版本隔离
  const historyKey = conversationId || taskId
  // 输入草稿跨路由保留（按会话隔离）
  const input = useUiStateStore(state => state.chatDrafts[historyKey] ?? '')
  const setChatDraft = useUiStateStore(state => state.setChatDraft)
  const setInput = (value: string) => setChatDraft(historyKey, value)

  const storedMessages = useChatStore(state => state.chatHistory[historyKey])
  // ?? [] 每次都会生成新数组，用 useMemo 稳定引用，避免下游回调依赖反复变化
  const messages = useMemo(() => storedMessages ?? [], [storedMessages])
  const addMessage = useChatStore(state => state.addMessage)
  const clearChat = useChatStore(state => state.clearChat)

  const currentTaskId = useTaskStore(state => state.currentTaskId)
  const tasks = useTaskStore(state => state.tasks)
  const currentTask = useMemo(
    () => tasks.find(t => t.id === currentTaskId) ?? null,
    [tasks, currentTaskId],
  )

  // 检查索引状态，未索引时自动触发，indexing 时轮询
  useEffect(() => {
    if (!taskId) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    const poll = async () => {
      try {
        const res = await getChatStatus(taskId, versionId)
        if (cancelled) return
        setIndexStatus(res.status)

        if (res.status === 'idle') {
          // 未索引，触发后台索引（多版本时按当前版本正文单独建索引）
          await indexTask(taskId, { versionId, markdown: versionMarkdown })
          if (!cancelled) setIndexStatus('indexing')
        }

        // indexing 状态持续轮询
        if (res.status === 'indexing' || res.status === 'idle') {
          timer = setTimeout(poll, 2000)
        }
      } catch {
        if (!cancelled) setIndexStatus('failed')
      }
    }

    poll()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [taskId, versionId, versionMarkdown])

  const handleSend = useCallback(
    async (value: string) => {
      const question = value.trim()
      if (!question || loading) return

      const providerId = currentTask?.formData?.provider_id
      const modelName = currentTask?.formData?.model_name
      const reasoningLevel = currentTask?.formData?.reasoning_level
      if (!providerId || !modelName) {
        toast.error('无法获取模型配置，请确认任务已完成')
        return
      }

      addMessage(historyKey, { role: 'user', content: question })
      setChatDraft(historyKey, '')
      setLoading(true)
      const controller = new AbortController()
      abortRef.current = controller

      try {
        const history = messages.map(m => ({ role: m.role, content: m.content }))
        const res = await askQuestion(
          {
            task_id: taskId,
            version_id: versionId,
            markdown: versionMarkdown,
            question,
            history,
            provider_id: providerId,
            model_name: modelName,
            reasoning_level: reasoningLevel,
          },
          { signal: controller.signal },
        )
        addMessage(historyKey, {
          role: 'assistant',
          content: res.answer,
          sources: res.sources,
        })
      } catch (err: unknown) {
        const error = err as { code?: string; name?: string } | null | undefined
        const canceled =
          controller.signal.aborted ||
          error?.code === 'ERR_CANCELED' ||
          error?.name === 'CanceledError' ||
          error?.name === 'AbortError'
        if (!canceled) toast.error('问答请求失败')
      } finally {
        if (abortRef.current === controller) abortRef.current = null
        setLoading(false)
      }
    },
    [loading, taskId, historyKey, versionId, versionMarkdown, currentTask, messages, addMessage, setChatDraft],
  )

  const handleStop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  // 转换为 Bubble.List 的数据格式
  const bubbleItems = useMemo(() => {
    const items: BubbleItem[] = messages.map((msg, i) => ({
      key: `msg-${i}`,
      role: msg.role === 'user' ? ('user' as const) : ('ai' as const),
      content: msg.content,
      footer:
        msg.role === 'assistant' && msg.sources ? (
          <SourceBadges sources={msg.sources} />
        ) : undefined,
    }))

    if (loading) {
      items.push({
        key: 'loading',
        role: 'ai' as const,
        content: '思考中',
        loading: true,
        loadingRender: () => (
          <span className="inline-flex items-center gap-2 text-xs font-bold text-ink-2">
            <PressSpinner className="h-4 w-4" accent="var(--blue)" />
            <span>思考中…</span>
          </span>
        ),
      })
    }

    return items
  }, [messages, loading])

  // Bubble 角色配置
  const roles = useMemo(
    () => ({
      user: {
        placement: 'end' as const,
        avatar: (
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-yellow text-ink">
            <UserRound className="h-4 w-4" />
          </div>
        ),
        variant: 'filled' as const,
        styles: { content: { background: '#0A6FB5', color: '#fff', borderRadius: '16px 16px 4px 16px' } },
      },
      ai: {
        placement: 'start' as const,
        avatar: (
          <div className="flex h-7 w-7 items-center justify-center rounded-[9px] border-2 border-ink bg-yellow text-ink">
            <Bot className="h-4 w-4" />
          </div>
        ),
        variant: 'outlined' as const,
        contentRender: (content: unknown) => (
          <div className="press-markdown markdown-body prose prose-sm max-w-none prose-p:my-1 prose-li:my-0.5 prose-headings:my-2">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {typeof content === 'string' ? content : String(content)}
            </ReactMarkdown>
          </div>
        ),
      },
    }),
    [],
  )

  if (indexStatus === null || indexStatus === 'indexing' || indexStatus === 'idle') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-neutral-400">
        <PressSpinner className="size-6" />
        <div className="text-center">
          <p className="text-sm font-medium">正在索引笔记内容...</p>
          <p className="mt-1 text-xs">首次使用需下载 Embedding 模型（约 80MB），请耐心等待</p>
        </div>
      </div>
    )
  }

  if (indexStatus === 'failed') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-neutral-400">
        <span className="text-sm">索引失败，请重试</span>
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            setIndexStatus('indexing')
            try {
              await indexTask(taskId, { versionId, markdown: versionMarkdown })
            } catch {
              toast.error('索引请求失败')
              setIndexStatus('failed')
            }
          }}
        >
          重新索引
        </Button>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-card">
      {/* 头部 */}
      <div className="flex items-center justify-between border-b border-line bg-paper px-3 py-2.5">
        <span className="text-sm font-black tracking-[0.04em] text-ink">AI 问答</span>
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 rounded-full p-0 text-ink-3 hover:text-ink"
                aria-label={mode === 'half' ? '全屏' : '半屏'}
                onClick={() => onModeChange(mode === 'half' ? 'full' : 'half')}
              >
                {mode === 'half' ? (
                  <Maximize2 className="h-3.5 w-3.5" />
                ) : (
                  <Minimize2 className="h-3.5 w-3.5" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{mode === 'half' ? '全屏' : '半屏'}</TooltipContent>
          </Tooltip>
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 rounded-full p-0 text-ink-3 hover:text-destructive"
              onClick={() => clearChat(historyKey)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* 消息列表 */}
      <div className="flex-1 overflow-hidden">
        {messages.length === 0 && !loading ? (
          <div className="flex h-full items-center justify-center text-center text-sm text-ink-3">
            <div>
              <p className="font-bold text-ink-2">针对笔记内容提问</p>
              <p className="mt-1 text-xs">例如：这个视频的核心观点是什么？</p>
            </div>
          </div>
        ) : (
          <Bubble.List
            items={bubbleItems}
            role={roles}
            style={{ height: '100%' }}
          />
        )}
      </div>

      {/* 输入区域 */}
      <div className="border-t border-line bg-paper px-3 py-2.5">
        <Sender
          value={input}
          onChange={setInput}
          onSubmit={handleSend}
          onCancel={handleStop}
          loading={loading}
          placeholder="输入你的问题..."
        />
      </div>
    </div>
  )
}
