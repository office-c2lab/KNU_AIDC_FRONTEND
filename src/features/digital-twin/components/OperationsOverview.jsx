import { useId, useMemo, useState } from 'react';
import { useDigitalTwinStore } from '../../../stores/digitalTwinStore.js';
import { loadLevel, usageLevel } from '../assetSummaryMetrics.js';
import { createAxis, createOperationsOverview, OVERVIEW_HOURS } from '../operationsOverview.js';
import { panelSurface } from './uiStyles.js';
import './OperationsOverview.css';

const GAUGE_SEGMENTS = 11;
const GAUGE_GAP = 0.18; // Share of each segment left empty.
const clock = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const timeAt = ratio =>
  clock.format(new Date(Date.now() - (1 - ratio) * OVERVIEW_HOURS * 60 * 60_000));

// One series over the last hours. Point at it to read the value at that time.
function Trend({ label, values, unit, digits = 1, bars = false, axis }) {
  const gradientId = useId().replace(/:/g, '');
  const [hovered, setHovered] = useState(null);
  const last = values.length - 1;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const low = axis ? axis[0] : bars ? 0 : min - (max - min) * 0.5;
  const high = axis ? axis.at(-1) : max + (max - min) * 0.1;
  const heightOf = value => ((value - low) / (high - low || 1)) * 100;
  const xOf = index => (bars ? ((index + 0.5) / values.length) * 100 : (index / last) * 100);
  const line = values.map((value, index) => `${xOf(index)},${100 - heightOf(value)}`).join(' ');
  const marked = hovered ?? (axis ? last : null);
  const read = index => `${values[index].toFixed(digits)}${unit}`;

  return (
    <div className="operations-trend" data-axis={Boolean(axis)}>
      {axis && (
        <div className="operations-trend-scale" aria-hidden="true">
          {axis.map(tick => (
            <span key={tick} style={{ bottom: `${heightOf(tick)}%` }}>
              {tick}
            </span>
          ))}
        </div>
      )}
      <div
        className="operations-trend-plot"
        role="img"
        aria-label={`${label} 최근 ${OVERVIEW_HOURS}시간 추이, 최저 ${min.toFixed(digits)}${unit}, 최고 ${max.toFixed(digits)}${unit}, 현재 ${read(last)}`}
        onPointerMove={event => {
          const box = event.currentTarget.getBoundingClientRect();
          const ratio = Math.min(0.9999, Math.max(0, (event.clientX - box.left) / box.width));
          setHovered(bars ? Math.floor(ratio * values.length) : Math.round(ratio * last));
        }}
        onPointerLeave={() => setHovered(null)}
      >
        {axis?.map(tick => (
          <i
            key={tick}
            className="operations-trend-grid"
            style={{ bottom: `${heightOf(tick)}%` }}
          />
        ))}
        {bars ? (
          <div className="operations-trend-bars">
            {values.map((value, index) => (
              <i
                key={index}
                data-active={hovered === index}
                style={{ height: `${heightOf(value)}%` }}
              />
            ))}
          </div>
        ) : (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4fd8ee" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#4fd8ee" stopOpacity="0.04" />
              </linearGradient>
            </defs>
            <polygon points={`0,100 ${line} 100,100`} fill={`url(#${gradientId})`} />
            <polyline points={line} />
          </svg>
        )}
        {!bars && marked !== null && (
          <b
            className="operations-trend-dot"
            style={{ left: `${xOf(marked)}%`, bottom: `${heightOf(values[marked])}%` }}
          />
        )}
        {hovered !== null && (
          <span
            className="operations-trend-tip"
            style={{ left: `${Math.min(78, Math.max(22, xOf(hovered)))}%` }}
          >
            {timeAt(hovered / last)} <strong>{read(hovered)}</strong>
          </span>
        )}
      </div>
      <div className="operations-trend-times" aria-hidden="true">
        {(axis ? [0, 1 / 3, 2 / 3, 1] : [0, 0.5, 1]).map(ratio => (
          <span key={ratio}>{timeAt(ratio)}</span>
        ))}
      </div>
    </div>
  );
}

