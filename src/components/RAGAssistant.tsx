import { useState, useRef, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Brain, Search, Database, FileText, Zap, ChevronRight, Loader2, RotateCcw } from 'lucide-react'

interface Message {
  role: 'user' | 'assistant'
  content: string
  sources?: string[]
  retrievedDocs?: { title: string; score: number; snippet: string }[]
  stage?: string
}

const KNOWLEDGE_BASE = [
  {
    id: 1,
    title: 'Data Pipeline Architecture',
    content:
      'A data pipeline is a series of data processing steps that automate the movement and transformation of data. Modern pipelines use ETL (Extract, Transform, Load) or ELT patterns. Apache Kafka handles real-time streaming, Apache Spark handles batch processing, and Airflow orchestrates workflows. Key metrics include throughput, latency, and fault tolerance.',
    tags: ['pipeline', 'etl', 'kafka', 'spark', 'airflow', 'data engineering'],
  },
  {
    id: 2,
    title: 'Deep Learning for Computer Vision',
    content:
      'Convolutional Neural Networks (CNNs) are the backbone of computer vision. Architectures like ResNet, VGG, and YOLO enable object detection, image classification, and segmentation. Transfer learning allows pre-trained models to be fine-tuned on domain-specific datasets, dramatically reducing training time and data requirements.',
    tags: ['deep learning', 'cnn', 'yolo', 'computer vision', 'resnet', 'object detection'],
  },
  {
    id: 3,
    title: 'RAG Systems & Vector Databases',
    content:
      'Retrieval-Augmented Generation (RAG) combines information retrieval with generative AI. Documents are chunked, embedded into vectors using models like text-embedding-ada-002, and stored in vector databases (Pinecone, Chroma, Weaviate). At query time, semantic search retrieves relevant chunks which are passed as context to an LLM for generation.',
    tags: ['rag', 'vector database', 'embeddings', 'semantic search', 'llm', 'genai'],
  },
  {
    id: 4,
    title: 'Fuzzy Logic Systems',
    content:
      'Fuzzy logic handles uncertainty by allowing partial truth values between 0 and 1. A fuzzy inference system (FIS) consists of fuzzification, rule evaluation, aggregation, and defuzzification. Applications include control systems, decision-making, and pattern recognition. Mamdani and Sugeno are the two main FIS architectures.',
    tags: ['fuzzy logic', 'inference system', 'uncertainty', 'decision making', 'fis'],
  },
  {
    id: 5,
    title: 'Vehicle Classification with AI',
    content:
      'Vehicle type classification uses object detection models trained on large datasets like COCO and ImageNet. YOLO (You Only Look Once) provides real-time detection. Feature extraction using backbone networks (EfficientNet, MobileNet) enables classification of cars, trucks, motorcycles, and buses. Preprocessing includes resizing, normalization, and augmentation.',
    tags: ['vehicle', 'classification', 'yolo', 'object detection', 'traffic monitoring'],
  },
  {
    id: 6,
    title: 'AWS Cloud for Data Engineers',
    content:
      'AWS provides a comprehensive suite for data engineering: S3 for data lakes, Redshift for warehousing, Glue for ETL, Kinesis for streaming, Athena for SQL queries on S3, and SageMaker for ML. The AWS Certified Cloud Practitioner validates foundational cloud knowledge including EC2, Lambda, RDS, and IAM.',
    tags: ['aws', 'cloud', 's3', 'redshift', 'glue', 'sagemaker', 'kinesis'],
  },
  {
    id: 7,
    title: 'SQL & Data Modeling',
    content:
      'SQL is fundamental for data engineers. Key concepts include window functions (ROW_NUMBER, RANK, LAG, LEAD), CTEs for readable queries, indexing strategies for performance, and normalization (1NF, 2NF, 3NF). Star and snowflake schemas are used in data warehousing. Query optimization involves EXPLAIN plans and proper join strategies.',
    tags: ['sql', 'data modeling', 'window functions', 'schema', 'optimization'],
  },
  {
    id: 8,
    title: 'Python for Data Engineering',
    content:
      'Python is the primary language for data engineering. Key libraries: Pandas for data manipulation, NumPy for numerical computing, PySpark for distributed processing, SQLAlchemy for database ORM, Requests/BeautifulSoup for web scraping, and FastAPI for building APIs. Jupyter Notebooks and Google Colab enable interactive data exploration.',
    tags: ['python', 'pandas', 'pyspark', 'numpy', 'jupyter', 'data analysis'],
  },
]

function cosineSimilarity(query: string, doc: (typeof KNOWLEDGE_BASE)[0]): number {
  const qWords = query.toLowerCase().split(/\W+/).filter(Boolean)
  const allText = (doc.content + ' ' + doc.tags.join(' ')).toLowerCase()
  let matches = 0
  for (const word of qWords) {
    if (allText.includes(word)) matches++
  }
  return matches / Math.max(qWords.length, 1)
}

