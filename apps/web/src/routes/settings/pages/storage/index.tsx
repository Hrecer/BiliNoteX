import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import {
    HardDrive,
    ScrollText,
    AudioLines,
    Database,
    RefreshCw,
    Trash2,
} from 'lucide-react'
import PressSpinner from '@/components/PressSpinner'
import { useState, useEffect, useCallback, type ReactNode } from 'react'
import toast from 'react-hot-toast'
import { getStorageStats, clearStorage, StorageStats } from '@/lib/api/system'

const formatBytes = (n: number): string => {
    if (!n || n <= 0) return '0 B'
    const units = ['B', 'KB', 'MB', 'GB']
    let v = n
    let i = 0
    while (v >= 1024 && i < units.length - 1) {
        v /= 1024
        i++
    }
    return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${units[i]}`
}

const Kv = ({
    label,
    value,
    tone,
}: {
    label: string
    value: ReactNode
    tone?: 'blue' | 'bad'
}) => (
    <div className="monitor-kv">
        <span className="monitor-kv-label">{label}</span>
        <span
            className={`monitor-kv-value is-mono${
                tone === 'blue' ? ' is-blue' : tone === 'bad' ? ' is-bad' : ''
            }`}
        >
            {value}
        </span>
    </div>
)

const LoadingRow = () => (
    <div className="monitor-loading">
        <PressSpinner className="size-4" />
        加载中...
    </div>
)

export default function StorageMaintenance() {
    const [stats, setStats] = useState<StorageStats | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [clearing, setClearing] = useState(false)

    const fetchStats = useCallback(async () => {
        try {
            setLoading(true)
            setError(null)
            const data = await getStorageStats()
            setStats(data)
            setLastUpdated(new Date())
        } catch {
            setError('无法连接到后端服务')
            setStats(null)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchStats()
    }, [fetchStats])

    const clearable = stats ? stats.cache.total + stats.logs.total : 0
    const activeTasks = stats?.active_tasks ?? 0
    const canClear = !clearing && !loading && stats !== null && activeTasks === 0

    const handleClear = async () => {
        setClearing(true)
        try {
            const res = await clearStorage(['cache', 'logs'])
            toast.success(`已释放 ${formatBytes(res.freed)}`)
            setConfirmOpen(false)
            await fetchStats()
        } catch {
            // 错误 toast 由 http 拦截器统一弹出
        } finally {
            setClearing(false)
        }
    }

    return (
        <ScrollArea className="h-full bg-paper">
            <div className="mx-auto max-w-6xl p-6 lg:p-8">
                <div className="press-page-head">
                    <div>
                        <span className="press-eyebrow">STORAGE MAINTENANCE</span>
                        <h1 className="press-title">存储维护</h1>
                        <p className="press-subtitle">查看占用空间，一键清理可重建的缓存与日志</p>
                    </div>
                    <div className="press-actions">
                        {lastUpdated && (
                            <span className="text-[11px] font-semibold text-ink-3">
                                最后更新: {lastUpdated.toLocaleTimeString()}
                            </span>
                        )}
                        <Button
                            variant="outline"
                            onClick={fetchStats}
                            disabled={loading}
                            className="gap-2"
                        >
                            {loading ? (
                                <PressSpinner className="size-4" />
                            ) : (
                                <RefreshCw className="h-4 w-4" />
                            )}
                            刷新
                        </Button>
                    </div>
                </div>

                {error && (
                    <div className="press-yellow-surface mb-5 rounded-[14px] border-2 border-edge bg-yellow px-5 py-4 text-[13px] font-bold text-ink">
                        {error}
                    </div>
                )}

                {activeTasks > 0 && (
                    <div className="press-yellow-surface mb-5 rounded-[14px] border-2 border-edge bg-yellow px-5 py-4 text-[13px] font-bold text-ink">
                        有 {activeTasks} 个任务正在执行中，清理已禁用，请等待任务结束后再试。
                    </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <article className="monitor-card">
                        <header className="monitor-head tone-blue">
                            <div className="flex items-center justify-between gap-3">
                                <span className="monitor-icon-tile">
                                    <HardDrive />
                                </span>
                                <span className="press-pill is-light">可清理</span>
                            </div>
                            <h2 className="monitor-title">缓存</h2>
                        </header>
                        <div className="monitor-body">
                            {loading && !stats ? (
                                <LoadingRow />
                            ) : stats ? (
                                <>
                                    <Kv label="下载缓存" value={formatBytes(stats.cache.downloads)} />
                                    <Kv label="抽帧缓存" value={formatBytes(stats.cache.frames)} />
                                    <Kv label="拼图缓存" value={formatBytes(stats.cache.grids)} />
                                    <Kv label="合计" value={formatBytes(stats.cache.total)} tone="blue" />
                                </>
                            ) : null}
                        </div>
                    </article>

                    <article className="monitor-card">
                        <header className="monitor-head tone-ink">
                            <div className="flex items-center justify-between gap-3">
                                <span className="monitor-icon-tile">
                                    <ScrollText />
                                </span>
                                <span className="press-pill is-light">可清理</span>
                            </div>
                            <h2 className="monitor-title">日志</h2>
                        </header>
                        <div className="monitor-body">
                            {loading && !stats ? (
                                <LoadingRow />
                            ) : stats ? (
                                <>
                                    <Kv label="日志合计" value={formatBytes(stats.logs.total)} tone="blue" />
                                    <div className="monitor-note">
                                        清理为清空文件内容，日志服务不中断
                                    </div>
                                </>
                            ) : null}
                        </div>
                    </article>

                    <article className="monitor-card">
                        <header className="monitor-head tone-navy">
                            <div className="flex items-center justify-between gap-3">
                                <span className="monitor-icon-tile">
                                    <AudioLines />
                                </span>
                                <span className="press-pill is-light">保留</span>
                            </div>
                            <h2 className="monitor-title">Whisper 本地模型</h2>
                        </header>
                        <div className="monitor-body">
                            {loading && !stats ? (
                                <LoadingRow />
                            ) : stats ? (
                                <>
                                    <Kv label="模型占用" value={formatBytes(stats.models.total)} />
                                    <div className="monitor-note">
                                        不随一键清理删除，删除后需自行重新下载模型文件
                                    </div>
                                </>
                            ) : null}
                        </div>
                    </article>

                    <article className="monitor-card">
                        <header className="monitor-head tone-yellow">
                            <div className="flex items-center justify-between gap-3">
                                <span className="monitor-icon-tile">
                                    <Database />
                                </span>
                                <span className="press-pill is-light">保留</span>
                            </div>
                            <h2 className="monitor-title">用户数据</h2>
                        </header>
                        <div className="monitor-body">
                            {loading && !stats ? (
                                <LoadingRow />
                            ) : stats ? (
                                <>
                                    <Kv label="数据占用" value={formatBytes(stats.data.total)} />
                                    <div className="monitor-note">
                                        笔记数据请在首页逐条删除
                                    </div>
                                </>
                            ) : null}
                        </div>
                    </article>
                </div>

                <section className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-[20px] border-2 border-edge bg-card p-5">
                    <div className="min-w-0">
                        <h2 className="text-[15px] font-black text-ink">一键清理</h2>
                        <p className="mt-1 text-[12.5px] font-semibold text-ink-3">
                            清空下载/抽帧/拼图缓存并清空日志内容
                            {stats ? `（约 ${formatBytes(clearable)}）` : ''}
                            。模型与笔记数据不受影响，操作不可恢复。
                        </p>
                    </div>
                    <Button
                        className="press-btn is-danger"
                        disabled={!canClear || clearable === 0}
                        onClick={() => setConfirmOpen(true)}
                    >
                        <Trash2 />
                        清除缓存和日志
                    </Button>
                </section>
            </div>

            <Dialog
                open={confirmOpen}
                onOpenChange={open => {
                    if (!open && !clearing) setConfirmOpen(false)
                }}
            >
                <DialogContent className="max-w-md p-6">
                    <DialogHeader>
                        <DialogTitle>确认清除缓存和日志</DialogTitle>
                        <DialogDescription>
                            将清空下载缓存、抽帧缓存、拼图缓存与日志内容，共约{' '}
                            {formatBytes(clearable)}。模型与笔记数据不受影响，此操作不可恢复。
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex items-center justify-end gap-3 pt-1">
                        <Button
                            type="button"
                            className="press-btn is-outline min-w-[96px]"
                            disabled={clearing}
                            onClick={() => setConfirmOpen(false)}
                        >
                            取消
                        </Button>
                        <Button
                            type="button"
                            className="press-btn is-danger min-w-[96px]"
                            disabled={clearing}
                            onClick={handleClear}
                        >
                            {clearing ? <PressSpinner className="size-4" accent="var(--yellow)" /> : null}
                            {clearing ? '清理中…' : '确认清除'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </ScrollArea>
    )
}
