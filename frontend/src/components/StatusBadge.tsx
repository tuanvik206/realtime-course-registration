import type { CSSProperties } from 'react';
import type { EnrollmentStatus } from '../api/enrollments';
import { colors } from '../theme';

function pillStyle(tone: { bg: string; fg: string; border: string }): CSSProperties {
  return {
    display: 'inline-block',
    background: tone.bg,
    color: tone.fg,
    border: `1px solid ${tone.border}`,
    fontSize: 11.5,
    fontWeight: 600,
    padding: '3px 9px',
    borderRadius: 999,
    whiteSpace: 'nowrap',
  };
}

const ENROLLMENT_TONES: Record<EnrollmentStatus, { bg: string; fg: string; border: string }> = {
  Enrolled: colors.success,
  Waitlisted: colors.warning,
  Dropped: { bg: colors.divider, fg: colors.textMuted, border: colors.cardBorder },
};

export function EnrollmentStatusBadge({ status }: { status: EnrollmentStatus }) {
  const labels: Record<EnrollmentStatus, string> = {
    Enrolled: 'Đã đăng ký',
    Waitlisted: 'Trong danh sách chờ',
    Dropped: 'Đã hủy',
  };

  return <span style={pillStyle(ENROLLMENT_TONES[status])}>{labels[status]}</span>;
}

export function SeatsBadge({ seatsAvailable, capacity }: { seatsAvailable: number; capacity: number }) {
  if (seatsAvailable <= 0) {
    return <span style={pillStyle(colors.danger)}>Hết chỗ</span>;
  }

  const ratio = seatsAvailable / capacity;
  const tone = ratio <= 0.2 ? colors.warning : colors.success;
  const label = ratio <= 0.2 ? `Còn ${seatsAvailable} chỗ` : 'Còn chỗ';

  return <span style={pillStyle(tone)}>{label}</span>;
}
