/* NoteForm.tsx ---------------------------------------------------- */
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useForm, useWatch, type FieldErrors, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

import {
  ArrowRight,
  Check,
  Copy,
  Cpu,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  ListTree,
  Minus,
  Plus,
  ScanEye,
  Sparkles,
  FolderOpen,
  type LucideIcon,
} from 'lucide-react'
import { generateNote } from '@/lib/api/note'
import { uploadFile } from '@/lib/api/upload'
import { useTaskStore } from '@/stores/taskStore'
import { getModelConfig, type ModelProviderConfig } from '@/lib/api/modelConfig'
import { Button } from '@/components/ui/button'
import PressSpinner from '@/components/PressSpinner'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { noteStyles, noteFormats, formatReasoningLevel } from '@/constants/note'
import { videoPlatforms } from '@/constants/platform'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

/* -------------------- 校验 Schema -------------------- */
/** 用户粘贴的链接常缺协议头（如 bilibili.com/...），无任何 scheme 时自动补 https:// */
const withScheme = (url: string) => (/^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `https://${url}`)

const formSchema = z
  .object({
    video_url: z.string(),
    platform: z.string().nonempty('请选择平台'),
    quality: z.enum(['fast', 'medium', 'slow']),
    screenshot: z.boolean().optional(),
    link: z.boolean().optional(),
    model_name: z.string().nonempty('请选择模型'),
    provider_id: z.string(),
    reasoning_level: z.string().optional(),
    format: z.array(z.string()).default([]),
    style: z.string().nonempty('请选择笔记生成风格'),
    extras: z.string().optional(),
    video_understanding: z.boolean().optional(),
    verify_transcript: z.boolean().optional(),
    video_interval: z.coerce.number().min(1).max(30).default(6).optional(),
    grid_size: z
      .tuple([z.coerce.number().min(1).max(10), z.coerce.number().min(1).max(10)])
      .default([2, 2])
      .optional(),
  })
  .superRefine(({ video_url, platform }, ctx) => {
    if (platform === 'local') {
      if (!video_url) {
        ctx.addIssue({ code: 'custom', message: '本地视频路径不能为空', path: ['video_url'] })
      }
    }
    else {
      if (!video_url) {
        ctx.addIssue({ code: 'custom', message: '视频链接不能为空', path: ['video_url'] })
      }
      else {
        try {
          const url = new URL(withScheme(video_url))
          if (!['http:', 'https:'].includes(url.protocol))
            throw new Error()
        }
        catch {
          ctx.addIssue({ code: 'custom', message: '请输入正确的视频链接', path: ['video_url'] })
        }
      }
    }
  })

export type NoteFormValues = z.infer<typeof formSchema>

const defaultNoteValues: NoteFormValues = {
  video_url: '',
  platform: 'bilibili',
  quality: 'medium',
  model_name: '',
  provider_id: '',
  reasoning_level: '',
  format: [],
  style: 'minimal',
  extras: '',
  video_understanding: false,
  verify_transcript: false,
  video_interval: 6,
  grid_size: [2, 2],
}

// 仅保存在内存中的表单草稿：按任务 / 新草稿分别保存，路由切换（如去设置页再回来）不丢失，刷新/关闭应用后清空
const NEW_DRAFT_KEY = '__new_draft__'
const noteFormMemory: Record<string, Partial<NoteFormValues>> = {}
let noteFormMemoryKey: string | null = null
// 各平台临时记录各自填过的链接/路径，生成后清空
type PlatformDraft = { url: string; localUploaded?: boolean }
let platformDraftMemory: Record<string, PlatformDraft> = {}

/* -------------------- 可复用子组件 -------------------- */
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

const FormSection = ({
  title,
  meta,
  metaActive = false,
  children,
}: {
  title: string
  meta?: ReactNode
  metaActive?: boolean
  children: ReactNode
}) => (
  <section className="press-form-sec">
    <div className="press-form-head">
      <h2 className="press-form-head-title">{title}</h2>
      {meta != null && meta !== '' && (
        <span className={cn('press-form-tag', metaActive && 'is-on')}>{meta}</span>
      )}
    </div>
    {children}
  </section>
)

