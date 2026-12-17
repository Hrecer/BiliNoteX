import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'react-hot-toast'
import { PackageIcon, Plus, RefreshCw } from 'lucide-react'
import PressSpinner from '@/components/PressSpinner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/features/model-provider/ui/compact-button'
import { Input } from '@/features/model-provider/ui/compact-input'
import { useModelProviderIntl } from '@/features/model-provider/i18n/messages'
import type {
  ModelConfigObject,
  ProviderSettingsFormModel,
  ProviderSettingsFormProvider,
} from '@/features/model-provider/types'
import {
  ProviderCard,
  type ProviderFieldPatch,
} from '@/features/model-provider/components/ProviderCard'
import {
  getModelConfig,
  resolveModelSmartConfig,
  saveModelConfig,
  testModelConnection,
  type ModelEntry,
  type ModelProvider,
  type ModelProviderConfig,
} from '@/lib/api/modelConfig'
import { setModelConfigResolver } from '@/features/model-provider/services/modelConfigResolver'

const EMPTY_PROVIDER_DRAFT = { name: '', baseUrl: '', apiKey: '' }

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`

function toFormModel(model: ModelEntry): ProviderSettingsFormModel {
  const reasoningMap = JSON.stringify(model.reasoning_map ?? {})
  const maxOutputMap = JSON.stringify(model.max_output_map ?? {})
  const config: ModelConfigObject = {
    enabled: model.enabled,
    properties: {
      inputFormat: {
        supportsText: model.input_format?.supportsText ?? true,
        supportsImage: model.input_format?.supportsImage ?? false,
        supportsVideo: model.input_format?.supportsVideo ?? false,
        supportsAudio: model.input_format?.supportsAudio ?? false,
        supportsPdf: model.input_format?.supportsPdf ?? false,
      },
      supportsToolCall: true,
    },
    optionSpecs: {
      ...(model.reasoning_levels.length
        ? {
            reasoningLevel: {
              values: [...model.reasoning_levels],
              map: reasoningMap,
            },
          }
        : {}),
      ...(model.max_output_tokens != null
        ? { maxOutputTokens: { max: model.max_output_tokens, map: maxOutputMap } }
        : {}),
    },
  }
  return {
    kind: 'personal',
    modelId: model.id,
    builtin: false,
    personalConfig: config,
    config,
    hasPersonalConfig: true,
    executable: true,
    selectable: true,
    useRecommendedConfig: false,
    defaultReasoningLevel:
      model.default_reasoning_level ?? model.reasoning_levels.at(-1) ?? null,
    displayName: model.name,
    maxOutputMap: model.max_output_map,
  }
}

function toModelEntry(model: ProviderSettingsFormModel, previous?: ModelEntry): ModelEntry {
  const levels = model.config.optionSpecs?.reasoningLevel?.values ?? []
  const rawMap = model.config.optionSpecs?.reasoningLevel?.map
  let reasoningMap: Record<string, unknown> = previous?.reasoning_map ?? {
    reasoning_effort: 'reasoningLevel',
  }
  if (typeof rawMap === 'string' && rawMap.trim()) {
    try {
      reasoningMap = JSON.parse(rawMap)
    } catch {
      reasoningMap = previous?.reasoning_map ?? {}
    }
  }
  const max = model.config.optionSpecs?.maxOutputTokens?.max
  const defaultLevel = model.defaultReasoningLevel
  const inputFormat = model.config.properties?.inputFormat
  return {
    id: model.modelId.trim(),
    name: model.displayName?.trim() || previous?.name || model.modelId.trim(),
    enabled: model.config.enabled !== false,
    reasoning_levels: levels,
    default_reasoning_level:
      defaultLevel && levels.includes(defaultLevel)
        ? defaultLevel
        : levels.at(-1) ?? null,
    max_output_tokens: max ?? null,
    reasoning_map: reasoningMap,
    max_output_map: previous?.max_output_map ?? { max_tokens: 'maxOutputTokens' },
    input_format: {
      supportsText: inputFormat?.supportsText ?? true,
      supportsImage: inputFormat?.supportsImage ?? false,
      supportsVideo: inputFormat?.supportsVideo ?? false,
      supportsAudio: inputFormat?.supportsAudio ?? false,
      supportsPdf: inputFormat?.supportsPdf ?? false,
    },
  }
}

function toFormProvider(provider: ModelProvider): ProviderSettingsFormProvider {
  return {
    providerId: provider.id,
    enabled: provider.enabled !== false,
    label: provider.name,
    config: {
      api: {
        type: 'openai-chat-completions',
        baseUrl: provider.base_url,
        apiKey: provider.api_key,
      },
      access: { type: 'api-key' },
    },
    models: provider.models.map(toFormModel),
  }
}

export default function ModelProviders() {
  const { intl } = useModelProviderIntl()
  const [config, setConfig] = useState<ModelProviderConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedProviderId, setSelectedProviderId] = useState('')
  const [providerDialogOpen, setProviderDialogOpen] = useState(false)
  const [providerDraft, setProviderDraft] = useState(EMPTY_PROVIDER_DRAFT)
  const [confirmState, setConfirmState] = useState<{
    title: string
    description: string
    onConfirm: () => void | Promise<void>
  } | null>(null)
  const [confirmBusy, setConfirmBusy] = useState(false)
  const configRef = useRef<ModelProviderConfig | null>(null)
  configRef.current = config
  const openConfirm = (next: {
    title: string
    description: string
    onConfirm: () => void | Promise<void>
  }) => {
    // 等 DropdownMenu 的模态层清理完再打开确认弹窗，避免 body pointer-events 残留为 none。
    window.setTimeout(() => setConfirmState(next), 0)
  }

  const loadConfig = useCallback(async (selectFirst = false) => {
    try {
      const data = await getModelConfig()
      setConfig(data)
      configRef.current = data
      setSelectedProviderId((current) => {
        if (data.providers.some((provider) => provider.id === current)) return current
        return selectFirst || !current ? data.providers[0]?.id || '' : current
      })
    } catch {
      toast.error('读取模型配置失败')
    }
  }, [])

  useEffect(() => {
    void loadConfig(true).finally(() => setLoading(false))
  }, [loadConfig])

  const persist = useCallback(async (next: ModelProviderConfig) => {
    setSaving(true)
    try {
      const saved = await saveModelConfig(next)
      setConfig(saved)
      configRef.current = saved
      return true
    } catch {
      return false
    } finally {
      setSaving(false)
    }
  }, [])

  const formProviders = useMemo(() => (config?.providers ?? []).map(toFormProvider), [config])
  const selectedProvider = useMemo(
    () => formProviders.find((provider) => provider.providerId === selectedProviderId) ?? null,
    [formProviders, selectedProviderId],
  )

  const handleRefresh = () => {
    void loadConfig()
  }

  const handleProviderDialogOpenChange = (open: boolean) => {
    setProviderDialogOpen(open)
    if (!open) setProviderDraft(EMPTY_PROVIDER_DRAFT)
  }

  const handleAddProvider = async () => {
    const name = providerDraft.name.trim()
    const baseUrl = providerDraft.baseUrl.trim()
    const apiKey = providerDraft.apiKey.trim()
    if (!name || !baseUrl || !apiKey) {
      toast.error('名称、Base URL、API Key 都必填')
      return
    }
    const current = configRef.current
    if (!current) return
    const provider: ModelProvider = {
      id: newId(),
      name,
      base_url: baseUrl,
      api_key: apiKey,
      models: [],
      enabled: true,
    }
    const next = { ...current, providers: [...current.providers, provider] }
    if (await persist(next)) {
      setSelectedProviderId(provider.id)
      handleProviderDialogOpenChange(false)
      toast.success('供应商已添加')
    }
  }

  const handleSaveProvider = async (providerId: string, patch: ProviderFieldPatch) => {
    const current = configRef.current
    if (!current || patch.apiFormat) return
    const next: ModelProviderConfig = {
      ...current,
      providers: current.providers.map((provider) =>
        provider.id === providerId
          ? {
              ...provider,
              ...(patch.name === undefined ? {} : { name: patch.name }),
              ...(patch.baseUrl === undefined ? {} : { base_url: patch.baseUrl }),
              ...(patch.apiKey === undefined ? {} : { api_key: patch.apiKey }),
            }
          : provider,
      ),
    }
    await persist(next)
  }

  const handleToggleProvider = async (providerId: string, enabled: boolean) => {
    const current = configRef.current
    if (!current) return
    await persist({
      ...current,
      providers: current.providers.map((provider) =>
        provider.id === providerId ? { ...provider, enabled } : provider,
      ),
    })
  }

  const handleDeleteProvider = (providerId: string) => {
    const current = configRef.current
    if (!current) return
    const provider = current.providers.find((item) => item.id === providerId)
    if (!provider) return
    openConfirm({
      title: '删除供应商',
      description: `删除供应商「${provider.name}」及其全部模型配置？`,
      onConfirm: async () => {
        const latest = configRef.current
        if (!latest) return
        const next: ModelProviderConfig = {
          providers: latest.providers.filter((item) => item.id !== providerId),
          default:
            latest.default?.provider_id === providerId ? null : latest.default,
        }
        if (await persist(next)) {
          setSelectedProviderId((selected) => (selected === providerId ? '' : selected))
          toast.success('供应商已删除')
        }
      },
    })
  }

  const resolveModelConfig = useCallback(async (modelId: string) => {
    const smart = await resolveModelSmartConfig(modelId)
    const config: ModelConfigObject = {
      optionSpecs: {
        ...(smart.reasoning_levels.length
          ? {
              reasoningLevel: {
                values: smart.reasoning_levels,
                map: JSON.stringify(smart.reasoning_map ?? {}),
              },
            }
          : {}),
        ...(smart.max_output_tokens != null
          ? { maxOutputTokens: { max: smart.max_output_tokens } }
          : {}),
      },
    }
    return { config, matched: smart.matched }
  }, [])

  useEffect(() => {
    setModelConfigResolver(resolveModelConfig)
    return () => setModelConfigResolver(null)
  }, [resolveModelConfig])

  const handleAddModel = async (providerId: string, model: ProviderSettingsFormModel) => {
    const current = configRef.current
    if (!current) return
    const provider = current.providers.find((item) => item.id === providerId)
    if (!provider) return
    if (provider.models.some((item) => item.id === model.modelId)) {
      toast.error('该模型已存在')
      throw new Error('该模型已存在')
    }
    const entry = toModelEntry(model)
    const next: ModelProviderConfig = {
      ...current,
      providers: current.providers.map((item) =>
        item.id === providerId ? { ...item, models: [...item.models, entry] } : item,
      ),
    }
    if (!(await persist(next))) throw new Error('保存模型失败')
    toast.success('模型已添加')
  }

  const handleEditModel = async (providerId: string, model: ProviderSettingsFormModel) => {
    const current = configRef.current
    if (!current) return
    const provider = current.providers.find((item) => item.id === providerId)
    if (!provider) return
    const index = provider.models.findIndex((item) => item.id === model.modelId)
    if (index < 0 && provider.models.some((item) => item.id === model.modelId)) {
      toast.error('该模型已存在')
      throw new Error('该模型已存在')
    }
    const previous = provider.models[index]
    const entry = toModelEntry(model, previous)
    const models =
      index < 0
        ? [...provider.models, entry]
        : provider.models.map((item) => (item.id === model.modelId ? entry : item))
    const next: ModelProviderConfig = {
      ...current,
      providers: current.providers.map((item) =>
        item.id === providerId ? { ...item, models } : item,
      ),
    }
    if (!(await persist(next))) throw new Error('保存模型失败')
    toast.success(index < 0 ? '模型已添加' : '模型已更新')
  }

  const handleDeleteModel = (providerId: string, modelId: string) => {
    const provider = configRef.current?.providers.find((item) => item.id === providerId)
    if (!provider || !provider.models.some((model) => model.id === modelId)) return
    openConfirm({
      title: '删除模型',
      description: `删除模型「${modelId}」？`,
      onConfirm: async () => {
        const current = configRef.current
        if (!current) return
        const next: ModelProviderConfig = {
          ...current,
          providers: current.providers.map((item) =>
            item.id === providerId
              ? { ...item, models: item.models.filter((model) => model.id !== modelId) }
              : item,
          ),
          default:
            current.default?.provider_id === providerId &&
            current.default.model_name === modelId
              ? null
              : current.default,
        }
        if (await persist(next)) toast.success('模型已删除')
      },
    })
  }

  const handleToggleModel = async (providerId: string, modelId: string, enabled: boolean) => {
    const current = configRef.current
    if (!current) return
    await persist({
      ...current,
      providers: current.providers.map((provider) =>
        provider.id === providerId
          ? {
              ...provider,
              models: provider.models.map((model) =>
                model.id === modelId ? { ...model, enabled } : model,
              ),
            }
          : provider,
      ),
    })
  }

  const handleReorderModels = async (providerId: string, modelIds: string[]) => {
    const current = configRef.current
    if (!current) return
    await persist({
      ...current,
      providers: current.providers.map((provider) => {
        if (provider.id !== providerId) return provider
        const byId = new Map(provider.models.map((model) => [model.id, model]))
        const ordered = modelIds.flatMap((id) => {
          const model = byId.get(id)
          return model ? [model] : []
        })
        return { ...provider, models: ordered }
      }),
    })
  }

  const handleTestModel = async (providerId: string, modelId: string) => {
    try {
      await testModelConnection({ provider_id: providerId, model_name: modelId })
      return { success: true, error: { message: '' } }
    } catch (error: unknown) {
      // 后端异常不一定继承 Error，只需读取可选的 message 字段
      const message = (error as { message?: string } | null | undefined)?.message || '连接失败'
      return { success: false, error: { message } }
    }
  }

  if (loading) {
    return (
      <div className="model-provider-ui flex h-full items-center justify-center bg-background">
        <PressSpinner className="size-5 text-foreground-subtle" />
      </div>
    )
  }

  if (!config) {
    return (
      <div className="model-provider-ui flex h-full items-center justify-center bg-background text-ui-base text-foreground-subtle">
        无法加载模型配置
      </div>
    )
  }

  return (
    <div className="model-provider-ui h-full min-h-0 overflow-y-auto bg-paper p-6 lg:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="press-page-head">
          <div>
            <span className="press-eyebrow">MODEL PROVIDERS</span>
            <h1 className="press-title">模型供应商</h1>
            <p className="press-subtitle">
              {intl.formatMessage({ id: 'settings.modelProvider.description' })}
            </p>
          </div>
          <div className="press-actions">
            <Button
              type="button"
              variant="outline"
              className="!h-10 !border-2 !border-ink !px-4 !font-extrabold"
              onClick={handleRefresh}
            >
              <RefreshCw className="size-3.5" />
              刷新
            </Button>
            <Button
              type="button"
              variant="default"
              className="!h-10 !px-4 !font-extrabold"
              onClick={() => {
                setProviderDraft(EMPTY_PROVIDER_DRAFT)
                setProviderDialogOpen(true)
              }}
            >
              <Plus className="size-3.5" />
              添加供应商
            </Button>
          </div>
        </div>

        <div className="grid min-h-[36rem] grid-cols-[236px_minmax(0,1fr)] gap-6">
          <div className="min-w-0 overflow-y-auto">
            <aside className="flex h-full min-h-0 flex-col py-2">
                <div className="flex min-h-0 flex-1 flex-col gap-3">
                  <div className="flex min-h-0 flex-1 flex-col gap-2">
                    <div className="border-b-2 border-edge pb-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-ink-3">
                          PROVIDERS
                        </span>
                        <span className="press-yellow-surface inline-flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-edge bg-yellow px-1.5 text-[10px] font-black leading-none tabular-nums text-ink">
                          {formProviders.length}
                        </span>
                      </div>
                      <h3 className="mt-2 text-[18px] font-black leading-none tracking-[-0.02em] text-ink">
                        模型供应商
                      </h3>
                    </div>
                    <div className="flex min-h-0 flex-1 flex-col gap-1">
                      {formProviders.map((provider) => {
                        const isSelected = provider.providerId === selectedProviderId
                        return (
                          <button
                            key={provider.providerId}
                            type="button"
                            aria-selected={isSelected}
                            data-state={isSelected ? 'selected' : 'idle'}
                            onClick={() => setSelectedProviderId(provider.providerId)}
                            className={`relative box-border flex h-11 w-full items-center gap-2.5 rounded-[14px] border-2 border-edge px-3 py-1 text-left text-[13px] font-extrabold transition-colors focus-visible:outline-none ${
                              isSelected
                                ? 'press-yellow-surface bg-yellow text-ink'
                                : 'bg-card text-ink hover:bg-paper'
                            }`}
                          >
                            <span
                              className={`flex size-6 shrink-0 items-center justify-center rounded-[8px] border-2 border-edge ${
                                isSelected ? 'bg-card' : 'bg-paper'
                              }`}
                            >
                              <PackageIcon className="size-3.5" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1 truncate">{provider.label}</span>
                            <span
                              className={`size-2 shrink-0 rounded-full border-2 border-edge ${
                                provider.enabled ? 'bg-ink' : 'bg-card'
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        )
                      })}
                      {formProviders.length === 0 && (
                        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-2 py-6 text-center">
                          <span className="mb-1 flex size-8 items-center justify-center rounded-[10px] border-2 border-edge bg-yellow text-ink">
                            <PackageIcon className="size-4" aria-hidden="true" strokeWidth={2.4} />
                          </span>
                          <p className="text-[13px] font-extrabold text-ink-2">暂无供应商</p>
                          <p className="text-[11.5px] font-semibold leading-relaxed text-ink-3">
                            点击右上角「添加供应商」开始配置
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </aside>
            </div>
            <div className="relative flex min-w-0 flex-col pb-20 sm:pb-24">
              {!selectedProvider ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-6 py-10 text-center">
                  <span className="mb-1.5 flex size-11 items-center justify-center rounded-[14px] border-2 border-edge bg-yellow text-ink">
                    <PackageIcon className="size-5" aria-hidden="true" strokeWidth={2.4} />
                  </span>
                  <p className="text-[15px] font-black text-ink">选择或添加一个模型供应商</p>
                  <p className="text-[12px] font-semibold leading-relaxed text-ink-3">
                    从左侧列表选择一个供应商，或点击右上角「添加供应商」新建配置
                  </p>
                </div>
              ) : (
                <ProviderCard
                  provider={selectedProvider}
                  saving={saving}
                  onSaveProvider={(patch) =>
                    handleSaveProvider(selectedProvider.providerId, patch)
                  }
                  onToggleProvider={(enabled) =>
                    handleToggleProvider(selectedProvider.providerId, enabled)
                  }
                  onDeleteProvider={() => handleDeleteProvider(selectedProvider.providerId)}
                  onAddModel={(model) => handleAddModel(selectedProvider.providerId, model)}
                  onEditModel={(model) => handleEditModel(selectedProvider.providerId, model)}
                  onDeleteModel={(modelId) =>
                    handleDeleteModel(selectedProvider.providerId, modelId)
                  }
                  onToggleModel={(modelId, enabled) =>
                    handleToggleModel(selectedProvider.providerId, modelId, enabled)
                  }
                  onReorderModels={(modelIds) =>
                    handleReorderModels(selectedProvider.providerId, modelIds)
                  }
                  onTestModel={(modelId) =>
                    handleTestModel(selectedProvider.providerId, modelId)
                  }
                />
              )}
            </div>
        </div>
      </div>

      <Dialog
        open={Boolean(confirmState)}
        onOpenChange={(open) => {
          if (!open && !confirmBusy) setConfirmState(null)
        }}
      >
        <DialogContent className="model-provider-ui max-w-md p-6 text-foreground">
          <DialogHeader>
            <DialogTitle>{confirmState?.title}</DialogTitle>
            <DialogDescription>{confirmState?.description}</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-end gap-3 pt-1">
            <Button
              type="button"
              className="press-btn is-outline min-w-[96px]"
              disabled={confirmBusy}
              onClick={() => setConfirmState(null)}
            >
              取消
            </Button>
            <Button
              type="button"
              className="press-btn is-dark min-w-[96px]"
              disabled={confirmBusy}
              onClick={async () => {
                if (!confirmState) return
                setConfirmBusy(true)
                try {
                  await confirmState.onConfirm()
                } finally {
                  setConfirmBusy(false)
                  setConfirmState(null)
                }
              }}
            >
              {confirmBusy ? '处理中…' : '删除'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 添加供应商 */}
      <Dialog open={providerDialogOpen} onOpenChange={handleProviderDialogOpenChange}>
        <DialogContent className="model-provider-ui p-6 text-foreground">
          <DialogHeader>
            <DialogTitle className="text-ui-base font-medium">添加供应商</DialogTitle>
            <DialogDescription className="text-ui-base text-foreground-subtle">
              只支持 OpenAI 兼容接口。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-ui-base text-foreground-subtle">名称</label>
              <Input
                size="lg"
                value={providerDraft.name}
                onChange={(event) =>
                  setProviderDraft((draft) => ({ ...draft, name: event.target.value }))
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-ui-base text-foreground-subtle">
                Base URL
              </label>
              <Input
                size="lg"
                value={providerDraft.baseUrl}
                placeholder="https://api.example.com/v1"
                onChange={(event) =>
                  setProviderDraft((draft) => ({ ...draft, baseUrl: event.target.value }))
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-ui-base text-foreground-subtle">
                API Key
              </label>
              <Input
                size="lg"
                type="password"
                value={providerDraft.apiKey}
                placeholder="sk-..."
                onChange={(event) =>
                  setProviderDraft((draft) => ({ ...draft, apiKey: event.target.value }))
                }
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3">
            <Button
              type="button"
              className="press-btn is-outline min-w-[96px]"
              onClick={() => handleProviderDialogOpenChange(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              className="press-btn is-dark min-w-[96px]"
              onClick={() => void handleAddProvider()}
            >
              添加
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
