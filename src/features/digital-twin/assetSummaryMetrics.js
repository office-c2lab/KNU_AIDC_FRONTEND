import { coolingTypes } from './scene/config/operatingProfiles.js';

// Levels use the rounded value on the card, so the colour always matches the number.
export const usageLevel = value => (value >= 90 ? 'danger' : value >= 80 ? 'warning' : 'normal');
// GPUs and facility equipment are meant to run close to full.
export const loadLevel = value => (value >= 98 ? 'danger' : value >= 95 ? 'warning' : 'normal');
const chargeLevel = value => (value <= 20 ? 'danger' : value <= 50 ? 'warning' : 'normal');

const percent = (label, value, getLevel = usageLevel) => {
  const rounded = Math.round(Math.min(100, Math.max(0, value)));
  return { label, value: String(rounded), unit: '%', percent: rounded, level: getLevel(rounded) };
};
const reading = (label, value, unit = '', digits = 0) => ({
  label,
  value:
    typeof value === 'number'
      ? value.toLocaleString('ko-KR', {
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        })
      : value,
  unit,
});

// The four readings that matter most for each kind of equipment, for the floating 3D card.
export function getAssetSummaryMetrics({ type, temp, power, operatingData }) {
  const { category, values } = operatingData;
  if (category === 'server') {
    return [
      percent('CPU 사용률', values.cpuPercent),
      percent('메모리 사용률', (values.memoryUsedGiB / values.memoryTotalGiB) * 100),
      percent('디스크 사용률', (values.diskUsedTiB / values.diskTotalTiB) * 100),
      reading('CPU 온도', values.cpuTempC, '°C'),
    ];
  }
  if (category === 'gpu') {
    return [
      percent('GPU 사용률', values.gpuPercent, loadLevel),
      percent('VRAM 사용률', (values.vramUsedGiB / values.vramTotalGiB) * 100),
      reading('할당 GPU', values.allocatedGpus, `/ ${values.totalGpus}개`),
      reading('GPU 온도', values.gpuChipTempC, '°C'),
    ];
  }
  if (category === 'storage') {
    return [
      percent('저장 공간 사용률', values.storageUsedPercent),
      reading('총용량', values.storageTotalTiB, 'TiB'),
      reading('읽기 속도', values.readMiBps, 'MiB/s'),
      reading('쓰기 속도', values.writeMiBps, 'MiB/s'),
    ];
  }
  if (category === 'network') {
    return [
      reading('링크 상태', values.linkState),
      reading('정상 포트', values.portsUp, `/ ${values.portsTotal}개`),
      reading('수신 트래픽', values.receiveMbps, 'Mbps'),
      reading('송신 트래픽', values.transmitMbps, 'Mbps'),
    ];
  }
  if (coolingTypes.has(type)) {
    return [
      percent('가동 부하', values.loadPercent, loadLevel),
      reading('설비 온도', temp, '°C', 1),
      reading('냉각수 유량', values.flowLitersPerMinute, 'L/min'),
      reading('냉각 효율', values.coolingCop, 'COP', 1),
    ];
  }
  const load = percent('가동 부하', values.loadPercent, loadLevel);
  const temperature = reading('설비 온도', temp, '°C', 1);
  const state = reading('가동 상태', values.operatingState);
  if (type === 'UPS') {
    return [load, percent('배터리 잔량', values.batteryPercent, chargeLevel), temperature, state];
  }
  if (type === 'BATTERY') {
    return [percent('배터리 잔량', values.batteryPercent, chargeLevel), temperature];
  }
  return [
    load,
    temperature,
    reading('소비 전력', power, 'kW', power > 0 && power < 0.1 ? 2 : 1),
    state,
  ];
}
