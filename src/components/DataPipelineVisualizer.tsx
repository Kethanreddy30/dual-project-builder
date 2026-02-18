import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Play, Pause, RotateCcw, Database, Zap, GitMerge, BarChart2, CheckCircle2, Clock, Activity } from 'lucide-react'

interface PipelineNode {
  id: string
  label: string
  sublabel: string
  icon: React.ElementType
  color: string
  bgColor: string
  borderColor: string
  x: number
  y: number
}

interface DataPacket {
  id: string
  nodeIndex: number
  progress: number
  label: string
}

const NODES: PipelineNode[] = [
  {
    id: 'source',
    label: 'Data Sources',
    sublabel: 'S3 / Kafka / DB',
    icon: Database,
    color: 'text-sky-400',
    bgColor: 'bg-sky-400/10',
    borderColor: 'border-sky-400/40',
    x: 0,
    y: 0,
  },
  {
    id: 'ingest',
    label: 'Ingestion',
    sublabel: 'Apache Kafka',
    icon: Zap,
    color: 'text-violet-400',
    bgColor: 'bg-violet-400/10',
    borderColor: 'border-violet-400/40',
    x: 1,
    y: 0,
  },
  {
    id: 'transform',
    label: 'Transform',
    sublabel: 'Apache Spark',
    icon: GitMerge,
    color: 'text-amber-400',
    bgColor: 'bg-amber-400/10',
    borderColor: 'border-amber-400/40',
    x: 2,
    y: 0,
  },
  {
    id: 'warehouse',
    label: 'Data Warehouse',
    sublabel: 'Redshift / BigQuery',
    icon: Database,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-400/10',
    borderColor: 'border-emerald-400/40',
    x: 3,
    y: 0,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    sublabel: 'Dashboard / BI',
    icon: BarChart2,
    color: 'text-rose-400',
    bgColor: 'bg-rose-400/10',
    borderColor: 'border-rose-400/40',
    x: 4,
    y: 0,
  },
]

const METRICS_DATA = [
  { label: 'Records/sec', value: '12,450', trend: '+8.2%', color: 'text-emerald-400' },
  { label: 'Latency', value: '42ms', trend: '-3.1%', color: 'text-sky-400' },
  { label: 'Error Rate', value: '0.02%', trend: '-0.1%', color: 'text-emerald-400' },
  { label: 'CPU Usage', value: '34%', trend: '+2.4%', color: 'text-amber-400' },
]

const LOG_ENTRIES = [
  { time: '09:42:01', level: 'INFO', msg: 'Kafka consumer connected — 3 partitions assigned' },
  { time: '09:42:03', level: 'INFO', msg: 'Spark job started — 8 executors allocated' },
  { time: '09:42:07', level: 'WARN', msg: 'Partition lag detected on topic: events (offset: 1240)' },
  { time: '09:42:10', level: 'INFO', msg: 'ETL batch #1042 completed — 48,320 records processed' },
  { time: '09:42:14', level: 'INFO', msg: 'Data quality check passed — 0 null violations' },
  { time: '09:42:17', level: 'INFO', msg: 'Incremental load to Redshift — 48,320 rows written' },
  { time: '09:42:21', level: 'INFO', msg: 'Dashboard metrics refreshed successfully' },
  { time: '09:42:25', level: 'INFO', msg: 'Pipeline orchestration — next run scheduled 09:43:00' },
]

const CHART_BARS = [65, 82, 71, 94, 88, 76, 90, 85, 92, 87, 95, 89]

