import type {
  ModelConfigObject,
  ModelInputFormatData,
  ProviderSettingsFormModel,
} from '@/features/model-provider/types'

export type ProviderModelInputFormatDraft = ModelInputFormatData

export interface ProviderModelDraftValues {
  idValue: string
  displayNameValue: string
  contextWindowValue: string
  maxOutputTokensValue: string
  inputFormatValue: ProviderModelInputFormatDraft
  enabledValue?: boolean
  useRecommendedConfigValue?: boolean
  clearPersonalConfigValue?: boolean
  overriddenFieldsValue?: readonly string[]
  reasoningEnabledValue?: boolean
  reasoningLevelValuesValue: readonly string[]
}

export type ProviderModelDraftCommitResult =
  | { status: 'commit'; model: ProviderSettingsFormModel }
  | {
      status: 'invalid'
      field:
        | 'id'
        | 'contextWindow'
        | 'maxOutputTokens'
        | 'inputFormat'
        | 'reasoningLevelValues'
    }

export function createProviderModelDraftValues(
  model: ProviderSettingsFormModel,
): ProviderModelDraftValues {
  const properties = model.config.properties ?? {}
  const inputFormat = properties.inputFormat
  return {
    idValue: model.modelId,
    displayNameValue: model.displayName ?? '',
    contextWindowValue:
      properties.contextWindow == null ? '' : String(properties.contextWindow),
    maxOutputTokensValue:
      model.config.optionSpecs?.maxOutputTokens?.max == null
        ? ''
        : String(model.config.optionSpecs.maxOutputTokens.max),
    inputFormatValue: {
      supportsText: inputFormat?.supportsText ?? true,
      supportsImage: inputFormat?.supportsImage ?? false,
      supportsVideo: inputFormat?.supportsVideo ?? false,
      supportsAudio: inputFormat?.supportsAudio ?? false,
      supportsPdf: inputFormat?.supportsPdf ?? false,
    },
    enabledValue: model.config.enabled !== false,
    useRecommendedConfigValue: false,
    clearPersonalConfigValue: false,
    overriddenFieldsValue: [],
    reasoningEnabledValue: (model.config.optionSpecs?.reasoningLevel?.values?.length ?? 0) > 0,
    reasoningLevelValuesValue: [...(model.config.optionSpecs?.reasoningLevel?.values ?? [])],
  }
}

export function resolveProviderModelDraftCommit({
  currentModel,
  draft,
}: {
  currentModel: ProviderSettingsFormModel
  draft: ProviderModelDraftValues
}): ProviderModelDraftCommitResult {
  const modelId = draft.idValue.trim()
  if (!modelId) {
    return { status: 'invalid', field: 'id' }
  }

  if (!draft.inputFormatValue.supportsText) {
    return { status: 'invalid', field: 'inputFormat' }
  }

  const reasoningLevelValues = draft.reasoningLevelValuesValue.map((value) => value.trim())
  if (
    reasoningLevelValues.some((value) => !value) ||
    new Set(reasoningLevelValues).size !== reasoningLevelValues.length
  ) {
    return { status: 'invalid', field: 'reasoningLevelValues' }
  }

  const enabled = draft.enabledValue ?? currentModel.config.enabled ?? true
  const optionSpecs: NonNullable<ModelConfigObject['optionSpecs']> = {
    ...currentModel.config.optionSpecs,
  }
  if (draft.reasoningEnabledValue && reasoningLevelValues.length > 0) {
    optionSpecs.reasoningLevel = {
      values: [...reasoningLevelValues],
    }
  } else {
    delete optionSpecs.reasoningLevel
  }
  delete optionSpecs.maxOutputTokens

  const properties = { ...currentModel.config.properties }
  delete properties.contextWindow
  const config: ModelConfigObject = {
    ...currentModel.config,
    enabled,
    properties: {
      ...properties,
      inputFormat: {
        ...currentModel.config.properties?.inputFormat,
        supportsText: true,
        supportsImage: draft.inputFormatValue.supportsImage ?? false,
        supportsVideo: draft.inputFormatValue.supportsVideo ?? false,
        supportsAudio: draft.inputFormatValue.supportsAudio ?? false,
        supportsPdf: draft.inputFormatValue.supportsPdf ?? false,
      },
    },
    optionSpecs,
  }

  return {
    status: 'commit',
    model: {
      ...currentModel,
      modelId,
      displayName: draft.displayNameValue.trim() || modelId,
      useRecommendedConfig: false,
      hasPersonalConfig: true,
      personalConfig: config,
      config,
    },
  }
}
