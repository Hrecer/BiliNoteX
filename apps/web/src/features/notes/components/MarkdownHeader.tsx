'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Copy, Download, BrainCircuit, MessageSquare, Ellipsis, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { noteFormats, formatReasoningLevel } from '@/constants/note'
import { videoPlatforms } from '@/constants/platform'
import { resolveModelDisplayName, resolveProviderDisplayName } from '@/lib/api/modelConfig'
import type { NoteMeta, RunInfo, Task } from '@/stores/taskStore'

interface VersionNote {
  ver_id: string
  model_name?: string
  style?: string
  created_at?: string
  meta?: NoteMeta
  run_info?: RunInfo
}

interface NoteHeaderProps {
  currentTask?: Task | null
  isMultiVersion: boolean
  currentVerId: string
  setCurrentVerId: (id: string) => void
  modelName: string
  style: string
  noteStyles: readonly { value: string; label: string }[]
  onCopy: () => void
  onDownload: () => void
  createAt?: string | Date
  showTranscribe: boolean
  setShowTranscribe: (show: boolean) => void
  showChat?: false | 'half' | 'full'
  setShowChat?: (mode: false | 'half' | 'full') => void
  viewMode: 'map' | 'preview'
  setViewMode: (mode: 'map' | 'preview') => void
}

const qualityLabels: Record<string, string> = {
  fast: '快速',
  medium: '标准',
  slow: '精细',
}

const MetaRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="press-meta-row">
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
)

