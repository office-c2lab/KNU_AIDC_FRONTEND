// Device IDs are shown as they are; there is no separate display ID any more.
export const assetDisplayId = id => id;

export const getAssetDisplayCopy = asset => asset;

export const rackHasFirewall = id => id === 'WEB-01' || id === 'SRV-01';
// Public-looking addresses from 203.0.113.0/24, which RFC 5737 reserves for examples.
export const SRV_01_PRACTICE_IP = '203.0.113.12';

const asset = (id, name, type, floor, zone, space, temp, power, capacity, summary, ipAddress) => {
  const facility = floor ? `본관 ${floor}` : '본관';
  return {
    id,
    name,
    type,
    floor,
    zone,
    location: space ? `${facility} · ${space}` : facility,
    temp,
    power,
    capacity,
    summary,
    ipAddress,
  };
};

export const DEFAULT_ASSET_CATALOG = [
  // 본관 2층 · 네트워크·보안 존
  asset(
    'CORE-01',
    '코어 스위치',
    'NETWORK EQUIPMENT',
    '2F',
    'network',
    '네트워크·보안 존',
    22.1,
    1.5,
    47,
    '내부 서버망과 외부 연결 구간 사이의 트래픽을 집선하는 코어 스위치.'
  ),
  asset(
    'FW-01',
    '방화벽',
    'NETWORK EQUIPMENT',
    '2F',
    'network',
    '네트워크·보안 존',
    22.1,
    1.5,
    47,
    '네트워크 경계에서 접근 정책과 트래픽 통제를 다루는 교육용 대표 장비.'
  ),
  asset(
    'WAN-01',
    '외부 네트워크 장비',
    'NETWORK EQUIPMENT',
    '2F',
    'network',
    '네트워크·보안 존',
    22.1,
    1.5,
    47,
    '외부 회선과 데이터센터의 통신 인입을 담당하는 장비.'
  ),
  asset(
    'SEC-SW-01',
    '보안망 스위치',
    'NETWORK EQUIPMENT',
    '2F',
    'network',
    '네트워크·보안 존',
    22.1,
    1.5,
    47,
    '보안망의 장비와 관제 트래픽을 연결하는 스위치.'
  ),

  // 본관 2층 · 서버 존
  asset(
    'SRV-01',
    '공통 서비스 서버 랙',
    'SERVER RACK',
    '2F',
    'general',
    '서버 존',
    22.4,
    3.6,
    62,
    '공통 서비스와 보안 이벤트 수집 교육용 논리 장비가 배정된 랙.',
    SRV_01_PRACTICE_IP
  ),
  asset(
    'WEB-01',
    '웹 서버',
    'SERVER RACK',
    '2F',
    'general',
    '서버 존',
    22.4,
    3.6,
    62,
    '웹 서비스를 운영하는 서버입니다.',
    '203.0.113.11'
  ),
  asset(
    'STO-01',
    '스토리지',
    'STORAGE RACK',
    '2F',
    'general',
    '서버 존',
    22.2,
    2.6,
    58,
    '서비스에 필요한 운영 데이터를 보관하는 스토리지.'
  ),
  asset(
    'BAK-01',
    '백업 스토리지',
    'STORAGE RACK',
    '2F',
    'general',
    '서버 존',
    22.2,
    2.6,
    58,
    '백업본 보관과 복구 실습에 사용하는 스토리지.'
  ),
  asset(
    'CRAC-01',
    '정밀 공조기',
    'PRECISION AIR COOLING',
    '2F',
    'general',
    '서버 존',
    20.4,
    3.1,
    72,
    '일반 서버실에 냉기를 공급하는 정밀 공조 장치.'
  ),

  // 본관 2층 · GPU 존
  asset(
    'GPU-01',
    'AI 추론 서버 랙',
    'GPU SERVER RACK',
    '2F',
    'gpu',
    'GPU 존 · 공랭',
    26.2,
    8.2,
    86,
    'AI 모델 추론 워크로드를 대표하는 공랭 GPU 랙.'
  ),
  asset(
    'GPU-03',
    'AI 학습 서버 랙',
    'GPU SERVER RACK',
    '2F',
    'gpu',
    'GPU 존 · 공랭',
    26.2,
    8.2,
    86,
    'AI 모델 학습 워크로드를 대표하는 공랭 GPU 랙.'
  ),
  asset(
    'LIQ-GPU-01',
    '액체냉각 GPU 서버 랙',
    'GPU SERVER RACK',
    '2F',
    'gpu',
    'GPU 존 · 액체냉각',
    26.2,
    8.2,
    86,
    'CDU에서 공급하는 냉각수로 열을 제거하는 GPU 랙.'
  ),
  asset(
    'CDU-01',
    '냉각수 분배 장치',
    'COOLANT DISTRIBUTION UNIT',
    '2F',
    'gpu',
    'GPU 존 · CDU',
    21.7,
    2.1,
    77,
    '액체냉각 서버에 냉각수를 공급합니다.'
  ),
  asset(
    'CRAC-03',
    '정밀 공조기',
    'PRECISION AIR COOLING',
    '2F',
    'gpu',
    'GPU 존',
    20.4,
    3.1,
    72,
    '공랭 GPU 전산실에 냉기를 공급하는 정밀 공조 장치.'
  ),

  // 본관 3층 · 통합 관제층
  asset(
    'NOC-WALL-01',
    '인프라 관제 상황판',
    'NOC VIDEO WALL',
    '3F',
    'noc',
    '인프라 관제실',
    23.7,
    1.9,
    88,
    '서버, 전력, 냉각 등 인프라 운영 상태를 보여 주는 상황판.'
  ),
  asset(
    'SOC-WALL-01',
    '보안 관제 상황판',
    'SOC VIDEO WALL',
    '3F',
    'noc',
    '보안 관제실',
    23.7,
    1.9,
    88,
    '보안 경보와 이벤트 정보를 보여 주는 상황판.'
  ),
  asset(
    'NOC-OPS-01',
    '인프라 운영 콘솔',
    'NOC OPERATOR CONSOLE',
    '3F',
    'noc',
    '인프라 관제실',
    23.1,
    0.75,
    75,
    '인프라 운영자가 설비 상태와 장애를 확인하는 콘솔.'
  ),
  asset(
    'SOC-OPS-01',
    '보안 운영 콘솔',
    'SOC OPERATOR CONSOLE',
    '3F',
    'noc',
    '보안 관제실',
    23.1,
    0.75,
    75,
    '보안 운영자가 경보와 이벤트 기록을 확인하는 콘솔.'
  ),

  // 본관 1층 · 전력실
  asset(
    'UPS-A01',
    'A계통 UPS',
    'UPS',
    '1F',
    'power',
    '전력실',
    25.1,
    1.4,
    74,
    'A계통 부하에 무정전 전원을 공급하는 장치.'
  ),
  asset(
    'UPS-B01',
    'B계통 UPS',
    'UPS',
    '1F',
    'power',
    '전력실',
    25.1,
    1.4,
    74,
    'B계통 부하에 무정전 전원을 공급하는 장치.'
  ),
  asset(
    'BAT-01',
    '배터리',
    'BATTERY',
    '1F',
    'power',
    '전력실',
    25.1,
    0.5,
    74,
    '상용전원 중단 시 UPS의 백업 전력을 제공하는 배터리.'
  ),
  asset(
    'PDU-A',
    'A계통 PDU',
    'PDU',
    '1F',
    'power',
    '전력실',
    24,
    0.04,
    40,
    'A계통 UPS의 전력을 분배하는 실습 장비.'
  ),
  asset(
    'PDU-B',
    'B계통 PDU',
    'PDU',
    '1F',
    'power',
    '전력실',
    24,
    0.04,
    40,
    'B계통 UPS의 전력을 분배하는 실습 장비.'
  ),
  asset(
    'SWGR-01',
    '수배전반',
    'SWITCHGEAR',
    '1F',
    'power',
    '전력실',
    25.1,
    0.5,
    74,
    '인입 전력을 보호하고 각 전력 계통으로 분배하는 설비.'
  ),
  asset(
    'ATS-01',
    '자동 절체 장치',
    'TRANSFER SWITCH',
    '1F',
    'power',
    '전력실',
    25.1,
    0.5,
    74,
    '상용전원과 비상 발전기 사이의 전원 절체를 담당하는 장치.'
  ),
  asset(
    'GEN-01',
    '비상 발전기',
    'BACKUP GENERATOR',
    '1F',
    'power',
    '발전기실',
    31,
    0,
    100,
    '상용전원이 중단될 때 사용하는 비상 전원. 평상시에는 대기한다.'
  ),

  // 본관 1층 · 냉각실
  asset(
    'CH-01',
    '주 냉동기',
    'CHILLER',
    '1F',
    'cooling',
    '냉각실',
    18.8,
    3.2,
    68,
    '정상 운전 시 냉각 계통의 냉수를 생산하는 주 냉동기.'
  ),
  asset(
    'CH-02',
    '예비 냉동기',
    'CHILLER',
    '1F',
    'cooling',
    '냉각실',
    18.8,
    3.2,
    68,
    '주 냉동기 점검이나 장애 시 냉수 공급을 지원하는 예비 냉동기.'
  ),
  asset(
    'PUMP-01',
    '순환 펌프',
    'COOLING PUMP',
    '1F',
    'cooling',
    '냉각실',
    20.2,
    0.8,
    65,
    '냉각 계통의 냉각수를 순환시키는 펌프.'
  ),
  asset(
    'HEX-01',
    '열교환기',
    'HEAT EXCHANGER',
    '1F',
    'cooling',
    '냉각실',
    20.1,
    0.4,
    72,
    '냉각 회로를 분리하고 두 회로 사이에 열을 전달하는 열교환기.'
  ),
];
