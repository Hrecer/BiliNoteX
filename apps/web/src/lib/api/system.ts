import request from '@/lib/http'

export interface SysHealth {
  backend: 'ok' | 'error'
  ffmpeg: 'ok' | 'missing'
  db: 'ok' | 'error'
  whisper_model: {
    /** 当前选中的模型 size，例如 'tiny' / 'base' / 'large-v3' */
    size: string | null
    /** 转写器类型 */
    type: string | null
    /** 是否已完整下载到本地（仅本地引擎有意义） */
    downloaded: boolean
    /** 是否实际检查过 —— 在线引擎跳过检查时为 false */
    checked: boolean
  }
}

/** 详细健康状态：用于设置页 / 启动诊断。后端始终返回 200，按字段判断各项。 */
export const getSysHealth = async (): Promise<SysHealth> => {
  return await request.get('/sys_health')
}

export interface DeployStatus {
  backend: {
    status: string
    port: number
  }
  cuda: {
    available: boolean
    /** 新增：torch 是否安装。轻量部署没装 torch 时为 false，避免误判为 CUDA 故障 */
    torch_installed?: boolean
    version: string | null
    gpu_name: string | null
  }
  whisper: {
    model_size: string
    transcriber_type: string
    /** 新增：模型是否已完整下载（fast-whisper 看 model.bin） */
    downloaded: boolean
  }
  ffmpeg: {
    available: boolean
  }
}

export const getDeployStatus = async (): Promise<DeployStatus> => {
  return await request.get('/deploy_status')
}

export interface StorageStats {
  /** 可一键清理的缓存目录（字节） */
  cache: {
    downloads: number
    frames: number
    grids: number
    total: number
  }
  /** 日志目录（字节），清理为截断内容 */
  logs: {
    total: number
  }
  /** Whisper 本地模型（字节）——只读展示，不随清理删除 */
  models: {
    total: number
  }
  /** runtime/data 用户数据（字节）——只读展示，不随清理删除 */
  data: {
    total: number
  }
  /** 当前正在执行的笔记任务数，>0 时后端拒绝清理 */
  active_tasks: number
}

export const getStorageStats = async (): Promise<StorageStats> => {
  return await request.get('/storage_stats')
}

export const clearStorage = async (
  targets: ('cache' | 'logs')[] = ['cache', 'logs'],
): Promise<{ freed: number }> => {
  return await request.post('/clear_storage', { targets })
}

