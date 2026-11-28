import type { AcceptanceStatus } from '../types/benchmark';

export interface AgentTheme {
  accent: string;
  tint: string;
  border: string;
  dot: string;
  text: string;
}

export const CANONICAL_AGENTS = ['Codex', 'Antigravity', 'Claude Code'] as const;

export const DEFAULT_MODEL_SUGGESTIONS: Record<string, string[]> = {
  Codex: ['gpt-5.3-codex', 'o3-codex', 'gpt-5-codex'],
  Antigravity: ['Gemini 3.1 Pro', 'Gemini 3.1 Flash', 'Gemini 3 Pro'],
  'Claude Code': ['Claude Opus 4.6', 'Claude Sonnet 4.6', 'Claude Haiku 4.5'],
};

const KNOWN_AGENT_THEMES: Record<string, AgentTheme> = {
  Codex: {
    accent: '#0D7A5F',
    tint: '#EBF7F3',
    border: '#B8E3D5',
    dot: '#0D7A5F',
    text: '#095C47',
  },
  Antigravity: {
    accent: '#2554C7',
    tint: '#EEF3FD',
    border: '#C5D6FA',
    dot: '#2554C7',
    text: '#1B419E',
  },
  'Claude Code': {
    accent: '#C2571A',
    tint: '#FDF1EA',
    border: '#F4CEB7',
    dot: '#C2571A',
    text: '#9C4210',
  },
};

const FALLBACK_THEMES: AgentTheme[] = [
  {
    accent: '#6B4E9B',
    tint: '#F3EFFA',
    border: '#D5C7EC',
    dot: '#6B4E9B',
    text: '#51397A',
  },
  {
    accent: '#0E7490',
    tint: '#ECF7FA',
    border: '#B8E0EB',
    dot: '#0E7490',
    text: '#0A576D',
  },
  {
    accent: '#9D174D',
    tint: '#FCEFF4',
    border: '#F3C5D8',
    dot: '#9D174D',
    text: '#7D113D',
  },
];

export function getAgentTheme(agentName: string): AgentTheme {
  const known = KNOWN_AGENT_THEMES[agentName];
  if (known) return known;

  let hash = 0;
  for (let i = 0; i < agentName.length; i += 1) {
    hash = (hash * 31 + agentName.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_THEMES[hash % FALLBACK_THEMES.length];
}

export const STATUS_META: Record<
  AcceptanceStatus,
  { label: string; shortLabel: string; color: string; bg: string; border: string }
> = {
  passed: {
    label: '验收通过',
    shortLabel: '已通过',
    color: '#157347',
    bg: '#EDF7F1',
    border: '#C2E5D1',
  },
  revised: {
    label: '修改后通过',
    shortLabel: '改后通过',
    color: '#9A5B13',
    bg: '#FEF6E7',
    border: '#F4DBA6',
  },
  failed: {
    label: '验收未通过',
    shortLabel: '未通过',
    color: '#B42318',
    bg: '#FEF0EE',
    border: '#F6C8C3',
  },
};