export function MarkdownHeader({
  currentTask,
  isMultiVersion,
  currentVerId,
  setCurrentVerId,
  modelName,
  style,
  noteStyles,
  onCopy,
  onDownload,
  createAt,
  showTranscribe,
  setShowTranscribe,
  showChat,
  setShowChat,
  viewMode,
  setViewMode,
}: NoteHeaderProps) {
  const [copied, setCopied] = useState(false)
  const [metaOpen, setMetaOpen] = useState(false)
  const [metaUrlCopied, setMetaUrlCopied] = useState(false)

  useEffect(() => {
    let timer: NodeJS.Timeout
    if (copied) {
      timer = setTimeout(() => setCopied(false), 2000)
    }
    return () => clearTimeout(timer)
  }, [copied])

  // 切换版本时关闭上一版本留下的元数据弹层与复制状态
  useEffect(() => {
    setMetaOpen(false)
    setCopied(false)
    setMetaUrlCopied(false)
  }, [currentVerId])

  const handleCopy = () => {
    onCopy()
    setCopied(true)
  }

  const copyMetaUrl = async (url: string) => {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setMetaUrlCopied(true)
      setTimeout(() => setMetaUrlCopied(false), 1500)
      toast.success('已复制视频链接')
    } catch {
      toast.error('复制失败，请手动复制')
    }
  }

  const styleName = noteStyles.find(v => v.value === style)?.label || style

  const versions: VersionNote[] = Array.isArray(currentTask?.markdown)
    ? currentTask!.markdown
    : []
  const totalVersions = versions.length
  const currentVersionIndex = versions.findIndex(v => v.ver_id === currentVerId)
  const currentVersion = currentVersionIndex !== -1 ? versions[currentVersionIndex] : null
  const versionLabel = (index: number) => `第 ${totalVersions - index} 版`
  const taskForm: NoteMeta = currentTask?.formData || {}
  const meta: NoteMeta = currentVersion?.meta || taskForm
  const metaModelRaw = currentVersion?.model_name || meta.model_name || modelName
  const [modelLabel, setModelLabel] = useState(metaModelRaw || '')
  // 请求与任务里存的是模型 id，界面统一展示配置的「显示名称」
  useEffect(() => {
    let alive = true
    if (!metaModelRaw) {
      setModelLabel('')
      return
    }
    resolveModelDisplayName(metaModelRaw, meta.provider_id).then(label => {
      if (alive) setModelLabel(label)
    })
    return () => {
      alive = false
    }
  }, [metaModelRaw, meta.provider_id])
  const [providerLabel, setProviderLabel] = useState(meta.provider_id || '')
  // 供应商同样展示显示名称，解析不到时回退原始 id
  useEffect(() => {
    let alive = true
    if (!meta.provider_id) {
      setProviderLabel('')
      return
    }
    resolveProviderDisplayName(meta.provider_id).then(label => {
      if (alive) setProviderLabel(label)
    })
    return () => {
      alive = false
    }
  }, [meta.provider_id, currentVerId])
  // 处理流程取自本轮实际运行记录（与左侧表单设置无关，旧任务没有记录）
  const runInfo = isMultiVersion ? currentVersion?.run_info : currentTask?.run_info
  const transcriptSourceText = (() => {
    const source = runInfo?.transcript_source
    if (!source) return '—'
    if (source === 'platform_subtitles') return '平台字幕'
    const engineLabels: Record<string, string> = {
      'fast-whisper': 'fast-whisper',
      bcut: 'Bcut',
      groq: 'Groq',
    }
    const engine = runInfo?.transcriber_type
      ? engineLabels[runInfo.transcriber_type] || runInfo.transcriber_type
      : ''
    const size = runInfo?.transcriber_model_size ? ` · ${runInfo.transcriber_model_size}` : ''
    if (source === 'audio_transcribe') return `音频转写${engine ? ` · ${engine}${size}` : ''}`
    if (source === 'cache') return `转写缓存${engine ? ` · ${engine}${size}` : ''}`
    return source
  })()
  const verifyStatusText = (() => {
    const verify = runInfo?.verify
    const status = verify?.status
    if (status === 'applied') {
      if (typeof verify?.changed_segments === 'number') {
        const total =
          typeof verify?.total_segments === 'number' ? `/${verify.total_segments}` : ''
        return `已执行 · 修正 ${verify.changed_segments}${total} 段`
      }
      return '已执行'
    }
    if (status === 'cached') return '已执行 · 使用校正缓存'
    if (status === 'failed') return '执行失败 · 使用原始转写'
    if (status === 'skipped') return '未执行 · 本次已关闭'
    if (status === 'disabled') return '未执行 · 环境变量关闭'
    return '—'
  })()
  const metaStyle = currentVersion?.style || meta.style || style
  const metaCreated = currentVersion?.created_at || createAt
  const metaReasoning = meta.reasoning_level || ''
  const metaQuality = meta.quality || ''
  const metaPlatform = meta.platform || currentTask?.platform || ''
  const metaUrl = meta.video_url || ''
  const metaFormats: string[] = Array.isArray(meta.format) ? meta.format : []
  const metaExtras = meta.extras || ''
  const metaVideoUnderstanding = !!meta.video_understanding || metaFormats.includes('screenshot')
  const metaVerifyTranscript = meta.verify_transcript === true
  const metaInterval = meta.video_interval
  const metaGrid = Array.isArray(meta.grid_size) ? meta.grid_size : []
  const isHttpUrl = /^https?:\/\//i.test(metaUrl)
  const metaStyleLabel =
    noteStyles.find(item => item.value === metaStyle)?.label || metaStyle || '—'
  const metaPlatformLabel =
    videoPlatforms.find(item => item.value === metaPlatform)?.label || metaPlatform || '—'
  const metaFormatLabels = metaFormats.map(
    value => noteFormats.find(item => item.value === value)?.label || value,
  )
  const metaVideoUnderstandingText = metaVideoUnderstanding
    ? `开启${metaInterval ? ` · 每 ${metaInterval} 秒` : ''}${metaGrid.length >= 2 ? ` · 拼图 ${metaGrid[0]}×${metaGrid[1]}` : ''}`
    : '关闭'
  const metaTitle = currentTask?.audioMeta?.title || ''
  const formatVersionTime = (date: string | undefined) => {
    if (!date) return ''
    const d = new Date(date)
    if (isNaN(d.getTime())) return ''
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  const formatDate = (date: string | Date | undefined) => {
    if (!date) return ''
    const d = typeof date === 'string' ? new Date(date) : date
    if (isNaN(d.getTime())) return ''
    return d
      .toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
      .replace(/\//g, '-')
  }

  return (
    <div className="markdown-note-header sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-card px-4 py-3">
      {/* 左侧区域：版本 + 标签 + 创建时间 */}
      <div className="markdown-note-header-left flex min-w-0 flex-1 items-center gap-2">
        {isMultiVersion && (
          <Select value={currentVerId} onValueChange={setCurrentVerId}>
            <SelectTrigger className="markdown-note-version shrink-0 !rounded-full">
              <div className="flex items-center">
                {currentVersionIndex !== -1 ? versionLabel(currentVersionIndex) : '版本'}
              </div>
            </SelectTrigger>

            <SelectContent className="markdown-version-content" align="start">
              {versions.map((v, idx) => {
                const versionStyle =
                  noteStyles.find(item => item.value === v.style)?.label || v.style || ''
                const meta = [versionStyle, formatVersionTime(v.created_at)]
                  .filter(Boolean)
                  .join(' · ')
                return (
                  <SelectItem key={v.ver_id} value={v.ver_id}>
                    <span className="markdown-version-item">
                      <span className="markdown-version-main">{versionLabel(idx)}</span>
                      {idx === 0 && <span className="markdown-version-badge">最新</span>}
                      {meta && <span className="markdown-version-meta">{meta}</span>}
                    </span>
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        )}

        <Popover open={metaOpen} onOpenChange={setMetaOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="press-meta-btn"
              aria-label="查看生成元数据"
              aria-expanded={metaOpen}
            >
              <Ellipsis className="press-meta-icon" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            sideOffset={6}
            collisionPadding={12}
            onOpenAutoFocus={event => event.preventDefault()}
            className="press-meta-popover"
          >
            <div className="press-meta-head">
              <span className="press-meta-title">生成元数据</span>
              <span className="press-meta-version">
                {currentVersionIndex !== -1 ? versionLabel(currentVersionIndex) : '当前笔记'}
                {currentVersionIndex === 0 && ' · 最新'}
              </span>
            </div>
            <div className="press-meta-scroll">
              <section className="press-meta-section">
                <h3>生成配置</h3>
                <dl>
                  <MetaRow label="模型">{modelLabel || '—'}</MetaRow>
                  <MetaRow label="供应商">{providerLabel || '—'}</MetaRow>
                  <MetaRow label="推理档位">{formatReasoningLevel(metaReasoning) || '—'}</MetaRow>
                  <MetaRow label="笔记风格">{metaStyleLabel}</MetaRow>
                  <MetaRow label="画质">{qualityLabels[metaQuality] || metaQuality || '—'}</MetaRow>
                  <MetaRow label="生成时间">{formatDate(metaCreated) || '—'}</MetaRow>
                </dl>
              </section>
              <section className="press-meta-section">
                <h3>处理流程</h3>
                <dl>
                  <MetaRow label="转录方式">{transcriptSourceText}</MetaRow>
                  <MetaRow label="核实状态">{verifyStatusText}</MetaRow>
                  {typeof runInfo?.elapsed_seconds === 'number' && (
                    <MetaRow label="总耗时">{runInfo.elapsed_seconds} 秒</MetaRow>
                  )}
                </dl>
              </section>
              <section className="press-meta-section">
                <h3>来源与左侧设置</h3>
                <dl>
                  <MetaRow label="平台">{metaPlatformLabel}</MetaRow>
                  <MetaRow label="视频链接">
                    {metaUrl ? (
                      <span className="press-meta-link-row">
                        {isHttpUrl ? (
                          <a
                            href={metaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="press-meta-link"
                          >
                            <span className="press-meta-link-text">{metaUrl}</span>
                          </a>
                        ) : (
                          <span className="press-meta-link-text">{metaUrl}</span>
                        )}
                        <button
                          type="button"
                          className="press-meta-copy"
                          onClick={() => copyMetaUrl(metaUrl)}
                          aria-label="复制视频链接"
                        >
                          {metaUrlCopied ? (
                            <Check strokeWidth={3} />
                          ) : (
                            <Copy />
                          )}
                        </button>
                      </span>
                    ) : (
                      '—'
                    )}
                  </MetaRow>
                  {metaTitle && <MetaRow label="视频标题">{metaTitle}</MetaRow>}
                  <MetaRow label="笔记格式">
                    {metaFormatLabels.length ? (
                      <span className="press-meta-tags">
                        {metaFormatLabels.map(label => (
                          <span key={label} className="press-meta-tag">
                            {label}
                          </span>
                        ))}
                      </span>
                    ) : (
                      '—'
                    )}
                  </MetaRow>
                  <MetaRow label="视频理解">{metaVideoUnderstandingText}</MetaRow>
                  <MetaRow label="搜索核实">{metaVerifyTranscript ? '开启' : '关闭'}</MetaRow>
                  <MetaRow label="备注">
                    {metaExtras ? <span className="press-meta-notes">{metaExtras}</span> : '—'}
                  </MetaRow>
                </dl>
              </section>
            </div>
          </PopoverContent>
        </Popover>

        {styleName && (
          <span className="markdown-note-header-style markdown-note-pill press-pill is-warn shrink-0">
            {styleName}
          </span>
        )}

        {createAt && (
          <span className="markdown-note-header-time shrink-0 whitespace-nowrap text-[10.5px] font-semibold tracking-[-0.01em] text-ink-3">
            创建时间: {formatDate(createAt)}
          </span>
        )}
      </div>

      {/* 右侧操作按钮 */}
      <div className="markdown-note-header-actions flex shrink-0 items-center gap-1">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={() => {
                  const next = viewMode !== 'map'
                  setViewMode(next ? 'map' : 'preview')
                  // 思维导图 / 原文参照 / AI 问答三者互斥，只能打开一个
                  if (next) {
                    setShowTranscribe(false)
                    if (setShowChat) setShowChat(false)
                  }
                }}
                variant={viewMode === 'map' ? 'default' : 'ghost'}
                aria-pressed={viewMode === 'map'}
                size="sm"
                className="h-8 px-2.5"
              >
                <BrainCircuit className="mr-1.5 h-4 w-4" />
                <span className="text-xs">思维导图</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>思维导图</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button onClick={handleCopy} variant="ghost" size="sm" className="h-8 px-2.5">
                <Copy className="mr-1.5 h-4 w-4" />
                <span className="text-xs">{copied ? '已复制' : '复制'}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>复制内容</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button onClick={onDownload} variant="ghost" size="sm" className="h-8 px-2.5">
                <Download className="mr-1.5 h-4 w-4" />
                <span className="text-xs">导出</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>下载为 Markdown 文件</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={() => {
                  const next = !showTranscribe
                  setShowTranscribe(next)
                  // 思维导图 / 原文参照 / AI 问答三者互斥，只能打开一个
                  if (next) {
                    setViewMode('preview')
                    if (setShowChat) setShowChat(false)
                  }
                }}
                variant={showTranscribe ? 'default' : 'ghost'}
                aria-pressed={showTranscribe}
                size="sm"
                className="h-8 px-2.5"
              >
                {/*<Download className="mr-1.5 h-4 w-4" />*/}
                <span className="text-xs">原文参照</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>原文参照</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        {setShowChat && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={() => {
                    const next = !showChat
                    setShowChat(next ? 'half' : false)
                    // 思维导图 / 原文参照 / AI 问答三者互斥，只能打开一个
                    if (next) {
                      setViewMode('preview')
                      setShowTranscribe(false)
                    }
                  }}
                  variant={showChat ? 'default' : 'ghost'}
                  aria-pressed={!!showChat}
                  size="sm"
                  className="h-8 px-2.5"
                >
                  <MessageSquare className="mr-1.5 h-4 w-4" />
                  <span className="text-xs">AI 问答</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>基于笔记内容的 AI 问答</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
    </div>
  )
}
