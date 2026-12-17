import HistoryList from '@/features/notes/components/HistoryList'
import { useTaskStore } from '@/stores/taskStore'
import { Clock } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'

const HistoryPanel = () => {
  const currentTaskId = useTaskStore(state => state.currentTaskId)
  const setCurrentTask = useTaskStore(state => state.setCurrentTask)
  const tasks = useTaskStore(state => state.tasks)

  return (
    <div className="press-history-shell">
      <div className="press-history-list">
        <div className="press-panel-head">
          <span className="press-panel-icon">
            <Clock className="h-4 w-4" />
          </span>
          <span className="press-panel-title">生成历史</span>
          <span className="press-yellow-surface press-panel-count">{tasks.length}</span>
        </div>
        <ScrollArea className="press-history-scroll min-h-0 flex-1">
          <div className="flex flex-1 flex-col p-3">
            <HistoryList onSelect={setCurrentTask} selectedId={currentTaskId} />
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}

export default HistoryPanel
