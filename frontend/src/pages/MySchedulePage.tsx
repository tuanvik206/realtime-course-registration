import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Container, Group, Loader, Modal, Select, SegmentedControl, Stack, Table, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { dropEnrollment } from '../api/enrollments';
import { getStudentSchedule, type ScheduleItem } from '../api/students';
import { useAuth } from '../auth/useAuth';
import { EnrollmentStatusBadge } from '../components/StatusBadge';
import { colors } from '../theme';
import { formatDays, formatSemester, formatTimeRange } from '../utils/format';

const DAYS = [
  { value: 'Mon', label: 'Thứ 2' },
  { value: 'Tue', label: 'Thứ 3' },
  { value: 'Wed', label: 'Thứ 4' },
  { value: 'Thu', label: 'Thứ 5' },
  { value: 'Fri', label: 'Thứ 6' },
  { value: 'Sat', label: 'Thứ 7' },
  { value: 'Sun', label: 'Chủ nhật' },
];

export function MySchedulePage() {
  const { user } = useAuth();
  const studentId = user?.studentId;
  const [schedule, setSchedule] = useState<ScheduleItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'grid' | 'exams'>('list');
  const [semester, setSemester] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<ScheduleItem | null>(null);
  const [dropping, setDropping] = useState(false);

  const loadSchedule = useCallback(() => {
    if (!studentId) return;
    getStudentSchedule(studentId)
      .then((items) => {
        setSchedule(items);
        setError(null);
        const semesters = getSortedSemesters(items);
        setSemester((current) => current && semesters.includes(current) ? current : semesters[0] ?? null);
      })
      .catch(() => setError('Không tải được lịch học. Vui lòng thử lại sau.'));
  }, [studentId]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const handleConfirmDrop = async () => {
    if (!dropTarget) return;
    setDropping(true);
    try {
      await dropEnrollment(dropTarget.enrollmentId);
      notifications.show({ title: 'Đã hủy đăng ký', message: `Bạn đã hủy đăng ký ${dropTarget.courseCode}.`, color: 'teal' });
      setDropTarget(null);
      loadSchedule();
    } catch {
      notifications.show({ title: 'Không thể hủy học phần', message: 'Vui lòng thử lại.', color: 'red' });
    } finally {
      setDropping(false);
    }
  };

  if (!user?.studentId) {
    return (
      <Container size="lg" py="xl">
        <Text c={colors.textMuted}>Trang này dành cho tài khoản sinh viên.</Text>
      </Container>
    );
  }

  if (error) {
    return (
      <Container size="lg" py="xl">
        <Alert color="red" variant="light">
          {error}
        </Alert>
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
  const activeSchedule = schedule.filter((item) =>
    item.status !== 'Dropped' && (!semester || item.semester === semester),
  );
  const gridGroups = groupByTimeRange(activeSchedule.filter((item) => item.status === 'Enrolled'));
  const examSchedule = activeSchedule
    .filter((item) => item.status === 'Enrolled' && item.examDate)
    .sort((a, b) => (a.examDate ?? '').localeCompare(b.examDate ?? '') || (a.examStartTime ?? '').localeCompare(b.examStartTime ?? ''));

  return (
    <Container size="lg" py="xl">
      <Stack gap="xl">
        <Group justify="space-between" align="flex-end" wrap="wrap">
          <div>
            <Title order={1} fz={36} fw={400} mb={4}>
              Lịch học & lịch thi
            </Title>
            <Text fz={14} c={colors.textMuted}>
              {activeSchedule.length} học phần{semester ? ` · ${formatSemester(semester)}` : ''}
            </Text>
          </div>
          <Group gap="sm" align="flex-end" wrap="wrap">
            <Select
              label="Học kỳ"
              value={semester ?? 'all'}
              onChange={(value) => setSemester(value === 'all' ? null : value)}
              data={[{ value: 'all', label: 'Tất cả học kỳ' }, ...semesters.map((value) => ({ value, label: formatSemester(value) }))]}
              w={220}
            />
            <SegmentedControl
              value={view}
              onChange={(value) => setView(value as 'list' | 'grid' | 'exams')}
              data={[
                { value: 'list', label: 'Danh sách' },
                { value: 'grid', label: 'Thời khóa biểu' },
                { value: 'exams', label: 'Lịch thi' },
              ]}
              size="sm"
              aria-label="Chọn kiểu xem lịch"
            />
          </Group>
        </Group>

        {activeSchedule.length === 0 ? (
          <Card radius="md" padding="lg">
            <Text c={colors.textMuted}>Bạn chưa có học phần nào. Hãy xem danh mục để đăng ký.</Text>
          </Card>
        ) : view === 'list' ? (
          <Card padding={0} radius="md" style={{ overflow: 'hidden' }}>
            <Table.ScrollContainer minWidth={600}>
              <Table verticalSpacing="sm" styles={{ thead: { background: colors.tableHead } }}>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Học phần</Table.Th>
                    <Table.Th>Giảng viên</Table.Th>
                    <Table.Th>Lịch học</Table.Th>
                    <Table.Th>Trạng thái</Table.Th>
                    <Table.Th />
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {activeSchedule.map((item) => (
                    <Table.Tr key={item.enrollmentId}>
                      <Table.Td>
                        <Text fw={600} fz={14}>
                          {item.courseCode}
                        </Text>
                        <Text fz={12.5} c={colors.textMuted}>
                          {item.courseTitle}
                        </Text>
                      </Table.Td>
                      <Table.Td>{item.instructorName}</Table.Td>
                      <Table.Td>
                        {formatDays(item.scheduleDays)} · {formatTimeRange(item.startTime, item.endTime)}
                      </Table.Td>
                      <Table.Td>
                        <EnrollmentStatusBadge status={item.status} />
                      </Table.Td>
                      <Table.Td>
                        <Button size="xs" variant="default" onClick={() => setDropTarget(item)}>
                          Hủy đăng ký
                        </Button>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>
        ) : view === 'grid' ? (
          <Card padding={0} radius="md" style={{ overflow: 'hidden' }}>
            <Table.ScrollContainer minWidth={700}>
              <Table withTableBorder withColumnBorders verticalSpacing="sm" styles={{ thead: { background: colors.tableHead } }}>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Giờ</Table.Th>
                    {DAYS.map((day) => (
                      <Table.Th key={day.value}>{day.label}</Table.Th>
                    ))}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {gridGroups.map((group) => (
                    <Table.Tr key={`${group.startTime}-${group.endTime}`}>
                      <Table.Td>
                        <Text fz={13} c={colors.textMuted}>
                          {formatTimeRange(group.startTime, group.endTime)}
                        </Text>
                      </Table.Td>
                      {DAYS.map((day) => {
                        const match = group.items.find((item) =>
                          item.scheduleDays.split(',').some((value) => value.trim() === day.value),
                        );
                        return (
                          <Table.Td key={day.value}>
                            {match && (
                              <Text fz={13} fw={600} c={colors.brand}>
                                {match.courseCode}
                              </Text>
                            )}
                          </Table.Td>
                        );
                      })}
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>
        ) : examSchedule.length === 0 ? (
          <Card radius="md" padding="lg">
            <Text c={colors.textMuted}>
              {activeSchedule.some((item) => item.status === 'Enrolled')
                ? 'Nhà trường chưa công bố lịch thi cho các học phần đã đăng ký trong học kỳ này.'
                : 'Bạn chưa có học phần đã ghi danh trong học kỳ này.'}
            </Text>
          </Card>
        ) : (
          <Card padding={0} radius="md" style={{ overflow: 'hidden' }}>
            <Table.ScrollContainer minWidth={620}>
              <Table verticalSpacing="sm" styles={{ thead: { background: colors.tableHead } }}>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Ngày thi</Table.Th>
                    <Table.Th>Ca thi</Table.Th>
                    <Table.Th>Học phần</Table.Th>
                    <Table.Th>Phòng thi</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {examSchedule.map((item) => (
                    <Table.Tr key={item.enrollmentId}>
                      <Table.Td>{formatExamDate(item.examDate!)}</Table.Td>
                      <Table.Td>
                        {item.examStartTime && item.examEndTime
                          ? formatTimeRange(item.examStartTime, item.examEndTime)
                          : 'Chưa công bố'}
                      </Table.Td>
                      <Table.Td>
                        <Text fw={600} fz={14}>{item.courseCode}</Text>
                        <Text fz={12.5} c={colors.textMuted}>{item.courseTitle}</Text>
                      </Table.Td>
                      <Table.Td>{item.examRoom ?? 'Chưa công bố'}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>
        )}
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

function groupByTimeRange(items: ScheduleItem[]) {
  const groups = new Map<string, { startTime: string; endTime: string; items: ScheduleItem[] }>();
  for (const item of items) {
    const key = `${item.startTime}-${item.endTime}`;
    const group = groups.get(key);
    if (group) {
      group.items.push(item);
    } else {
      groups.set(key, { startTime: item.startTime, endTime: item.endTime, items: [item] });
    }
  }
  return Array.from(groups.values()).sort((a, b) => a.startTime.localeCompare(b.startTime));
}

function getSortedSemesters(items: ScheduleItem[]): string[] {
  const seasonRank = (semester: string) => {
    if (/spring|xuân/i.test(semester)) return 1;
    if (/summer|hè/i.test(semester)) return 2;
    if (/fall|thu/i.test(semester)) return 3;
    return 0;
  };
  const yearOf = (semester: string) => Number(semester.match(/\d{4}/)?.[0] ?? 0);
  return [...new Set(items.map((item) => item.semester))].sort((a, b) =>
    yearOf(b) - yearOf(a) || seasonRank(b) - seasonRank(a) || a.localeCompare(b),
  );
}

function formatExamDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })
    .format(new Date(year, month - 1, day));
}
