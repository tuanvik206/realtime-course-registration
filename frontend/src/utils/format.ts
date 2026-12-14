export function formatTime(time: string): string {
  const [hourStr, minuteStr] = time.split(':');
  const hour = Number(hourStr);
  const minute = Number(minuteStr);
  return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
}

const DAY_LABELS: Record<string, string> = {
  Mon: 'Thứ 2',
  Tue: 'Thứ 3',
  Wed: 'Thứ 4',
  Thu: 'Thứ 5',
  Fri: 'Thứ 6',
  Sat: 'Thứ 7',
  Sun: 'Chủ nhật',
};

export function formatDays(days: string): string {
  return days
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean)
    .map((day) => DAY_LABELS[day] ?? day)
    .join(', ');
}

export function formatSemester(semester: string): string {
  return semester
    .replace(/\bFall\b/gi, 'Học kỳ Thu')
    .replace(/\bSpring\b/gi, 'Học kỳ Xuân')
    .replace(/\bSummer\b/gi, 'Học kỳ Hè');
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)} - ${formatTime(end)}`;
}

// TimeInput works with "HH:mm"; the backend's TimeOnly serializes as "HH:mm:ss".
export function toInputTime(time: string): string {
  return time.slice(0, 5);
}

export function toApiTime(time: string): string {
  return time.length === 5 ? `${time}:00` : time;
}
