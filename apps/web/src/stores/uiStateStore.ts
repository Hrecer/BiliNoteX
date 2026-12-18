import { create } from 'zustand'

export type PreviewViewMode = 'map' | 'preview'
export type PreviewChatMode = false | 'half' | 'full'

export interface PreviewUiState {
  viewMode: PreviewViewMode
  showChat: PreviewChatMode
  showTranscribe: boolean
  versionId: string
}

export const DEFAULT_PREVIEW_UI: PreviewUiState = {
  viewMode: 'preview',
  showChat: false,
  showTranscribe: false,
  versionId: '',
}

interface UiState {
  // 首页三栏布局与收起状态
  leftCollapsed: boolean
  historyCollapsed: boolean
  leftWidth: number
  historyWidth: number
  setLeftCollapsed: (collapsed: boolean) => void
  setHistoryCollapsed: (collapsed: boolean) => void
  setPanelWidth: (panel: 'left' | 'history', width: number) => void

  // 预览区视图状态（按任务隔离：思维导图/原文参照/AI 问答、当前版本）
  previewByTask: Record<string, PreviewUiState>
  patchPreview: (taskId: string, patch: Partial<PreviewUiState>) => void

  // 其他界面临时状态
  historySearch: string
  setHistorySearch: (value: string) => void
  chatDrafts: Record<string, string>
  setChatDraft: (key: string, value: string) => void
  transcriptActiveByTask: Record<string, number | null>
  setTranscriptActive: (taskId: string, index: number | null) => void
}

// 仅存内存：路由切换（如进入设置页再返回首页）保留，刷新/关闭应用后重置
export const useUiStateStore = create<UiState>((set, get) => ({
  leftCollapsed: false,
  historyCollapsed: false,
  leftWidth: 24,
  historyWidth: 17,

  setLeftCollapsed: leftCollapsed => set({ leftCollapsed }),
  setHistoryCollapsed: historyCollapsed => set({ historyCollapsed }),
  setPanelWidth: (panel, width) => {
    if (panel === 'left') {
      if (get().leftWidth !== width) set({ leftWidth: width })
    } else if (get().historyWidth !== width) {
      set({ historyWidth: width })
    }
  },

  previewByTask: {},
  patchPreview: (taskId, patch) =>
    set(state => {
      const prev = state.previewByTask[taskId] ?? DEFAULT_PREVIEW_UI
      const next = { ...prev, ...patch }
      if (
        next.viewMode === prev.viewMode &&
        next.showChat === prev.showChat &&
        next.showTranscribe === prev.showTranscribe &&
        next.versionId === prev.versionId
      ) {
        return state
      }
      return { previewByTask: { ...state.previewByTask, [taskId]: next } }
    }),

  historySearch: '',
  setHistorySearch: historySearch => set({ historySearch }),

  chatDrafts: {},
  setChatDraft: (key, value) =>
    set(state => {
      if (value === '') {
        if (!(key in state.chatDrafts)) return state
        const rest = { ...state.chatDrafts }
        delete rest[key]
        return { chatDrafts: rest }
      }
      return { chatDrafts: { ...state.chatDrafts, [key]: value } }
    }),

  transcriptActiveByTask: {},
  setTranscriptActive: (taskId, index) =>
    set(state => ({
      transcriptActiveByTask: { ...state.transcriptActiveByTask, [taskId]: index },
    })),
}))
