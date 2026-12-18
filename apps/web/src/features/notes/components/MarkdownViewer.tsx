import { useState, useEffect, useRef, useMemo, memo, FC, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import { Button } from '@/components/ui/button'
import { Copy, ArrowRight, Play, ExternalLink } from 'lucide-react'
import { toast } from 'react-hot-toast'
import StepBar from '@/features/notes/components/StepBar'
import PressSpinner from '@/components/PressSpinner'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { atomDark as codeStyle } from 'react-syntax-highlighter/dist/esm/styles/prism'
import Zoom from 'react-medium-image-zoom'
import 'react-medium-image-zoom/dist/styles.css'
import gfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSlug from 'rehype-slug'
import 'katex/dist/katex.min.css'
import 'github-markdown-css/github-markdown-light.css'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useTaskStore } from '@/stores/taskStore'
import { useUiStateStore } from '@/stores/uiStateStore'
import { noteStyles } from '@/constants/note'
import { MarkdownHeader } from '@/features/notes/components/MarkdownHeader'
import TranscriptViewer from '@/features/notes/components/TranscriptViewer'
import MarkmapEditor from '@/features/notes/components/MarkmapEditor'
import ChatPanel from '@/features/notes/components/ChatPanel'
import VideoBanner from '@/features/notes/components/VideoBanner'

interface MarkdownViewerProps {
  status: 'idle' | 'loading' | 'success' | 'failed'
}

const PIPELINE_STEPS = [
  { label: '解析视频', key: 'PARSING' },
  { label: '提取音频', key: 'DOWNLOADING' },
  { label: '转写文字', key: 'TRANSCRIBING' },
  { label: '核实转写', key: 'VERIFYING' },
  { label: '总结内容', key: 'SUMMARIZING' },
  { label: '保存完成', key: 'SUCCESS' },
]

const remarkPlugins = [gfm, remarkMath]
const rehypePlugins = [rehypeKatex, rehypeSlug]

// react-markdown v10 不再传入 inline，但保留原判断以维持既有渲染行为
type MarkdownCodeProps = ComponentPropsWithoutRef<'code'> & {
  inline?: boolean
  node?: unknown
}

function getTextWithoutLinks(el: Element): string {
  const clone = el.cloneNode(true) as Element
  clone.querySelectorAll('a, .origin-link').forEach(node => node.remove())
  return (clone.textContent || '').trim()
}

function normalizeHeadingText(raw: string): string {
  return raw
    .replace(/原片\s*[@＠]?\s*\d{1,2}:\d{2}/g, '')
    .replace(/Content-|Screenshot-/g, '')
    .replace(/[\s\-—–_:：;；,，.。!！?？"'“”‘’()（）[\]【】*#]/g, '')
    .toLowerCase()
}

function normalizeScreenshotBlocks(markdown: string): string {
  const imageRe = /!\[[^\]]*\]\([^)]*\)/g
  const imageOnlyLine = /^[ \t]*(?:(?:[-*+]|\d+[.)])[ \t]+)?((?:!\[[^\]]*\]\([^)]*\)[ \t]*)+)$/
  const out: string[] = []
  for (const line of markdown.split('\n')) {
    const match = line.match(imageOnlyLine)
    if (!match) {
      out.push(line)
      continue
    }
    const images = match[1].match(imageRe) || []
    if (!images.length) {
      out.push(line)
      continue
    }
    if (out.length && out[out.length - 1].trim() !== '') out.push('')
    for (const img of images) out.push(img, '')
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()
}

function scrollToHeading(heading: HTMLElement) {
  const viewport = heading.closest<HTMLElement>('[data-slot="scroll-area-viewport"]')
  if (!viewport) {
    heading.scrollIntoView({ behavior: 'smooth', block: 'start' })
    return
  }
  const viewportRect = viewport.getBoundingClientRect()
  const headingRect = heading.getBoundingClientRect()
  // 只滚预览区自己的滚动视口，避免 scrollIntoView 连祖先 overflow-hidden 容器一起滚动
  const top = viewport.scrollTop + headingRect.top - viewportRect.top - 16
  viewport.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
}

