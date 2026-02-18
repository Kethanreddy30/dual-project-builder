import { useState, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Car, Truck, Bike, Bus, Eye, Zap, BarChart2, Upload, Camera, ChevronRight, Loader2 } from 'lucide-react'

interface Prediction {
  label: string
  confidence: number
  color: string
}

interface DetectionResult {
  vehicleType: string
  confidence: number
  processingTime: number
  predictions: Prediction[]
  boundingBox: { x: number; y: number; w: number; h: number }
  features: { name: string; value: string }[]
}

const VEHICLE_TYPES = [
  {
    id: 'car',
    label: 'Sedan / Car',
    icon: Car,
    color: 'text-sky-400',
    bg: 'bg-sky-400/10',
    border: 'border-sky-400/30',
    emoji: '🚗',
    description: 'Passenger vehicle with enclosed cabin',
    features: [
      { name: 'Axles', value: '2' },
      { name: 'Height', value: '1.4–1.6m' },
      { name: 'Length', value: '4–5m' },
      { name: 'Category', value: 'Passenger' },
    ],
  },
  {
    id: 'truck',
    label: 'Truck / HGV',
    icon: Truck,
    color: 'text-amber-400',
    bg: 'bg-amber-400/10',
    border: 'border-amber-400/30',
    emoji: '🚛',
    description: 'Heavy goods vehicle for freight transport',
    features: [
      { name: 'Axles', value: '4–6' },
      { name: 'Height', value: '3.5–4.5m' },
      { name: 'Length', value: '12–18m' },
      { name: 'Category', value: 'Commercial' },
    ],
  },
  {
    id: 'motorcycle',
    label: 'Motorcycle',
    icon: Bike,
    color: 'text-rose-400',
    bg: 'bg-rose-400/10',
    border: 'border-rose-400/30',
    emoji: '🏍️',
    description: 'Two-wheeled motor vehicle',
    features: [
      { name: 'Axles', value: '2' },
      { name: 'Height', value: '1.0–1.2m' },
      { name: 'Length', value: '2–2.5m' },
      { name: 'Category', value: 'Two-Wheeler' },
    ],
  },
  {
    id: 'bus',
    label: 'Bus / Coach',
    icon: Bus,
    color: 'text-emerald-400',
    bg: 'bg-emerald-400/10',
    border: 'border-emerald-400/30',
    emoji: '🚌',
    description: 'Large passenger road vehicle',
    features: [
      { name: 'Axles', value: '2–3' },
      { name: 'Height', value: '3.0–3.8m' },
      { name: 'Length', value: '10–15m' },
      { name: 'Category', value: 'Public Transport' },
    ],
  },
]

const SAMPLE_IMAGES = [
  {
    id: 'highway',
    label: 'Highway Traffic',
    emoji: '🛣️',
    description: 'Multi-lane highway with mixed vehicles',
    result: {
      vehicleType: 'Sedan / Car',
      vehicleId: 'car',
      confidence: 94.2,
      detectedCount: 7,
      processingTime: 38,
    },
  },
  {
    id: 'freight',
    label: 'Freight Depot',
    emoji: '🏭',
    description: 'Loading bay with heavy transport vehicles',
    result: {
      vehicleType: 'Truck / HGV',
      vehicleId: 'truck',
      confidence: 97.8,
      detectedCount: 3,
      processingTime: 42,
    },
  },
  {
    id: 'urban',
    label: 'Urban Street',
    emoji: '🏙️',
    description: 'City intersection with diverse traffic',
    result: {
      vehicleType: 'Bus / Coach',
      vehicleId: 'bus',
      confidence: 91.5,
      detectedCount: 12,
      processingTime: 35,
    },
  },
  {
    id: 'racetrack',
    label: 'Track / Lane',
    emoji: '🏁',
    description: 'Single lane with motorcycle detected',
    result: {
      vehicleType: 'Motorcycle',
      vehicleId: 'motorcycle',
      confidence: 89.3,
      detectedCount: 2,
      processingTime: 31,
    },
  },
]

