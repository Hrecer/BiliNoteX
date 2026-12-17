import { useEffect } from 'react'
import { useTaskPolling } from '@/hooks/useTaskPolling'
import { useCheckBackend } from '@/hooks/useCheckBackend'
import { getSysHealth } from '@/lib/api/system'
import { useSystemHealthStore } from '@/stores/systemHealthStore'
import BackendInitDialog from '@/app/BackendInitDialog'
import { AppRouter } from '@/app/router'

function App() {
  useTaskPolling(3000) // 每 3 秒轮询一次
  const { loading, initialized, failed, lastError, retry } = useCheckBackend()
  const setFfmpegAvailable = useSystemHealthStore(s => s.setFfmpegAvailable)

  // 后端初始化完成后做一次系统检查：ffmpeg 未安装时首页顶栏出警示
  useEffect(() => {
    if (initialized) {
      getSysHealth()
        .then(health => setFfmpegAvailable(health.ffmpeg === 'ok'))
        .catch(() => setFfmpegAvailable(null))
    }
  }, [initialized, setFfmpegAvailable])

  // 后端未就绪时展示初始化对话框（loading 或 failed 由 dialog 内部决定渲染哪一态）
  if (!initialized) {
    return (
      <BackendInitDialog
        open={loading}
        failed={failed}
        lastError={lastError}
        onRetry={retry}
      />
    )
  }

  return <AppRouter />
}

export default App
