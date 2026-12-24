import {
  Code2,
  FileText,
  Globe2,
  MessageSquareText,
  Presentation,
  ScanEye,
  type LucideIcon,
} from 'lucide-react'

export type AgentId = 'chat' | 'search' | 'coding' | 'docs' | 'slides' | 'vision'

export type PreviewKind = 'text' | 'search' | 'code' | 'doc' | 'slides' | 'vision'

export interface AgentProfile {
  id: AgentId
  index: string
  name: string
  shortName: string
  role: string
  summary: string
  output: string
  icon: LucideIcon
  prompt: string
  result: {
    fileLabel: string
    title: string
    body: string
    chips: string[]
    code?: string[]
  }
}

export const agents: AgentProfile[] = [
  {
    id: 'chat',
    index: '01',
    name: 'Chat',
    shortName: 'Chat',
    role: 'Thinks it through',
    summary: 'Explanations, drafts, and follow-ups that stay in the same thread.',
    output: 'Explanations & drafts',
    icon: MessageSquareText,
    prompt: "Explain vector databases like I'm five.",
    result: {
      fileLabel: 'Answer',
      title: 'A vector database is a map for meaning.',
      body: 'It turns text into lists of numbers called embeddings. Similar ideas land close together, so search finds meaning instead of matching only keywords.',
      chips: ['Plain English', 'Follow-up ready'],
    },
  },
  {
    id: 'search',
    index: '02',
    name: 'Search',
    shortName: 'Search',
    role: 'Finds what is current',
    summary: 'Live web research with the sources kept beside the claims.',
    output: 'Cited web results',
    icon: Globe2,
    prompt: 'What changed in web search privacy this year?',
    result: {
      fileLabel: 'Search brief',
      title: 'Recent coverage, cross-checked.',
      body: 'Searches the live web, compares what the sources actually say, and keeps the links attached to each claim.',
      chips: ['Live results', 'Sources attached'],
    },
  },
  {
    id: 'coding',
    index: '03',
    name: 'Code',
    shortName: 'Code',
    role: 'Builds and debugs',
    summary: 'From a single function to a full project, with runnable artifacts.',
    output: 'Code & fixes',
    icon: Code2,
    prompt: 'Write a React hook that debounces a search input.',
    result: {
      fileLabel: 'useDebouncedValue.ts',
      title: 'A debounced search hook.',
      body: 'A small React hook that waits for typing to pause before updating the value.',
      chips: ['Typed', 'Cleanup included'],
      code: [
        'export function useDebouncedValue<T>(value: T, delay = 300) {',
        '  const [debounced, setDebounced] = useState(value)',
        '  useEffect(() => {',
        '    const id = setTimeout(() => setDebounced(value), delay)',
        '    return () => clearTimeout(id)',
        '  }, [value, delay])',
        '  return debounced',
        '}',
      ],
    },
  },
  {
    id: 'docs',
    index: '04',
    name: 'Documents',
    shortName: 'Docs',
    role: 'Reads and writes PDFs',
    summary: 'Ask questions about an uploaded PDF, or turn a brief into a finished document.',
    output: 'PDF answers & exports',
    icon: FileText,
    prompt: 'Pull the cancellation terms out of this contract PDF.',
    result: {
      fileLabel: 'Contract review \u00b7 PDF',
      title: 'Three clauses to watch.',
      body: 'Reads the uploaded PDF, pulls out the cancellation terms, and points back to the page each answer came from. Export a clean summary as a new PDF.',
      chips: ['Page citations', 'PDF export'],
    },
  },
  {
    id: 'slides',
    index: '05',
    name: 'Slides',
    shortName: 'Slides',
    role: 'Designs the deck',
    summary: 'A structured outline becomes a coherent PowerPoint with sourced visuals.',
    output: 'PPTX decks',
    icon: Presentation,
    prompt: 'Turn this launch brief into a six-slide pitch deck.',
    result: {
      fileLabel: 'Launch deck \u00b7 6 slides',
      title: 'From brief to pitch deck.',
      body: 'Outlines first, then builds a consistent deck with sourced visuals. Download as PowerPoint when it looks right.',
      chips: ['6 slides', 'PPTX download'],
    },
  },
  {
    id: 'vision',
    index: '06',
    name: 'Vision',
    shortName: 'Vision',
    role: 'Sees and draws',
    summary: 'Analyze a screenshot or generate a new image from a plain-language description.',
    output: 'Image answers & visuals',
    icon: ScanEye,
    prompt: "What's blocking this dashboard from shipping?",
    result: {
      fileLabel: 'Image review',
      title: 'Sees what is on screen.',
      body: 'Reads a screenshot or photo, explains what is happening, and generates new visuals when you describe what you need.',
      chips: ['Image Q&A', 'Image generation'],
    },
  },
]

export const agentById = Object.fromEntries(agents.map((agent) => [agent.id, agent])) as Record<AgentId, AgentProfile>

export function routePrompt(input: string): AgentId {
  const text = input.toLowerCase()
  if (/\b(slide|slides|deck|ppt|powerpoint|pitch|presentation)\b/.test(text)) return 'slides'
  if (/\b(pdf|pdfs|document|documents|contract|paper|resume|invoice|report)\b/.test(text)) return 'docs'
  if (/\b(code|coding|react|hook|function|bug|debug|api|typescript|javascript|python|css|html|sql|component)\b/.test(text)) return 'coding'
  if (/\b(latest|news|current|currently|search|research|online|source|sources|compare|today|recent|this year)\b/.test(text)) return 'search'
  if (/\b(image|images|photo|picture|screenshot|draw|logo|visual|visuals|diagram|wireframe)\b/.test(text)) return 'vision'
  return 'chat'
}

export const DESK_EVENT = 'cortex:desk-agent'

export function requestDeskAgent(agentId: AgentId) {
  window.dispatchEvent(new CustomEvent<{ id: AgentId }>(DESK_EVENT, { detail: { id: agentId } }))
}
