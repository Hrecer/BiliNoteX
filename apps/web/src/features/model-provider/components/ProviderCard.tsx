import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { isImeComposingKeyEvent } from '@/features/model-provider/i18n/messages'
import type {
  ModelConnectivityResult,
  ProviderApiType,
  ProviderSettingsFormModel,
  ProviderSettingsFormProvider,
} from '@/features/model-provider/types'
import { getProviderFormApiKey, getProviderFormLabel } from '@/features/model-provider/types'
import { Switch } from '@/features/model-provider/ui/compact-switch'
import {
  ProviderApiKeySection,
  ProviderCardHeader,
  ProviderConnectionSection,
  ProviderModelsSection,
} from '@/features/model-provider/components/ProviderCardSections'

export interface ProviderFieldPatch {
  name?: string
  baseUrl?: string
  apiKey?: string
  apiFormat?: ProviderApiType
}

export function ProviderCard({
  provider,
  onSaveProvider,
  onToggleProvider,
  onDeleteProvider,
  onAddModel,
  onEditModel,
  onDeleteModel,
  onToggleModel,
  onReorderModels,
  onTestModel,
  saving,
}: {
  provider: ProviderSettingsFormProvider
  onSaveProvider: (patch: ProviderFieldPatch) => void | Promise<void>
  onToggleProvider: (enabled: boolean) => void | Promise<void>
  onDeleteProvider: () => void
  onAddModel: (model: ProviderSettingsFormModel) => void | Promise<void>
  onEditModel: (model: ProviderSettingsFormModel) => void | Promise<void>
  onDeleteModel: (modelId: string) => void | Promise<void>
  onToggleModel: (modelId: string, enabled: boolean) => void | Promise<void>
  onReorderModels: (modelIds: string[]) => void
  onTestModel: (modelId: string) => Promise<ModelConnectivityResult>
  saving: boolean
}) {
  const [editingName, setEditingName] = useState(false)
  const [nameValue, setNameValue] = useState(getProviderFormLabel(provider))
  const [apiFormat, setApiFormat] = useState<ProviderApiType>(
    provider.config.api?.type ?? 'openai-chat-completions',
  )
  const [baseUrlValue, setBaseUrlValue] = useState(provider.config.api?.baseUrl ?? '')
  const [apiKeyValue, setApiKeyValue] = useState(getProviderFormApiKey(provider))
  const [apiKeyVisible, setApiKeyVisible] = useState(false)
  const technicalInputCompositionActiveRef = useRef(false)
  const nameCompositionActiveRef = useRef(false)
  const providerIdRef = useRef(provider.providerId)
  providerIdRef.current = provider.providerId

  useEffect(() => {
    setNameValue(getProviderFormLabel(provider))
    setApiFormat(provider.config.api?.type ?? 'openai-chat-completions')
    setBaseUrlValue(provider.config.api?.baseUrl ?? '')
    setApiKeyValue(getProviderFormApiKey(provider))
    setEditingName(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 只按 provider 关键字段重置本地草稿；provider 对象每次渲染可能重建，加入依赖会中断用户编辑
  }, [
    provider.providerId,
    provider.label,
    provider.config.api?.type,
    provider.config.api?.baseUrl,
    provider.config.api?.apiKey,
  ])

  const commitName = () => {
    const trimmed = nameValue.trim()
    if (!trimmed) {
      setNameValue(getProviderFormLabel(provider))
      setEditingName(false)
      return
    }
    setEditingName(false)
    if (trimmed !== provider.label) void onSaveProvider({ name: trimmed })
  }

  const handleNameKeyDown = (event: KeyboardEvent) => {
    if (isImeComposingKeyEvent({
      compositionActive: nameCompositionActiveRef.current,
      nativeEvent: event.nativeEvent,
    })) {
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      ;(event.currentTarget as HTMLInputElement).blur()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setNameValue(getProviderFormLabel(provider))
      setEditingName(false)
    }
  }

  const saveConnection = () => {
    const nextBaseUrl = baseUrlValue.trim()
    if (!nextBaseUrl || nextBaseUrl === provider.config.api?.baseUrl) return
    void onSaveProvider({ baseUrl: nextBaseUrl })
  }

  const saveApiKey = () => {
    const nextApiKey = apiKeyValue.trim()
    if (!nextApiKey || nextApiKey === getProviderFormApiKey(provider)) return
    void onSaveProvider({ apiKey: nextApiKey })
  }

  const handleTextCommitKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return
    if (
      isImeComposingKeyEvent({
        compositionActive: technicalInputCompositionActiveRef.current,
        nativeEvent: event.nativeEvent,
      })
    ) {
      return
    }
    event.currentTarget.blur()
  }

  return (
    <div className="space-y-4">
      <ProviderCardHeader
        providerName={getProviderFormLabel(provider)}
        editingName={editingName}
        nameValue={nameValue}
        onNameChange={setNameValue}
        onNameBlur={commitName}
        onNameKeyDown={handleNameKeyDown}
        onNameCompositionStart={() => {
          nameCompositionActiveRef.current = true
        }}
        onNameCompositionEnd={() => {
          nameCompositionActiveRef.current = false
        }}
        onStartEditName={() => {
          setNameValue(getProviderFormLabel(provider))
          setEditingName(true)
        }}
        onDelete={onDeleteProvider}
        providerToggle={
          <span className="inline-flex">
            <Switch
              className="after:-inset-x-1"
              aria-label={provider.enabled ? '停用供应商' : '启用供应商'}
              checked={provider.enabled}
              disabled={saving}
              onCheckedChange={(enabled) => {
                void onToggleProvider(enabled)
              }}
            />
          </span>
        }
      />

      <div className="space-y-4">
        <div className="provider-panel space-y-5">
          <ProviderConnectionSection
            provider={provider}
            apiFormat={apiFormat}
            baseUrlValue={baseUrlValue}
            onApiFormatChange={(value) => {
              setApiFormat(value)
              void onSaveProvider({ apiFormat: value })
            }}
            onBaseUrlChange={setBaseUrlValue}
            onBaseUrlBlur={saveConnection}
            onBaseUrlKeyDown={handleTextCommitKeyDown}
            onBaseUrlCompositionStart={() => {
              technicalInputCompositionActiveRef.current = true
            }}
            onBaseUrlCompositionEnd={() => {
              technicalInputCompositionActiveRef.current = false
            }}
          />

          <ProviderApiKeySection
            apiKeyValue={apiKeyValue}
            apiKeyVisible={apiKeyVisible}
            onApiKeyChange={setApiKeyValue}
            onApiKeyBlur={saveApiKey}
            onApiKeyKeyDown={handleTextCommitKeyDown}
            onApiKeyCompositionStart={() => {
              technicalInputCompositionActiveRef.current = true
            }}
            onApiKeyCompositionEnd={() => {
              technicalInputCompositionActiveRef.current = false
            }}
            onToggleApiKeyVisibility={() => setApiKeyVisible((value) => !value)}
          />
        </div>

        <div className="provider-panel">
          <ProviderModelsSection
            // 不同 Provider 可以有同名模型；不能复用上一供应商的打开中草稿和版本。
            key={provider.providerId}
            providerId={provider.providerId}
            providerName={getProviderFormLabel(provider)}
            providerEnabled={provider.enabled}
            models={provider.models}
            onTestModel={onTestModel}
            onModelCommit={(_originalModelId, nextModel) => onEditModel(nextModel)}
            onModelEnabledChange={onToggleModel}
            onDeleteModel={onDeleteModel}
            onAddModel={onAddModel}
            onReorderModelIds={onReorderModels}
          />
        </div>
      </div>
    </div>
  )
}