function findExactHeading(rawText: string): HTMLElement | null {
  const root = document.querySelector('.press-markdown') || document
  const query = normalizeHeadingText(rawText)
  if (!query) return null
  const headings = Array.from(root.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6'))
  return (
    headings.find(heading => normalizeHeadingText(getTextWithoutLinks(heading)) === query) || null
  )
}

/**
 * 构建 ReactMarkdown components 对象，baseURL 用于修正图片路径。
 * 使用函数 + useMemo 避免每次渲染都创建新的函数实例。
 */
function createMarkdownComponents(baseURL: string): Components {
  return {
    h1: ({ children, ...props }) => (
      <h1
        className="my-6 scroll-m-20 text-3xl font-black tracking-tight text-blue-ink lg:text-4xl"
        {...props}
      >
        {children}
      </h1>
    ),
    h2: ({ children, ...props }) => (
      <h2
        className="mt-10 mb-4 scroll-m-20 border-b border-line pb-2 text-2xl font-black tracking-tight text-blue-ink first:mt-0"
        {...props}
      >
        {children}
      </h2>
    ),
    h3: ({ children, ...props }) => (
      <h3
        className="mt-8 mb-4 scroll-m-20 text-xl font-black tracking-tight text-blue-ink"
        {...props}
      >
        {children}
      </h3>
    ),
    h4: ({ children, ...props }) => (
      <h4
        className="mt-6 mb-2 scroll-m-20 text-lg font-bold tracking-tight text-ink"
        {...props}
      >
        {children}
      </h4>
    ),
    p: ({ children, ...props }) => (
      <p className="leading-7 [&:not(:first-child)]:mt-6" {...props}>
        {children}
      </p>
    ),
    a: ({ href, children, ...props }) => {
      const childNodes = children as ReactNode[]
      const isOriginLink =
        typeof childNodes[0] === 'string' &&
        (childNodes[0] as string).startsWith('原片 @')

      if (isOriginLink) {
        const timeMatch = (childNodes[0] as string).match(/原片 @ (\d{2}:\d{2})/)
        const timeText = timeMatch ? timeMatch[1] : '原片'

        return (
          <span className="origin-link my-2 inline-flex">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="press-btn is-yellow !h-8 !px-3 !text-xs"
              {...props}
            >
              <Play className="h-3.5 w-3.5" />
              <span>原片（{timeText}）</span>
            </a>
          </span>
        )
      }

      // 处理笔记内部锚点链接（如目录跳转）
      if (href?.startsWith('#')) {
        const handleAnchorClick = (e: React.MouseEvent) => {
          e.preventDefault()
          const id = decodeURIComponent(href.slice(1))

          // 1. 优先精确匹配 id
          let target = document.getElementById(id)

          // 2. 精确失败时按 heading 文本模糊匹配
          // LLM 生成的目录锚点可能和 heading 实际文本不完全一致
          //（例如 heading 带 *Content-[00:00]* 后缀，目录链接里没有）
          if (!target) {
            target = findExactHeading(id)
          }

          if (target) {
            scrollToHeading(target)
          } else {
            toast.error('未找到对应章节')
          }
        }

        return (
          <a
            href={href}
            onClick={handleAnchorClick}
            className="text-blue hover:text-blue-deep inline-flex items-center gap-0.5 font-bold underline underline-offset-4"
            {...props}
          >
            {children}
          </a>
        )
      }

      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue hover:text-blue-deep inline-flex items-center gap-0.5 font-bold underline underline-offset-4"
          {...props}
        >
          {children}
          {href?.startsWith('http') && (
            <ExternalLink className="ml-0.5 inline-block h-3 w-3" />
          )}
        </a>
      )
    },
    img: ({ ...props }) => {
      let src = props.src as string
      if (src.startsWith('/')) {
        src = baseURL + src
      }
      props.src = src

      return (
        <div className="my-8 flex justify-center">
          <Zoom>
            <img
              {...props}
              className="max-w-full cursor-zoom-in rounded-[16px] border border-line object-cover"
              style={{ maxHeight: '500px' }}
            />
          </Zoom>
        </div>
      )
    },
    strong: ({ children, ...props }) => (
      <strong className="font-black text-blue-ink" {...props}>
        {children}
      </strong>
    ),
    li: ({ children, ...props }) => {
      const rawText = String(children)
      const isFakeHeading = /^(\*\*.+\*\*)$/.test(rawText.trim())

      if (isFakeHeading) {
        return (
          <div className="text-primary my-4 text-lg font-bold">{children}</div>
        )
      }

      return (
        <li className="my-1" {...props}>
          {children}
        </li>
      )
    },
    ul: ({ children, ...props }) => (
      <ul className="my-6 ml-6 list-disc [&>li]:mt-2" {...props}>
        {children}
      </ul>
    ),
    ol: ({ children, ...props }) => (
      <ol className="my-6 ml-6 list-decimal [&>li]:mt-2" {...props}>
        {children}
      </ol>
    ),
    blockquote: ({ children, ...props }) => (
      <blockquote
        className="border-primary/20 text-muted-foreground mt-6 border-l-4 pl-4 italic"
        {...props}
      >
        {children}
      </blockquote>
    ),
    code: ({ inline, className, children, ...props }: MarkdownCodeProps) => {
      const match = /language-(\w+)/.exec(className || '')
      const codeContent = String(children).replace(/\n$/, '')

      if (!inline && match) {
        return (
          <div className="group bg-muted relative my-6 overflow-hidden rounded-lg border border-line shadow-sm">
            <div className="bg-muted text-muted-foreground flex items-center justify-between px-4 py-1.5 text-sm font-medium">
              <div>{match[1].toUpperCase()}</div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(codeContent)
                  toast.success('代码已复制')
                }}
                className="bg-background/80 hover:bg-background flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors"
              >
                <Copy className="h-3.5 w-3.5" />
                复制
              </button>
            </div>
            <SyntaxHighlighter
              style={codeStyle}
              language={match[1]}
              PreTag="div"
              className="!bg-muted !m-0 !p-0"
              customStyle={{
                margin: 0,
                padding: '1rem',
                background: 'transparent',
                fontSize: '0.9rem',
              }}
              {...(props as ComponentPropsWithoutRef<typeof SyntaxHighlighter>)}
            >
              {codeContent}
            </SyntaxHighlighter>
          </div>
        )
      }

      return (
        <code
          className="bg-muted relative rounded px-[0.3rem] py-[0.2rem] font-mono text-sm"
          {...props}
        >
          {children}
        </code>
      )
    },
    table: ({ children, ...props }) => (
      <div className="my-6 w-full overflow-y-auto">
        <table className="w-full border-collapse text-sm" {...props}>
          {children}
        </table>
      </div>
    ),
    th: ({ children, ...props }) => (
      <th
        className="border-muted-foreground/20 border px-4 py-2 text-left font-medium [&[align=center]]:text-center [&[align=right]]:text-right"
        {...props}
      >
        {children}
      </th>
    ),
    td: ({ children, ...props }) => (
      <td
        className="border-muted-foreground/20 border px-4 py-2 text-left [&[align=center]]:text-center [&[align=right]]:text-right"
        {...props}
      >
        {children}
      </td>
    ),
    hr: ({ ...props }) => (
      <hr className="border-muted-foreground/20 my-8" {...props} />
    ),
  }
}