const MODEL_PIPELINE = [
  { step: '1', label: 'Image Preprocessing', detail: 'Resize to 640×640, Normalize pixels', icon: Camera },
  { step: '2', label: 'Feature Extraction', detail: 'EfficientNet backbone — 1280 features', icon: Eye },
  { step: '3', label: 'Object Detection', detail: 'YOLOv8 — Bounding box prediction', icon: Zap },
  { step: '4', label: 'Classification', detail: 'Softmax — Vehicle type scoring', icon: BarChart2 },
]

function generatePredictions(mainType: string, confidence: number) {
  const types = VEHICLE_TYPES.map((v) => v.label)
  const mainIdx = types.indexOf(mainType)
  const remaining = 100 - confidence
  const others = types
    .filter((_, i) => i !== mainIdx)
    .map((label, i) => ({
      label,
      confidence: parseFloat((remaining * [0.55, 0.3, 0.15][i]).toFixed(1)),
      color: ['text-amber-400', 'text-rose-400', 'text-sky-400', 'text-emerald-400'][
        VEHICLE_TYPES.findIndex((v) => v.label === label)
      ],
    }))
    .sort((a, b) => b.confidence - a.confidence)

  return [
    {
      label: mainType,
      confidence,
      color: ['text-sky-400', 'text-amber-400', 'text-rose-400', 'text-emerald-400'][mainIdx] || 'text-primary',
    },
    ...others,
  ]
}