const NumberStepper = ({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: number
  min: number
  max: number
  onChange: (v: number) => void
  label: string
}) => (
  <div className="press-stepper">
    <button
      type="button"
      className="press-stepper-btn"
      disabled={value <= min}
      aria-label={`${label}减少`}
      onClick={() => onChange(clamp(value - 1, min, max))}
    >
      <Minus className="h-3.5 w-3.5" />
    </button>
    <input
      data-slot="input"
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      aria-label={label}
      value={value}
      onChange={e => {
        const n = Number.parseInt(e.target.value, 10)
        onChange(Number.isNaN(n) ? min : clamp(n, min, max))
      }}
      className="press-stepper-input"
    />
    <button
      type="button"
      className="press-stepper-btn"
      disabled={value >= max}
      aria-label={`${label}增加`}
      onClick={() => onChange(clamp(value + 1, min, max))}
    >
      <Plus className="h-3.5 w-3.5" />
    </button>
  </div>
)

const formatIcons: Record<string, LucideIcon> = {
  toc: ListTree,
  link: ExternalLink,
  screenshot: ImageIcon,
  summary: Sparkles,
}

const FormatToggles = ({
  value = [],
  onChange,
  disabledMap,
}: {
  value?: string[]
  onChange: (v: string[]) => void
  disabledMap: Record<string, boolean>
}) => (
  <div className="press-format-grid" role="group" aria-label="笔记格式">
    {noteFormats.map(({ label, value: v }) => {
      const Icon = formatIcons[v] ?? Check
      const active = value.includes(v)
      const disabled = !!disabledMap[v]
      return (
        <button
          key={v}
          type="button"
          aria-pressed={active}
          disabled={disabled}
          onClick={() => onChange(active ? value.filter(x => x !== v) : [...value, v])}
          className={cn('press-format-tile', active && 'is-active press-yellow-surface')}
        >
          <span className="press-format-tile-icon">
            <Icon className="h-3.5 w-3.5" />
          </span>
          <span className="press-format-tile-label">{label}</span>
          <span className="press-format-tile-mark" aria-hidden="true">
            {active && <Check className="h-3 w-3" strokeWidth={3.2} />}
          </span>
        </button>
      )
    })}
  </div>
)

