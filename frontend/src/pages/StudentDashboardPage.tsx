import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Container, Group, Loader, Modal, Select, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Link } from 'react-router-dom';
import { dropEnrollment } from '../api/enrollments';
import { getStudentSchedule, type ScheduleItem } from '../api/students';
import { useAuth } from '../auth/useAuth';
import { colors } from '../theme';
import { formatDays, formatSemester, formatTimeRange } from '../utils/format';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const studentId = user?.studentId;
  const [schedule, setSchedule] = useState<ScheduleItem[] | null>(null);
  const [semester, setSemester] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<ScheduleItem | null>(null);
  const [dropping, setDropping] = useState(false);

  const load = useCallback(() => {
    if (!studentId) return;
    getStudentSchedule(studentId)
      .then((items) => {
        setSchedule(items);
        setError(null);
        const semesters = getSortedSemesters(items);
        setSemester((current) => current && semesters.includes(current) ? current : semesters[0] ?? null);
      })
      .catch(() => setError('Không tải được trang tổng quan. Vui lòng thử lại sau.'));
  }, [studentId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirmDrop = async () => {
    if (!dropTarget) return;
    setDropping(true);
    try {
      await dropEnrollment(dropTarget.enrollmentId);
      notifications.show({ title: 'Đã hủy đăng ký', message: `Bạn đã hủy đăng ký ${dropTarget.courseCode}.`, color: 'teal' });
      setDropTarget(null);
      load();
    } catch {
      notifications.show({ title: 'Không thể hủy học phần', message: 'Vui lòng thử lại.', color: 'red' });
    } finally {
      setDropping(false);
    }
  };

  if (!user?.studentId) {
    return (
      <Container size="lg" py="xl">
        <Text c={colors.textMuted}>Trang tổng quan này dành cho tài khoản sinh viên.</Text>
      </Container>
    );
  }

  if (error) {
    return (
      <Container size="lg" py="xl">
        <Stack>
          <Alert color="red" variant="light">{error}</Alert>
          <Button variant="default" onClick={() => { setError(null); load(); }} w="fit-content">Thử tải lại</Button>
        </Stack>
      </Container>
    );
  }

  if (schedule === null) {
    return (
      <Container size="lg" py={80}>
        <Group justify="center">
          <Loader />
        </Group>
      </Container>
    );
  }

  const semesters = getSortedSemesters(schedule);
  const currentTermSchedule = schedule.filter((item) => !semester || item.semester === semester);
  const enrolled = currentTermSchedule.filter((item) => item.status === 'Enrolled');
  const waitlisted = currentTermSchedule.filter((item) => item.status === 'Waitlisted');
  const creditTotal = enrolled.reduce((sum, item) => sum + item.credits, 0);
  const upcomingExams = enrolled
    .filter((item) => item.examDate && item.examDate >= todayAsIsoDate())
    .sort((a, b) => (a.examDate ?? '').localeCompare(b.examDate ?? '') || (a.examStartTime ?? '').localeCompare(b.examStartTime ?? ''))
    .slice(0, 3);

  const stats = [
    { label: 'Tín chỉ đã đăng ký', value: creditTotal, sub: `trong ${enrolled.length} học phần` },
    { label: 'Học phần', value: enrolled.length, sub: semester ? formatSemester(semester) : 'Chưa có học phần' },
    { label: 'Danh sách chờ', value: waitlisted.length, sub: waitlisted.length > 0 ? waitlisted.map((w) => w.courseCode).join(', ') : 'Chưa có' },
  ];

  return (
    <Container size="lg" py="xl">
      <Stack gap={24}>
        <Group justify="space-between" align="flex-end" wrap="wrap">
          <div>
            <Title order={1} fz={36} fw={400}>
              Chào mừng bạn trở lại, {user.name}
            </Title>
            <Text fz={14} c={colors.textMuted} mt={5}>Theo dõi đăng ký và lịch học của bạn tại đây.</Text>
          </div>
          <Group align="flex-end" wrap="wrap">
            <Select
              label="Học kỳ"
              value={semester}
              onChange={setSemester}
              data={semesters.map((value) => ({ value, label: formatSemester(value) }))}
              placeholder="Chưa có học kỳ"
              disabled={semesters.length === 0}
              w={220}
            />
            <Button component={Link} to="/registration" color="brand">
              Đăng ký tín chỉ
            </Button>
          </Group>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          {stats.map((s) => (
            <Card key={s.label} radius="md" padding="lg">
              <Text fz={11} fw={600} tt="uppercase" c={colors.textMuted} style={{ letterSpacing: '.07em' }}>
                {s.label}
              </Text>
              <Text fz={32} fw={600} mt={8} lh={1} style={{ letterSpacing: '-.02em' }}>
                {s.value}
              </Text>
              <Text fz={12.5} c={colors.textMuted} mt={6}>
                {s.sub}
              </Text>
            </Card>
          ))}
        </SimpleGrid>

        <Card padding={0} radius="md" style={{ overflow: 'hidden' }}>
          <Group justify="space-between" px={22} py={18} style={{ borderBottom: `1px solid ${colors.divider}` }}>
            <Text fz={15} fw={600}>
              Học phần đã đăng ký
            </Text>
            <Button component={Link} to="/schedule" variant="subtle" size="xs" c="brand">
              Xem tất cả →
            </Button>
          </Group>

          {enrolled.length === 0 ? (
            <Stack gap="sm" p={22}>
              <Text c={colors.textMuted} fz={14}>Bạn chưa đăng ký học phần nào trong học kỳ này.</Text>
              <Button component={Link} to="/registration" variant="light" color="brand" w="fit-content">Tìm lớp để đăng ký</Button>
            </Stack>
          ) : (
            enrolled.map((item) => (
              <Group key={item.enrollmentId} gap={16} px={22} py={16} wrap="wrap" style={{ borderBottom: `1px solid ${colors.divider}` }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 9,
                    background: colors.brandSoft,
                    color: colors.brand,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                    flex: 'none',
                  }}
                >
                  {item.courseCode.slice(0, 4)}
                </div>
                <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                  <Text fz={14.5} fw={600}>
                    {item.courseTitle}
                  </Text>
                  <Text fz={12.5} c={colors.textMuted} mt={3}>
                    {item.courseCode} · {item.instructorName} · {formatDays(item.scheduleDays)} ·{' '}
                    {formatTimeRange(item.startTime, item.endTime)}
                  </Text>
                </div>
                <Text fz={12.5} c={colors.textMuted} style={{ flex: 'none' }}>
                  {item.credits} tín chỉ
                </Text>
                <Button size="xs" variant="default" onClick={() => setDropTarget(item)} style={{ flex: 'none' }}>
                  Hủy đăng ký
                </Button>
              </Group>
            ))
          )}
        </Card>

        <Card padding={0} radius="md" style={{ overflow: 'hidden' }}>
          <Group justify="space-between" px={22} py={18} style={{ borderBottom: `1px solid ${colors.divider}` }}>
            <div>
              <Text fz={15} fw={600}>Lịch thi sắp tới</Text>
              <Text fz={12.5} c={colors.textMuted} mt={3}>{semester ? formatSemester(semester) : 'Chưa chọn học kỳ'}</Text>
            </div>
            <Button component={Link} to="/schedule" variant="subtle" size="xs" c="brand">Mở lịch thi →</Button>
          </Group>
          {upcomingExams.length === 0 ? (
            <Text c={colors.textMuted} p={22} fz={14}>
              {enrolled.length === 0 ? 'Đăng ký học phần để theo dõi lịch thi tại đây.' : 'Chưa có lịch thi sắp tới được công bố.'}
            </Text>
          ) : upcomingExams.map((item) => (
            <Group key={item.enrollmentId} justify="space-between" px={22} py={14} wrap="wrap" style={{ borderBottom: `1px solid ${colors.divider}` }}>
              <div>
                <Text fz={14} fw={600}>{item.courseCode} · {item.courseTitle}</Text>
                <Text fz={12.5} c={colors.textMuted} mt={3}>{formatExamDate(item.examDate!)}{item.examRoom ? ` · Phòng ${item.examRoom}` : ''}</Text>
              </div>
              <Text fz={13} fw={600} c={colors.brand}>{item.examStartTime && item.examEndTime ? formatTimeRange(item.examStartTime, item.examEndTime) : 'Chưa có ca thi'}</Text>
            </Group>
          ))}
        </Card>
      </Stack>

      <Modal opened={dropTarget !== null} onClose={() => setDropTarget(null)} title="Hủy đăng ký học phần này?" centered>
        <Stack gap="md">
          <Text fz={14} c={colors.textSecondary}>
            Bạn có chắc muốn hủy đăng ký <strong>{dropTarget?.courseCode}</strong> — {dropTarget?.courseTitle}?
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setDropTarget(null)}>
              Giữ lại
            </Button>
            <Button color="red" loading={dropping} onClick={handleConfirmDrop}>
              Hủy đăng ký
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  );
}

function getSortedSemesters(items: ScheduleItem[]): string[] {
  const yearOf = (semester: string) => Number(semester.match(/\d{4}/)?.[0] ?? 0);
  return [...new Set(items.map((item) => item.semester))].sort((a, b) => yearOf(b) - yearOf(a) || a.localeCompare(b));
}

function todayAsIsoDate(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

function formatExamDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })
    .format(new Date(year, month - 1, day));
}
