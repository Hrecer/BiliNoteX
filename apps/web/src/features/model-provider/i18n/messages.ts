const MESSAGES: Record<string, string> = {
  'common.more': '更多操作',
  'common.delete': '删除',
  'common.save': '保存',
  'common.cancel': '取消',
  'common.close': '关闭',
  'common.loading': '加载中',
  'settings.modelProvider.description':
    '配置 OpenAI 兼容的模型供应商。填入 Base URL 与 API Key 后，模型 ID 会自动匹配推荐档位。',
  'settings.modelProvider.renameProvider': '重命名供应商',
  'settings.modelProvider.baseUrl': 'Base URL',
  'settings.modelProvider.baseUrlPlaceholder': 'https://api.example.com/v1',
  'settings.modelProvider.apiFormat': 'API 格式',
  'settings.modelProvider.apiKey': 'API Key',
  'settings.modelProvider.apiKeyPlaceholder': 'sk-...',
  'settings.modelProvider.models': '模型',
  'settings.modelProvider.addModel': '添加模型',
  'settings.modelProvider.editModel': '编辑模型',
  'settings.modelProvider.editModelDescription': '修改模型 ID、档位与请求映射。',
  'settings.modelProvider.delete': '删除模型',
  'settings.modelProvider.enableAction': '启用模型',
  'settings.modelProvider.disableAction': '停用模型',
  'settings.modelProvider.enableProvider': '启用供应商',
  'settings.modelProvider.disableProvider': '停用供应商',
  'settings.modelProvider.modelId': '模型 ID',
  'settings.modelProvider.displayName': '显示名称',
  'settings.modelProvider.vision': '视觉',
  'settings.modelProvider.reasoningMode': '思考模式',
  'settings.modelProvider.thinkingLevels': '思考强度',
  'settings.modelProvider.reasoningLevel.minimal': '最小',
  'settings.modelProvider.reasoningLevel.low': '低',
  'settings.modelProvider.reasoningLevel.medium': '中',
  'settings.modelProvider.reasoningLevel.high': '高',
  'settings.modelProvider.reasoningLevel.xhigh': '极高',
  'settings.modelProvider.reasoningLevel.max': '最大',
  'settings.modelProvider.contextWindow': '上下文窗口',
  'settings.modelProvider.maxOutputTokens': '最大输出 Token',
  'settings.modelProvider.inputModalities': '输入模态',
  'settings.modelProvider.capabilities': '能力',
  'settings.modelProvider.advancedConfig': '高级配置',
  'settings.modelProvider.reasoningLevelAdd': '新增档位',
  'settings.modelProvider.reasoningLevelDelete': '删除档位',
  'settings.modelProvider.followRecommendedConfig': '跟随智能配置',
  'settings.modelProvider.resetForm': '重置',
  'settings.modelProvider.modelDefaultsLoaded': '已匹配到智能配置',
  'settings.modelProvider.modelsEmpty': '还没有模型，点击“添加模型”。',
  'settings.modelProvider.modelConfigIncomplete': '模型配置不完整，请检查必填项。',
  'settings.modelProvider.reorderModel': '拖拽调整模型顺序',
  'settings.modelProvider.readOnlyField': '只读字段',
  'settings.modelProvider.deleteProvider': '删除供应商',
  'settings.modelProvider.testModel': '测试连接',
  'settings.modelProvider.testModel.enableProviderFirst': '请先启用供应商',
  'settings.modelProvider.testModel.connectingWithIdentity': '正在测试 {provider} / {model}…',
  'settings.modelProvider.testModel.successWithIdentity': '{provider} / {model} 连接成功',
  'settings.modelProvider.testModel.failedWithIdentity': '{provider} / {model} 连接失败：{reason}',
  'settings.modelProvider.testModel.failed': '连接失败',
  'settings.modelProvider.testModel.providerUnavailable': '供应商不可用',
  'settings.modelProvider.testModel.modelUnavailable': '模型不可用',
  'settings.modelProvider.modality.text': '文本',
  'settings.modelProvider.modality.image': '图片',
  'settings.modelProvider.modality.video': '视频',
  'settings.modelProvider.modality.pdf': 'PDF',
  'settings.modelProvider.apiFormat.title.chatCompletions': 'OpenAI Chat Completions',
  'settings.modelProvider.apiFormat.title.responses': 'OpenAI Responses',
  'settings.modelProvider.apiFormat.title.anthropicMessages': 'Anthropic Messages',
  'settings.modelProvider.apiFormat.title.googleInteractions': 'Google Interactions',
  'settings.modelProvider.apiFormat.title.googleGenerateContent': 'Google Generate Content',
  'settings.modelProvider.modelMetadata.invalid.id': '模型 ID 不能为空。',
  'settings.modelProvider.modelMetadata.invalid.contextWindow': '上下文窗口必须是正整数。',
  'settings.modelProvider.modelMetadata.invalid.maxOutputTokens': '最大输出必须是正整数。',
  'settings.modelProvider.modelMetadata.invalid.inputFormat': '至少需要支持文本输入。',
  'settings.modelProvider.modelMetadata.invalid.reasoningLevelValues':
    '至少需要一个不重复的推理档位。',
}

export function formatProviderMessage(
  descriptor: { id: string } | string,
  values?: Record<string, string | number>,
): string {
  const id = typeof descriptor === 'string' ? descriptor : descriptor.id
  let text = MESSAGES[id] ?? id.split('.').pop() ?? id
  if (values) {
    for (const [key, value] of Object.entries(values)) {
      text = text.replace(new RegExp(`\\{${key}\\}`, 'g'), String(value))
    }
  }
  return text
}

export function useModelProviderIntl() {
  return {
    intl: { formatMessage: formatProviderMessage },
    locale: 'zh-CN',
  }
}

export const TECHNICAL_INPUT_ATTRIBUTES = {
  autoComplete: 'off',
  autoCorrect: 'off',
  autoCapitalize: 'off',
  spellCheck: false,
  'data-1p-ignore': 'true',
  'data-lpignore': 'true',
} as const

export function isImeComposingKeyEvent(event: {
  compositionActive?: boolean
  nativeEvent?: { isComposing?: boolean }
}): boolean {
  return Boolean(event.compositionActive || event.nativeEvent?.isComposing)
}
