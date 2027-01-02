import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDigitalTwinStore } from '../../../stores/digitalTwinStore.js';
import { createGpuTrend } from '../gpuMonitoring.js';
import { HISTORY_RETENTION_SECONDS, OPERATING_SAMPLE_SECONDS } from '../operatingHistory.js';
import { openRackTerminalById } from '../openRackTerminalById.js';
import { panelTab } from './uiStyles.js';
import './GpuDetailDialog.css';

const noSamples = [];
const amount = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 });
const clock = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function GpuTrend({ label, unit, field, points, time, startTime, color, domain }) {
  const gradientId = useId();
  const first = time - HISTORY_RETENTION_SECONDS;
  const timeLabel = seconds => clock.format(startTime + seconds * 1000);
  const current = Math.round(points.at(-1)[field]);

  return (
    <figure className="gpu-detail-tile gpu-detail-chart" style={{ '--chart-color': color }}>
      <figcaption>
        <span>{label}</span>
        <strong>
          {current}
          {unit}
        </strong>
      </figcaption>
      <div
        className="gpu-detail-chart-plot"
        role="img"
        aria-label={`최근 1시간 ${label}, 현재 ${current}${unit}`}
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart data={points} margin={{ top: 8, right: 7, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.2} />
                <stop offset="100%" stopColor={color} stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#33506b" strokeDasharray="3 4" />
            <XAxis
              type="number"
              dataKey="simulationTime"
              domain={[first, time]}
              ticks={[first, (first + time) / 2, time]}
              tickFormatter={timeLabel}
              tick={{ fill: '#a2b9d1', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              minTickGap={4}
            />
            <YAxis
              domain={domain}
              tickCount={3}
              width={36}
              tickFormatter={value => `${value}${unit}`}
              tick={{ fill: '#a2b9d1', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              labelFormatter={timeLabel}
              formatter={value => [`${Math.round(value)}${unit}`, label]}
              contentStyle={{ background: '#102136', border: '1px solid #395774', fontSize: 12 }}
              itemStyle={{ color: '#edf7ff' }}
            />
            <Area
              dataKey={field}
              type="linear"
              stroke={color}
              strokeWidth={1.8}
              fill={`url(#${gradientId})`}
              isAnimationActive={false}
            />
            <ReferenceDot x={time} y={points.at(-1)[field]} r={3} fill={color} stroke="none" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

export default function GpuDetailDialog({ asset, data, tone, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const time = useDigitalTwinStore(state => state.simulationTime);
  const [startTime] = useState(() => Date.now() - time * 1000);
  const samples = useDigitalTwinStore(state => state.gpuHistory[asset.id] ?? noSamples);
  const values = data.operatingData.values;
  const {
    totalGpus,
    allocatedGpus,
    vramUsedGiB,
    vramTotalGiB,
    modelName,
    serviceState,
    requestsPerMinute,
  } = values;
  const vramPercent = Math.round((vramUsedGiB / vramTotalGiB) * 100);
  const points = createGpuTrend(asset, samples, time, values);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const close = () => {
    dialogRef.current.close();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="gpu-detail-dialog"
      aria-labelledby={titleId}
      style={{ '--popup-tone': tone }}
      onClick={event => event.stopPropagation()}
      onKeyDown={event => event.stopPropagation()}
      onCancel={event => {
        event.preventDefault();
        close();
      }}
    >
      <header className="gpu-detail-header">
        <div>
          <h2 id={titleId}>{asset.name}</h2>
          <p>
            {asset.id} · {asset.location}
          </p>
        </div>
        <span className="selected-asset-status">
          <i aria-hidden="true" />
          {data.status}
        </span>
        <button
          type="button"
          className={`${panelTab} gpu-detail-close`}
          aria-label="상세보기 닫기"
          onClick={close}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      <section>
        <h3>GPU 자원 현황</h3>
        <div className="gpu-detail-tile gpu-detail-grid gpu-detail-resources">
          <div>
            <h4>GPU 자원 할당</h4>
            <p className="gpu-detail-value">
              {allocatedGpus} <small>/ {totalGpus}개</small>
            </p>
            <div
              className="gpu-detail-slots"
              style={{ '--slot-count': totalGpus }}
              role="img"
              aria-label={`GPU ${totalGpus}개 중 ${allocatedGpus}개 할당`}
            >
              {Array.from({ length: totalGpus }, (_, index) => (
                <span key={index} data-allocated={index < allocatedGpus} />
              ))}
            </div>
            <p className="gpu-detail-resource-note">
              {allocatedGpus === totalGpus
                ? '전체 GPU 할당됨'
                : `미할당 GPU ${totalGpus - allocatedGpus}개`}
            </p>
          </div>

          <div>
            <h4>VRAM 사용률</h4>
            <p className="gpu-detail-value">{vramPercent}%</p>
            <meter min={0} max={vramTotalGiB} value={vramUsedGiB} aria-label="VRAM 사용량 (GiB)" />
            <p className="gpu-detail-resource-note">
              {amount.format(vramUsedGiB)} / {amount.format(vramTotalGiB)} GiB · GPU당{' '}
              {amount.format(vramTotalGiB / totalGpus)} GiB
            </p>
          </div>
        </div>
      </section>

      <section>
        <div className="gpu-detail-split gpu-detail-section-title">
          <h3>GPU 운영 모니터링</h3>
          <small>최근 1시간</small>
        </div>
        <div className="gpu-detail-grid">
          <GpuTrend
            label="GPU 사용률"
            unit="%"
            field="gpuPercent"
            points={points}
            time={time}
            startTime={startTime}
            color="#56d8b9"
            domain={[0, 100]}
          />
          <GpuTrend
            label="GPU 온도"
            unit="°C"
            field="gpuChipTempC"
            points={points}
            time={time}
            startTime={startTime}
            color="#62d6f5"
            domain={[value => Math.min(60, value), value => Math.max(100, value)]}
          />
        </div>
      </section>

      <section>
        <h3>AI 서비스</h3>
        <dl className="gpu-detail-tile gpu-detail-service">
          <div>
            <dt>가상 AI 모델명</dt>
            <dd>{modelName}</dd>
          </div>
          <div>
            <dt>추론 서비스 상태</dt>
            <dd data-service-state={serviceState}>{serviceState}</dd>
          </div>
          <div>
            <dt>분당 처리 요청량</dt>
            <dd className="gpu-detail-value">
              {amount.format(requestsPerMinute)} <small>건/분</small>
            </dd>
          </div>
        </dl>
      </section>

      <footer className="gpu-detail-footer">
        <small>가상 운영 데이터 · {OPERATING_SAMPLE_SECONDS}초마다 갱신</small>
        <button
          type="button"
          className={`${panelTab} gpu-detail-terminal`}
          onClick={() => openRackTerminalById(asset.id)}
        >
          터미널 열기
        </button>
      </footer>
    </dialog>
  );
}
