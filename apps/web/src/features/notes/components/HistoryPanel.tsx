import HistoryList from '@/features/notes/components/HistoryList'
import { useTaskStore } from '@/stores/taskStore'
import { Clock } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'
import PressPanelToggle from '@/components/PressPanelToggle'

interface HistoryPanelProps {
  collapsed?: boolean
  onToggle?: () => void
}

const HistoryPanel = ({ collapsed = false, onToggle }: HistoryPanelProps) => {
  const currentTaskId = useTaskStore(state => state.currentTaskId)
  const setCurrentTask = useTaskStore(state => state.setCurrentTask)
  const tasks = useTaskStore(state => state.tasks)

  return (
    <aside className="press-history-panel flex h-full min-w-0 flex-1 flex-col overflow-hidden border-l-2 border-edge">
      {collapsed && (
        <div className="press-rail">
          <div className="press-rail-head">
            <span className="press-panel-icon">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="press-rail-body">
            <PressPanelToggle collapsed onToggle={() => onToggle?.()} title="生成历史" />
            <span className="press-rail-title">生成历史</span>
            <span className="press-yellow-surface press-panel-count">{tasks.length}</span>
          </div>
        </div>
      )}
      <div className={collapsed ? 'press-history-shell press-panel-collapsed-content' : 'press-history-shell'}>
        <div className="press-history-list">
          <div className="press-panel-head">
            <span className="press-panel-icon">
              <Clock className="h-4 w-4" />
            </span>
            <span className="press-panel-title">生成历史</span>
            <span className="press-yellow-surface press-panel-count">{tasks.length}</span>
            <PressPanelToggle collapsed={false} onToggle={() => onToggle?.()} title="生成历史" />
          </div>
          <ScrollArea className="press-history-scroll min-h-0 flex-1">
            <div className="flex flex-1 flex-col p-3">
              <HistoryList onSelect={setCurrentTask} selectedId={currentTaskId} />
            </div>
          </ScrollArea>
        </div>
      </div>
    </aside>
  )
}

export default HistoryPanel