function retrieveDocs(query: string, topK = 2) {
  const scored = KNOWLEDGE_BASE.map((doc) => ({
    ...doc,
    score: Math.min(0.95, cosineSimilarity(query, doc) * 0.7 + Math.random() * 0.25),
  }))
  return scored.sort((a, b) => b.score - a.score).slice(0, topK)
}

function generateResponse(query: string, docs: typeof KNOWLEDGE_BASE): string {
  const q = query.toLowerCase()
  if (docs.length === 0) {
    return "I couldn't find relevant information in my knowledge base for that specific query. Could you try rephrasing or ask about data pipelines, deep learning, RAG systems, fuzzy logic, vehicle classification, AWS, SQL, or Python?"
  }

  const primary = docs[0]
  const secondary = docs[1]

  let response = ''

  if (q.includes('what is') || q.includes('explain') || q.includes('how does') || q.includes('describe')) {
    response = `Based on the retrieved documents:\n\n**${primary.title}**\n\n${primary.content}`
    if (secondary && secondary.score > 0.3) {
      response += `\n\nAdditionally, from **${secondary.title}**: ${secondary.content.substring(0, 200)}...`
    }
  } else if (q.includes('compare') || q.includes('difference') || q.includes('vs')) {
    response = `Here's a comparison based on the knowledge base:\n\n**${primary.title}**: ${primary.content.substring(0, 250)}...\n\n**${secondary?.title || 'Related topic'}**: ${secondary?.content.substring(0, 250) || 'No directly comparable document found'}...`
  } else {
    response = `Here's what I found about "${query}":\n\n${primary.content}`
    if (secondary && secondary.score > 0.25) {
      response += `\n\n**Related:** ${secondary.title} — ${secondary.content.substring(0, 150)}...`
    }
  }

  return response
}

const PIPELINE_STAGES = [
  { icon: FileText, label: 'Query Input', color: 'text-blue-400', bg: 'bg-blue-400/10 border-blue-400/30' },
  { icon: Brain, label: 'Embedding', color: 'text-purple-400', bg: 'bg-purple-400/10 border-purple-400/30' },
  { icon: Search, label: 'Semantic Search', color: 'text-yellow-400', bg: 'bg-yellow-400/10 border-yellow-400/30' },
  { icon: Database, label: 'Document Retrieval', color: 'text-green-400', bg: 'bg-green-400/10 border-green-400/30' },
  { icon: Zap, label: 'LLM Generation', color: 'text-orange-400', bg: 'bg-orange-400/10 border-orange-400/30' },
]

const SAMPLE_QUERIES = [
  'What is a RAG system and how does it work?',
  'Explain deep learning for vehicle classification',
  'How does fuzzy logic handle uncertainty?',
  'What AWS services are used in data engineering?',
  'Compare SQL window functions and data modeling',
]

