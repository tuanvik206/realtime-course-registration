import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Group,
  Loader,
  Modal,
  Progress,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { isAxiosError } from 'axios';
import { useNavigate } from 'react-router-dom';
import { enrollInSection } from '../api/enrollments';
import { getSections, type SectionResponse } from '../api/sections';
import { getStudentSchedule, type ScheduleItem } from '../api/students';
import { useAuth } from '../auth/useAuth';
import { colors } from '../theme';
import { formatDays, formatSemester, formatTimeRange } from '../utils/format';

export function CourseRegistrationPage() {
  const { user } = useAuth();
  const studentId = user?.studentId;
  const navigate = useNavigate();
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [semester, setSemester] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState<SectionResponse | null>(null);

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    const fetchData = async () => {
      try {
        const [sectionData, scheduleData] = await Promise.all([
          getSections(),
          getStudentSchedule(studentId),
        ]);
        if (!active) return;
        setSections(sectionData);
        setSchedule(scheduleData);
        setError(null);
        const terms = getSortedSemesters(sectionData);
        setSemester((current) => current && terms.includes(current) ? current : terms[0] ?? null);
      } catch {
        if (active) setError('Không tải được danh sách lớp học phần. Vui lòng thử lại sau.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchData();
    return () => { active = false; };
  }, [studentId, reloadVersion]);

  const refreshData = useCallback(async () => {
    if (!studentId) return;
    try {
      const [sectionData, scheduleData] = await Promise.all([
        getSections(),
        getStudentSchedule(studentId),
      ]);
      setSections(sectionData);
      setSchedule(scheduleData);
      setError(null);
      const terms = getSortedSemesters(sectionData);
      setSemester((current) => current && terms.includes(current) ? current : terms[0] ?? null);
    } catch {
      setError('Không tải được danh sách lớp học phần. Vui lòng thử lại sau.');
    }
  }, [studentId]);

  const terms = getSortedSemesters(sections);
  const currentSemesterSchedule = schedule.filter((item) => item.semester === semester);
  const enrolledCredits = currentSemesterSchedule
    .filter((item) => item.status === 'Enrolled')
    .reduce((total, item) => total + item.credits, 0);
  const currentEnrollments = new Map(
    schedule
      .filter((item) => item.status !== 'Dropped')
      .map((item) => [item.sectionId, item]),
  );
  const normalizedSearch = search.trim().toLocaleLowerCase('vi');
  const visibleSections = sections
    .filter((section) => !semester || section.semester === semester)
    .filter((section) => !normalizedSearch ||
      `${section.courseCode} ${section.courseTitle} ${section.instructorName}`
        .toLocaleLowerCase('vi')
        .includes(normalizedSearch))
    .sort((a, b) => a.courseCode.localeCompare(b.courseCode) || a.id - b.id);

  const submitRegistration = async () => {
    if (!selectedSection) return;
    setSubmitting(true);
    try {
      const result = await enrollInSection(selectedSection.id);
      notifications.show({
        title: result.status === 'Waitlisted' ? 'Đã vào danh sách chờ' : 'Đăng ký thành công',
        message: result.status === 'Waitlisted'
          ? `${selectedSection.courseCode} sẽ được tự động thêm vào lịch khi có chỗ trống.`
          : `${selectedSection.courseCode} đã được thêm vào thời khóa biểu của bạn.`,
        color: result.status === 'Waitlisted' ? 'yellow' : 'teal',
      });
      setSelectedSection(null);
      await refreshData();
    } catch (err) {
      const message = isAxiosError(err) && err.response?.data?.message
        ? err.response.data.message
        : 'Không thể đăng ký lớp học phần. Vui lòng thử lại.';
      notifications.show({ title: 'Đăng ký thất bại', message, color: 'red' });
      await refreshData();
    } finally {
      setSubmitting(false);
    }
  };

  if (!user?.studentId) {
    return (
      <Container size="lg" py="xl">
        <Text c={colors.textMuted}>Chức năng này dành cho tài khoản sinh viên.</Text>
      </Container>
    );
  }

  return (
    <Container size="lg" py="xl">
      <Stack gap="xl">
        <Group justify="space-between" align="flex-end" wrap="wrap">
          <div>
            <Title order={1} fz={36} fw={400} mb={5}>Đăng ký tín chỉ</Title>
            <Text fz={14} c={colors.textMuted}>Chọn lớp theo học kỳ, kiểm tra lịch và số chỗ trước khi đăng ký.</Text>
          </div>
          <Button variant="default" onClick={() => navigate('/schedule')}>Xem lịch học & lịch thi</Button>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          <SummaryCard label="Học kỳ đang xem" value={semester ? formatSemester(semester) : 'Chưa có lớp mở'} />
          <SummaryCard label="Tín chỉ đã ghi danh" value={`${enrolledCredits}`} />
          <SummaryCard label="Lớp đang mở" value={`${visibleSections.length}`} />
        </SimpleGrid>

        <Group align="flex-end" grow wrap="wrap">
          <Select
            label="Học kỳ"
            placeholder="Chọn học kỳ"
            value={semester}
            onChange={setSemester}
            data={terms.map((value) => ({ value, label: formatSemester(value) }))}
            disabled={terms.length === 0}
            searchable
          />
          <TextInput
            label="Tìm học phần"
            placeholder="Nhập mã, tên môn hoặc giảng viên"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
        </Group>

        {error && (
          <Alert color="red" variant="light" title="Không thể tải dữ liệu">
            {error}
            <Button
              variant="subtle"
              size="xs"
              onClick={() => {
                setLoading(true);
                setError(null);
                setReloadVersion((version) => version + 1);
              }}
              ml="sm"
            >
              Thử lại
            </Button>
          </Alert>
        )}

        {loading ? (
          <Group justify="center" py={60}><Loader /></Group>
        ) : visibleSections.length === 0 ? (
          <Card padding="xl">
            <Stack align="center" gap="xs">
              <Text fw={600}>Không tìm thấy lớp học phần</Text>
              <Text fz={13} c={colors.textMuted} ta="center">
                Thử đổi học kỳ hoặc từ khóa tìm kiếm. Các lớp và thời gian mở đăng ký do nhà trường cập nhật.
              </Text>
            </Stack>
          </Card>
        ) : (
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            {visibleSections.map((section) => {
              const currentEnrollment = currentEnrollments.get(section.id);
              const duplicateCourse = schedule.find((item) =>
                item.status !== 'Dropped' && item.semester === section.semester &&
                item.courseCode === section.courseCode && item.sectionId !== section.id,
              );
              const conflict = findScheduleConflict(section, schedule);
              const occupiedPercent = section.capacity > 0
                ? Math.min(100, Math.round((section.seatsTaken / section.capacity) * 100))
                : 0;

              return (
                <Card key={section.id} padding="lg" radius="md">
                  <Stack gap="sm">
                    <Group justify="space-between" align="flex-start" wrap="nowrap">
                      <div>
                        <Text fz={12} fw={700} c={colors.brand}>{section.courseCode} · {section.credits} tín chỉ</Text>
                        <Text fz={17} fw={600} mt={3}>{section.courseTitle}</Text>
                      </div>
                      {currentEnrollment ? (
                        <Badge color={currentEnrollment.status === 'Enrolled' ? 'teal' : 'yellow'} variant="light">
                          {currentEnrollment.status === 'Enrolled' ? 'Đã đăng ký' : 'Đang chờ'}
                        </Badge>
                      ) : section.seatsAvailable > 0 ? (
                        <Badge color="teal" variant="light">Còn {section.seatsAvailable} chỗ</Badge>
                      ) : (
                        <Badge color="orange" variant="light">Đã đủ chỗ</Badge>
                      )}
                    </Group>

                    <Text fz={13} c={colors.textSecondary}>
                      {formatSemester(section.semester)} · {section.instructorName}
                    </Text>
                    <Text fz={13} c={colors.textSecondary}>
                      {formatDays(section.scheduleDays)} · {formatTimeRange(section.startTime, section.endTime)}
                    </Text>
                    <Progress value={occupiedPercent} color={section.seatsAvailable > 0 ? 'teal' : 'orange'} size="sm" />
                    <Text fz={12} c={colors.textMuted} mt={-6}>
                      {section.seatsTaken}/{section.capacity} sinh viên đã ghi danh
                    </Text>

                    {section.examDate && (
                      <Text fz={12.5} c={colors.textMuted}>
                        Thi: {formatExamDate(section.examDate)}
                        {section.examStartTime && section.examEndTime
                          ? ` · ${formatTimeRange(section.examStartTime, section.examEndTime)}`
                          : ''}
                        {section.examRoom ? ` · ${section.examRoom}` : ''}
                      </Text>
                    )}

                    {duplicateCourse ? (
                      <Alert color="yellow" variant="light" p="sm">
                        Bạn đã chọn một lớp khác của học phần này trong học kỳ.
                      </Alert>
                    ) : conflict ? (
                      <Alert color="red" variant="light" p="sm">
                        Trùng lịch với {conflict.courseCode} ({formatDays(conflict.scheduleDays)}, {formatTimeRange(conflict.startTime, conflict.endTime)}).
                      </Alert>
                    ) : null}

                    {currentEnrollment ? (
                      <Button variant="default" onClick={() => navigate('/schedule')}>
                        Mở thời khóa biểu
                      </Button>
                    ) : (
                      <Button
                        color={section.seatsAvailable > 0 ? 'brand' : 'dark'}
                        disabled={Boolean(duplicateCourse || conflict)}
                        onClick={() => setSelectedSection(section)}
                      >
                        {duplicateCourse || conflict
                          ? 'Không thể chọn lớp này'
                          : section.seatsAvailable > 0 ? 'Đăng ký lớp này' : 'Vào danh sách chờ'}
                      </Button>
                    )}
                  </Stack>
                </Card>
              );
            })}
          </SimpleGrid>
        )}
      </Stack>

      <Modal
        opened={selectedSection !== null}
        onClose={() => (submitting ? undefined : setSelectedSection(null))}
        title={selectedSection?.seatsAvailable ? 'Xác nhận đăng ký' : 'Lớp đã đủ chỗ'}
        centered
      >
        <Stack gap="md">
          <Text fz={14} c={colors.textSecondary}>
            {selectedSection?.seatsAvailable
              ? 'Xác nhận thêm lớp học phần này vào kế hoạch học tập của bạn.'
              : 'Bạn có thể vào danh sách chờ. Hệ thống sẽ đăng ký tự động nếu có chỗ trống.'}
          </Text>
          {selectedSection && (
            <Card padding="md" style={{ background: colors.tableHead }}>
              <Text fw={700} c={colors.brand}>{selectedSection.courseCode} · {selectedSection.credits} tín chỉ</Text>
              <Text fz={14} fw={600} mt={4}>{selectedSection.courseTitle}</Text>
              <Text fz={13} c={colors.textMuted} mt={8}>
                {formatSemester(selectedSection.semester)} · {selectedSection.instructorName}
              </Text>
              <Text fz={13} c={colors.textMuted}>
                {formatDays(selectedSection.scheduleDays)} · {formatTimeRange(selectedSection.startTime, selectedSection.endTime)}
              </Text>
            </Card>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setSelectedSection(null)}>Quay lại</Button>
            <Button color="brand" loading={submitting} onClick={() => void submitRegistration()}>
              {selectedSection?.seatsAvailable ? 'Xác nhận đăng ký' : 'Vào danh sách chờ'}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card padding="md">
      <Text fz={11} fw={600} tt="uppercase" c={colors.textMuted} style={{ letterSpacing: '.06em' }}>{label}</Text>
      <Text fz={22} fw={600} mt={6}>{value}</Text>
    </Card>
  );
}

function getSortedSemesters(sections: SectionResponse[]): string[] {
  const seasonRank = (semester: string) => {
    if (/spring|xuân/i.test(semester)) return 1;
    if (/summer|hè/i.test(semester)) return 2;
    if (/fall|thu/i.test(semester)) return 3;
    return 0;
  };
  const yearOf = (semester: string) => Number(semester.match(/\d{4}/)?.[0] ?? 0);
  return [...new Set(sections.map((section) => section.semester))].sort((a, b) =>
    yearOf(b) - yearOf(a) || seasonRank(b) - seasonRank(a) || a.localeCompare(b),
  );
}

function findScheduleConflict(section: SectionResponse, schedule: ScheduleItem[]): ScheduleItem | undefined {
  const days = new Set(section.scheduleDays.split(',').map((day) => day.trim()));
  const start = section.startTime.slice(0, 5);
  const end = section.endTime.slice(0, 5);
  return schedule.find((item) => {
    if (item.status !== 'Enrolled' || item.semester !== section.semester || item.sectionId === section.id) return false;
    const sharesDay = item.scheduleDays.split(',').some((day) => days.has(day.trim()));
    const overlapsTime = start < item.endTime.slice(0, 5) && item.startTime.slice(0, 5) < end;
    return sharesDay && overlapsTime;
  });
}

function formatExamDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
    .format(new Date(year, month - 1, day));
}