// Arc on the half circle, from 0 (left end) to 1 (right end).
function gaugeArc(from, to) {
  const point = ratio => {
    const angle = Math.PI * (1 - ratio);
    return `${(50 + 42 * Math.cos(angle)).toFixed(2)} ${(50 - 42 * Math.sin(angle)).toFixed(2)}`;
  };
  return `M ${point(from)} A 42 42 0 0 1 ${point(to)}`;
}

function Gauge({ percent }) {
  const filled = (Math.min(100, Math.max(0, percent)) / 100) * GAUGE_SEGMENTS;
  return (
    <svg viewBox="0 0 100 56" aria-hidden="true">
      {Array.from({ length: GAUGE_SEGMENTS }, (_, index) => {
        const start = (index + GAUGE_GAP / 2) / GAUGE_SEGMENTS;
        const width = (1 - GAUGE_GAP) / GAUGE_SEGMENTS;
        const share = Math.min(1, Math.max(0, filled - index));
        return (
          <g key={index}>
            <path d={gaugeArc(start, start + width)} />
            {share > 0 && <path data-on="true" d={gaugeArc(start, start + width * share)} />}
          </g>
        );
      })}
    </svg>
  );
}

function ResourceGauges({ readings }) {
  return (
    <dl className="operations-resources">
      {readings.map(([label, value, level = usageLevel]) => {
        const rounded = Number.isFinite(value) ? Math.round(value) : null;
        return (
          <div key={label} data-level={rounded === null ? undefined : level(rounded)}>
            <dt>{label}</dt>
            <dd>
              <Gauge percent={rounded ?? 0} />
              <strong>
                {rounded ?? '—'}
                {rounded !== null && <small>%</small>}
              </strong>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function Card({ title, value, unit, annotation, children }) {
  return (
    <section className={`${panelSurface} operations-card`} aria-label={title}>
      {value == null ? (
        <h2>{title}</h2>
      ) : (
        <header className="operations-card-heading">
          <h2>{title}</h2>
          {annotation}
          <p className="operations-value">
            {value}
            <small>{unit}</small>
          </p>
        </header>
      )}
      {children}
    </section>
  );
}

// Facility-wide readings beside the 3D view, from the same virtual data as the device cards.
export default function OperationsOverview() {
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const incidents = useDigitalTwinStore(state => state.incidents);
  const time = useDigitalTwinStore(state => state.simulationTime);
  const data = useMemo(
    () => createOperationsOverview(assets, incidents, time),
    [assets, incidents, time]
  );
  const change = data.powerChangePercent;

  return (
    <aside id="operations-overview" className="operations-overview" aria-label="시설 운영 현황">
      <Card title="전산층 온도" value={data.temperature.toFixed(1)} unit="°C">
        <Trend label="전산층 온도" values={data.temperatureHistory} unit="°C" />
      </Card>

      <Card title="습도" value={Math.round(data.humidity)} unit="%">
        <Trend label="습도" values={data.humidityHistory} unit="%" digits={0} bars />
      </Card>

      <Card title="시스템 자원">
        <ResourceGauges
          readings={[
            ['CPU 사용률', data.cpu],
            ['메모리 사용률', data.memory],
            ['디스크 사용률', data.disk],
          ]}
        />
        <ResourceGauges
          readings={[
            ['GPU 사용률', data.gpu, loadLevel],
            ['VRAM 사용률', data.vram],
          ]}
        />
      </Card>

      <Card
        title="전력 현황"
        value={data.powerKw.toFixed(1)}
        unit="kW"
        annotation={
          <span className="operations-change">
            <b>
              {change < 0 ? '▼' : '▲'} {Math.abs(change).toFixed(1)}%
            </b>{' '}
           
          </span>
        }
      >
        <Trend
          label="전체 소비 전력"
          values={data.powerHistory}
          unit="kW"
          axis={createAxis(data.powerHistory)}
        />
        <p className="operations-pue">
          전력 효율 (PUE)
          <strong>{data.pue?.toFixed(2) ?? '-'}</strong>
        </p>
      </Card>
    </aside>
  );
}
