const timestamp = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

export function backupName(createdAt) {
  const [day, time] = timestamp.format(new Date(createdAt)).split(' ');
  return `backup_${day.replaceAll('-', '')}_${time.replaceAll(':', '')}`;
}

export function formatBackupTime(createdAt) {
  return timestamp.format(new Date(createdAt)).slice(0, 16).replaceAll('-', '.');
}
