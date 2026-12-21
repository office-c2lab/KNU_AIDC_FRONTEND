import { ChevronRight } from 'lucide-react';
import {
  controlPanelClass,
  dashboardFloors,
  formatDashboardTime,
  formatReading,
  panelNames,
  percentOf,
  statusTone,
  sumReadings,
  worstStatus,
} from './controlDashboardData.js';
import SecurityMap from './SecurityMap.jsx';

const tones = {
  normal: { text: 'text-[#73e1c0]', symbol: '●', line: '#73e1c0' },
  warning: { text: 'text-[#eac476]', symbol: '▲', line: '#eac476' },
  fault: { text: 'text-[#ff8188]', symbol: '■', line: '#ff8188' },
};
const detailLink =
  'grid size-8 shrink-0 place-items-center rounded-sm text-[#a8c9e6] hover:text-white focus-visible:outline-2 focus-visible:outline-[#87bce9]';
const rackTypes = new Set(['SERVER RACK', 'GPU SERVER RACK', 'STORAGE RACK']);

function Status({ status }) {
  const { text, symbol } = tones[statusTone(status)];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs whitespace-nowrap ${text}`}>
      <span aria-hidden="true">{symbol}</span>
      {status}
    </span>
  );
}

function Board({ id, status, metric, unit, description, onDetails, children, footer }) {
  const tone = statusTone(status);
  return (
    <section
      aria-labelledby={`control-${id}-heading`}
      className={`${controlPanelClass} flex min-h-[clamp(300px,calc((var(--app-viewport-height)_-_206px)/2),400px)] flex-col gap-3 p-[17px] max-[1099px]:min-h-[300px] ${tone === 'fault' ? 'border-[#805764]' : tone === 'warning' ? 'border-[#746348]' : ''}`}
    >
      <header className="flex items-center gap-2.5">
        <h2 id={`control-${id}-heading`} className="text-[17px] font-semibold text-[#edf5ff]">
          {panelNames[id]}
        </h2>
        <Status status={status} />
        <button
          type="button"
          className={`${detailLink} ml-auto`}
          aria-label={`${panelNames[id]} 상세 보기`}
          onClick={() => onDetails(id)}
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </header>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[#b7cce0]">
        <strong
          className={`text-[30px] leading-none font-bold tabular-nums ${tone === 'normal' ? 'text-[#edf6ff]' : tones[tone].text}`}
        >
          {metric}
          {unit && <small className="ml-0.5 text-sm font-semibold">{unit}</small>}
        </strong>
        {description && <span className="text-xs">{description}</span>}
      </p>
      {children}
      <footer className="mt-auto border-t border-[#2c4762] pt-2.5 text-xs text-[#a8bfd6]">
        {footer}
      </footer>
    </section>
  );
}

function Meter({ value, color = '#9dd1ff' }) {
  return (
    <span
      className="block h-1.5 min-w-0 overflow-hidden rounded-full bg-[#243c58]"
      aria-hidden="true"
    >
      <span
        className="block h-full rounded-full"
        style={{ width: `${Math.min(100, Math.max(0, value ?? 0))}%`, background: color }}
      />
    </span>
  );
}

function UsageCell({ value }) {
  if (value == null) return <span className="block text-center text-[#8da8c4]">—</span>;
  const rounded = Math.round(value);
  const background =
    rounded >= 90
      ? '#e6967c'
      : rounded >= 70
        ? '#845881'
        : rounded >= 52
          ? '#534567'
          : rounded >= 32
            ? '#363753'
            : '#20324e';
  return (
    <span
      className="block rounded-sm py-1.5 text-center font-mono text-xs font-semibold"
      style={{ background, color: rounded >= 90 ? '#24132b' : '#eaf3ff' }}
    >
      {formatReading(value)}
    </span>
  );
}

function ServerBoard({ data, onDetails }) {
  const { serverRows, groups } = data;
  const highest = serverRows.reduce(
    (best, row) => (!best || row.usage > best.usage ? row : best),
    null
  );
  return (
    <Board
      id="server"
      status={worstStatus(groups.server)}
      metric={formatReading(highest?.usage)}
      unit="%"
      description={highest ? `표시 장비 최고 사용률 · ${highest.id}` : '서버 자원 사용률'}
      onDetails={onDetails}
      footer={
        <span>
          자원 관측 <b>{serverRows.length}대</b>
        </span>
      }
    >
      <div className="overflow-x-auto">
        <table
          className="w-full border-separate border-spacing-x-1 border-spacing-y-1 text-left text-xs"
          aria-label="서버 자원 사용률"
        >
          <thead className="text-[#99b1cc]">
            <tr>
              {['설비', 'CPU/GPU', '메모리'].map(title => (
                <th key={title} scope="col" className="font-medium whitespace-nowrap">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {serverRows.map(row => (
              <tr key={row.id}>
                <th scope="row" className="min-w-[62px] py-1.5 pr-1 font-normal">
                  <button
                    type="button"
                    onClick={() => onDetails('server', row.id)}
                    className="text-left font-mono text-xs font-semibold text-[#e4f1ff] hover:text-[#9dd1ff]"
                  >
                    {row.id}
                  </button>
                  <small className="block text-[10px] text-[#a2b9d1]">
                    {row.floor ?? row.location} · {row.usageLabel}
                  </small>
                </th>
                <td>
                  <UsageCell value={row.usage} />
                </td>
                <td>
                  <UsageCell value={row.memory} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Board>
  );
}

function ServiceBoard({ data, onDetails }) {
  const normalCount = data.services.filter(row => row.asset.status === '정상').length;
  return (
    <Board
      id="service"
      status={worstStatus(data.groups.service)}
      metric={`${normalCount}/${data.services.length} 정상`}
      onDetails={onDetails}
      footer={
        <span>
          관측 구간 <b>30분</b>
        </span>
      }
    >
      <div className="grid flex-1 content-evenly gap-2">
        <div className="grid grid-cols-[70px_1fr_64px] gap-2 text-[10px] text-[#99b1cc]">
          <span>서비스</span>
          <span className="flex justify-between">
            <time>{formatDashboardTime(data.now - 29 * 60_000)}</time>
            <time>{formatDashboardTime(data.now)}</time>
          </span>
          <span className="text-right">현재</span>
        </div>
        {data.services.map(row => (
          <div
            key={row.name}
            className="grid grid-cols-[70px_minmax(0,1fr)_64px] items-center gap-2"
          >
            <button
              type="button"
              onClick={() => onDetails('service', row.asset.id)}
              className="min-w-0 text-left text-xs font-semibold text-[#e4f1ff] hover:text-[#9dd1ff]"
            >
              {row.name}
              <small className="block truncate font-mono text-[10px] font-normal text-[#a2b9d1]">
                {row.asset.id}
              </small>
            </button>
            <div
              className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-[2px]"
              role="img"
              aria-label={`${row.name} 최근 30분 가상 가동 상태`}
            >
              {row.history.map((tone, minute) => (
                <span
                  key={minute}
                  className="h-6 rounded-[2px]"
                  style={{
                    backgroundColor: tones[tone].line,
                    opacity: tone === 'normal' ? 0.64 : 1,
                  }}
                />
              ))}
            </div>
            <div className="text-right font-mono text-[11px] text-[#e7f1fc]">
              {row.metric}
              <div>
                <Status status={row.asset.status} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </Board>
  );
}

function SecurityBoard({ data, onDetails }) {
  const alerts = data.alarms.filter(alert => alert.panel === 'security');
  return (
    <Board
      id="security"
      status={worstStatus(data.groups.security)}
      metric={alerts.length}
      unit="건"
      description="활성 보안 경보"
      onDetails={onDetails}
      footer={
        <span>
          정상 감시 설비{' '}
          <b>{data.groups.security.filter(asset => asset.status === '정상').length}대</b>
        </span>
      }
    >
      <SecurityMap onSelectTarget={() => onDetails('security', 'FW-01')} />
      {alerts.length > 0 && (
        <ul className="divide-y divide-[#2c4762]">
          {alerts.map(alert => (
            <li key={alert.asset.id}>
              <button
                type="button"
                onClick={() => onDetails('security', alert.asset.id)}
                className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-xs text-[#dce9f8] hover:text-white"
              >
                <span>
                  <b>{alert.asset.id}</b> · {alert.message}
                </span>
                <Status status={alert.asset.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Board>
  );
}

function PowerBoard({ data, onDetails }) {
  const ups = data.groups.power.filter(asset => asset.type === 'UPS');
  const supplying = ups.filter(
    asset => asset.values.operatingState !== '정지' && asset.status !== '장애'
  );
  return (
    <Board
      id="power"
      status={worstStatus(data.groups.power)}
      metric={formatReading(data.power.totalKw, 1)}
      unit="kW"
      description={
        <>
          전체 설비 소비 전력
          <span className="ml-2 inline-block">
            추정 PUE <b>{formatReading(data.power.pueEstimate, 2)}</b>
          </span>
        </>
      }
      onDetails={onDetails}
      footer={
        <span>
          IT 소비 전력 <b>{formatReading(data.power.itKw, 1)} kW</b>
        </span>
      }
    >
      <div className="grid grid-cols-2 content-start gap-2">
        {ups.map((asset, index) => (
          <div
            key={asset.id}
            className={`grid gap-1.5 rounded-md border px-2.5 py-2 text-xs ${supplying.includes(asset) ? 'border-[#356b70] bg-[#112d3a]' : 'border-[#965969] bg-[#352032]'}`}
          >
            <button
              type="button"
              className="flex items-center justify-between gap-1 text-left font-mono font-semibold whitespace-nowrap text-[#e4f1ff] hover:text-[#9dd1ff]"
              onClick={() => onDetails('power', asset.id)}
            >
              {asset.id}
              <span aria-hidden="true" className="text-[#9ac5df]">
                {index === 0 ? 'A' : 'B'}
              </span>
            </button>
            <Status status={asset.status} />
            <span className="flex justify-between gap-1">
              자체 소비 <b>{formatReading(asset.power, 1)} kW</b>
            </span>
            <span className="flex justify-between gap-1">
              부하 <b>{formatReading(asset.values.upsLoadPercent)}%</b>
            </span>
            <Meter
              value={asset.values.upsLoadPercent}
              color={supplying.includes(asset) ? '#eac476' : '#ff8188'}
            />
            <span className="flex justify-between gap-1">
              배터리 <b>{formatReading(asset.values.batteryPercent)}%</b>
            </span>
          </div>
        ))}
      </div>
    </Board>
  );
}

const temperatureColor = temp =>
  temp >= 32 ? '#f47664' : temp >= 28 ? '#e8cb5b' : temp >= 25 ? '#66bc76' : '#359fae';
function CoolingBoard({ data, onDetails }) {
  const floorRacks = dashboardFloors
    .map(floor => ({
      floor,
      racks: data.readings.filter(asset => asset.floor === floor && rackTypes.has(asset.type)),
    }))
    .filter(({ racks }) => racks.length);

  const hottest = floorRacks.flatMap(row => row.racks).sort((a, b) => b.temp - a.temp)[0];
  const pumps = data.groups.cooling.filter(asset => asset.type === 'COOLING PUMP');
  return (
    <Board
      id="cooling"
      status={worstStatus(data.groups.cooling)}
      metric={formatReading(hottest?.temp, 1)}
      unit="°C"
      description={hottest ? `최고 랙 온도 · ${hottest.id}` : '랙 온도'}
      onDetails={onDetails}
      footer={
        <span>
          냉각 펌프 유량{' '}
          <b>
            {formatReading(sumReadings(pumps.map(asset => asset.values.flowLitersPerMinute)))} L/min
          </b>
        </span>
      }
    >
      <div className="grid flex-1 content-evenly gap-2.5 px-1">
        {floorRacks.map(({ floor, racks }) => {
          const peak = racks.reduce((max, asset) => Math.max(max, asset.temp), 0);
          return (
            <div
              key={floor}
              className="grid grid-cols-[23px_minmax(0,1fr)_47px] items-center gap-2"
            >
              <b className="font-mono text-xs text-[#c3d7ed]">{floor}</b>
              <div
                className="grid h-11 -skew-x-12 gap-1 rounded-sm border border-[#38687c] bg-[#153b4d] p-1.5"
                style={{ gridTemplateColumns: `repeat(${racks.length}, minmax(0, 1fr))` }}
                role="img"
                aria-label={`${floor} 랙 온도, 최고 ${formatReading(peak, 1)}도`}
              >
                {racks.map(asset => (
                  <span
                    key={asset.id}
                    className="rounded-sm border border-[#acc8e02e]"
                    style={{ background: temperatureColor(asset.temp) }}
                    title={`${asset.id} ${formatReading(asset.temp, 1)}°C`}
                  />
                ))}
              </div>
              <span className="text-right font-mono text-xs whitespace-nowrap text-[#d8ecfb]">
                {formatReading(peak, 1)}°C
              </span>
            </div>
          );
        })}
      </div>
    </Board>
  );
}

function NetworkBoard({ data, onDetails }) {
  const { network } = data.groups;
  const totalIn = sumReadings(network.map(asset => asset.values.receiveMbps));
  const totalOut = sumReadings(network.map(asset => asset.values.transmitMbps));
  const core = ['WAN-01', 'FW-01', 'CORE-01', 'SEC-SW-01']
    .map(id => data.byId.get(id))
    .filter(Boolean);
  return (
    <Board
      id="network"
      status={worstStatus(network)}
      metric={formatReading(totalIn / 1000, 2)}
      unit="Gbps"
      description="장비 수신 트래픽 합계"
      onDetails={onDetails}
      footer={
        <span>
          송신 트래픽 <b>{formatReading(totalOut / 1000, 2)} Gbps</b>
        </span>
      }
    >
      <div className="grid flex-1 content-center gap-3">
        <div className="relative flex items-center justify-between gap-1 px-2">
          <span className="absolute inset-x-6 top-1/2 h-[2px] bg-[#7daacc]" aria-hidden="true" />
          {core.map(asset => (
            <button
              key={asset.id}
              type="button"
              className={`relative rounded-md border border-[#44749a] bg-[#132d47] px-2 py-1.5 font-mono text-[11px] whitespace-nowrap hover:bg-[#1b3b5c] ${tones[statusTone(asset.status)].text}`}
              onClick={() => onDetails('network', asset.id)}
            >
              {asset.id}
            </button>
          ))}
        </div>
        <div className="grid content-stretch rounded-md border border-[#2c4762] bg-[#0a1729] text-xs">
          {dashboardFloors.map(floor => {
            const devices = network.filter(asset => asset.floor === floor);
            if (!devices.length) return null;
            const connected = devices.filter(asset => asset.values.linkState === '연결').length;
            const received = sumReadings(devices.map(asset => asset.values.receiveMbps));
            const tone = statusTone(worstStatus(devices));
            return (
              <div
                key={floor}
                className="grid grid-cols-[25px_minmax(0,1fr)_89px] items-center gap-2 border-b border-[#2c4762] px-2.5 py-3 last:border-0"
              >
                <b className="font-mono text-[#c3d7ed]">{floor}</b>
                <div className="grid gap-1">
                  <span className="text-[10px] text-[#a8bfd6]">
                    {formatReading(received / 1000, 2)} Gbps
                  </span>
                  <Meter
                    value={percentOf(received, totalIn)}
                    color={tone === 'normal' ? '#9dd1ff' : tones[tone].line}
                  />
                </div>
                <span className="text-right text-[11px] whitespace-nowrap">
                  연결 {connected}/{devices.length}대
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Board>
  );
}

export default function ControlDashboardPanels({ data, onDetails }) {
  return (
    <div className="grid min-w-0 grid-cols-3 gap-3 max-[1099px]:grid-cols-2 max-[639px]:grid-cols-1">
      <ServerBoard data={data} onDetails={onDetails} />
      <ServiceBoard data={data} onDetails={onDetails} />
      <SecurityBoard data={data} onDetails={onDetails} />
      <PowerBoard data={data} onDetails={onDetails} />
      <CoolingBoard data={data} onDetails={onDetails} />
      <NetworkBoard data={data} onDetails={onDetails} />
    </div>
  );
}
