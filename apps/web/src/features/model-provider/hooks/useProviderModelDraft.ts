import { useCallback, useEffect, useRef, useState } from 'react'
import type { ModelConfigObject, ProviderSettingsFormModel } from '@/features/model-provider/types'
import {
  createProviderModelDraftValues,
  resolveProviderModelDraftCommit,
  type ProviderModelDraftCommitResult,
  type ProviderModelDraftValues,
} from '@/features/model-provider/hooks/draft'

export interface ProviderModelSmartResolution {
  config: ModelConfigObject
  matched: boolean
}

export function useProviderModelDraft({
  model,
  open,
  resolve,
}: {
  model: ProviderSettingsFormModel
  open: boolean
  scopeKey?: string
  resolve?: (modelId: string) => Promise<ProviderModelSmartResolution>
}) {
  const [draft, setDraft] = useState<ProviderModelDraftValues>(() =>
    createProviderModelDraftValues(model),
  )
  const [pending, setPending] = useState(false)
  const [defaultsLoaded, setDefaultsLoaded] = useState(false)
  const [inheritedConfig, setInheritedConfig] = useState<ModelConfigObject | undefined>()
  const draftRef = useRef(draft)
  draftRef.current = draft
  const modelRef = useRef(model)
  modelRef.current = model
  const openRef = useRef(open)
  openRef.current = open

  const reset = useCallback((nextModel: ProviderSettingsFormModel) => {
    const nextDraft = createProviderModelDraftValues(nextModel)
    setDraft(nextDraft)
    setPending(false)
    setDefaultsLoaded(false)
    setInheritedConfig(undefined)
  }, [])

  useEffect(() => {
    if (!open) return
    reset(model)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 只在打开或模型 ID 变化时重置草稿；model 对象每次渲染可能重建，加入依赖会覆盖用户正在编辑的内容
  }, [open, model.modelId, reset])

  const flush = useCallback(async (): Promise<ProviderModelDraftValues> => {
    const current = draftRef.current
    const modelId = current.idValue.trim()
    if (!resolve || current.useRecommendedConfigValue === false || !modelId) {
      setDefaultsLoaded(false)
      return current
    }
    setPending(true)
    try {
      const resolution = await resolve(modelId)
      setInheritedConfig(resolution.config)
      setDefaultsLoaded(resolution.matched)
      return current
    } catch {
      setDefaultsLoaded(false)
      return draftRef.current
    } finally {
      setPending(false)
    }
  }, [resolve])

  const change = useCallback((patch: Partial<ProviderModelDraftValues>) => {
    setDraft((current) => ({ ...current, ...patch }))
  }, [])

  const commit = useCallback(async (): Promise<ProviderModelDraftCommitResult> => {
    const current = await flush()
    return resolveProviderModelDraftCommit({
      currentModel: modelRef.current,
      draft: current,
    })
  }, [flush])

  const restore = useCallback(async () => {
    reset(modelRef.current)
  }, [reset])

  const cancel = useCallback(() => {
    reset(modelRef.current)
  }, [reset])

  return {
    draft,
    pending,
    defaultsLoaded,
    inheritedConfig,
    overrides: new Set<string>(),
    change,
    reset,
    commit,
    restore,
    flush,
    cancel,
  }
}