const MarkdownViewer: FC<MarkdownViewerProps> = memo(({ status }) => {
  const [selectedContent, setSelectedContent] = useState<string>('')
  const [modelName, setModelName] = useState<string>('')
  const [style, setStyle] = useState<string>('')
  const [createTime, setCreateTime] = useState<string>('')
  // 确保baseURL没有尾部斜杠
  const baseURL = (String(import.meta.env.VITE_API_BASE_URL || '').replace('/api','') || '').replace(/\/$/, '')
  const getCurrentTask = useTaskStore.getState().getCurrentTask
  const currentTask = useTaskStore(state => state.getCurrentTask())
  const taskStatus = currentTask?.status || 'PENDING'
  const retryTask = useTaskStore.getState().retryTask
  const isMultiVersion = Array.isArray(currentTask?.markdown)
  // 预览区视图状态按任务存入 UI store：进入设置页再返回可恢复所选版本、思维导图 / 原文参照 / AI 问答
  const taskId = currentTask?.id ?? ''
  const previewUi = useUiStateStore(state => (taskId ? state.previewByTask[taskId] : undefined))
  const patchPreview = useUiStateStore(state => state.patchPreview)
  const currentVerId = previewUi?.versionId ?? ''
  const showChat = previewUi?.showChat ?? false
  const showTranscribe = previewUi?.showTranscribe ?? false
  const viewMode = previewUi?.viewMode ?? 'preview'
  const setCurrentVerId = (id: string) => {
    if (taskId) patchPreview(taskId, { versionId: id })
  }
  const setShowChat = (mode: false | 'half' | 'full') => {
    if (taskId) patchPreview(taskId, { showChat: mode })
  }
  const setShowTranscribe = (show: boolean) => {
    if (taskId) patchPreview(taskId, { showTranscribe: show })
  }
  const setViewMode = (mode: 'map' | 'preview') => {
    if (taskId) patchPreview(taskId, { viewMode: mode })
  }
  const markdownRef = useRef<HTMLDivElement>(null)

  // 标记「目录」下的列表，并按目录顺序给每个条目绑定对应章节的锚点 id
  useEffect(() => {
    const root = markdownRef.current
    if (!root) return
    const headings = Array.from(root.querySelectorAll<HTMLElement>('h2')).filter(
      heading => normalizeHeadingText(getTextWithoutLinks(heading)) !== '目录',
    )
    root.querySelectorAll<HTMLElement>(':scope > ul, :scope > ol').forEach(list => {
      const items = Array.from(list.children).filter(
        child => child.tagName === 'LI',
      ) as HTMLElement[]
      if (list.closest('li')) {
        list.classList.remove('press-toc-list')
        items.forEach(item => delete item.dataset.tocTarget)
        return
      }
      let prev = list.previousElementSibling
      while (prev && !/^H[1-6]$/.test(prev.tagName)) {
        prev = prev.previousElementSibling
      }
      const prevText = prev ? normalizeHeadingText(getTextWithoutLinks(prev)) : ''
      const isToc = prevText === '目录'
      list.classList.toggle('press-toc-list', isToc)
      if (!isToc) {
        items.forEach(item => delete item.dataset.tocTarget)
        return
      }

      // 目录与正文章节同序：优先顺序查找同名标题，标题被模型改写时按序号一一对应
      let cursor = 0
      items.forEach((item, index) => {
        const label = normalizeHeadingText(getTextWithoutLinks(item))
        let match: HTMLElement | undefined
        for (let i = cursor; i < headings.length; i += 1) {
          if (normalizeHeadingText(getTextWithoutLinks(headings[i])) === label) {
            match = headings[i]
            cursor = i + 1
            break
          }
        }
        if (!match && cursor < headings.length) {
          match = headings[cursor]
          cursor += 1
        }
        if (match) {
          if (!match.id) match.id = `section-${index + 1}`
          item.dataset.tocTarget = match.id
        } else {
          delete item.dataset.tocTarget
        }
      })
    })
  }, [selectedContent, viewMode])

  const handleMarkdownClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement
    if (target.closest('a') || target.closest('.origin-link')) return
    // 目录项形如 “- 1. 标题”，会被解析成 ul > li > ol > li 的嵌套列表，
    // 点击文字命中的是内层 li，必须向上找到带 data-toc-target 的外层目录项
    const li = target.closest<HTMLElement>('.press-toc-list > li')
    if (!li) return
    e.preventDefault()
    const targetId = li.dataset.tocTarget
    const heading = targetId ? document.getElementById(targetId) : null
    if (heading) {
      scrollToHeading(heading)
    } else {
      toast.error('未找到对应章节')
    }
  }

  // 缓存 ReactMarkdown components，仅在 baseURL 变化时重建
  const markdownComponents = useMemo(() => createMarkdownComponents(baseURL), [baseURL])

  // 多版本内容处理
  useEffect(() => {
    if (!currentTask) return

    if (typeof currentTask.markdown === 'string') {
      // 单版本任务重置可能残留的版本选择
      if (useUiStateStore.getState().previewByTask[currentTask.id]?.versionId) {
        patchPreview(currentTask.id, { versionId: '' })
      }
      setModelName(currentTask.formData.model_name)
      setStyle(currentTask.formData.style || '')
      setCreateTime(currentTask.createdAt)
      setSelectedContent(currentTask.markdown)
    } else {
      const versions = [...currentTask.markdown].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      const storedVerId = useUiStateStore.getState().previewByTask[currentTask.id]?.versionId
      const chosen = versions.find(v => v.ver_id === storedVerId) || versions[0]
      if (chosen && storedVerId !== chosen.ver_id) {
        patchPreview(currentTask.id, { versionId: chosen.ver_id })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 仅在任务 id / 状态变化时恢复正文；currentTask 引用随状态轮询更新，加入依赖会覆盖用户当前选中的版本
  }, [currentTask?.id, taskStatus])
  useEffect(() => {
    if (!currentTask || !Array.isArray(currentTask.markdown)) return

    const currentVer = currentTask.markdown.find(v => v.ver_id === currentVerId)
    if (currentVer) {
      setModelName(currentVer.model_name)
      setStyle(currentVer.style)
      setCreateTime(currentVer.created_at || '')
      setSelectedContent(currentVer.content)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 仅在版本 id / 任务切换时读取版本正文；currentTask 引用变化（如状态更新）不应重置用户正在查看的内容
  }, [currentVerId, currentTask?.id])

  // 版本或任务切换时，退出依附于当前版本的视图（AI 问答 / 原文参照 / 思维导图）并回到预览顶部；
  // 首次挂载（例如从设置页返回）跳过，保留之前保存的视图状态
  const lastViewKeyRef = useRef<string | null>(null)
  useEffect(() => {
    const key = `${taskId}::${currentVerId}`
    if (lastViewKeyRef.current === null) {
      lastViewKeyRef.current = key
      return
    }
    if (lastViewKeyRef.current === key) return
    lastViewKeyRef.current = key
    if (taskId) {
      patchPreview(taskId, { showChat: false, showTranscribe: false, viewMode: 'preview' })
    }
    const viewport = markdownRef.current?.closest<HTMLElement>('[data-slot="scroll-area-viewport"]')
    if (viewport) viewport.scrollTop = 0
  }, [currentVerId, taskId, patchPreview])
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedContent)
      toast.success('已复制到剪贴板')
    } catch {
      toast.error('复制失败')
    }
  }
  const handleDownload = () => {
    const task = getCurrentTask()
    const name = task?.audioMeta.title || 'note'
    const blob = new Blob([selectedContent], { type: 'text/markdown;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${name}.md`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
  const chatConversationId = currentTask
    ? `${currentTask.id}::${currentVerId || 'single'}`
    : ''
  const chatVersionId = isMultiVersion ? currentVerId || undefined : undefined
  // 关闭搜索核实时不展示「核实转写」工序
  const verifyEnabled = currentTask?.formData?.verify_transcript === true
  const steps = verifyEnabled
    ? PIPELINE_STEPS
    : PIPELINE_STEPS.filter(step => step.key !== 'VERIFYING')
  const stepStatus =
    !steps.some(step => step.key === taskStatus) && taskStatus === 'VERIFYING'
      ? 'SUMMARIZING'
      : taskStatus

  if (status === 'loading') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-paper p-6">
        <div className="press-hero w-full max-w-4xl">
          <div className="relative z-[1]">
            <span className="press-eyebrow !mb-0 !text-ink/55">PROCESSING · NOTE PIPELINE</span>
            <div className="mt-3 flex items-center gap-4">
              <PressSpinner className="h-11 w-11" />
              <h2 className="text-[clamp(34px,4vw,52px)] font-black leading-none tracking-[-0.04em] text-ink">
                正在生成笔记
              </h2>
            </div>
            <p className="mt-4 max-w-xl text-[13px] font-semibold text-ink/70">
              正在解析视频、提取音频、转写文字并总结内容，请稍候…
            </p>
            <div className="mt-8 rounded-[20px] border-2 border-ink bg-card p-6">
              <StepBar steps={steps} currentStep={stepStatus} />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (status === 'idle') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-paper p-6">
        <div className="press-hero no-corner-ring w-full max-w-4xl !pb-10 !pt-10">
          <div className="relative z-[1] max-w-[62%] min-w-[260px]">
            <span className="inline-block rounded-[6px] bg-ink px-2.5 py-1.5 text-[10px] font-black tracking-[0.18em] text-yellow">
              READY · NEW NOTE
            </span>
            <h2 className="mt-5 text-[clamp(38px,4.6vw,60px)] font-black leading-[1.0] tracking-[-0.045em] text-ink">
              粘贴视频链接
              <br />
              开始生成笔记
            </h2>
            <p className="mt-5 max-w-[54%] min-w-[260px] text-[13px] font-semibold text-ink/70">
              支持哔哩哔哩、YouTube、抖音等视频平台。左侧填写任务，产线会自动完成下载、转写与总结。
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {['BCUT', 'WHISPER', 'GROQ', 'MARKDOWN'].map(tag => (
                <span
                  key={tag}
                  className="rounded-full border-2 border-ink bg-card px-3 py-1 text-[10px] font-black tracking-[0.1em] text-ink"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <div className="pointer-events-none absolute -bottom-16 right-2 hidden min-[1360px]:block">
            <svg viewBox="0 0 340 340" className="h-[300px] w-[300px] overflow-visible">
              <circle cx="110" cy="105" r="90" fill="none" stroke="#0A6FB5" strokeWidth="44" />
              <circle cx="246" cy="188" r="90" fill="none" stroke="#08507F" strokeWidth="44" />
            </svg>
          </div>
        </div>
      </div>
    )
  }

  if (status === 'failed' && !isMultiVersion && currentTask) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-paper p-6">
        <div className="press-card-blue relative w-full max-w-3xl overflow-hidden rounded-[30px] p-9">
          <span className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-[0_0_0_100%] bg-yellow" />
          <span className="press-eyebrow !mb-0 !text-white/60">FAILED · NOTE PIPELINE</span>
          <h2 className="relative mt-4 text-[clamp(34px,4vw,52px)] font-black leading-none tracking-[-0.04em] text-white">
            笔记生成失败
          </h2>
          {currentTask.message ? (
            <p className="relative mt-4 max-h-32 overflow-y-auto break-all rounded-xl bg-white/10 px-4 py-3 text-[12px] font-semibold leading-relaxed text-white/85">
              {currentTask.message}
            </p>
          ) : (
            <p className="relative mt-4 text-[13px] font-semibold text-white/70">
              请检查后台或稍后再试。
            </p>
          )}
          <Button
            onClick={() => retryTask(currentTask.id)}
            size="lg"
            className="press-yellow-surface relative mt-7 !bg-yellow !text-ink hover:!bg-yellow-2"
          >
            重试
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <MarkdownHeader
        currentTask={currentTask}
        isMultiVersion={isMultiVersion}
        currentVerId={currentVerId}
        setCurrentVerId={setCurrentVerId}
        modelName={modelName}
        style={style}
        noteStyles={noteStyles}
        onCopy={handleCopy}
        onDownload={handleDownload}
        createAt={createTime}
        showTranscribe={showTranscribe}
        setShowTranscribe={setShowTranscribe}
        showChat={showChat}
        setShowChat={setShowChat}
        viewMode={viewMode}
        setViewMode={setViewMode}
      />

      {viewMode === 'map' ? (
        <div className="flex w-full flex-1 overflow-hidden bg-card">
          <div className={'w-full'}>
            <MarkmapEditor
              value={selectedContent}
              height="100%"
              title={currentTask?.audioMeta?.title || '思维导图'}
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-1 gap-3 overflow-hidden bg-card p-3">
          {selectedContent && selectedContent !== 'loading' && selectedContent !== 'empty' ? (
            <>
              {showChat === 'full' && currentTask ? (
                <div className="h-full w-full">
                  <ChatPanel
                    taskId={currentTask.id}
                    conversationId={chatConversationId}
                    versionId={chatVersionId}
                    versionMarkdown={selectedContent}
                    mode="full"
                    onModeChange={setShowChat}
                  />
                </div>
              ) : (
              <>
              <ScrollArea className="press-preview-scroll min-w-0 flex-1">
                <div className="pl-1 pr-4">
                  <VideoBanner
                    audioMeta={currentTask?.audioMeta}
                    videoUrl={currentTask?.formData?.video_url}
                  />
                </div>
                <div
                  ref={markdownRef}
                  onClick={handleMarkdownClick}
                  className={'press-markdown w-full pl-1 pr-4'}
                >
                  <ReactMarkdown
                    remarkPlugins={remarkPlugins}
                    rehypePlugins={rehypePlugins}
                    components={markdownComponents}
                  >
                    {normalizeScreenshotBlocks(
                      selectedContent.replace(/^>\s*来源链接：[^\n]*\n*/m, ''),
                    )}
                  </ReactMarkdown>
                </div>
              </ScrollArea>
              {showTranscribe && (
                <div className={'h-full w-2/4 shrink-0'}>
                  <TranscriptViewer />
                </div>
              )}
              {showChat === 'half' && currentTask && (
                <div className="h-full w-1/2 shrink-0">
                  <ChatPanel
                    taskId={currentTask.id}
                    conversationId={chatConversationId}
                    versionId={chatVersionId}
                    versionMarkdown={selectedContent}
                    mode="half"
                    onModeChange={setShowChat}
                  />
                </div>
              )}
              </>
              )}
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <div className="press-hero w-full max-w-2xl">
                <div className="relative z-[1] flex items-center gap-5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[20px] bg-blue text-white">
                    <ArrowRight className="h-8 w-8" />
                  </div>
                  <div>
                    <span className="press-eyebrow !mb-0 !text-ink/55">WAITING · INPUT</span>
                    <p className="mt-1.5 text-xl font-black tracking-[-0.02em] text-ink">
                      输入视频链接并点击“生成笔记”
                    </p>
                    <p className="mt-1 text-xs font-semibold text-ink/65">
                      支持哔哩哔哩、YouTube 等视频网站
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
})

MarkdownViewer.displayName = 'MarkdownViewer'

export default MarkdownViewer
