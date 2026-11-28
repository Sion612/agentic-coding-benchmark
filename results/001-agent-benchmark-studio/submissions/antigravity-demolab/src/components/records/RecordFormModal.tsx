import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  AGENT_MODEL_PRESETS,
  DEFAULT_AGENTS,
  STATUS_META,
  TASK_TYPES,
  type AcceptanceStatus,
  type BenchmarkRecord,
  type BenchmarkRecordInput,
  type TaskType,
} from '../../types/benchmark';

interface RecordFormModalProps {
  open: boolean;
  editingRecord: BenchmarkRecord | null;
  existingAgents: string[];
  onClose: () => void;
  onSave: (input: BenchmarkRecordInput, existingId?: string) => void;
}

const CUSTOM_AGENT_VALUE = '__custom__';

function getTodayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function RecordFormModal({
  open,
  editingRecord,
  existingAgents,
  onClose,
  onSave,
}: RecordFormModalProps) {
  const agentChoices = Array.from(
    new Set([...DEFAULT_AGENTS, ...existingAgents]),
  );

  const [title, setTitle] = useState('');
  const [selectedAgent, setSelectedAgent] = useState<string>('Antigravity');
  const [customAgent, setCustomAgent] = useState('');
  const [model, setModel] = useState('Gemini 3.1 Pro');
  const [taskType, setTaskType] = useState<TaskType>('前端开发');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [interventions, setInterventions] = useState(0);
  const [status, setStatus] = useState<AcceptanceStatus>('passed');
  const [qualityScore, setQualityScore] = useState(90);
  const [evaluatedAt, setEvaluatedAt] = useState(getTodayDate());
  const [techStack, setTechStack] = useState('');
  const [summary, setSummary] = useState('');
  const [interventionNotes, setInterventionNotes] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [isSimulated, setIsSimulated] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingRecord) {
      setTitle(editingRecord.title);
      if (agentChoices.includes(editingRecord.agentName)) {
        setSelectedAgent(editingRecord.agentName);
        setCustomAgent('');
      } else {
        setSelectedAgent(CUSTOM_AGENT_VALUE);
        setCustomAgent(editingRecord.agentName);
      }
      setModel(editingRecord.model);
      setTaskType(editingRecord.taskType);
      setDurationMinutes(editingRecord.durationMinutes);
      setInterventions(editingRecord.interventions);
      setStatus(editingRecord.status);
      setQualityScore(editingRecord.qualityScore);
      setEvaluatedAt(editingRecord.evaluatedAt);
      setTechStack(editingRecord.techStack);
      setSummary(editingRecord.summary);
      setInterventionNotes(editingRecord.interventionNotes);
      setReviewNotes(editingRecord.reviewNotes);
      setIsSimulated(editingRecord.isSimulated);
    } else {
      setTitle('');
      setSelectedAgent('Antigravity');
      setCustomAgent('');
      setModel(AGENT_MODEL_PRESETS.Antigravity[0]);
      setTaskType('前端开发');
      setDurationMinutes(20);
      setInterventions(0);
      setStatus('passed');
      setQualityScore(90);
      setEvaluatedAt(getTodayDate());
      setTechStack('');
      setSummary('');
      setInterventionNotes('');
      setReviewNotes('');
      setIsSimulated(false);
    }
    setErrorMsg('');
  }, [open, editingRecord]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const effectiveAgent =
    selectedAgent === CUSTOM_AGENT_VALUE ? customAgent.trim() : selectedAgent;
  const modelPresets = AGENT_MODEL_PRESETS[effectiveAgent] ?? [];

  const handleAgentChange = (val: string) => {
    setSelectedAgent(val);
    if (val !== CUSTOM_AGENT_VALUE && AGENT_MODEL_PRESETS[val]) {
      setModel(AGENT_MODEL_PRESETS[val][0]);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('请输入工程任务名称。');
      return;
    }
    if (!effectiveAgent) {
      setErrorMsg('请选择或输入 Agent 名称。');
      return;
    }
    if (!model.trim()) {
      setErrorMsg('请输入所使用的模型名称。');
      return;
    }
    if (Number.isNaN(durationMinutes) || durationMinutes < 1) {
      setErrorMsg('耗时必须大于或等于 1 分钟。');
      return;
    }
    if (Number.isNaN(interventions) || interventions < 0) {
      setErrorMsg('人工干预次数不能小于 0。');
      return;
    }
    if (Number.isNaN(qualityScore) || qualityScore < 0 || qualityScore > 100) {
      setErrorMsg('质量评分必须在 0 到 100 之间。');
      return;
    }

    onSave(
      {
        title: title.trim(),
        agentName: effectiveAgent,
        model: model.trim(),
        taskType,
        durationMinutes: Math.round(durationMinutes),
        interventions: Math.round(interventions),
        status,
        qualityScore: Math.round(qualityScore),
        evaluatedAt: evaluatedAt || getTodayDate(),
        techStack: techStack.trim(),
        summary: summary.trim(),
        interventionNotes: interventionNotes.trim(),
        reviewNotes: reviewNotes.trim(),
        isSimulated,
      },
      editingRecord?.id,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="surface-card flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <h2
            id="record-form-title"
            className="text-[18px] font-semibold text-[var(--text-primary)]"
          >
            {editingRecord ? '编辑评测记录' : '新建评测记录'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭表单弹窗"
            className="focus-ring ui-transition rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-medium text-[#B91C1C]"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="field-title"
              className="block text-[13px] font-medium text-[var(--text-primary)]"
            >
              任务名称 <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="field-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：新增 GraphQL 限流中间件"
              className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[14px] text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="field-agent"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                Agent <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                id="field-agent"
                value={selectedAgent}
                onChange={(e) => handleAgentChange(e.target.value)}
                className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-[14px] text-[var(--text-primary)]"
              >
                {agentChoices.map((agent) => (
                  <option key={agent} value={agent}>
                    {agent}
                  </option>
                ))}
                <option value={CUSTOM_AGENT_VALUE}>自定义 Agent...</option>
              </select>
              {selectedAgent === CUSTOM_AGENT_VALUE && (
                <input
                  type="text"
                  value={customAgent}
                  onChange={(e) => setCustomAgent(e.target.value)}
                  placeholder="输入自定义 Agent 名称"
                  aria-label="自定义 Agent 名称"
                  className="focus-ring mt-2 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[14px]"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="field-model"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                底层模型 <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="field-model"
                type="text"
                list="agent-model-presets"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="例如：Gemini 3.1 Pro"
                className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[14px] text-[var(--text-primary)]"
              />
              <datalist id="agent-model-presets">
                {modelPresets.map((preset) => (
                  <option key={preset} value={preset} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="field-task-type"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                任务类型
              </label>
              <select
                id="field-task-type"
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as TaskType)}
                className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-[14px] text-[var(--text-primary)]"
              >
                {TASK_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="field-duration"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                耗时（分钟）
              </label>
              <input
                id="field-duration"
                type="number"
                min={1}
                max={600}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[14px] text-[var(--text-primary)] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="field-interventions"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                人工干预次数
              </label>
              <input
                id="field-interventions"
                type="number"
                min={0}
                max={99}
                value={interventions}
                onChange={(e) => setInterventions(Number(e.target.value))}
                className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[14px] text-[var(--text-primary)] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-[13px] font-medium text-[var(--text-primary)]">
                验收状态
              </span>
              <div
                className="mt-1.5 grid grid-cols-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                role="radiogroup"
                aria-label="验收状态"
              >
                {(['passed', 'partial', 'failed'] as AcceptanceStatus[]).map(
                  (opt) => {
                    const active = status === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setStatus(opt)}
                        className={`focus-ring ui-transition rounded-md py-1.5 text-[13px] font-medium ${
                          active
                            ? 'bg-white text-[var(--text-primary)] shadow-xs font-semibold'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {STATUS_META[opt].label}
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="field-score"
                  className="text-[13px] font-medium text-[var(--text-primary)]"
                >
                  质量评分 (0–100)
                </label>
                <span className="text-[14px] font-semibold text-[var(--text-primary)] tabular-nums">
                  {qualityScore} 分
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <input
                  id="field-score"
                  type="range"
                  min={0}
                  max={100}
                  value={qualityScore}
                  onChange={(e) => setQualityScore(Number(e.target.value))}
                  className="flex-1 accent-[var(--accent-primary)]"
                />
                <input
                  type="number"
                  aria-label="质量评分数值"
                  min={0}
                  max={100}
                  value={qualityScore}
                  onChange={(e) => setQualityScore(Number(e.target.value))}
                  className="focus-ring w-16 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-center text-[14px] tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="field-date"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                评测日期
              </label>
              <input
                id="field-date"
                type="date"
                value={evaluatedAt}
                onChange={(e) => setEvaluatedAt(e.target.value)}
                className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[14px] text-[var(--text-primary)] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="field-stack"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                技术栈
              </label>
              <input
                id="field-stack"
                type="text"
                value={techStack}
                onChange={(e) => setTechStack(e.target.value)}
                placeholder="例如：TypeScript / GraphQL / Redis"
                className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[14px] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="field-summary"
              className="block text-[13px] font-medium text-[var(--text-primary)]"
            >
              任务摘要与交付说明
            </label>
            <textarea
              id="field-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="简述任务背景、实现路径与最终交付物..."
              className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[14px] text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="field-intervention-notes"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                人工干预备注
              </label>
              <textarea
                id="field-intervention-notes"
                rows={2}
                value={interventionNotes}
                onChange={(e) => setInterventionNotes(e.target.value)}
                placeholder="记录需要提示、纠正或补充约束的环节..."
                className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[14px] text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="field-review-notes"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                验收评审结论
              </label>
              <textarea
                id="field-review-notes"
                rows={2}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="记录代码质量、测试覆盖率与潜在缺陷..."
                className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[14px] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={isSimulated}
              onChange={(e) => setIsSimulated(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent-primary)]"
            />
            <span>将此条记录标记为「模拟数据」（新建真实评测默认不勾选）</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="focus-ring ui-transition rounded-lg border border-[var(--border-subtle)] bg-white px-4 py-2 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              取消
            </button>
            <button
              type="submit"
              className="focus-ring ui-transition rounded-lg bg-[var(--accent-primary)] px-5 py-2 text-[14px] font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              {editingRecord ? '保存修改' : '保存评测记录'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