export default function DataPipelineVisualizer() {
  const [isRunning, setIsRunning] = useState(false)
  const [activeNode, setActiveNode] = useState(-1)
  const [completedNodes, setCompletedNodes] = useState<number[]>([])
  const [packets, setPackets] = useState<DataPacket[]>([])
  const [logIndex, setLogIndex] = useState(0)
  const [visibleLogs, setVisibleLogs] = useState<typeof LOG_ENTRIES>([])
  const [cycleCount, setCycleCount] = useState(0)
  const [packetId, setPacketId] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const logRef = useRef<HTMLDivElement>(null)

  const startPipeline = () => {
    setIsRunning(true)
    setActiveNode(0)
    setCompletedNodes([])
    setVisibleLogs([])
    setLogIndex(0)
  }

  const pausePipeline = () => {
    setIsRunning(false)
    if (intervalRef.current) clearInterval(intervalRef.current)
  }

  const resetPipeline = () => {
    setIsRunning(false)
    setActiveNode(-1)
    setCompletedNodes([])
    setPackets([])
    setVisibleLogs([])
    setLogIndex(0)
    setCycleCount(0)
    if (intervalRef.current) clearInterval(intervalRef.current)
  }

  useEffect(() => {
    if (!isRunning) return

    const timer = setInterval(() => {
      setActiveNode((prev) => {
        const next = prev + 1
        if (next >= NODES.length) {
          setCycleCount((c) => c + 1)
          setCompletedNodes([])
          return 0
        }
        setCompletedNodes((c) => (prev >= 0 ? [...c, prev] : c))
        return next
      })
      setLogIndex((prev) => {
        const next = prev % LOG_ENTRIES.length
        setVisibleLogs((logs) => {
          const updated = [...logs, LOG_ENTRIES[next]].slice(-6)
          return updated
        })
        return next + 1
      })
      setPacketId((id) => {
        const newId = id + 1
        setPackets([{ id: String(newId), nodeIndex: 0, progress: 0, label: `batch_${newId}` }])
        return newId
      })
    }, 900)

    intervalRef.current = timer
    return () => clearInterval(timer)
  }, [isRunning])

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [visibleLogs])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 text-sm text-emerald-400 font-medium">
          <Activity className="h-4 w-4" />
          Data Engineering Demo
        </div>
        <h2 className="text-3xl font-bold">Real-Time Data Pipeline Visualizer</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Interactive simulation of an end-to-end data engineering pipeline — from raw source ingestion
          through Kafka streaming, Spark transformations, to warehouse loading and analytics.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          {['Apache Kafka', 'Apache Spark', 'ETL/ELT', 'AWS Redshift', 'Data Warehouse', 'Orchestration'].map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </div>

      {/* Pipeline Flow */}
      <Card className="border-emerald-500/20 bg-card/50">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Zap className="h-4 w-4 text-emerald-400" />
                Pipeline Flow — Live Simulation
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Cycles completed: {cycleCount} &nbsp;|&nbsp; Status:{' '}
                <span className={isRunning ? 'text-emerald-400' : 'text-muted-foreground'}>
                  {isRunning ? '● Running' : activeNode >= 0 ? '⏸ Paused' : '◉ Idle'}
                </span>
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={resetPipeline}
                className="h-7 gap-1 text-xs"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </Button>
              <Button
                size="sm"
                onClick={isRunning ? pausePipeline : startPipeline}
                className={`h-7 gap-1 text-xs ${isRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-500 hover:bg-emerald-600'} text-white border-0`}
              >
                {isRunning ? (
                  <>
                    <Pause className="h-3 w-3" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" /> Start
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Node Flow */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
            {NODES.map((node, i) => {
              const isActive = activeNode === i
              const isDone = completedNodes.includes(i)
              const Icon = node.icon
              return (
                <div key={node.id} className="flex items-center gap-2 flex-shrink-0">
                  <div
                    className={`relative flex flex-col items-center gap-2 p-3 rounded-xl border transition-all duration-500 min-w-[100px] ${
                      isActive
                        ? `${node.bgColor} ${node.borderColor} shadow-lg scale-105`
                        : isDone
                        ? 'bg-emerald-500/10 border-emerald-500/30'
                        : 'bg-muted/20 border-border/40 opacity-40'
                    }`}
                  >
                    {isDone && !isActive && (
                      <CheckCircle2 className="absolute -top-1.5 -right-1.5 h-4 w-4 text-emerald-400 bg-background rounded-full" />
                    )}
                    <Icon
                      className={`h-5 w-5 ${isActive ? node.color : isDone ? 'text-emerald-400' : 'text-muted-foreground'} transition-colors`}
                    />
                    <div className="text-center">
                      <p className={`text-xs font-semibold ${isActive ? 'text-foreground' : isDone ? 'text-emerald-400' : 'text-muted-foreground'}`}>
                        {node.label}
                      </p>
                      <p className="text-[9px] text-muted-foreground">{node.sublabel}</p>
                    </div>
                    {isActive && isRunning && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-b-xl overflow-hidden">
                        <div className={`h-full ${node.bgColor} animate-pulse`} style={{ background: 'currentColor' }} />
                      </div>
                    )}
                  </div>
                  {i < NODES.length - 1 && (
                    <div className="flex flex-col items-center gap-0.5">
                      <div
                        className={`h-0.5 w-8 rounded transition-all duration-500 ${
                          isDone && activeNode > i ? 'bg-emerald-400' : 'bg-border/40'
                        }`}
                      />
                      {isRunning && activeNode === i + 1 && (
                        <div className="h-1 w-1 rounded-full bg-emerald-400 animate-bounce" />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Metrics + Logs + Chart */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Metrics */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              Pipeline Metrics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {METRICS_DATA.map((metric, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border border-border/40">
                <div>
                  <p className="text-xs text-muted-foreground">{metric.label}</p>
                  <p className="text-base font-bold font-mono">{metric.value}</p>
                </div>
                <span className={`text-xs font-medium ${metric.color} bg-current/10 px-2 py-0.5 rounded-full`}
                  style={{ backgroundColor: 'transparent', border: '1px solid currentColor' }}>
                  {metric.trend}
                </span>
              </div>
            ))}
            <div className="pt-2 border-t border-border/40">
              <p className="text-[10px] text-muted-foreground mb-2 font-medium">Throughput (last 12 batches)</p>
              <div className="flex items-end gap-1 h-12">
                {CHART_BARS.map((h, i) => (
                  <div
                    key={i}
                    className={`flex-1 rounded-sm transition-all duration-300 ${
                      isRunning && i === (cycleCount % CHART_BARS.length) ? 'bg-emerald-400' : 'bg-emerald-400/40'
                    }`}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pipeline Logs */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-sky-400" />
              Pipeline Logs
              {isRunning && (
                <span className="ml-auto flex items-center gap-1 text-[10px] text-emerald-400 font-normal">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              ref={logRef}
              className="h-[220px] overflow-y-auto space-y-1.5 font-mono text-[11px] bg-muted/20 rounded-lg p-3 border border-border/40"
            >
              {visibleLogs.length === 0 ? (
                <p className="text-muted-foreground text-center mt-8">Press Start to begin pipeline simulation...</p>
              ) : (
                visibleLogs.map((log, i) => (
                  <div
                    key={i}
                    className="flex gap-2 items-start animate-in fade-in slide-in-from-bottom-1 duration-300"
                  >
                    <span className="text-muted-foreground flex-shrink-0">{log.time}</span>
                    <span
                      className={`flex-shrink-0 px-1 rounded text-[9px] font-bold ${
                        log.level === 'WARN'
                          ? 'bg-amber-500/20 text-amber-400'
                          : log.level === 'ERROR'
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-sky-500/20 text-sky-400'
                      }`}
                    >
                      {log.level}
                    </span>
                    <span className="text-foreground/80">{log.msg}</span>
                  </div>
                ))
              )}
            </div>

            {/* Stage details */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {NODES.map((node, i) => {
                const isActive = activeNode === i
                const isDone = completedNodes.includes(i)
                return (
                  <div
                    key={node.id}
                    className={`flex items-center gap-2 p-2 rounded-lg border text-xs transition-all duration-300 ${
                      isActive
                        ? `${node.bgColor} ${node.borderColor}`
                        : isDone
                        ? 'bg-emerald-500/5 border-emerald-500/20'
                        : 'bg-muted/20 border-border/30 opacity-50'
                    }`}
                  >
                    <node.icon className={`h-3.5 w-3.5 flex-shrink-0 ${isActive ? node.color : isDone ? 'text-emerald-400' : 'text-muted-foreground'}`} />
                    <div>
                      <p className="font-medium leading-tight">{node.label}</p>
                      <p className="text-[9px] text-muted-foreground">{node.sublabel}</p>
                    </div>
                    {isDone && !isActive && <CheckCircle2 className="h-3 w-3 text-emerald-400 ml-auto flex-shrink-0" />}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
