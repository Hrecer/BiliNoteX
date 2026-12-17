import { create } from 'zustand'

interface SystemHealthState {
  /** null = 尚未检查；true/false = 后端最近一次报告的值 */
  ffmpegAvailable: boolean | null
  setFfmpegAvailable: (v: boolean | null) => void
}

export const useSystemHealthStore = create<SystemHealthState>()(set => ({
  ffmpegAvailable: null,
  setFfmpegAvailable: v => set({ ffmpegAvailable: v }),
}))
