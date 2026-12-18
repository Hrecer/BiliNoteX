import { FC, useEffect, useState } from 'react'
import HomeLayout from '@/routes/home/HomeLayout'
import NoteForm from '@/features/notes/components/NoteForm'
import MarkdownViewer from '@/features/notes/components/MarkdownViewer'
import { useTaskStore } from '@/stores/taskStore'
import HistoryPanel from '@/features/notes/components/HistoryPanel'
type ViewStatus = 'idle' | 'loading' | 'success' | 'failed'
export const HomePage: FC = () => {
  const tasks = useTaskStore(state => state.tasks)
  const currentTaskId = useTaskStore(state => state.currentTaskId)

  const currentTask = tasks.find(t => t.id === currentTaskId)

  const [status, setStatus] = useState<ViewStatus>('idle')

  useEffect(() => {
    if (!currentTask) {
      setStatus('idle')
    } else if (currentTask.status === 'SUCCESS') {
      setStatus('success')
    } else if (currentTask.status === 'FAILED') {
      setStatus('failed')
    } else {
      // PENDING、PARSING、DOWNLOADING、TRANSCRIBING、SUMMARIZING 等所有进行中状态
      setStatus('loading')
    }
  }, [currentTask, currentTask?.status])

  return (
    <HomeLayout
      NoteForm={<NoteForm />}
      Preview={<MarkdownViewer status={status} />}
      History={panelProps => <HistoryPanel {...panelProps} />}
    />
  )
}
