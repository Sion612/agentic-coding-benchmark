import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ComparePage } from './components/compare/ComparePage';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { AppShell } from './components/layout/AppShell';
import { OverviewPage } from './components/overview/OverviewPage';
import { RecordDetailDrawer } from './components/records/RecordDetailDrawer';
import { RecordFormModal } from './components/records/RecordFormModal';
import { RecordsPage } from './components/records/RecordsPage';
import { getUniqueAgents } from './lib/analytics';
import {
  exportRecordsAsJson,
  loadComparePair,
  loadRecords,
  resetRecordsToSeed,
  saveComparePair,
  saveRecords,
} from './lib/storage';
import type {
  BenchmarkRecord,
  NavTab,
  RecordFilters,
  SortConfig,
  TaskType,
} from './types/benchmark';

const DEFAULT_FILTERS: RecordFilters = {
  search: '',
  agent: 'all',
  taskType: 'all',
  status: 'all',
  source: 'all',
};

const DEFAULT_SORT: SortConfig = {
  field: 'date',
  direction: 'desc',
};

export function App() {
  const [records, setRecords] = useState<BenchmarkRecord[]>(() => loadRecords());
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [filters, setFilters] = useState<RecordFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortConfig>(DEFAULT_SORT);

  const availableAgents = getUniqueAgents(records);
  const [comparePair, setComparePair] = useState<[string, string]>(() =>
    loadComparePair(availableAgents),
  );

  const [detailRecordId, setDetailRecordId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<BenchmarkRecord | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] = useState<BenchmarkRecord | null>(
    null,
  );
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveRecords(records);
  }, [records]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => setToastMessage(msg);

  const simulatedCount = records.filter((r) => r.isSimulated).length;
  const customCount = records.length - simulatedCount;

  const detailRecord =
    detailRecordId !== null
      ? records.find((r) => r.id === detailRecordId) ?? null
      : null;

  const handleOpenCreate = () => {
    setEditingRecord(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (record: BenchmarkRecord) => {
    setDetailRecordId(null);
    setEditingRecord(record);
    setFormOpen(true);
  };

  const handleSaveRecord = (
    payload: Omit<BenchmarkRecord, 'id' | 'isSimulated' | 'isModified'>,
    editingId?: string,
  ) => {
    if (editingId) {
      setRecords((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                ...payload,
                isModified: item.isSimulated ? true : item.isModified,
              }
            : item,
        ),
      );
      showToast('评测记录已更新并保存到本地');
    } else {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `custom-${crypto.randomUUID().slice(0, 8)}`
          : `custom-${Date.now()}`;
      const created: BenchmarkRecord = {
        id,
        ...payload,
        isSimulated: false,
      };
      setRecords((prev) => [created, ...prev]);
      showToast('已新增自定义评测记录');
    }

    setFormOpen(false);
    setEditingRecord(null);
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    const targetId = pendingDelete.id;
    setRecords((prev) => prev.filter((r) => r.id !== targetId));
    if (detailRecordId === targetId) {
      setDetailRecordId(null);
    }
    setPendingDelete(null);
    showToast('评测记录已删除');
  };

  const handleConfirmReset = () => {
    const restored = resetRecordsToSeed();
    setRecords(restored);
    setFilters(DEFAULT_FILTERS);
    setDetailRecordId(null);
    setResetConfirmOpen(false);
    const restoredAgents = getUniqueAgents(restored);
    const nextPair: [string, string] = [
      restoredAgents[0] ?? 'Codex',
      restoredAgents[1] ?? 'Antigravity',
    ];
    setComparePair(nextPair);
    saveComparePair(nextPair);
    showToast(`已重置为 ${restored.length} 条初始模拟数据`);
  };

  const handleFilterFromOverview = (agent: string, taskType?: TaskType) => {
    setFilters({
      ...DEFAULT_FILTERS,
      agent,
      taskType: taskType ?? 'all',
    });
    setActiveTab('records');
  };

  const handleCompareWith = (agent: string) => {
    const partner =
      availableAgents.find((a) => a !== agent) ?? comparePair[1] ?? agent;
    const nextPair: [string, string] = [agent, partner];
    setComparePair(nextPair);
    saveComparePair(nextPair);
    setActiveTab('compare');
  };

  const handleChangeComparePair = (nextA: string, nextB: string) => {
    const pair: [string, string] = [nextA, nextB];
    setComparePair(pair);
    saveComparePair(pair);
  };

  return (
    <AppShell
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      totalCount={records.length}
      simulatedCount={simulatedCount}
      customCount={customCount}
      onCreateNew={handleOpenCreate}
      onRequestReset={() => setResetConfirmOpen(true)}
      onExportJson={() => {
        exportRecordsAsJson(records);
        showToast('已导出 JSON 评测数据集');
      }}
    >
      {activeTab === 'overview' ? (
        <OverviewPage
          records={records}
          onCreateNew={handleOpenCreate}
          onViewAllRecords={() => setActiveTab('records')}
          onFilterRecords={handleFilterFromOverview}
          onCompareWith={handleCompareWith}
          onSelectRecord={(rec) => setDetailRecordId(rec.id)}
        />
      ) : null}

      {activeTab === 'records' ? (
        <RecordsPage
          records={records}
          filters={filters}
          sort={sort}
          onChangeFilters={setFilters}
          onChangeSort={setSort}
          onResetFilters={() => setFilters(DEFAULT_FILTERS)}
          onCreateNew={handleOpenCreate}
          onViewDetail={(rec) => setDetailRecordId(rec.id)}
          onEdit={handleOpenEdit}
          onDelete={(rec) => setPendingDelete(rec)}
        />
      ) : null}

      {activeTab === 'compare' ? (
        <ComparePage
          records={records}
          agentA={comparePair[0]}
          agentB={comparePair[1]}
          onChangePair={handleChangeComparePair}
          onSelectRecord={(rec) => setDetailRecordId(rec.id)}
          onCreateNew={handleOpenCreate}
        />
      ) : null}

      <RecordDetailDrawer
        record={detailRecord}
        onClose={() => setDetailRecordId(null)}
        onEdit={handleOpenEdit}
        onDelete={(rec) => setPendingDelete(rec)}
      />

      <RecordFormModal
        open={formOpen}
        editingRecord={editingRecord}
        existingAgents={availableAgents}
        onClose={() => {
          setFormOpen(false);
          setEditingRecord(null);
        }}
        onSave={handleSaveRecord}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="确认删除该评测记录？"
        description={
          pendingDelete
            ? `即将删除「${pendingDelete.title}」（${pendingDelete.agent} · ${pendingDelete.taskType}），删除后总览指标和对比图表将立即重新计算。`
            : ''
        }
        confirmLabel="确认删除"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="恢复初始模拟数据集？"
        description="此操作将清除您当前在本地新增或修改的所有评测记录，并恢复为系统自带的 21 条模拟样本。"
        confirmLabel="恢复模拟数据"
        destructive={false}
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmOpen(false)}
      />

      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-20 z-50 flex items-center gap-2 rounded-lg border border-[#C2E5D1] bg-[#141619] px-3.5 py-2.5 text-xs font-medium text-white shadow-lg lg:bottom-5"
        >
          <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
          {toastMessage}
        </div>
      ) : null}
    </AppShell>
  );
}

export default App;
