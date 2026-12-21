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
  'inline-flex shrink-0 items-center gap-0.5 rounded-sm px-1 text-xs text-[#a8c9e6] hover:text-white focus-visible:outline-2 focus-visible:outline-[#87bce9]';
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
      className={`${controlPanelClass} flex min-h-[clamp(390px,calc((var(--app-viewport-height)_-_206px)/2),535px)] flex-col gap-3 p-[17px] max-[1099px]:min-h-[390px] ${tone === 'fault' ? 'border-[#805764]' : tone === 'warning' ? 'border-[#746348]' : ''}`}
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
          상세 보기 <ChevronRight size={13} aria-hidden="true" />
        </button>
      </header>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[#b7cce0]">
        <strong
          className={`text-[30px] leading-none font-bold tabular-nums ${tone === 'normal' ? 'text-[#edf6ff]' : tones[tone].text}`}
        >
          {metric}
          <small className="ml-0.5 text-sm font-semibold">{unit}</small>
        </strong>
        <span className="text-xs">{description}</span>
      </p>
      {children}
      <footer className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[#2c4762] pt-2.5 text-xs text-[#a8bfd6]">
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

function Sparkline({ history, fault }) {
  const points = history
    .map((value, i) => `${i * (102 / (history.length - 1))},${25 - value * 0.22}`)
    .join(' ');
  return (
    <svg
      viewBox="0 0 102 28"
      className="block w-full min-w-[44px]"
      role="img"
      aria-label="최근 30분 가상 자원 사용률"
    >
      <path d="M0 5H102" stroke="#e7858a" strokeOpacity=".38" strokeDasharray="2 3" />
      <polyline
        fill="none"
        stroke={fault ? '#ff8188' : '#9dd1ff'}
        strokeWidth="1.4"
        points={points}
      />
    </svg>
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
        <>
          <span className="flex items-center gap-2">
            낮음{' '}
            <i
              aria-hidden="true"
              className="h-1.5 w-24 rounded-full bg-linear-to-r from-[#233b5a] via-[#785480] to-[#e6967c]"
            />{' '}
            높음
          </span>
          <span>90% 이상 강조</span>
        </>
      }
    >
      <div className="overflow-x-auto">
        <table
          className="w-full min-w-[300px] border-separate border-spacing-x-1 border-spacing-y-1 text-left text-xs"
          aria-label="서버 자원 사용률"
        >
          <thead className="text-[#99b1cc]">
            <tr>
              {['설비', 'CPU/GPU', '메모리', '디스크', '가동 상태', '30분 추세'].map(title => (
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
                <td>
                  <UsageCell value={row.disk} />
                </td>
                <td className={`whitespace-nowrap ${tones[statusTone(row.status)].text}`}>
                  {row.values.operatingState}
                </td>
                <td className="w-[20%]">
                  <Sparkline history={row.history} fault={statusTone(row.status) === 'fault'} />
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
  const featured = data.services.find(row => row.asset.values.serviceState) ?? data.services[0];
  const gpu = data.services.find(row => row.asset.type === 'GPU SERVER RACK')?.asset;
  return (
    <Board
      id="service"
      status={worstStatus(data.groups.service)}
      metric={featured?.metric ?? '—'}
      description={featured ? `${featured.name} · ${featured.asset.id}` : '서비스 가동 상태'}
      onDetails={onDetails}
      footer={
        <>
          <span className="flex flex-wrap gap-3">
            <Status status="정상" />
            <Status status="주의" />
            <Status status="장애" />
          </span>
          <span>1칸 = 1분</span>
        </>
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
      {gpu && (
        <div className="grid grid-cols-2 gap-3 border-t border-[#2c4762] pt-2.5">
          <div>
            <p className="mb-1 flex justify-between gap-1 text-[11px]">
              GPU 사용률 <b>{formatReading(gpu.values.gpuPercent)}%</b>
            </p>
            <Meter value={gpu.values.gpuPercent} />
          </div>
          <div>
            <p className="mb-1 flex justify-between gap-1 text-[11px]">
              GPU 메모리{' '}
              <b>
                {formatReading(gpu.values.vramUsedGiB)} / {gpu.values.vramTotalGiB} GiB
              </b>
            </p>
            <Meter value={percentOf(gpu.values.vramUsedGiB, gpu.values.vramTotalGiB)} />
          </div>
        </div>
      )}
    </Board>
  );
}

function SecurityBoard({ data, onDetails }) {
  const alerts = data.alarms.filter(alert => alert.panel === 'security');
  const target = alerts[0]?.asset.id ?? data.byId.get('FW-01')?.id ?? '관제센터';
  return (
    <Board
      id="security"
      status={worstStatus(data.groups.security)}
      metric={alerts.length}
      unit="건"
      description="활성 보안 경보"
      onDetails={onDetails}
      footer={
        <>
          <span>
            정상 감시 설비{' '}
            <b>{data.groups.security.filter(asset => asset.status === '정상').length}대</b>
          </span>
          <span className="text-[#a6beda]">가상 관제 지도</span>
        </>
      }
    >
      <SecurityMap target={target} onSelectTarget={() => onDetails('security', target)} />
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
      metric={supplying.length < ups.length ? '공급 이상' : formatReading(data.power.totalKw, 1)}
      unit={supplying.length < ups.length ? '' : 'kW'}
      description={`전체 소비 전력 · UPS ${supplying.length}/${ups.length}대 공급`}
      onDetails={onDetails}
      footer={
        <>
          <span>
            IT 소비 전력 <b>{formatReading(data.power.itKw, 1)} kW</b>
          </span>
          <span>
            추정 PUE <b>{formatReading(data.power.pueEstimate, 2)}</b>
          </span>
        </>
      }
    >
      <div className="grid flex-1 grid-cols-[minmax(0,0.9fr)_minmax(0,1.45fr)] items-stretch gap-4">
        <div className="grid content-evenly gap-2">
          {ups.map((asset, index) => (
            <div
              key={asset.id}
              className={`relative grid gap-1.5 rounded-md border px-2.5 py-2 text-xs ${supplying.includes(asset) ? 'border-[#356b70] bg-[#112d3a]' : 'border-[#965969] bg-[#352032]'}`}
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
                소비 <b>{formatReading(asset.power, 1)} kW</b>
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
              <span
                aria-hidden="true"
                className={`absolute top-1/2 left-full w-4 border-t-2 ${supplying.includes(asset) ? 'border-[#73e1c0]' : 'border-dashed border-[#ff8188]'}`}
              />
            </div>
          ))}
        </div>
        <div className="grid content-stretch rounded-md border border-[#2c4762] bg-[#0a1729] text-xs">
          {dashboardFloors.map(floor => {
            const count = data.readings.filter(
              asset => asset.floor === floor && rackTypes.has(asset.type)
            ).length;
            return (
              <div
                key={floor}
                className="flex items-center justify-between gap-1 border-b border-[#2c4762] px-2.5 py-2 last:border-0"
              >
                <span className="font-mono text-[#c4e0f5]">{floor}</span>
                <span className="text-[#a8bfd6]">{count ? `랙 ${count}대` : '랙 없음'}</span>
                <span aria-hidden="true" className="flex shrink-0 gap-1">
                  {count > 0 &&
                    ups.map((asset, index) => (
                      <b
                        key={asset.id}
                        className={supplying.includes(asset) ? 'text-[#73e1c0]' : 'text-[#ff8188]'}
                      >
                        {index === 0 ? 'A' : 'B'}
                        {supplying.includes(asset) ? '●' : '×'}
                      </b>
                    ))}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Board>
  );
}

const temperatureColor = temp =>
  temp >= 32 ? '#f47664' : temp >= 28 ? '#e8cb5b' : temp >= 25 ? '#66bc76' : '#359fae';
function CoolingBoard({ data, onDetails }) {
  const floorRacks = dashboardFloors.map(floor => ({
    floor,
    racks: data.readings.filter(asset => asset.floor === floor && rackTypes.has(asset.type)),
  }));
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
        <>
          <span>
            냉각 펌프 유량{' '}
            <b>
              {formatReading(sumReadings(pumps.map(asset => asset.values.flowLitersPerMinute)))}{' '}
              L/min
            </b>
          </span>
          <span className="flex items-center gap-2">
            낮음{' '}
            <i
              aria-hidden="true"
              className="h-1.5 w-16 rounded-full bg-linear-to-r from-[#359fae] via-[#e8cb5b] to-[#f47664]"
            />{' '}
            높음
          </span>
        </>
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
                className={`grid h-11 -skew-x-12 grid-cols-8 gap-1 rounded-sm border p-1.5 ${racks.length ? 'border-[#38687c] bg-[#153b4d]' : 'border-dashed border-[#375370] bg-[#192b42]'}`}
                role="img"
                aria-label={
                  racks.length
                    ? `${floor} 랙 온도, 최고 ${formatReading(peak, 1)}도`
                    : `${floor} 랙 없음`
                }
              >
                {racks.length > 0 &&
                  Array.from(
                    { length: 8 },
                    (_, i) => racks[Math.floor((i * racks.length) / 8)]
                  ).map((asset, index) => (
                    <span
                      key={index}
                      className="rounded-sm border border-[#acc8e02e]"
                      style={{ background: temperatureColor(asset.temp) }}
                      title={`${asset.id} ${formatReading(asset.temp, 1)}°C`}
                    />
                  ))}
              </div>
              <span className="text-right font-mono text-xs whitespace-nowrap text-[#d8ecfb]">
                {racks.length ? `${formatReading(peak, 1)}°C` : '랙 없음'}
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
  const core = ['CORE-01', 'FW-01', 'WAN-01'].map(id => data.byId.get(id)).filter(Boolean);
  return (
    <Board
      id="network"
      status={worstStatus(network)}
      metric={formatReading(totalIn / 1000, 2)}
      unit="Gbps"
      description="장비 수신 트래픽 합계"
      onDetails={onDetails}
      footer={
        <>
          <span>
            송신 <b>{formatReading(totalOut / 1000, 2)} Gbps</b>
          </span>
          <span>
            단절 <b>{network.filter(asset => asset.values.linkState === '단절').length}건</b>
          </span>
        </>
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
            const connected = devices.filter(asset => asset.values.linkState === '연결').length;
            const received = sumReadings(devices.map(asset => asset.values.receiveMbps));
            const tone = statusTone(worstStatus(devices));
            return (
              <div
                key={floor}
                className="grid grid-cols-[25px_minmax(0,1fr)_89px] items-center gap-2 border-b border-[#2c4762] px-2.5 py-3 last:border-0"
              >
                <b className="font-mono text-[#c3d7ed]">{floor}</b>
                {devices.length ? (
                  <div className="grid gap-1">
                    <span className="text-[10px] text-[#a8bfd6]">
                      {formatReading(received / 1000, 2)} Gbps
                    </span>
                    <Meter
                      value={percentOf(received, totalIn)}
                      color={tone === 'normal' ? '#9dd1ff' : tones[tone].line}
                    />
                  </div>
                ) : (
                  <span className="h-px bg-[#263c56]" aria-hidden="true" />
                )}
                <span className="text-right text-[11px] whitespace-nowrap">
                  {devices.length ? `연결 ${connected}/${devices.length}대` : '관측 장비 없음'}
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
