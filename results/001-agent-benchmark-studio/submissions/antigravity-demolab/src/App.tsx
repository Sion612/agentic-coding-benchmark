import { useEffect, useMemo, useState } from 'react';
import { ComparePage } from './components/compare/ComparePage';
import { DataNoticeBar } from './components/layout/DataNoticeBar';
import { TopNav } from './components/layout/TopNav';
import { OverviewPage } from './components/overview/OverviewPage';
import { RecordFormModal } from './components/records/RecordFormModal';
import { RecordsPage } from './components/records/RecordsPage';
import { TaskDetailDrawer } from './components/records/TaskDetailDrawer';
import { ConfirmDialog } from './components/shared/ConfirmDialog';
import { computeOverviewMetrics, getUniqueAgents } from './lib/analytics';
import {
  DEFAULT_FILTER_CRITERIA,
  type FilterCriteria,
} from './lib/filters';
import {
  exportRecordsJson,
  loadRecords,
  resetToSeedRecords,
  saveRecords,
} from './lib/storage';
import type {
  AppView,
  BenchmarkRecord,
  BenchmarkRecordInput,
  TaskType,
} from './types/benchmark';

export function App() {
  const [records, setRecords] = useState<BenchmarkRecord[]>(() => loadRecords());
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [filterCriteria, setFilterCriteria] = useState<FilterCriteria>(
    DEFAULT_FILTER_CRITERIA,
  );

  const agents = useMemo(() => getUniqueAgents(records), [records]);
  const overviewMetrics = useMemo(
    () => computeOverviewMetrics(records),
    [records],
  );

  const [compareAgentA, setCompareAgentA] = useState<string>('Antigravity');
  const [compareAgentB, setCompareAgentB] = useState<string>('Claude Code');
  const [compareScope, setCompareScope] = useState<TaskType | 'all'>('all');

  const [selectedRecord, setSelectedRecord] = useState<BenchmarkRecord | null>(
    null,
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<BenchmarkRecord | null>(
    null,
  );
  const [recordPendingDelete, setRecordPendingDelete] =
    useState<BenchmarkRecord | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Persist records whenever they change
  useEffect(() => {
    saveRecords(records);
  }, [records]);

  // Keep selected compare agents valid if agents list changes
  useEffect(() => {
    if (agents.length === 0) return;
    if (!agents.includes(compareAgentA)) {
      setCompareAgentA(agents[0]);
    }
    if (!agents.includes(compareAgentB)) {
      setCompareAgentB(agents[1] ?? agents[0]);
    }
  }, [agents, compareAgentA, compareAgentB]);

  const handleCreateClick = () => {
    setEditingRecord(null);
    setFormOpen(true);
  };

  const handleEditClick = (record: BenchmarkRecord) => {
    setSelectedRecord(null);
    setEditingRecord(record);
    setFormOpen(true);
  };

  const handleSaveRecord = (
    input: BenchmarkRecordInput,
    existingId?: string,
  ) => {
    const now = new Date().toISOString();
    if (existingId) {
      setRecords((prev) =>
        prev.map((item) =>
          item.id === existingId ? { ...item, ...input, updatedAt: now } : item,
        ),
      );
    } else {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `rec-${crypto.randomUUID()}`
          : `rec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const created: BenchmarkRecord = {
        ...input,
        id,
        createdAt: now,
        updatedAt: now,
      };
      setRecords((prev) => [created, ...prev]);
    }
    setFormOpen(false);
    setEditingRecord(null);
  };

  const handleConfirmDelete = () => {
    if (!recordPendingDelete) return;
    const targetId = recordPendingDelete.id;
    setRecords((prev) => prev.filter((item) => item.id !== targetId));
    if (selectedRecord?.id === targetId) {
      setSelectedRecord(null);
    }
    setRecordPendingDelete(null);
  };

  const handleConfirmReset = () => {
    const fresh = resetToSeedRecords();
    setRecords(fresh);
    setSelectedRecord(null);
    setResetConfirmOpen(false);
  };

  const handleSelectMatrixCell = (agentName: string, taskType: TaskType) => {
    setFilterCriteria({
      ...DEFAULT_FILTER_CRITERIA,
      agent: agentName,
      taskType,
    });
    setActiveView('records');
  };

  const handleCompareAgentFromDrawer = (agentName: string) => {
    const other =
      agents.find((a) => a !== agentName) ?? agentName;
    setCompareAgentA(agentName);
    setCompareAgentB(other);
    setCompareScope('all');
    setSelectedRecord(null);
    setActiveView('compare');
  };

  const handleFilterSimulated = () => {
    setFilterCriteria({
      ...DEFAULT_FILTER_CRITERIA,
      source: 'simulated',
    });
    setActiveView('records');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-20 md:pb-12">
      <TopNav
        activeView={activeView}
        onChangeView={setActiveView}
        onCreateRecord={handleCreateClick}
        onExportJson={() => exportRecordsJson(records)}
        onRequestReset={() => setResetConfirmOpen(true)}
      />

      <DataNoticeBar
        simulatedCount={overviewMetrics.simulatedCount}
        realCount={overviewMetrics.realCount}
        onFilterSimulated={handleFilterSimulated}
        onExportJson={() => exportRecordsJson(records)}
        onRequestReset={() => setResetConfirmOpen(true)}
      />

      <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 sm:py-7">
        {activeView === 'overview' && (
          <OverviewPage
            records={records}
            onSelectCell={handleSelectMatrixCell}
            onSelectRecord={(rec) => setSelectedRecord(rec)}
            onGoToCompare={() => setActiveView('compare')}
          />
        )}

        {activeView === 'records' && (
          <RecordsPage
            records={records}
            agents={agents}
            criteria={filterCriteria}
            onChangeCriteria={setFilterCriteria}
            onResetCriteria={() => setFilterCriteria(DEFAULT_FILTER_CRITERIA)}
            onViewRecord={(rec) => setSelectedRecord(rec)}
            onEditRecord={handleEditClick}
            onDeleteRecord={(rec) => setRecordPendingDelete(rec)}
            onCreateRecord={handleCreateClick}
          />
        )}

        {activeView === 'compare' && (
          <ComparePage
            records={records}
            agents={agents}
            agentA={compareAgentA}
            agentB={compareAgentB}
            scope={compareScope}
            onChangeAgentA={setCompareAgentA}
            onChangeAgentB={setCompareAgentB}
            onSwap={() => {
              setCompareAgentA(compareAgentB);
              setCompareAgentB(compareAgentA);
            }}
            onChangeScope={setCompareScope}
            onSelectRecord={(rec) => setSelectedRecord(rec)}
          />
        )}
      </main>

      <TaskDetailDrawer
        record={selectedRecord}
        allRecords={records}
        onClose={() => setSelectedRecord(null)}
        onEdit={handleEditClick}
        onDelete={(rec) => setRecordPendingDelete(rec)}
        onCompareAgent={handleCompareAgentFromDrawer}
      />

      <RecordFormModal
        open={formOpen}
        editingRecord={editingRecord}
        existingAgents={agents}
        onClose={() => {
          setFormOpen(false);
          setEditingRecord(null);
        }}
        onSave={handleSaveRecord}
      />

      <ConfirmDialog
        open={recordPendingDelete !== null}
        title="确认删除评测记录"
        description={
          recordPendingDelete
            ? `确定要永久删除「${recordPendingDelete.title}」吗？删除后本地存储中的该条记录与对应统计将立即更新，此操作无法撤销。`
            : ''
        }
        confirmLabel="确认删除"
        tone="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setRecordPendingDelete(null)}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="恢复初始模拟数据"
        description="确定要重置当前本地数据吗？此操作将清空您新增或编辑过的记录，并重新载入 21 条初始模拟评测数据。"
        confirmLabel="确认重置"
        tone="neutral"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}

export default App;
