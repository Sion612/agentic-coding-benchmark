import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { SALONS, TIMEPIECES } from '../data/timepieces';

interface PrivateSalonSectionProps {
  preselectedWatch: string;
}

interface BookingDossier {
  reference: string;
  salonName: string;
  timepiece: string;
  date: string;
  clientName: string;
  contact: string;
}

export function PrivateSalonSection({ preselectedWatch }: PrivateSalonSectionProps) {
  const [selectedSalonId, setSelectedSalonId] = useState(SALONS[0].id);
  const [now, setNow] = useState(() => new Date());

  const [clientName, setClientName] = useState('');
  const [contact, setContact] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-12');
  const [selectedWatch, setSelectedWatch] = useState(
    preselectedWatch || `${TIMEPIECES[0].name} (${TIMEPIECES[0].caliber})`
  );
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmation, setConfirmation] = useState<BookingDossier | null>(null);

  useEffect(() => {
    if (preselectedWatch) {
      setSelectedWatch(preselectedWatch);
      setConfirmation(null);
    }
  }, [preselectedWatch]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const salon = SALONS.find((s) => s.id === selectedSalonId) ?? SALONS[0];

  const localSalonTime = new Intl.DateTimeFormat('zh-CN', {
    timeZone: salon.timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);

  const watchOptions = [
    ...TIMEPIECES.map((w) => `${w.name} (${w.caliber})`),
    ...(preselectedWatch &&
    !TIMEPIECES.some((w) => `${w.name} (${w.caliber})` === preselectedWatch)
      ? [preselectedWatch]
      : []),
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      setErrorMsg('请填写您的尊称。');
      return;
    }
    if (!contact.trim()) {
      setErrorMsg('请留下电子邮箱或联系电话，以便顾问确认时段。');
      return;
    }
    setErrorMsg('');
    const code = `RCM-${Math.floor(100000 + Math.random() * 900000)}`;
    setConfirmation({
      reference: code,
      salonName: salon.name,
      timepiece: selectedWatch,
      date: preferredDate,
      clientName: clientName.trim(),
      contact: contact.trim(),
    });
  };

  return (
    <section id="salon" className="midnight-section">
      <div className="container">
        <div className="section-header-row">
          <h2>预约日内瓦与全球私人沙龙</h2>
          <p className="body-copy section-subcopy">
            每场私人鉴赏均安排独立顾问一对一接待，为您备妥指定腕表实物、放大镜检测台及定制表带样册。
          </p>
        </div>

        <div className="salon-layout">
          <div>
            <div className="segmented-group" role="tablist" aria-label="选择沙龙地点">
              {SALONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedSalonId === item.id}
                  className="segmented-option"
                  onClick={() => setSelectedSalonId(item.id)}
                >
                  {item.city}
                </button>
              ))}
            </div>

            <div className="salon-details">
              <div className="salon-info-item">
                <h3>{salon.name}</h3>
                <p className="body-copy section-subcopy">{salon.note}</p>
              </div>

              <div className="salon-info-item">
                <span className="field-label">沙龙地址</span>
                <span className="body-copy">{salon.address}</span>
              </div>

              <div className="salon-info-item">
                <span className="field-label">营业时间与当地实时时间</span>
                <span className="body-copy tabular">
                  {salon.hours} · 当前当地时间 {localSalonTime}
                </span>
              </div>

              <div className="salon-info-item">
                <span className="field-label">礼宾专线</span>
                <span className="body-copy tabular">{salon.phone}</span>
              </div>
            </div>
          </div>

          <div>
            {confirmation ? (
              <div className="booking-dossier" role="status" aria-live="polite">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <CheckCircle2 size={24} color="#6BA4EB" aria-hidden="true" />
                  <h3>私人鉴赏预约回执已生成</h3>
                </div>
                <p className="body-copy section-subcopy">
                  感谢 {confirmation.clientName}，沙龙礼宾团队将在两个工作小时内联系您核准具体时段。
                </p>

                <div className="caliber-metrics">
                  <div className="caliber-metric-row">
                    <span className="text-sm section-subcopy">预约编号</span>
                    <span className="text-sm tabular">{confirmation.reference}</span>
                  </div>
                  <div className="caliber-metric-row">
                    <span className="text-sm section-subcopy">预约沙龙</span>
                    <span className="text-sm">{confirmation.salonName}</span>
                  </div>
                  <div className="caliber-metric-row">
                    <span className="text-sm section-subcopy">鉴赏表款</span>
                    <span className="text-sm">{confirmation.timepiece}</span>
                  </div>
                  <div className="caliber-metric-row">
                    <span className="text-sm section-subcopy">意向日期</span>
                    <span className="text-sm tabular">{confirmation.date}</span>
                  </div>
                  <div className="caliber-metric-row">
                    <span className="text-sm section-subcopy">联系方式</span>
                    <span className="text-sm">{confirmation.contact}</span>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    className="text-action"
                    style={{ color: 'var(--accent-on-dark)' }}
                    onClick={() => setConfirmation(null)}
                  >
                    修改或新增预约请求
                  </button>
                </div>
              </div>
            ) : (
              <form className="salon-form" onSubmit={handleSubmit} noValidate>
                <h3>填写鉴赏预约信息</h3>

                <div className="form-grid-two">
                  <div className="field-group">
                    <label htmlFor="salon-client-name" className="field-label">
                      贵宾称谓
                    </label>
                    <input
                      id="salon-client-name"
                      type="text"
                      className="field-input"
                      placeholder="例如：林先生 / 陈女士"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label htmlFor="salon-contact" className="field-label">
                      邮箱或联系电话
                    </label>
                    <input
                      id="salon-contact"
                      type="text"
                      className="field-input"
                      placeholder="name@example.com 或手机号"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-grid-two">
                  <div className="field-group">
                    <label htmlFor="salon-watch-select" className="field-label">
                      意向鉴赏表款
                    </label>
                    <select
                      id="salon-watch-select"
                      className="field-select"
                      value={selectedWatch}
                      onChange={(e) => setSelectedWatch(e.target.value)}
                    >
                      {watchOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field-group">
                    <label htmlFor="salon-date" className="field-label">
                      期望鉴赏日期
                    </label>
                    <input
                      id="salon-date"
                      type="date"
                      className="field-input tabular"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="salon-notes" className="field-label">
                    补充需求（可选，如腕围尺寸或定制铭文）
                  </label>
                  <textarea
                    id="salon-notes"
                    rows={3}
                    className="field-textarea"
                    placeholder="请告知您偏好的表带尺寸或需要重点体验的复杂功能。"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                {errorMsg && (
                  <p className="form-error" role="alert">
                    {errorMsg}
                  </p>
                )}

                <div>
                  <button type="submit" className="btn-primary btn-primary-on-dark">
                    提交私人鉴赏预约
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