/* -------------------- 主组件 -------------------- */
const NoteForm = () => {
  const navigate = useNavigate()
  const [isUploading, setIsUploading] = useState(false)
  const [uploadSuccess, setUploadSuccess] = useState(false)
  const [urlCopied, setUrlCopied] = useState(false)
  /* ---- 全局状态 ---- */
  const { addPendingTask, currentTaskId, setCurrentTask, getCurrentTask, retryTask } =
    useTaskStore()
  const [modelCatalog, setModelCatalog] = useState<ModelProviderConfig | null>(null)

  const modelOptions = useMemo(
    () =>
      (modelCatalog?.providers || []).filter(provider => provider.enabled !== false).flatMap(provider =>
        provider.models
          .filter(model => model.enabled)
          .map(model => ({
            value: `${provider.id}::${model.id}`,
            providerId: provider.id,
            providerName: provider.name,
            model,
          })),
      ),
    [modelCatalog],
  )

  /* ---- 表单 ---- */
  const form = useForm<NoteFormValues>({
    resolver: zodResolver(formSchema) as Resolver<NoteFormValues>,
    defaultValues: {
      ...defaultNoteValues,
      ...(noteFormMemoryKey ? noteFormMemory[noteFormMemoryKey] : undefined),
    },
  })
  const currentTask = getCurrentTask()

  // 恢复某个任务 / 草稿的配置时，同步各平台临时链接与上传完成态
  const syncPlatformDraftMemory = (values: NoteFormValues) => {
    const url = values.video_url || ''
    const uploaded = values.platform === 'local' && url.startsWith('/uploads/')
    platformDraftMemory[values.platform] = {
      url,
      localUploaded: values.platform === 'local' ? uploaded : undefined,
    }
    setUploadSuccess(uploaded)
  }

  /* ---- 派生状态（只 watch 一次，提高性能） ---- */
  const platform = useWatch({ control: form.control, name: 'platform' }) as string
  const videoUnderstandingEnabled = useWatch({ control: form.control, name: 'video_understanding' })
  const videoUrl = (useWatch({ control: form.control, name: 'video_url' }) as string) || ''
  const selectedProviderId = useWatch({ control: form.control, name: 'provider_id' })
  const selectedModelName = useWatch({ control: form.control, name: 'model_name' })
  const watchedFormats = useWatch({ control: form.control, name: 'format' })
  // ?? [] 每次都会生成新数组，用 useMemo 稳定引用，避免副作用依赖反复变化
  const selectedFormats = useMemo(() => watchedFormats ?? [], [watchedFormats])
  const selectedOption = modelOptions.find(
    option =>
      option.providerId === selectedProviderId && option.model.id === selectedModelName,
  )
  // 视频理解需要多模态模型：优先按模型配置的「视觉」能力判断，未配置时按模型名启发式
  const selectedModelSupportsImage = (() => {
    if (!selectedOption) return false
    const format = selectedOption.model.input_format
    if (format && typeof format.supportsImage === 'boolean') return format.supportsImage
    return /(vision|vl|image|omni)/i.test(selectedOption.model.id)
  })()
  // 原片跳转依赖视频理解：仅在视频理解开启、非本地平台且已填视频链接时可用
  const linkFormatAvailable =
    !!videoUnderstandingEnabled && platform !== 'local' && !!videoUrl.trim()
  const editing = currentTask && currentTask.id
  const hasReasoning = !!(selectedOption && selectedOption.model.reasoning_levels.length > 0)
  const activePlatform = videoPlatforms.find(p => p.value === platform)

  const goModelAdd = () => {
    navigate('/settings/model')
  }
  // 选中目录配置的默认模型（无默认时取第一个可用模型）
  const applyDefaultModelFromCatalog = (cfg: ModelProviderConfig) => {
    const provider =
      cfg.providers.find(p => p.id === cfg.default?.provider_id && p.enabled !== false) ||
      cfg.providers.find(p => p.enabled !== false && p.models.some(m => m.enabled))
    const model =
      provider?.models.find(m => m.id === cfg.default?.model_name && m.enabled) ||
      provider?.models.find(m => m.enabled)
    if (!provider || !model) return
    const level =
      cfg.default?.reasoning_level &&
      model.reasoning_levels.includes(cfg.default.reasoning_level)
        ? cfg.default.reasoning_level
        : model.default_reasoning_level || ''
    form.setValue('provider_id', provider.id)
    form.setValue('model_name', model.id)
    form.setValue('reasoning_level', level)
  }
  /* ---- 副作用 ---- */
  useEffect(() => {
    let alive = true
    getModelConfig()
      .then(cfg => {
        if (!alive) return
        setModelCatalog(cfg)
        if (getCurrentTask()) return
        const currentProviderId = form.getValues('provider_id')
        const currentModelName = form.getValues('model_name')
        const keepDraftModel =
          !!currentProviderId &&
          !!currentModelName &&
          cfg.providers.some(
            p =>
              p.enabled !== false &&
              p.id === currentProviderId &&
              p.models.some(m => m.enabled && m.id === currentModelName),
          )
        if (keepDraftModel) return
        applyDefaultModelFromCatalog(cfg)
      })
      .catch(() => toast.error('读取模型配置失败'))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- applyDefaultModelFromCatalog 每次渲染重建，加入依赖会重复触发配置加载与 setState；form/getCurrentTask 为稳定引用已加入
  }, [form, getCurrentTask])
  // 切换任务 / 新建草稿时，先保存离开的上下文（watch 已持续写入），再恢复目标上下文的配置：
  // 有内存草稿就用草稿，否则任务用生成时的快照、新草稿沿用当前设置（仅清空链接与备注）
  useEffect(() => {
    const key = currentTaskId ?? NEW_DRAFT_KEY
    if (noteFormMemoryKey === key) return
    noteFormMemoryKey = key

    // 清理已删除任务遗留的内存草稿
    const aliveIds = new Set(useTaskStore.getState().tasks.map(t => t.id))
    for (const storedKey of Object.keys(noteFormMemory)) {
      if (storedKey !== NEW_DRAFT_KEY && !aliveIds.has(storedKey)) {
        delete noteFormMemory[storedKey]
      }
    }

    const saved = noteFormMemory[key]
    if (saved) {
      const next = { ...defaultNoteValues, ...saved } as NoteFormValues
      form.reset(next)
      syncPlatformDraftMemory(next)
      return
    }

    if (currentTask) {
      const { formData } = currentTask
      const resetValues: NoteFormValues = {
        ...defaultNoteValues,
        platform: formData.platform || 'bilibili',
        video_url: formData.video_url || '',
        model_name: formData.model_name || '',
        provider_id: formData.provider_id || '',
        reasoning_level: formData.reasoning_level || '',
        style: noteStyles.some(item => item.value === formData.style) ? formData.style! : 'minimal',
        quality: (formData.quality as NoteFormValues['quality']) || 'medium',
        extras: formData.extras || '',
        screenshot: formData.screenshot ?? false,
        link: formData.link ?? false,
        video_understanding: formData.video_understanding ?? false,
        verify_transcript: formData.verify_transcript ?? false,
        video_interval: formData.video_interval ?? 6,
        grid_size: (formData.grid_size as [number, number] | undefined) ?? [2, 2],
        format: formData.format ?? [],
      }
      form.reset(resetValues)
      noteFormMemory[key] = { ...resetValues }
      syncPlatformDraftMemory(resetValues)
      return
    }

    const next: NoteFormValues = { ...form.getValues(), video_url: '', extras: '' }
    form.reset(next)
    noteFormMemory[key] = { ...next }
    platformDraftMemory = {}
    setUploadSuccess(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 仅任务 id / formData 变化时恢复表单；currentTask 引用随状态更新而变，加入依赖会覆盖用户输入
  }, [currentTaskId, currentTask?.formData, form])

  // 持续把表单值同步到当前上下文的内存草稿
  useEffect(() => {
    const subscription = form.watch(values => {
      const key = noteFormMemoryKey ?? NEW_DRAFT_KEY
      noteFormMemory[key] = { ...(values as Partial<NoteFormValues>) }
    })
    return () => subscription.unsubscribe()
  }, [form])

  // 依赖项不可用时自动取消对应勾选，避免出现「禁用但仍勾选」的残留状态
  useEffect(() => {
    const blocked = new Set<string>()
    if (!videoUnderstandingEnabled) blocked.add('screenshot')
    if (!linkFormatAvailable) blocked.add('link')
    if (!selectedFormats.some(v => blocked.has(v))) return
    form.setValue(
      'format',
      selectedFormats.filter(v => !blocked.has(v)),
    )
  }, [videoUnderstandingEnabled, linkFormatAvailable, selectedFormats, form])

  // 当前模型未开启「视觉」能力时，强制关闭视频理解（截图格式会随上一条规则一并移除）
  useEffect(() => {
    if (!selectedModelSupportsImage && form.getValues('video_understanding')) {
      form.setValue('video_understanding', false)
    }
  }, [selectedModelSupportsImage, form])

  /* ---- 帮助函数 ---- */
  const isGenerating = () => !['SUCCESS', 'FAILED', undefined].includes(getCurrentTask()?.status)
  const generating = isGenerating()
  const waitForClipboardDecision = async () => {
    let status: PermissionStatus | null = null
    try {
      status = await navigator.permissions.query({ name: 'clipboard-read' as PermissionName })
    } catch {
      return
    }
    if (status.state !== 'prompt') return
    // 首次点击时浏览器会弹出剪贴板授权气泡，气泡抢走焦点会让本次读取被拒；
    // 等用户在气泡里做出选择（或焦点回到页面）后，再重新读取即可。
    await new Promise<void>(resolve => {
      let done = false
      const finish = () => {
        if (done) return
        done = true
        status!.removeEventListener('change', onPermissionChange)
        window.removeEventListener('focus', onFocus)
        clearTimeout(timer)
        resolve()
      }
      const onPermissionChange = () => {
        if (status!.state !== 'prompt') finish()
      }
      const onFocus = () => {
        if (document.hasFocus()) finish()
      }
      const timer = setTimeout(finish, 20000)
      status!.addEventListener('change', onPermissionChange)
      window.addEventListener('focus', onFocus)
    })
  }
  const pasteFromClipboard = async (onChange: (value: string) => void) => {
    try {
      let text: string
      try {
        text = await navigator.clipboard.readText()
      } catch (err: unknown) {
        const error = err as { name?: string } | null | undefined
        if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
          await waitForClipboardDecision()
          text = await navigator.clipboard.readText()
        } else {
          throw err
        }
      }
      text = text.trim()
      if (!text) {
        toast.error('剪贴板没有内容')
        return
      }
      onChange(text)
    } catch (err: unknown) {
      const error = err as { name?: string } | null | undefined
      if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
        toast.error('剪贴板权限未开启，请在地址栏左侧允许后重试')
      } else {
        toast.error('无法读取剪贴板')
      }
    }
  }
  const copyVideoUrl = async (value: string) => {
    const text = (value || '').trim()
    if (!text) {
      toast.error('没有可复制的链接')
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      setUrlCopied(true)
      setTimeout(() => setUrlCopied(false), 1500)
      toast.success('已复制链接')
    } catch {
      toast.error('复制失败，请手动复制')
    }
  }
  const handleFileUpload = async (file: File, cb: (url: string) => void) => {
    const formData = new FormData()
    formData.append('file', file)
    setIsUploading(true)
    setUploadSuccess(false)

    try {
      const data = await uploadFile(formData)
      cb(data.url)
      platformDraftMemory.local = { url: data.url, localUploaded: true }
      setUploadSuccess(true)
    } catch (err) {
      console.error('读取本地文件失败:', err)
    } finally {
      setIsUploading(false)
    }
  }

  const onSubmit = async (values: NoteFormValues) => {
    const payload: NoteFormValues & { task_id?: string } = {
      ...values,
      video_url:
        values.platform === 'local' ? values.video_url : withScheme(values.video_url || ''),
      verify_transcript: values.verify_transcript === true,
      task_id: currentTaskId || undefined,
    }
    if (currentTaskId) {
      await retryTask(currentTaskId, payload)
      platformDraftMemory = {}
      return
    }

    try {
      const data = await generateNote(payload)
      if (!data) return
      addPendingTask(data.task_id, values.platform, payload)
      platformDraftMemory = {}
      // 配置已随任务提交，草稿上下文只保留设置，下次新建从空链接开始
      const draftSaved = noteFormMemory[NEW_DRAFT_KEY]
      if (draftSaved) {
        noteFormMemory[NEW_DRAFT_KEY] = { ...draftSaved, video_url: '', extras: '' }
      }
    } catch (e: unknown) {
      const error = e as { data?: { reason?: string } } | null | undefined
      // FFmpeg 门禁：未安装 ffmpeg。引导用户去部署监控页查看安装指引。
      if (error?.data?.reason === 'ffmpeg_not_ready') {
        toast.error('未检测到 FFmpeg，请先安装，并将安装路径写入 .env 的 FFMPEG_BIN_PATH')
        navigate('/settings/monitor')
        return
      }
      // 就绪门禁：本地转写模型尚未就绪。后端返回 reason='transcriber_model_not_ready'，
      // 引导用户去「设置 → 音频转写配置」查看下载指引，而不是留一个静默失败的任务。
      if (error?.data?.reason === 'transcriber_model_not_ready') {
        toast.error('转写模型尚未就绪，请先去「音频转写配置」页查看下载指引')
        navigate('/settings/transcriber')
        return
      }
      // 其余错误：axios 拦截器已经弹过 toast，这里只兜底不让 promise 变成未处理 rejection
      console.error('提交任务失败：', e)
    }
  }
  const onInvalid = (errors: FieldErrors<NoteFormValues>) => {
    console.warn('表单校验失败：', errors)
  }
  const handleCreateNew = () => {
    // 新建笔记：仅「视频来源」回默认（平台/链接/上传态），其余设置复制点击时所在界面的配置
    noteFormMemoryKey = NEW_DRAFT_KEY
    const next: NoteFormValues = {
      ...form.getValues(),
      platform: 'bilibili',
      video_url: '',
    }
    form.reset(next)
    noteFormMemory[NEW_DRAFT_KEY] = { ...next }
    platformDraftMemory = {}
    setUploadSuccess(false)
    setCurrentTask(null)
  }
  const FormButton = () => {
    const label = generating ? '正在生成…' : editing ? '重新生成' : '生成笔记'

    return (
      <div className="press-form-actions">
        <Button
          type="submit"
          className={cn('press-submit', editing ? 'min-w-0 flex-1' : 'w-full')}
          disabled={generating}
        >
          {generating && <PressSpinner className="size-[18px]" />}
          <span>{label}</span>
          {!generating && <ArrowRight className="h-4 w-4" />}
        </Button>

        {editing && (
          <Button
            type="button"
            variant="outline"
            className="press-submit-ghost shrink-0"
            onClick={handleCreateNew}
          >
            <Plus className="h-4 w-4" />
            新建笔记
          </Button>
        )}
      </div>
    )
  }

  /* -------------------- 渲染 -------------------- */
  return (
    <div className="press-form-dark flex h-full min-h-0 w-full flex-col">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit, onInvalid)}
          className="press-note-form flex h-full min-h-0 flex-col"
        >
          {/* 顶部提交：固定于滚动区域之外 */}
          <div className="press-form-top">
            <FormButton />
          </div>

          <ScrollArea className="press-note-scroll min-h-0 flex-1">
            <div className="press-form-scroll-body">
              {/* 视频来源 */}
          <FormSection title="视频来源" meta={activePlatform?.label}>
            <FormField
              control={form.control}
              name="platform"
              render={({ field }) => (
                <FormItem className="!gap-1.5">
                  <div className="press-platform-strip" role="group" aria-label="视频平台">
                    {videoPlatforms.map(p => {
                      const active = field.value === p.value
                      return (
                        <button
                          key={p.value}
                          type="button"
                          disabled={!!editing}
                          aria-label={p.label}
                          aria-pressed={active}
                          onClick={() => {
                            if (p.value === platform) return
                            platformDraftMemory[platform] = {
                              url: form.getValues('video_url') || '',
                              localUploaded:
                                platform === 'local' ? uploadSuccess : undefined,
                            }
                            const nextDraft = platformDraftMemory[p.value]
                            field.onChange(p.value)
                            form.setValue('video_url', nextDraft?.url || '')
                            setUploadSuccess(
                              p.value === 'local' && !!nextDraft?.localUploaded,
                            )
                          }}
                          className={cn(
                            'press-platform-tile',
                            active && 'is-active press-yellow-surface',
                          )}
                        >
                          <span className="press-platform-logo">{p.logo()}</span>
                          <span className="press-platform-label">{p.label}</span>
                        </button>
                      )
                    })}
                  </div>
                  <FormMessage className="press-form-msg" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="video_url"
              render={({ field }) => (
                <FormItem className="!gap-2">
                  <div className={cn('press-url-wrap', editing && 'is-locked')}>
                    <button
                      type="button"
                      className={cn('press-url-paste', editing && 'is-copy')}
                      onClick={() =>
                        editing
                          ? copyVideoUrl(field.value || '')
                          : pasteFromClipboard(value => {
                              field.onChange(value)
                              platformDraftMemory[platform] = {
                                url: value,
                                localUploaded:
                                  platform === 'local' ? uploadSuccess : undefined,
                              }
                            })
                      }
                      disabled={!!editing && !field.value}
                      aria-label={editing ? '复制视频链接' : '粘贴剪贴板链接'}
                    >
                      {editing ? (
                        urlCopied ? (
                          <Check className="h-4 w-4" strokeWidth={3} />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )
                      ) : (
                        <Link2 className="h-4 w-4" />
                      )}
                    </button>
                    <Input
                      disabled={!!editing}
                      placeholder={
                        platform === 'local'
                          ? '输入本地视频路径，或拖拽/选择文件…'
                          : `粘贴${/^[A-Za-z]/.test(activePlatform?.label ?? '') ? ` ${activePlatform?.label} ` : activePlatform?.label ?? ''}视频链接…`
                      }
                      {...field}
                      onChange={e => {
                        field.onChange(e)
                        if (platform === 'local') setUploadSuccess(false)
                        platformDraftMemory[platform] = {
                          url: e.target.value,
                          localUploaded: platform === 'local' ? false : undefined,
                        }
                      }}
                      autoComplete="off"
                      autoCorrect="off"
                      spellCheck={false}
                    />
                  </div>
                  {platform === 'local' && (
                    <button
                      type="button"
                      className={cn(
                        'press-upload-zone',
                        isUploading && 'is-busy',
                        uploadSuccess && 'is-done',
                      )}
                      onDragOver={e => {
                        e.preventDefault()
                        e.stopPropagation()
                      }}
                      onDrop={e => {
                        e.preventDefault()
                        const file = e.dataTransfer.files?.[0]
                        if (file) handleFileUpload(file, field.onChange)
                      }}
                      onClick={() => {
                        const input = document.createElement('input')
                        input.type = 'file'
                        input.accept = 'video/*'
                        input.onchange = e => {
                          const file = (e.target as HTMLInputElement).files?.[0]
                          if (file) handleFileUpload(file, field.onChange)
                        }
                        input.click()
                      }}
                    >
                      <span className="press-upload-icon">
                        {isUploading ? (
                          <PressSpinner className="size-4" />
                        ) : uploadSuccess ? (
                          <Check className="h-4 w-4" strokeWidth={3} />
                        ) : (
                          <FolderOpen className="h-4 w-4" />
                        )}
                      </span>
                      <span className="press-upload-copy">
                        {isUploading ? (
                          '正在读取本地文件…'
                        ) : uploadSuccess ? (
                          '已选择本地文件，已填入路径'
                        ) : (
                          <>
                            拖拽本地视频到这里
                            <small>或点击选择文件</small>
                          </>
                        )}
                      </span>
                    </button>
                  )}
                  <FormMessage className="press-form-msg" />
                </FormItem>
              )}
            />
          </FormSection>

          {/* 生成配置：模型 / 推理档位 / 笔记风格合并为紧凑一行 */}
          <FormSection title="生成配置">
            <div className={cn('press-config-box', hasReasoning && 'has-three')}>
              {modelOptions.length > 0 ? (
                <FormField
                  control={form.control}
                  name="model_name"
                  render={({ field }) => (
                    <FormItem className="press-config-cell">
                      <FormLabel className="press-config-label">模型</FormLabel>
                      <Select
                        value={field.value ? `${selectedProviderId}::${field.value}` : ''}
                        onValueChange={value => {
                          if (!value) return
                          const option = modelOptions.find(item => item.value === value)
                          if (!option) return
                          form.setValue('provider_id', option.providerId)
                          form.setValue(
                            'reasoning_level',
                            option.model.default_reasoning_level || '',
                          )
                          field.onChange(option.model.id)
                        }}
                      >
                        <FormControl>
                          <SelectTrigger className="press-config-select">
                            <SelectValue placeholder="选择模型" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="press-config-content">
                          {modelOptions.map(option => {
                            const label = option.model.name?.trim() || option.model.id
                            return (
                              <SelectItem key={option.value} value={option.value}>
                                {modelCatalog && modelCatalog.providers.length > 1
                                  ? `${option.providerName} / ${label}`
                                  : label}
                              </SelectItem>
                            )
                          })}
                        </SelectContent>
                      </Select>
                      <FormMessage className="press-form-msg" />
                    </FormItem>
                  )}
                />
              ) : (
                <button
                  type="button"
                  className="press-config-cell press-config-link"
                  onClick={goModelAdd}
                >
                  <span className="press-config-label">模型</span>
                  <span className="press-config-link-row">
                    <Cpu className="h-3.5 w-3.5 shrink-0" />
                    <span className="press-config-link-text">请先添加模型</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </span>
                </button>
              )}

              {hasReasoning && (
                <FormField
                  control={form.control}
                  name="reasoning_level"
                  render={({ field }) => (
                    <FormItem className="press-config-cell">
                      <FormLabel className="press-config-label">推理档位</FormLabel>
                      <Select
                        value={
                          field.value ||
                          selectedOption!.model.default_reasoning_level ||
                          selectedOption!.model.reasoning_levels.at(-1)
                        }
                        onValueChange={value => {
                          if (value) field.onChange(value)
                        }}
                      >
                        <FormControl>
                          <SelectTrigger className="press-config-select">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="press-config-content">
                          {selectedOption!.model.reasoning_levels.map(level => (
                            <SelectItem key={level} value={level}>
                              {formatReasoningLevel(level)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage className="press-form-msg" />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="style"
                render={({ field }) => (
                  <FormItem className="press-config-cell">
                    <FormLabel className="press-config-label">笔记风格</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={value => {
                        if (value) field.onChange(value)
                      }}
                    >
                      <FormControl>
                        <SelectTrigger className="press-config-select">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="press-config-content">
                        {noteStyles.map(({ label, value }) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="press-form-msg" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="verify_transcript"
                render={({ field }) => {
                  const enabled = field.value === true
                  return (
                    <div
                      className={cn('press-config-cell press-config-verify')}
                    >
                      <span className="press-config-label">联网校对</span>
                      <Switch
                        aria-label="启用联网校对"
                        checked={enabled}
                        onCheckedChange={field.onChange}
                      />
                    </div>
                  )
                }}
              />
            </div>
          </FormSection>

          {/* 笔记格式 */}
          <FormField
            control={form.control}
            name="format"
            render={({ field }) => (
              <FormItem className="!gap-0">
                <FormSection
                  title="笔记格式"
                  meta={selectedFormats.length ? `已选 ${selectedFormats.length}` : '可多选'}
                  metaActive={selectedFormats.length > 0}
                >
                  <FormatToggles
                    value={field.value}
                    onChange={field.onChange}
                    disabledMap={{
                      link: !linkFormatAvailable,
                      screenshot: !videoUnderstandingEnabled,
                    }}
                  />
                  <FormMessage className="press-form-msg" />
                </FormSection>
              </FormItem>
            )}
          />

          {/* 视频理解 */}
          <FormSection
            title="视频理解"
            meta={videoUnderstandingEnabled ? '已开启' : '未开启'}
            metaActive={!!videoUnderstandingEnabled}
          >
            <div className={cn('press-module', videoUnderstandingEnabled && 'is-on')}>
              <FormField
                control={form.control}
                name="video_understanding"
                render={({ field }) => (
                  <div className="press-module-head">
                    <span className="press-module-icon">
                      <ScanEye className="h-4 w-4" />
                    </span>
                    <div className="press-module-copy">
                      <p className="press-module-title">抽取关键帧辅助理解</p>
                      <p className="press-module-sub">
                        {videoUnderstandingEnabled
                          ? '按间隔采样并拼图送入模型'
                          : '开启后可调整采样间隔与拼图尺寸'}
                      </p>
                    </div>
                    <Switch
                      aria-label="启用视频理解"
                      checked={!!field.value}
                      disabled={!selectedModelSupportsImage}
                      onCheckedChange={field.onChange}
                    />
                  </div>
                )}
              />

              {videoUnderstandingEnabled && (
                <div className="press-module-body">
                  <FormField
                    control={form.control}
                    name="video_interval"
                    render={({ field }) => (
                      <div className="press-param-row">
                        <div className="press-param-label">
                          <span>采样间隔</span>
                          <small>每隔若干秒抽取一帧</small>
                        </div>
                        <NumberStepper
                          label="采样间隔"
                          min={1}
                          max={30}
                          value={Number(field.value ?? 6)}
                          onChange={field.onChange}
                        />
                      </div>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="grid_size"
                    render={({ field }) => {
                      const cols = field.value?.[0] ?? 2
                      const rows = field.value?.[1] ?? 2
                      return (
                        <div className="press-param-row">
                          <div className="press-param-label">
                            <span>拼图尺寸</span>
                            <small>列 × 行，多帧合并为一张图</small>
                          </div>
                          <div className="press-grid-pair">
                            <input
                              data-slot="input"
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={10}
                              aria-label="拼图列数"
                              value={cols}
                              onChange={e => {
                                const n = Number.parseInt(e.target.value, 10)
                                field.onChange([
                                  Number.isNaN(n) ? 1 : clamp(n, 1, 10),
                                  rows,
                                ])
                              }}
                              className="press-grid-input"
                            />
                            <span className="press-grid-x">×</span>
                            <input
                              data-slot="input"
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={10}
                              aria-label="拼图行数"
                              value={rows}
                              onChange={e => {
                                const n = Number.parseInt(e.target.value, 10)
                                field.onChange([
                                  cols,
                                  Number.isNaN(n) ? 1 : clamp(n, 1, 10),
                                ])
                              }}
                              className="press-grid-input"
                            />
                          </div>
                        </div>
                      )
                    }}
                  />
                </div>
              )}
            </div>
          </FormSection>

          {/* 备注 */}
          <FormSection title="备注" meta="可选">
            <FormField
              control={form.control}
              name="extras"
              render={({ field }) => (
                <FormItem className="!gap-0">
                  <Textarea
                    placeholder="笔记需要罗列出 xxx 关键点…"
                    className="min-h-[96px] resize-none"
                    {...field}
                  />
                  <FormMessage className="press-form-msg" />
                </FormItem>
              )}
            />
          </FormSection>
            </div>
          </ScrollArea>
        </form>
      </Form>
    </div>
  )
}

export default NoteForm
