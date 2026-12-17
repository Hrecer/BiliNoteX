import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AudioLines, Save } from 'lucide-react'
import PressSpinner from '@/components/PressSpinner'
import { toast } from 'react-hot-toast'
import {
  getTranscriberConfig,
  getTranscriberModelsStatus,
  updateTranscriberConfig,
  TranscriberConfig,
  WhisperModelStatus,
} from '@/lib/api/transcriber'

// 本地 Whisper 固定使用已下载好的 large-v3-turbo
const LOCAL_WHISPER_MODEL = 'local-turbo'
const DEFAULT_GROQ_BASE_URL = 'https://api.groq.com/openai/v1'
const DEFAULT_GROQ_MODEL = 'whisper-large-v3-turbo'
const ENGINE_LABELS: Record<string, string> = {
  'fast-whisper': '本地 Whisper large-v3-turbo',
}

export default function Transcriber() {
  const [config, setConfig] = useState<TranscriberConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [engineSaving, setEngineSaving] = useState(false)
  const [groqSaving, setGroqSaving] = useState(false)
  const [selectedType, setSelectedType] = useState('')
  const [groqApiKey, setGroqApiKey] = useState('')
  const [groqBaseUrl, setGroqBaseUrl] = useState(DEFAULT_GROQ_BASE_URL)
  const [groqModel, setGroqModel] = useState(DEFAULT_GROQ_MODEL)
  const [modelStatus, setModelStatus] = useState<WhisperModelStatus | null>(null)
  const saveQueue = useRef<Promise<void>>(Promise.resolve())

  const applyConfig = (cfg: TranscriberConfig, preserveGroqDraft = false) => {
    setConfig(cfg)
    setSelectedType(cfg.transcriber_type)
    if (!preserveGroqDraft) {
      setGroqApiKey('')
      setGroqBaseUrl(cfg.groq_base_url || DEFAULT_GROQ_BASE_URL)
      setGroqModel(cfg.groq_model || DEFAULT_GROQ_MODEL)
    }
  }

  useEffect(() => {
    const load = async () => {
      try {
        applyConfig(await getTranscriberConfig())
      } catch {
        toast.error('获取转写器配置失败')
      } finally {
        setLoading(false)
      }
      // 模型状态是辅助信息：失败时静默处理，不影响页面
      try {
        const data = await getTranscriberModelsStatus()
        const row = data.whisper.find(m => m.model_size === LOCAL_WHISPER_MODEL)
        setModelStatus(row ?? null)
      } catch {
        setModelStatus(null)
      }
    }
    load()
  }, [])

  const enqueueUpdate = (
    payload: Parameters<typeof updateTranscriberConfig>[0],
  ): Promise<TranscriberConfig> => {
    const task = saveQueue.current
      .catch(() => undefined)
      .then(async () => {
        await updateTranscriberConfig(payload)
        return await getTranscriberConfig()
      })
    saveQueue.current = task.then(() => undefined, () => undefined)
    return task
  }

  const handleEngineChange = async (value: string) => {
    if (value === 'groq' && !config?.groq_api_key_configured) {
      toast.error('请先保存 Groq 配置')
      return
    }
    setEngineSaving(true)
    setSelectedType(value)
    try {
      const cfg = await enqueueUpdate({
        transcriber_type: value,
        ...(value === 'fast-whisper'
          ? { whisper_model_size: LOCAL_WHISPER_MODEL }
          : {}),
      })
      applyConfig(cfg, true)
      toast.success('转写器已切换')
    } catch {
      const current = await getTranscriberConfig().catch(() => null)
      if (current) applyConfig(current, true)
      toast.error('切换失败')
    } finally {
      setEngineSaving(false)
    }
  }

  const handleSaveGroq = async () => {
    const apiKey = groqApiKey.trim()
    if (!config?.groq_api_key_configured && !apiKey) {
      toast.error('请先填写 Groq API Key')
      return
    }
    setGroqSaving(true)
    const payload: Parameters<typeof updateTranscriberConfig>[0] = {
      transcriber_type: selectedType,
      groq_base_url: groqBaseUrl.trim() || DEFAULT_GROQ_BASE_URL,
      groq_model: groqModel.trim() || DEFAULT_GROQ_MODEL,
    }
    if (apiKey) payload.groq_api_key = apiKey
    try {
      const cfg = await enqueueUpdate(payload)
      applyConfig(cfg)
      toast.success('Groq 配置已保存')
    } catch {
      toast.error('Groq 配置保存失败')
    } finally {
      setGroqSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <PressSpinner className="size-6 text-ink-3" />
      </div>
    )
  }

  if (!config) {
    return <div className="p-6 text-center text-[13px] font-bold text-ink-3">无法加载配置</div>
  }

  return (
    <div className="h-full overflow-y-auto bg-paper p-6 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="transcriber-card">
          <div className="transcriber-head">
            <span className="press-eyebrow !mb-0 !text-white/65">AUDIO TRANSCRIBER</span>
            <h1 className="transcriber-title">
              <span className="transcriber-icon">
                <AudioLines />
              </span>
              音频转写配置
            </h1>
            <p className="transcriber-sub">已开始的任务不受影响</p>
          </div>

          <div className="transcriber-body">
            <div className="transcriber-row pb-6">
              <label className="transcriber-label">转写器类型</label>
              <div>
                <Select
                  value={selectedType}
                  onValueChange={handleEngineChange}
                  disabled={engineSaving}
                >
                  <SelectTrigger className="!h-11 w-full max-w-sm font-extrabold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {config.available_types.map(t => {
                      const locked = t.value === 'groq' && !config.groq_api_key_configured
                      return (
                        <SelectItem key={t.value} value={t.value} disabled={locked}>
                          {ENGINE_LABELS[t.value] ?? t.label}
                          {locked ? '（未配置）' : ''}
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="transcriber-section pb-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-[22px] font-black leading-none tracking-[-0.02em] text-ink">
                  本地 Whisper 模型
                </h3>
                <span
                  className={
                    modelStatus?.downloaded
                      ? 'press-pill is-ok'
                      : 'press-pill is-warn'
                  }
                >
                  {modelStatus?.downloaded ? '模型已就绪' : '模型未下载'}
                </span>
              </div>
              {modelStatus?.downloaded ? (
                <p className="mt-3 text-[12.5px] font-bold text-ink-3">
                  本地转写模型 large-v3-turbo 已就绪，可直接使用。
                </p>
              ) : (
                <div className="mt-3 space-y-2 text-[12.5px] font-bold text-ink-3">
                  <p className="font-extrabold text-destructive">
                    本项目固定使用 Whisper large-v3-turbo 模型（约 1.6GB），需自行下载后放入本机目录。
                  </p>
                  <ol className="list-decimal space-y-1 pl-5">
                    <li>
                      从 HuggingFace 获取
                      <code className="mx-1 rounded bg-ink/5 px-1.5 py-0.5 text-[12px]">deepdml/faster-whisper-large-v3-turbo-ct2</code>
                      模型文件；
                    </li>
                    <li>
                      放入
                      <code className="mx-1 rounded bg-ink/5 px-1.5 py-0.5 text-[12px]">runtime/cache/models/</code>
                      目录（首次启动会自动创建该空目录）；
                    </li>
                    <li>
                      在
                      <code className="mx-1 rounded bg-ink/5 px-1.5 py-0.5 text-[12px]">config/whisper_models.json</code>
                      中登记映射。
                    </li>
                  </ol>
                </div>
              )}
            </div>

            <div className="transcriber-section">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-[22px] font-black leading-none tracking-[-0.02em] text-ink">
                  Groq 设置
                </h3>
                <span
                  className={
                    config.groq_api_key_configured
                      ? 'press-pill is-ok'
                      : 'press-pill is-warn'
                  }
                >
                  {config.groq_api_key_configured ? 'API Key 已配置' : '尚未配置 API Key'}
                </span>
              </div>
              <p
                className={
                  config.groq_api_key_configured
                    ? 'mt-3 text-[12.5px] font-bold text-ink-3'
                    : 'mt-3 text-[12.5px] font-extrabold text-destructive'
                }
              >
                {config.groq_api_key_configured
                  ? 'API Key 已配置；留空保存表示保持不变。'
                  : '尚未配置 API Key；填写并保存后才能选择 Groq。'}
              </p>

              <div className="mt-4">
                <div className="transcriber-field transcriber-row">
                  <label className="transcriber-label">API Key</label>
                  <Input
                    type="password"
                    className="max-w-xl"
                    value={groqApiKey}
                    placeholder={
                      config.groq_api_key_configured
                        ? '已配置，留空表示保持不变'
                        : 'gsk_...'
                    }
                    onChange={event => setGroqApiKey(event.target.value)}
                  />
                </div>
                <div className="transcriber-field transcriber-row">
                  <label className="transcriber-label">Base URL</label>
                  <Input
                    className="max-w-xl"
                    value={groqBaseUrl}
                    placeholder={DEFAULT_GROQ_BASE_URL}
                    onChange={event => setGroqBaseUrl(event.target.value)}
                  />
                </div>
                <div className="transcriber-field transcriber-row">
                  <label className="transcriber-label">转写模型</label>
                  <Input
                    className="max-w-xl"
                    value={groqModel}
                    placeholder={DEFAULT_GROQ_MODEL}
                    onChange={event => setGroqModel(event.target.value)}
                  />
                </div>
              </div>

              <div className="pt-6">
                <Button
                  onClick={handleSaveGroq}
                  disabled={
                    groqSaving || (!config.groq_api_key_configured && !groqApiKey.trim())
                  }
                  size="lg"
                  className="min-w-[200px]"
                >
                  {groqSaving ? (
                    <PressSpinner className="mr-2 size-4" accent="var(--yellow)" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  保存 Groq 配置
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
