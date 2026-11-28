export type TaskType =
  | 'Bug 修复'
  | '前端开发'
  | '后端开发'
  | '安全审查'
  | '架构设计';

export type AcceptanceStatus = 'passed' | 'partial' | 'failed';

export type SortField =
  | 'evaluatedAt'
  | 'qualityScore'
  | 'durationMinutes'
  | 'interventions'
  | 'status';

export type SortDirection = 'asc' | 'desc';

export type DataSourceFilter = 'all' | 'simulated' | 'real';

export type AppView = 'overview' | 'records' | 'compare';

export type AgentMetricKey =
  | 'avgScore'
  | 'passRate'
  | 'avgDuration'
  | 'avgInterventions';

export interface BenchmarkRecord {
  id: string;
  title: string;
  agentName: string;
  model: string;
  taskType: TaskType;
  durationMinutes: number;
  interventions: number;
  status: AcceptanceStatus;
  qualityScore: number;
  evaluatedAt: string;
  techStack: string;
  summary: string;
  interventionNotes: string;
  reviewNotes: string;
  isSimulated: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BenchmarkRecordInput = Omit<
  BenchmarkRecord,
  'id' | 'createdAt' | 'updatedAt'
>;

export const TASK_TYPES: TaskType[] = [
  'Bug 修复',
  '前端开发',
  '后端开发',
  '安全审查',
  '架构设计',
];

export const DEFAULT_AGENTS = ['Codex', 'Antigravity', 'Claude Code'] as const;

export const AGENT_MODEL_PRESETS: Record<string, string[]> = {
  Codex: ['gpt-5.3-codex', 'o3-pro', 'codex-mini-latest'],
  Antigravity: ['Gemini 3.1 Pro', 'Gemini 3 Flash', 'Gemini 2.5 Pro'],
  'Claude Code': ['Claude Opus 4.6', 'Claude Sonnet 4.6', 'Claude Haiku 4.5'],
};

export const STATUS_META: Record<
  AcceptanceStatus,
  {
    label: string;
    order: number;
    textColor: string;
    bgColor: string;
    borderColor: string;
  }
> = {
  passed: {
    label: '通过',
    order: 3,
    textColor: 'var(--status-passed-text)',
    bgColor: 'var(--status-passed-bg)',
    borderColor: 'var(--status-passed-border)',
  },
  partial: {
    label: '部分通过',
    order: 2,
    textColor: 'var(--status-partial-text)',
    bgColor: 'var(--status-partial-bg)',
    borderColor: 'var(--status-partial-border)',
  },
  failed: {
    label: '未通过',
    order: 1,
    textColor: 'var(--status-failed-text)',
    bgColor: 'var(--status-failed-bg)',
    borderColor: 'var(--status-failed-border)',
  },
};

const KNOWN_AGENT_COLORS: Record<string, string> = {
  Codex: '#0D9488',
  Antigravity: '#2563EB',
  'Claude Code': '#C2410C',
};

const FALLBACK_AGENT_COLORS = ['#6D28D9', '#0284C7', '#475569', '#0F766E'];

export function getAgentColor(agentName: string): string {
  if (KNOWN_AGENT_COLORS[agentName]) {
    return KNOWN_AGENT_COLORS[agentName];
  }
  let hash = 0;
  for (let i = 0; i < agentName.length; i += 1) {
    hash = (hash * 31 + agentName.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_AGENT_COLORS[hash % FALLBACK_AGENT_COLORS.length];
}
