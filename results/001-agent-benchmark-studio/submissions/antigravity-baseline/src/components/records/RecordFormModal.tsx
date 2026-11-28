import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  CANONICAL_AGENTS,
  DEFAULT_MODEL_SUGGESTIONS,
} from '../../lib/agentTheme';
import {
  TASK_TYPES,
  type AcceptanceStatus,
  type BenchmarkRecord,
  type TaskType,
} from '../../types/benchmark';

interface RecordFormModalProps {
  open: boolean;
  editingRecord: BenchmarkRecord | null;
  existingAgents: string[];
  onClose: () => void;
  onSave: (
    payload: Omit<BenchmarkRecord, 'id' | 'isSimulated' | 'isModified'>,
    editingId?: string,
  ) => void;
}

const CUSTOM_AGENT_SENTINEL = '__custom__';

export function RecordFormModal({
  open,
  editingRecord,
  existingAgents,
  onClose,
  onSave,
}: RecordFormModalProps) {
  const agentOptions = Array.from(
    new Set([...CANONICAL_AGENTS, ...existingAgents]),
  );

  const [title, setTitle] = useState('');
  const [selectedAgentOption, setSelectedAgentOption] = useState<string>('Codex');
  const [customAgentName, setCustomAgentName] = useState('');
  const [model, setModel] = useState('gpt-5.3-codex');
  const [taskType, setTaskType] = useState<TaskType>('Bug 修复');
  const [durationMinutes, setDurationMinutes] = useState('20');
  const [interventions, setInterventions] = useState('0');
  const [status, setStatus] = useState<AcceptanceStatus>('passed');
  const [qualityScore, setQualityScore] = useState('90');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [projectTag, setProjectTag] = useState('');
  const [summary, setSummary] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    setError(null);
    if (editingRecord) {
      setTitle(editingRecord.title);
      if (agentOptions.includes(editingRecord.agent)) {
        setSelectedAgentOption(editingRecord.agent);
        setCustomAgentName('');
      } else {
        setSelectedAgentOption(CUSTOM_AGENT_SENTINEL);
        setCustomAgentName(editingRecord.agent);
      }
      setModel(editingRecord.model);
      setTaskType(editingRecord.taskType);
      setDurationMinutes(String(editingRecord.durationMinutes));
      setInterventions(String(editingRecord.interventions));
      setStatus(editingRecord.status);
      setQualityScore(String(editingRecord.qualityScore));
      setDate(editingRecord.date);
      setProjectTag(editingRecord.projectTag);
      setSummary(editingRecord.summary);
      setNotes(editingRecord.notes);
    } else {
      setTitle('');
      setSelectedAgentOption('Codex');
      setCustomAgentName('');
      setModel(DEFAULT_MODEL_SUGGESTIONS.Codex[0]);
      setTaskType('Bug 修复');
      setDurationMinutes('20');
      setInterventions('0');
      setStatus('passed');
      setQualityScore('90');
      setDate(new Date().toISOString().slice(0, 10));
      setProjectTag('');
      setSummary('');
      setNotes('');
    }
  }, [open, editingRecord]);

  if (!open) return null;

  const resolvedAgent =
    selectedAgentOption === CUSTOM_AGENT_SENTINEL
      ? customAgentName.trim()
      : selectedAgentOption;

  const modelSuggestions = DEFAULT_MODEL_SUGGESTIONS[resolvedAgent] ?? [];

  const handleAgentOptionChange = (nextOption: string) => {
    setSelectedAgentOption(nextOption);
    if (nextOption !== CUSTOM_AGENT_SENTINEL) {
      const suggestions = DEFAULT_MODEL_SUGGESTIONS[nextOption];
      if (suggestions && suggestions.length > 0 && !editingRecord) {
        setModel(suggestions[0]);
      }
    } else if (!editingRecord) {
      setModel('');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setError('请填写任务名称。');
      return;
    }
    if (!resolvedAgent) {
      setError('请选择或输入 Agent 名称。');
      return;
    }
    if (!model.trim()) {
      setError('请填写执行该任务的模型名称。');
      return;
    }

    const parsedDuration = Number(durationMinutes);
    if (!Number.isFinite(parsedDuration) || parsedDuration <= 0) {
      setError('任务耗时必须为大于 0 的分钟数。');
      return;
    }

    const parsedInterventions = Number(interventions);
    if (
      !Number.isFinite(parsedInterventions) ||
      parsedInterventions < 0 ||
      !Number.isInteger(parsedInterventions)
    ) {
      setError('人工干预次数必须为大于等于 0 的整数。');
      return;
    }

    const parsedScore = Number(qualityScore);
    if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > 100) {
      setError('质量评分必须在 0 到 100 之间。');
      return;
    }

    if (!date.trim()) {
      setError('请选择评测日期。');
      return;
    }

    onSave(
      {
        title: title.trim(),
        agent: resolvedAgent,
        model: model.trim(),
        taskType,
        durationMinutes: Math.round(parsedDuration * 10) / 10,
        interventions: parsedInterventions,
        status,
        qualityScore: Math.round(parsedScore),
        date: date.trim(),
        projectTag: projectTag.trim() || '通用工程',
        summary: summary.trim(),
        notes: notes.trim(),
      },
      editingRecord?.id,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141619]/40 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-form-title"
    >
      <div className="studio-card flex max-h-[92vh] w-full max-w-2xl flex-col rounded-xl bg-white">
        <div className="flex items-center justify-between border-b border-[#E4E4DF] px-5 py-4">
          <div>
            <h2
              id="record-form-title"
              className="text-base font-semibold text-[#141619]"
            >
              {editingRecord ? '编辑评测记录' : '新建工程评测记录'}
            </h2>
            <p className="mt-0.5 text-xs text-[#525866]">
              {editingRecord?.isSimulated
                ? '您正在修改初始模拟样本，保存后将标记为「模拟 · 已改」并持久化到本地存储'
                : '记录提交后将实时更新总览统计、场景适配矩阵与对比图表'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="studio-focus rounded-lg p-1.5 text-[#848C9A] hover:bg-[#F0F0EB] hover:text-[#141619]"
            aria-label="关闭表单"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4">
          {error ? (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-[#F6C8C3] bg-[#FEF0EE] px-3.5 py-2.5 text-xs font-medium text-[#B42318]"
            >
              {error}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="field-title"
                className="block text-xs font-medium text-[#3D434E]"
              >
                任务名称 <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="field-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：修复支付回调幂等校验并发穿透缺陷"
                className="studio-focus mt-1.5 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 text-sm text-[#141619] placeholder:text-[#848C9A]"
              />
            </div>

            <div>
              <label
                htmlFor="field-agent"
                className="block text-xs font-medium text-[#3D434E]"
              >
                AI Agent <span className="text-[#B42318]">*</span>
              </label>
              <select
                id="field-agent"
                value={selectedAgentOption}
                onChange={(e) => handleAgentOptionChange(e.target.value)}
                className="studio-focus mt-1.5 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 text-sm text-[#141619]"
              >
                {agentOptions.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
                <option value={CUSTOM_AGENT_SENTINEL}>+ 自定义 Agent...</option>
              </select>
              {selectedAgentOption === CUSTOM_AGENT_SENTINEL ? (
                <input
                  type="text"
                  value={customAgentName}
                  onChange={(e) => setCustomAgentName(e.target.value)}
                  placeholder="输入 Agent 名称，如 Cursor / Devin"
                  aria-label="自定义 Agent 名称"
                  className="studio-focus mt-2 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 text-sm text-[#141619]"
                />
              ) : null}
            </div>

            <div>
              <label
                htmlFor="field-model"
                className="block text-xs font-medium text-[#3D434E]"
              >
                使用模型 <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="field-model"
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="例如：gpt-5.3-codex / Gemini 3.1 Pro"
                className="studio-focus mt-1.5 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 font-mono text-sm text-[#141619]"
              />
              {modelSuggestions.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {modelSuggestions.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setModel(m)}
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] transition ${
                        model === m
                          ? 'border-[#141619] bg-[#141619] text-white'
                          : 'border-[#E4E4DF] bg-[#F8F8F5] text-[#525866] hover:bg-[#F0F0EB]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="field-taskType"
                className="block text-xs font-medium text-[#3D434E]"
              >
                任务类型 <span className="text-[#B42318]">*</span>
              </label>
              <select
                id="field-taskType"
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as TaskType)}
                className="studio-focus mt-1.5 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 text-sm text-[#141619]"
              >
                {TASK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="field-status"
                className="block text-xs font-medium text-[#3D434E]"
              >
                验收状态 <span className="text-[#B42318]">*</span>
              </label>
              <select
                id="field-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as AcceptanceStatus)}
                className="studio-focus mt-1.5 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 text-sm text-[#141619]"
              >
                <option value="passed">验收通过（一次达标）</option>
                <option value="revised">修改后通过（经提示修正）</option>
                <option value="failed">验收未通过</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="field-duration"
                className="block text-xs font-medium text-[#3D434E]"
              >
                完成耗时（分钟） <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="field-duration"
                type="number"
                min="1"
                step="1"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="studio-focus mt-1.5 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 tabular-nums text-sm text-[#141619]"
              />
            </div>

            <div>
              <label
                htmlFor="field-interventions"
                className="block text-xs font-medium text-[#3D434E]"
              >
                人工干预次数 <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="field-interventions"
                type="number"
                min="0"
                step="1"
                value={interventions}
                onChange={(e) => setInterventions(e.target.value)}
                className="studio-focus mt-1.5 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 tabular-nums text-sm text-[#141619]"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="field-qualityScore"
                  className="block text-xs font-medium text-[#3D434E]"
                >
                  质量评分（0–100） <span className="text-[#B42318]">*</span>
                </label>
                <span className="tabular-nums font-mono text-xs font-semibold text-[#141619]">
                  {qualityScore || 0} / 100
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={Number(qualityScore) || 0}
                  onChange={(e) => setQualityScore(e.target.value)}
                  aria-label="质量评分滑块"
                  className="h-2 flex-1 cursor-pointer accent-[#141619]"
                />
                <input
                  id="field-qualityScore"
                  type="number"
                  min="0"
                  max="100"
                  value={qualityScore}
                  onChange={(e) => setQualityScore(e.target.value)}
                  className="studio-focus w-20 rounded-lg border border-[#E4E4DF] bg-white px-2.5 py-1.5 tabular-nums text-sm text-[#141619]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="field-date"
                className="block text-xs font-medium text-[#3D434E]"
              >
                评测日期 <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="field-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="studio-focus mt-1.5 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 tabular-nums text-sm text-[#141619]"
              />
            </div>

            <div>
              <label
                htmlFor="field-projectTag"
                className="block text-xs font-medium text-[#3D434E]"
              >
                所属项目 / 模块
              </label>
              <input
                id="field-projectTag"
                type="text"
                value={projectTag}
                onChange={(e) => setProjectTag(e.target.value)}
                placeholder="例如：支付清结算 / IAM 网关"
                className="studio-focus mt-1.5 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 text-sm text-[#141619]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="field-summary"
                className="block text-xs font-medium text-[#3D434E]"
              >
                任务目标与上下文
              </label>
              <textarea
                id="field-summary"
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="简述需求目标、代码规模或约束条件..."
                className="studio-focus mt-1.5 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 text-sm text-[#141619]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="field-notes"
                className="block text-xs font-medium text-[#3D434E]"
              >
                评测观察与干预备注
              </label>
              <textarea
                id="field-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="记录一次通过的亮点，或需要人工纠正的具体原因..."
                className="studio-focus mt-1.5 w-full rounded-lg border border-[#E4E4DF] bg-white px-3 py-2 text-sm text-[#141619]"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-[#E4E4DF] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="studio-focus rounded-lg border border-[#E4E4DF] bg-white px-4 py-2 text-xs font-medium text-[#3D434E] hover:bg-[#F8F8F5]"
            >
              取消
            </button>
            <button
              type="submit"
              className="studio-focus rounded-lg bg-[#141619] px-4 py-2 text-xs font-medium text-white hover:bg-[#262A31]"
            >
              {editingRecord ? '保存修改' : '确认添加'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
