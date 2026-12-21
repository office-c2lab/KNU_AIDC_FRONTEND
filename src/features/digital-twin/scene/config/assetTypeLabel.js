export function assetTypeLabel(type) {
  return (
    {
      CHILLER: '냉동기',
      'COOLANT DISTRIBUTION UNIT': '냉각 분배 장치',
      'COOLING PUMP': '냉각 펌프',
      'NETWORK EQUIPMENT': '네트워크 장비',
      'PRECISION AIR COOLING': '정밀 공조기',
      'INCIDENT RESPONSE': '상황 대응 설비',
      'OPERATIONS SUPPORT': '운영 지원 설비',
      'BACKUP GENERATOR': '비상 발전기',
      'CCTV CAMERA': '감시 카메라',
      'SECURITY ACCESS': '보안 출입 설비',
      'SPARE PARTS': '예비 부품',
      'STORAGE RACK': '저장장치 랙',
      'HEAT EXCHANGER': '열교환기',
      TRANSFORMER: '변압기',
      'GPU SERVER RACK': 'GPU 서버 랙',
      'SERVER RACK': '서버 랙',
      'SECURITY WORKSTATION': '보안 검색 장비',
      'ASSET STAGING': '장비 검수 설비',
      'MAINTENANCE BENCH': '정비 작업대',
      'BATTERY BANK': '축전지',
      SWITCHGEAR: '배전반',
      UPS: '무정전 전원장치',
      BATTERY: '축전지',
      'NOC VIDEO WALL': '통합 관제 모니터 월',
      'SOC VIDEO WALL': '보안 관제 모니터 월',
      'NOC OPERATOR CONSOLE': '시설 관제 콘솔',
      'SOC OPERATOR CONSOLE': '보안 관제 콘솔',
    }[type] || type
  );
}