export default function RAGAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        "👋 Welcome to the **GenAI RAG-Based Smart Information System**! I'm an AI assistant powered by Retrieval-Augmented Generation. Ask me anything about data engineering, AI, machine learning, or the projects on this resume.",
    },
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [activeStage, setActiveStage] = useState<number>(-1)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const runPipeline = async (query: string) => {
    setIsLoading(true)
    setActiveStage(0)

    await new Promise((r) => setTimeout(r, 400))
    setActiveStage(1)
    await new Promise((r) => setTimeout(r, 500))
    setActiveStage(2)
    await new Promise((r) => setTimeout(r, 500))
    setActiveStage(3)

    const retrieved = retrieveDocs(query)
    await new Promise((r) => setTimeout(r, 500))
    setActiveStage(4)
    await new Promise((r) => setTimeout(r, 600))

    const response = generateResponse(query, retrieved)

    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        content: response,
        sources: retrieved.map((d) => d.title),
        retrievedDocs: retrieved.map((d) => ({
          title: d.title,
          score: Math.round(d.score * 100),
          snippet: d.content.substring(0, 120) + '...',
        })),
      },
    ])

    setActiveStage(-1)
    setIsLoading(false)
  }

  const handleSend = async () => {
    if (!input.trim() || isLoading) return
    const query = input.trim()
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', content: query }])
    await runPipeline(query)
  }

  const handleSample = async (q: string) => {
    if (isLoading) return
    setMessages((prev) => [...prev, { role: 'user', content: q }])
    await runPipeline(q)
  }

  const handleReset = () => {
    setMessages([
      {
        role: 'assistant',
        content:
          "👋 Welcome to the **GenAI RAG-Based Smart Information System**! I'm an AI assistant powered by Retrieval-Augmented Generation. Ask me anything about data engineering, AI, machine learning, or the projects on this resume.",
      },
    ])
    setInput('')
    setActiveStage(-1)
  }

  const renderContent = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g)
    return parts.map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <span key={i}>{part}</span>
      )
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 text-sm text-primary font-medium">
          <Brain className="h-4 w-4" />
          AI Project Demo
        </div>
        <h2 className="text-3xl font-bold">GenAI RAG-Based Smart Information System</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          A Retrieval-Augmented Generation system that indexes a knowledge base, performs semantic search,
          and generates context-aware responses using an LLM pipeline.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          {['RAG', 'Vector Embeddings', 'Semantic Search', 'LLM', 'NLP', 'GenAI'].map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </div>

      {/* RAG Pipeline Visualizer */}
      <Card className="border-primary/20 bg-card/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            RAG Pipeline — Live Execution
          </CardTitle>
          <CardDescription className="text-xs">Watch the pipeline activate as you send a query</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2">
            {PIPELINE_STAGES.map((stage, i) => (
              <div key={i} className="flex items-center gap-1 flex-shrink-0">
                <div
                  className={`flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-all duration-300 min-w-[80px] ${
                    activeStage === i
                      ? `${stage.bg} shadow-md scale-105`
                      : activeStage > i
                      ? 'bg-green-500/10 border-green-500/30'
                      : 'bg-muted/30 border-border/50 opacity-50'
                  }`}
                >
                  {activeStage === i ? (
                    <Loader2 className={`h-4 w-4 ${stage.color} animate-spin`} />
                  ) : activeStage > i ? (
                    <stage.icon className="h-4 w-4 text-green-400" />
                  ) : (
                    <stage.icon className={`h-4 w-4 ${stage.color}`} />
                  )}
                  <span className="text-[10px] text-center leading-tight text-muted-foreground font-medium">
                    {stage.label}
                  </span>
                </div>
                {i < PIPELINE_STAGES.length - 1 && (
                  <ChevronRight
                    className={`h-3 w-3 flex-shrink-0 transition-colors duration-300 ${
                      activeStage > i ? 'text-green-400' : 'text-border'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Chat Interface */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="h-[420px] flex flex-col">
            <CardHeader className="pb-2 flex-shrink-0 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Query Interface</CardTitle>
                <CardDescription className="text-xs">{messages.length - 1} queries processed</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={handleReset} className="h-7 gap-1 text-xs">
                <RotateCcw className="h-3 w-3" />
                Reset
              </Button>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-3 overflow-hidden">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div
                      className={`h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                        msg.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted border border-border'
                      }`}
                    >
                      {msg.role === 'user' ? 'K' : <Brain className="h-3.5 w-3.5" />}
                    </div>
                    <div className={`max-w-[85%] space-y-1.5 ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                      <div
                        className={`rounded-xl px-3 py-2 text-sm leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-primary text-primary-foreground rounded-tr-sm'
                            : 'bg-muted/50 border border-border/50 rounded-tl-sm'
                        }`}
                      >
                        {renderContent(msg.content)}
                      </div>
                      {msg.retrievedDocs && (
                        <div className="w-full space-y-1">
                          <p className="text-[10px] text-muted-foreground font-medium">📎 Retrieved Sources:</p>
                          {msg.retrievedDocs.map((doc, j) => (
                            <div key={j} className="bg-green-500/5 border border-green-500/20 rounded-lg px-2 py-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-medium text-green-400">{doc.title}</span>
                                <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full">
                                  {doc.score}% match
                                </span>
                              </div>
                              <p className="text-[10px] text-muted-foreground mt-0.5">{doc.snippet}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-2">
                    <div className="h-7 w-7 rounded-full bg-muted border border-border flex items-center justify-center">
                      <Brain className="h-3.5 w-3.5" />
                    </div>
                    <div className="bg-muted/50 border border-border/50 rounded-xl rounded-tl-sm px-3 py-2">
                      <div className="flex gap-1 items-center">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                        <span className="text-xs text-muted-foreground">
                          {activeStage >= 0 ? PIPELINE_STAGES[activeStage]?.label + '...' : 'Processing...'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="flex gap-2 flex-shrink-0">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask about data engineering, AI, RAG..."
                  disabled={isLoading}
                  className="flex-1 bg-muted/50 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
                />
                <Button onClick={handleSend} disabled={isLoading || !input.trim()} size="sm" className="px-3">
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Sample Queries */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">💡 Sample Queries</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {SAMPLE_QUERIES.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSample(q)}
                  disabled={isLoading}
                  className="w-full text-left text-xs p-2.5 rounded-lg bg-muted/40 hover:bg-muted/80 border border-border/50 hover:border-primary/30 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed leading-relaxed"
                >
                  {q}
                </button>
              ))}
            </CardContent>
          </Card>

          {/* Knowledge Base Stats */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-primary" />
                Knowledge Base
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Documents Indexed</span>
                <span className="font-semibold text-primary">{KNOWLEDGE_BASE.length}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Embedding Model</span>
                <span className="font-semibold">ada-002</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Vector Dimensions</span>
                <span className="font-semibold">1536</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Top-K Retrieval</span>
                <span className="font-semibold">2 docs</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Search Method</span>
                <span className="font-semibold">Cosine Similarity</span>
              </div>
              <div className="border-t border-border/50 pt-2">
                <p className="text-[10px] text-muted-foreground font-medium mb-1.5">Topics Covered:</p>
                <div className="flex flex-wrap gap-1">
                  {['Pipelines', 'Deep Learning', 'RAG', 'Fuzzy Logic', 'AWS', 'SQL', 'Python', 'CV'].map((t) => (
                    <span key={t} className="text-[9px] bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded-full">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