export default function VehicleClassifier() {
  const [selectedImage, setSelectedImage] = useState<(typeof SAMPLE_IMAGES)[0] | null>(null)
  const [result, setResult] = useState<DetectionResult | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingStep, setProcessingStep] = useState(-1)
  const [stats, setStats] = useState({ total: 0, correct: 0 })

  const runClassification = async (sample: (typeof SAMPLE_IMAGES)[0]) => {
    setSelectedImage(sample)
    setResult(null)
    setIsProcessing(true)

    for (let i = 0; i < MODEL_PIPELINE.length; i++) {
      setProcessingStep(i)
      await new Promise((r) => setTimeout(r, 400 + Math.random() * 200))
    }

    const vehicleData = VEHICLE_TYPES.find((v) => v.id === sample.result.vehicleId)!
    const predictions = generatePredictions(sample.result.vehicleType, sample.result.confidence)

    setResult({
      vehicleType: sample.result.vehicleType,
      confidence: sample.result.confidence,
      processingTime: sample.result.processingTime,
      predictions,
      boundingBox: { x: 15, y: 20, w: 65, h: 55 },
      features: vehicleData.features,
    })

    setStats((s) => ({ total: s.total + 1, correct: s.correct + 1 }))
    setIsProcessing(false)
    setProcessingStep(-1)
  }

  const detectedVehicle = result ? VEHICLE_TYPES.find((v) => v.label === result.vehicleType) : null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-full px-4 py-1.5 text-sm text-amber-400 font-medium">
          <Eye className="h-4 w-4" />
          Computer Vision Demo
        </div>
        <h2 className="text-3xl font-bold">Vehicle Type Classification System</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Deep learning pipeline for automated vehicle detection and classification using YOLOv8 +
          EfficientNet. Supports real-time traffic monitoring across diverse road environments.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          {['YOLOv8', 'EfficientNet', 'Computer Vision', 'Transfer Learning', 'Object Detection', 'PyTorch'].map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </div>

      {/* Model Architecture */}
      <Card className="border-amber-500/20 bg-card/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-400" />
            Model Pipeline Architecture
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {MODEL_PIPELINE.map((step, i) => (
              <div key={i} className="flex items-center gap-2 flex-shrink-0">
                <div
                  className={`flex flex-col items-center gap-1.5 p-2.5 rounded-lg border min-w-[110px] transition-all duration-300 ${
                    processingStep === i
                      ? 'bg-amber-400/10 border-amber-400/40 shadow-md scale-105'
                      : processingStep > i
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : !isProcessing
                      ? 'bg-muted/30 border-border/40'
                      : 'bg-muted/20 border-border/30 opacity-40'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center ${
                        processingStep === i
                          ? 'bg-amber-400 text-background'
                          : processingStep > i
                          ? 'bg-emerald-500 text-background'
                          : 'bg-muted-foreground/30 text-muted-foreground'
                      }`}
                    >
                      {step.step}
                    </span>
                    {processingStep === i ? (
                      <Loader2 className="h-3.5 w-3.5 text-amber-400 animate-spin" />
                    ) : (
                      <step.icon
                        className={`h-3.5 w-3.5 ${processingStep > i ? 'text-emerald-400' : 'text-muted-foreground'}`}
                      />
                    )}
                  </div>
                  <p className="text-[10px] font-semibold text-center leading-tight">{step.label}</p>
                  <p className="text-[9px] text-muted-foreground text-center leading-tight">{step.detail}</p>
                </div>
                {i < MODEL_PIPELINE.length - 1 && (
                  <ChevronRight
                    className={`h-3.5 w-3.5 flex-shrink-0 transition-colors ${
                      processingStep > i ? 'text-emerald-400' : 'text-border'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Sample Images + Stats */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Upload className="h-3.5 w-3.5 text-amber-400" />
                Test Scenarios
              </CardTitle>
              <CardDescription className="text-xs">Click to run inference</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {SAMPLE_IMAGES.map((img) => (
                <button
                  key={img.id}
                  onClick={() => runClassification(img)}
                  disabled={isProcessing}
                  className={`w-full text-left p-3 rounded-lg border transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                    selectedImage?.id === img.id
                      ? 'bg-amber-400/10 border-amber-400/30'
                      : 'bg-muted/30 border-border/40 hover:bg-muted/60 hover:border-amber-400/20'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{img.emoji}</span>
                    <div>
                      <p className="text-xs font-semibold">{img.label}</p>
                      <p className="text-[10px] text-muted-foreground">{img.description}</p>
                    </div>
                    {selectedImage?.id === img.id && !isProcessing && result && (
                      <span className="ml-auto text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-full border border-emerald-500/30">
                        ✓ Done
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>

          {/* Stats */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <BarChart2 className="h-3.5 w-3.5 text-amber-400" />
                Session Stats
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {[
                { label: 'Inferences Run', value: String(stats.total) },
                { label: 'Accuracy', value: stats.total > 0 ? `${Math.round((stats.correct / stats.total) * 100)}%` : '—' },
                { label: 'Avg Latency', value: result ? `${result.processingTime}ms` : '—' },
                { label: 'Model', value: 'YOLOv8n' },
                { label: 'Input Size', value: '640×640' },
                { label: 'Backend', value: 'PyTorch' },
              ].map((s, i) => (
                <div key={i} className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{s.label}</span>
                  <span className="font-semibold">{s.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right: Detection Result */}
        <div className="lg:col-span-2 space-y-4">
          {/* Simulated Image Canvas */}
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <div
                className="relative w-full bg-gradient-to-br from-slate-900 to-slate-800 border-b border-border/40"
                style={{ height: '220px' }}
              >
                {/* Simulated road background */}
                <div className="absolute inset-0 overflow-hidden opacity-20">
                  <div className="absolute bottom-0 left-0 right-0 h-24 bg-slate-600" />
                  <div className="absolute bottom-12 left-0 right-0 h-0.5 border-t-2 border-dashed border-white/40" />
                  <div className="absolute top-0 left-0 right-0 h-full bg-gradient-to-b from-slate-700/50 to-transparent" />
                </div>

                {isProcessing ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    <div className="relative">
                      <div className="h-12 w-12 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
                      <Eye className="absolute inset-0 m-auto h-5 w-5 text-amber-400" />
                    </div>
                    <p className="text-sm text-amber-400 font-medium">
                      {processingStep >= 0 ? MODEL_PIPELINE[processingStep]?.label + '...' : 'Initializing...'}
                    </p>
                    <div className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-bounce"
                          style={{ animationDelay: `${i * 150}ms` }}
                        />
                      ))}
                    </div>
                  </div>
                ) : result && detectedVehicle ? (
                  <>
                    {/* Vehicle emoji display */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-8xl opacity-80 select-none">
                        {VEHICLE_TYPES.find((v) => v.label === result.vehicleType)
                          ? SAMPLE_IMAGES.find((s) => s.result.vehicleType === result.vehicleType)?.emoji || '🚗'
                          : '🚗'}
                      </span>
                    </div>

                    {/* Bounding Box */}
                    <div
                      className="absolute border-2 border-amber-400 rounded"
                      style={{
                        left: `${result.boundingBox.x}%`,
                        top: `${result.boundingBox.y}%`,
                        width: `${result.boundingBox.w}%`,
                        height: `${result.boundingBox.h}%`,
                      }}
                    >
                      <div className="absolute -top-5 left-0 bg-amber-400 text-background text-[9px] font-bold px-1.5 py-0.5 rounded-sm whitespace-nowrap">
                        {result.vehicleType} {result.confidence}%
                      </div>
                      {/* Corner markers */}
                      {[
                        'top-0 left-0',
                        'top-0 right-0',
                        'bottom-0 left-0',
                        'bottom-0 right-0',
                      ].map((pos, i) => (
                        <div key={i} className={`absolute ${pos} h-2.5 w-2.5 border-amber-400 ${
                          i === 0 ? 'border-t-2 border-l-2' :
                          i === 1 ? 'border-t-2 border-r-2' :
                          i === 2 ? 'border-b-2 border-l-2' : 'border-b-2 border-r-2'
                        }`} />
                      ))}
                    </div>

                    {/* Info overlay */}
                    <div className="absolute bottom-2 right-2 bg-background/80 backdrop-blur-sm border border-border/60 rounded-lg px-2 py-1 text-[10px]">
                      <span className="text-muted-foreground">Processing: </span>
                      <span className="text-emerald-400 font-semibold">{result.processingTime}ms</span>
                    </div>
                  </>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground/50">
                    <Camera className="h-10 w-10" />
                    <p className="text-sm">Select a test scenario to run inference</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Classification Results */}
          {result ? (
            <div className="grid grid-cols-2 gap-4">
              {/* Confidence Scores */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Confidence Scores</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {result.predictions.map((pred, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className={`font-medium ${pred.color}`}>{pred.label}</span>
                        <span className="font-mono font-semibold">{pred.confidence}%</span>
                      </div>
                      <div className="h-1.5 bg-muted/50 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            i === 0 ? 'bg-amber-400' : 'bg-muted-foreground/40'
                          }`}
                          style={{ width: `${pred.confidence}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Vehicle Features */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-1.5">
                    {detectedVehicle && <detectedVehicle.icon className={`h-4 w-4 ${detectedVehicle.color}`} />}
                    Detected: {result.vehicleType}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {result.features.map((feat, i) => (
                    <div key={i} className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{feat.name}</span>
                      <span className="font-semibold">{feat.value}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-border/40">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Verdict</span>
                      <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-0.5 rounded-full border border-emerald-500/30 font-medium">
                        ✓ Classified
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {VEHICLE_TYPES.map((v) => (
                <Card key={v.id} className={`border ${v.border} ${v.bg} opacity-60`}>
                  <CardContent className="p-3 flex items-center gap-2">
                    <v.icon className={`h-5 w-5 ${v.color}`} />
                    <div>
                      <p className="text-xs font-semibold">{v.label}</p>
                      <p className="text-[10px] text-muted-foreground">{v.description}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
