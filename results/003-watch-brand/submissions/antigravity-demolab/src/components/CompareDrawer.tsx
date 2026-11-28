import { useState } from 'react';
import { X } from 'lucide-react';
import { formatCny, type Timepiece } from '../data/timepieces';

interface CompareDrawerProps {
  selectedWatches: Timepiece[];
  onClear: () => void;
  onRemove: (id: string) => void;
}

export function CompareDrawer({ selectedWatches, onClear, onRemove }: CompareDrawerProps) {
  const [modalOpen, setModalOpen] = useState(false);

  if (selectedWatches.length === 0) return null;

  return (
    <>
      <div className="compare-tray" role="region" aria-label="腕表规格对比栏">
        <span className="text-sm tabular">
          已选对比 {selectedWatches.length} / 2 枚：
          {selectedWatches.map((w) => w.name).join('、')}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          {selectedWatches.length === 2 && (
            <button
              type="button"
              className="text-action"
              style={{ color: 'var(--accent-on-dark)' }}
              onClick={() => setModalOpen(true)}
            >
              打开并排对比
            </button>
          )}
          <button
            type="button"
            className="text-action"
            style={{ color: 'var(--text-on-dark-muted)' }}
            onClick={onClear}
          >
            清空
          </button>
        </div>
      </div>

      {modalOpen && selectedWatches.length === 2 && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="modal-panel">
            <button
              type="button"
              className="modal-close-btn"
              aria-label="关闭对比弹窗"
              onClick={() => setModalOpen(false)}
            >
              <X size={20} />
            </button>
            <h2 id="compare-modal-title">腕表技术参数并排对比</h2>

            <table className="compare-table">
              <thead>
                <tr>
                  <th>对比维度</th>
                  {selectedWatches.map((w) => (
                    <th key={w.id} style={{ color: 'var(--text-on-light)', fontWeight: 600 }}>
                      {w.name}{' '}
                      <button
                        type="button"
                        className="text-action"
                        style={{ marginLeft: '0.5rem' }}
                        onClick={() => {
                          onRemove(w.id);
                          setModalOpen(false);
                        }}
                      >
                        移除
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>所属系列</th>
                  {selectedWatches.map((w) => (
                    <td key={w.id}>{w.collection}</td>
                  ))}
                </tr>
                <tr>
                  <th>搭载机芯</th>
                  {selectedWatches.map((w) => (
                    <td key={w.id}>{w.caliber}</td>
                  ))}
                </tr>
                <tr>
                  <th>表壳直径</th>
                  {selectedWatches.map((w) => (
                    <td key={w.id} className="tabular">
                      {w.diameterMm} mm
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>表耳间距</th>
                  {selectedWatches.map((w) => (
                    <td key={w.id} className="tabular">
                      {w.lugToLugMm} mm
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>表壳厚度</th>
                  {selectedWatches.map((w) => (
                    <td key={w.id} className="tabular">
                      {w.thicknessMm} mm
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>表壳材质</th>
                  {selectedWatches.map((w) => (
                    <td key={w.id}>{w.caseMaterial}</td>
                  ))}
                </tr>
                <tr>
                  <th>动力储存</th>
                  {selectedWatches.map((w) => (
                    <td key={w.id} className="tabular">
                      {w.powerReserveHours} 小时
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>摆轮振频</th>
                  {selectedWatches.map((w) => (
                    <td key={w.id} className="tabular">
                      {w.frequencyVph.toLocaleString('zh-CN')} vph
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>防水性能</th>
                  {selectedWatches.map((w) => (
                    <td key={w.id} className="tabular">
                      {w.waterResistance}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>参考公价</th>
                  {selectedWatches.map((w) => (
                    <td key={w.id} className="tabular" style={{ fontWeight: 600 }}>
                      {formatCny(w.priceCny)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
