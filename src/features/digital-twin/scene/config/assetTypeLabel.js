export function assetTypeLabel(type) {
  return (
    {
      CHILLER: '냉동기',
      'COOLANT DISTRIBUTION UNIT': '냉각 분배 장치',
      'COOLING PUMP': '냉각 펌프',
      'NETWORK EQUIPMENT': '네트워크 장비',
      'PRECISION AIR COOLING': '정밀 공조기',
      'BACKUP GENERATOR': '비상 발전기',
      'STORAGE RACK': '저장장치 랙',
      'HEAT EXCHANGER': '열교환기',
      'GPU SERVER RACK': 'GPU 서버 랙',
      'SERVER RACK': '서버 랙',
      SWITCHGEAR: '배전반',
      'TRANSFER SWITCH': '자동 절체 장치',
      UPS: '무정전 전원장치',
      PDU: '전력 분배 장치',
      BATTERY: '축전지',
      'NOC VIDEO WALL': '통합 관제 모니터 월',
      'SOC VIDEO WALL': '보안 관제 모니터 월',
      'NOC OPERATOR CONSOLE': '시설 관제 콘솔',
      'SOC OPERATOR CONSOLE': '보안 관제 콘솔',
    }[type] || type
  );
}
