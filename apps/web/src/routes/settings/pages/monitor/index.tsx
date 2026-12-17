import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
    Server,
    Cpu,
    AudioLines,
    Film,
    RefreshCw
} from 'lucide-react'
import PressSpinner from '@/components/PressSpinner'
import { useState, useEffect, useCallback, type ReactNode } from 'react'
import { getDeployStatus, DeployStatus } from '@/lib/api/system'

const StatusBadge = ({ ok, label }: { ok: boolean; label?: string }) => (
    <span className={`press-pill ${ok ? 'is-light' : 'is-light-warn'}`}>
        {label || (ok ? '正常' : '异常')}
    </span>
)

const Kv = ({
    label,
    value,
    mono = false,
    tone,
}: {
    label: string
    value: ReactNode
    mono?: boolean
    tone?: 'blue' | 'bad'
}) => (
    <div className="monitor-kv">
        <span className="monitor-kv-label">{label}</span>
        <span
            className={`monitor-kv-value${mono ? ' is-mono' : ''}${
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

export default function Monitor() {
    const [status, setStatus] = useState<DeployStatus | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

    const fetchStatus = useCallback(async () => {
        try {
            setLoading(true)
            setError(null)
            const data = await getDeployStatus()
            setStatus(data)
            setLastUpdated(new Date())
        } catch {
            setError('无法连接到后端服务')
            setStatus(null)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchStatus()
        // 自动刷新（每 30 秒）
        const interval = setInterval(fetchStatus, 30000)
        return () => clearInterval(interval)
    }, [fetchStatus])

    return (
        <ScrollArea className="h-full bg-paper">
            <div className="mx-auto max-w-6xl p-6 lg:p-8">
                <div className="press-page-head">
                    <div>
                        <span className="press-eyebrow">DEPLOY MONITOR</span>
                        <h1 className="press-title">部署监控</h1>
                        <p className="press-subtitle">实时监控系统各组件运行状态</p>
                    </div>
                    <div className="press-actions">
                        <span className="press-pill is-wait">状态每 30 秒自动刷新</span>
                        {lastUpdated && (
                            <span className="text-[11px] font-semibold text-ink-3">
                                最后更新: {lastUpdated.toLocaleTimeString()}
                            </span>
                        )}
                        <Button
                            variant="outline"
                            onClick={fetchStatus}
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

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <article className="monitor-card">
                        <header className="monitor-head tone-blue">
                            <div className="flex items-center justify-between gap-3">
                                <span className="monitor-icon-tile">
                                    <Server />
                                </span>
                                {status && (
                                    <StatusBadge
                                        ok={status.backend.status === 'running'}
                                        label="运行中"
                                    />
                                )}
                            </div>
                            <h2 className="monitor-title">后端 FastAPI</h2>
                        </header>
                        <div className="monitor-body">
                            {loading && !status ? (
                                <LoadingRow />
                            ) : status ? (
                                <>
                                    <Kv
                                        label="状态"
                                        value={
                                            status.backend.status === 'running'
                                                ? '运行中'
                                                : status.backend.status
                                        }
                                        tone={
                                            status.backend.status === 'running' ? 'blue' : 'bad'
                                        }
                                    />
                                    <Kv label="端口" value={status.backend.port} mono />
                                </>
                            ) : null}
                        </div>
                    </article>

                    <article className="monitor-card">
                        <header className="monitor-head tone-yellow">
                            <div className="flex items-center justify-between gap-3">
                                <span className="monitor-icon-tile">
                                    <Cpu />
                                </span>
                                {status && (
                                    <StatusBadge
                                        ok={status.cuda.available}
                                        label={status.cuda.available ? '可用' : '不可用'}
                                    />
                                )}
                            </div>
                            <h2 className="monitor-title">CUDA GPU</h2>
                        </header>
                        <div className="monitor-body">
                            {loading && !status ? (
                                <LoadingRow />
                            ) : status ? (
                                status.cuda.available ? (
                                    <>
                                        <Kv label="GPU" value={status.cuda.gpu_name} />
                                        <Kv label="CUDA 版本" value={status.cuda.version} mono />
                                    </>
                                ) : (
                                    <div className="monitor-note">
                                        CUDA 不可用，将使用 CPU 模式
                                    </div>
                                )
                            ) : null}
                        </div>
                    </article>

                    <article className="monitor-card">
                        <header className="monitor-head tone-navy">
                            <div className="flex items-center justify-between gap-3">
                                <span className="monitor-icon-tile">
                                    <AudioLines />
                                </span>
                                {status && (() => {
                                    const isLocal =
                                        status.whisper.transcriber_type === 'fast-whisper'
                                    if (!isLocal) {
                                        return <StatusBadge ok={true} label="在线引擎" />
                                    }
                                    return (
                                        <StatusBadge
                                            ok={status.whisper.downloaded}
                                            label={status.whisper.downloaded ? '已下载' : '未下载'}
                                        />
                                    )
                                })()}
                            </div>
                            <h2 className="monitor-title">Whisper 模型</h2>
                        </header>
                        <div className="monitor-body">
                            {loading && !status ? (
                                <LoadingRow />
                            ) : status ? (
                                <>
                                    <Kv label="模型大小" value={status.whisper.model_size} />
                                    <Kv
                                        label="转写引擎"
                                        value={status.whisper.transcriber_type}
                                        mono
                                    />
                                    {status.whisper.transcriber_type === 'fast-whisper' && (
                                        <Kv
                                            label="本地下载"
                                            value={
                                                status.whisper.downloaded
                                                    ? '已就绪'
                                                    : '未下载'
                                            }
                                            tone={status.whisper.downloaded ? 'blue' : 'bad'}
                                        />
                                    )}
                                </>
                            ) : null}
                        </div>
                    </article>

                    <article className="monitor-card">
                        <header className="monitor-head tone-ink">
                            <div className="flex items-center justify-between gap-3">
                                <span className="monitor-icon-tile">
                                    <Film />
                                </span>
                                {status && (
                                    <StatusBadge
                                        ok={status.ffmpeg.available}
                                        label={status.ffmpeg.available ? '可用' : '不可用'}
                                    />
                                )}
                            </div>
                            <h2 className="monitor-title">FFmpeg</h2>
                        </header>
                        <div className="monitor-body">
                            {loading && !status ? (
                                <LoadingRow />
                            ) : status ? (
                                <>
                                    <Kv
                                        label="状态"
                                        value={status.ffmpeg.available ? '已安装' : '未安装'}
                                        tone={status.ffmpeg.available ? 'blue' : 'bad'}
                                    />
                                    {!status.ffmpeg.available && (
                                        <div className="monitor-error-note">
                                            未检测到 FFmpeg，请先安装，并将安装路径写入 .env 的 FFMPEG_BIN_PATH
                                        </div>
                                    )}
                                </>
                            ) : null}
                        </div>
                    </article>
                </div>

            </div>
        </ScrollArea>
    )
}
