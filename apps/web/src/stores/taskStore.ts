import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { delete_task, generateNote } from '@/lib/api/note'
import { useChatStore } from '@/stores/chatStore'
import { v4 as uuidv4 } from 'uuid'
import toast from 'react-hot-toast'
import { get, set, del } from 'idb-keyval'
import type {
  TaskStatus,
  AudioMeta,
  Segment,
  Transcript,
  NoteMeta,
  RunVerifyInfo,
  RunInfo,
  Markdown,
  Task,
} from '@/types/note'

// 向后兼容：类型的新归属是 @/types/note，此处保留再导出
export type {
  TaskStatus,
  AudioMeta,
  Segment,
  Transcript,
  NoteMeta,
  RunVerifyInfo,
  RunInfo,
  Markdown,
  Task,
}

interface TaskStore {
  tasks: Task[]
  currentTaskId: string | null
  addPendingTask: (taskId: string, platform: string, formData: Task['formData']) => void
  updateTaskContent: (id: string, data: Partial<Omit<Task, 'id' | 'createdAt'>>) => void
  removeTask: (id: string) => void
  clearTasks: () => void
  setCurrentTask: (taskId: string | null) => void
  getCurrentTask: () => Task | null
  retryTask: (id: string, payload?: Task['formData']) => Promise<void>
}

export const useTaskStore = create<TaskStore>()(
  persist(
    (set, get) => ({
      tasks: [],
      currentTaskId: null,

      addPendingTask: (taskId: string, platform: string, formData: Task['formData']) =>

        set(state => ({
          tasks: [
            {
              formData: formData,
              id: taskId,
              status: 'PENDING',
              markdown: '',
              platform: platform,
              transcript: {
                full_text: '',
                language: '',
                raw: null,
                segments: [],
              },
              createdAt: new Date().toISOString(),
              audioMeta: {
                cover_url: '',
                duration: 0,
                file_path: '',
                platform: '',
                raw_info: null,
                title: '',
                video_id: '',
              },
            },
            ...state.tasks,
          ],
          currentTaskId: taskId, // 默认设置为当前任务
        })),

      updateTaskContent: (id, data) =>
          set(state => ({
            tasks: state.tasks.map(task => {
              if (task.id !== id) return task

              if (task.status === 'SUCCESS' && data.status === 'SUCCESS') return task

              // 如果是 markdown 字符串，封装为版本
              if (typeof data.markdown === 'string') {
                const prev = task.markdown
                const metaSnapshot: NoteMeta = {
                  provider_id: task.formData.provider_id,
                  model_name: task.formData.model_name,
                  reasoning_level: task.formData.reasoning_level,
                  style: task.formData.style,
                  quality: task.formData.quality,
                  platform: task.formData.platform,
                  video_url: task.formData.video_url,
                  format: task.formData.format,
                  extras: task.formData.extras,
                  video_understanding: task.formData.video_understanding,
                  video_interval: task.formData.video_interval,
                  grid_size: task.formData.grid_size,
                  verify_transcript: task.formData.verify_transcript ?? false,
                }
                const newVersion: Markdown = {
                  ver_id: `${task.id}-${uuidv4()}`,
                  content: data.markdown,
                  style: task.formData.style || '',
                  model_name: task.formData.model_name || '',
                  created_at: new Date().toISOString(),
                  meta: metaSnapshot,
                  run_info: data.run_info,
                }

                let updatedMarkdown: Markdown[]
                if (Array.isArray(prev)) {
                  updatedMarkdown = [newVersion, ...prev]
                } else {
                  updatedMarkdown = [
                    newVersion,
                    ...(typeof prev === 'string' && prev
                        ? [{
                          ver_id: `${task.id}-${uuidv4()}`,
                          content: prev,
                          style: task.formData.style || '',
                          model_name: task.formData.model_name || '',
                          created_at: new Date().toISOString(),
                          meta: metaSnapshot,
                        }]
                        : []),
                  ]
                }

                return {
                  ...task,
                  ...data,
                  markdown: updatedMarkdown,
                }
              }

              return { ...task, ...data }
            }),
          })),


      getCurrentTask: () => {
        const currentTaskId = get().currentTaskId
        return get().tasks.find(task => task.id === currentTaskId) || null
      },
      retryTask: async (id: string, payload?: Task['formData']) => {

        if (!id){
          toast.error('任务不存在')
          return
        }
        const task = get().tasks.find(task => task.id === id)
        if (!task) return

        const newFormData = payload || task.formData
        try {
          await generateNote({
            ...newFormData,
            task_id: id,
          })
        } catch (e: unknown) {
          const err = e as { data?: { reason?: string } }
          // FFmpeg 门禁：未安装 ffmpeg。
          if (err?.data?.reason === 'ffmpeg_not_ready') {
            toast.error('未检测到 FFmpeg，请先安装，并将安装路径写入 .env 的 FFMPEG_BIN_PATH')
            return
          }
          // 就绪门禁：转写模型尚未就绪。不要把任务标成 PENDING（会一直转），
          // 给提示让用户先去设置页看下载指引。
          if (err?.data?.reason === 'transcriber_model_not_ready') {
            toast.error('转写模型尚未就绪，请先去「设置 → 音频转写配置」页查看下载指引')
            return
          }
          console.error('重试任务失败：', e)
          return
        }

        set(state => ({
          tasks: state.tasks.map(t =>
              t.id === id
                  ? {
                    ...t,
                    formData: newFormData, // ✅ 显式更新 formData
                    status: 'PENDING',
                    message: undefined, // 重新排队时清掉上一次的失败原因
                  }
                  : t
          ),
        }))
      },


      removeTask: async id => {
        const task = get().tasks.find(t => t.id === id)

        // 更新 Zustand 状态
        set(state => ({
          tasks: state.tasks.filter(task => task.id !== id),
          currentTaskId: state.currentTaskId === id ? null : state.currentTaskId,
        }))

        // 调用后端删除接口（如果找到了任务）
        if (task) {
          await delete_task({
            video_id: task.audioMeta.video_id,
            platform: task.platform,
          })
        }

        // 聊天记录按 taskId 存在浏览器 localStorage，后端删不掉，一并清掉
        useChatStore.getState().clearChat(id)
      },

      clearTasks: () => set({ tasks: [], currentTaskId: null }),

      setCurrentTask: taskId => set({ currentTaskId: taskId }),
    }),
    {
      name: 'task-storage',
      storage: createJSONStorage(() => ({
        getItem: async (name: string): Promise<string | null> => {
          const value = await get(name)
          return value ?? null
        },
        setItem: async (name: string, value: string): Promise<void> => {
          await set(name, value)
        },
        removeItem: async (name: string): Promise<void> => {
          await del(name)
        },
      })),
    }
  )
)
