import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Container, Group, Loader, Modal, Stack, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { isAxiosError } from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { getCourse, type CourseDetailResponse, type CourseSectionSummary } from '../api/courses';
import { enrollInSection } from '../api/enrollments';
import { useAuth } from '../auth/useAuth';
import { colors } from '../theme';
import { formatDays, formatSemester, formatTimeRange } from '../utils/format';

type ModalState =
  | { kind: 'confirm'; section: CourseSectionSummary }
  | { kind: 'waitlist-ask'; section: CourseSectionSummary }
  | { kind: 'enrolled'; section: CourseSectionSummary }
  | { kind: 'waitlisted'; section: CourseSectionSummary };

function IconCircle({ glyph, bg, fg }: { glyph: string; bg: string; fg: string }) {
  return (
    <div
      style={{
        width: 40,
        height: 40,
        borderRadius: 10,
        background: bg,
        color: fg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 19,
        fontWeight: 700,
        marginBottom: 16,
      }}
    >
      {glyph}
    </div>
  );
}

function MetaBox({ rows }: { rows: [string, string][] }) {
  return (
    <div style={{ background: colors.tableHead, border: `1px solid ${colors.divider}`, borderRadius: 10, padding: '14px 16px', marginBottom: 22 }}>
      {rows.map(([k, v]) => (
        <Group key={k} justify="space-between" gap={16} py={3}>
          <Text fz={13} c={colors.textMuted}>
            {k}
          </Text>
          <Text fz={13} fw={600}>
            {v}
          </Text>
        </Group>
      ))}
    </div>
  );
}

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [course, setCourse] = useState<CourseDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadCourse = useCallback(() => {
    if (!id) return;
    getCourse(Number(id))
      .then(setCourse)
      .catch((err) => {
        if (isAxiosError(err) && err.response?.status === 404) {
          setError('Không tìm thấy học phần này.');
        } else {
          setError('Không tải được thông tin học phần. Vui lòng thử lại sau.');
        }
      });
  }, [id]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const startRegister = (section: CourseSectionSummary) => {
    setModal(section.seatsAvailable > 0 ? { kind: 'confirm', section } : { kind: 'waitlist-ask', section });
  };

  const submitRegister = async (section: CourseSectionSummary) => {
    setSubmitting(true);
    try {
      const result = await enrollInSection(section.id);
      setModal(result.status === 'Waitlisted' ? { kind: 'waitlisted', section } : { kind: 'enrolled', section });
      loadCourse();
    } catch (err) {
      setModal(null);
      const message =
        isAxiosError(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Không thể đăng ký lớp học phần. Vui lòng thử lại.';
      notifications.show({ title: 'Đăng ký thất bại', message, color: 'red' });
    } finally {
      setSubmitting(false);
    }
  };

  if (error) {
    return (
      <Container size="md" py="xl">
        <Alert color="red" variant="light">
          {error}
        </Alert>
      </Container>
    );
  }

  if (!course) {
    return (
      <Container size="md" py={80}>
        <Group justify="center">
          <Loader />
        </Group>
      </Container>
    );
  }

  return (
    <Container size="lg" py="xl">
      <Button variant="subtle" onClick={() => navigate(-1)} pl={0} c={colors.textMuted} mb={20}>
        ← Quay lại danh mục
      </Button>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.7fr) minmax(0,1fr)', gap: 28, alignItems: 'start' }}>
        <Card radius="lg" padding={34}>
          <Group gap={12} mb={12}>
            <Text fz={12.5} fw={700} c={colors.brand} style={{ letterSpacing: '.05em' }}>
              {course.code}
            </Text>
          </Group>
          <Title order={1} fz={38} fw={400} lh={1.12} mb={10}>
            {course.title}
          </Title>
          <Text fz={15} lh={1.6} c={colors.textSecondary} maw="62ch" mb={26}>
            {course.description}
          </Text>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 1, background: colors.divider, border: `1px solid ${colors.divider}`, borderRadius: 10, overflow: 'hidden' }}>
            {[
              ['Khoa', course.departmentName],
              ['Tín chỉ', String(course.credits)],
              ['Học phần tiên quyết', course.prerequisiteCodes.length > 0 ? course.prerequisiteCodes.join(', ') : 'Không có'],
              ['Số lớp đang mở', String(course.sections.length)],
            ].map(([label, value]) => (
              <div key={label} style={{ background: '#fff', padding: '16px 18px' }}>
                <Text fz={11} fw={600} tt="uppercase" c={colors.textMuted} mb={5} style={{ letterSpacing: '.07em' }}>
                  {label}
                </Text>
                <Text fz={14.5} fw={500}>
                  {value}
                </Text>
              </div>
            ))}
          </div>
        </Card>

        <Stack gap={16} style={{ position: 'sticky', top: 84 }}>
          <Card radius="lg" padding={22}>
            <Text fz={13} fw={600} mb={14}>
              Lớp học phần
            </Text>

            {course.sections.length === 0 ? (
              <Text c={colors.textMuted} fz={13.5}>
                Hiện chưa có lớp học phần nào được mở.
              </Text>
            ) : (
              course.sections.map((section, i) => (
                <div
                  key={section.id}
                  style={{
                    paddingTop: i === 0 ? 0 : 14,
                    marginTop: i === 0 ? 0 : 14,
                    borderTop: i === 0 ? 'none' : `1px solid ${colors.divider}`,
                  }}
                >
                  <Group justify="space-between" align="flex-start" mb={6}>
                    <Text fz={13.5} fw={600}>
                      {section.instructorName}
                    </Text>
                    <Text fz={12.5} c={colors.textMuted} style={{ whiteSpace: 'nowrap' }}>
                      {section.seatsAvailable > 0
                        ? `Còn ${section.seatsAvailable}/${section.capacity} chỗ`
                        : `Hết chỗ · ${section.capacity} sinh viên đã đăng ký`}
                    </Text>
                  </Group>
                  <Text fz={12.5} c={colors.textMuted} mb={10}>
                    {formatSemester(section.semester)} · {formatDays(section.scheduleDays)} · {formatTimeRange(section.startTime, section.endTime)}
                  </Text>
                  <div style={{ height: 6, borderRadius: 999, background: colors.divider, overflow: 'hidden', marginBottom: 10 }}>
                    <div
                      style={{
                        width: `${Math.round(((section.capacity - section.seatsAvailable) / section.capacity) * 100)}%`,
                        height: '100%',
                        background: section.seatsAvailable > 0 ? colors.brand : colors.danger.fg,
                      }}
                    />
                  </div>
                  {user?.role === 'Student' && (
                    <Button
                      fullWidth
                      size="sm"
                      color={section.seatsAvailable > 0 ? 'brand' : 'dark'}
                      onClick={() => startRegister(section)}
                    >
                      {section.seatsAvailable > 0 ? 'Đăng ký lớp này' : 'Vào danh sách chờ'}
                    </Button>
                  )}
                </div>
              ))
            )}
          </Card>
        </Stack>
      </div>

      <Modal opened={modal !== null} onClose={() => (submitting ? undefined : setModal(null))} centered size={460} withCloseButton={false}>
        {modal?.kind === 'confirm' && (
          <>
            <IconCircle glyph="✓" bg={colors.success.bg} fg={colors.success.fg} />
            <Title order={2} fz={26} fw={400} mb={8}>
              Xác nhận đăng ký
            </Title>
            <Text fz={14} lh={1.55} c={colors.textSecondary} mb={22}>
              Bạn sắp đăng ký lớp học phần {course.code}.
            </Text>
            <MetaBox
              rows={[
                ['Học phần', `${course.code} — ${course.title}`],
                ['Giảng viên', modal.section.instructorName],
                ['Lịch học', `${formatDays(modal.section.scheduleDays)} · ${formatTimeRange(modal.section.startTime, modal.section.endTime)}`],
              ]}
            />
            <Group justify="flex-end" gap={10}>
              <Button variant="default" onClick={() => setModal(null)}>
                Hủy
              </Button>
              <Button color="brand" loading={submitting} onClick={() => submitRegister(modal.section)}>
                Xác nhận đăng ký
              </Button>
            </Group>
          </>
        )}

        {modal?.kind === 'waitlist-ask' && (
          <>
            <IconCircle glyph="◷" bg={colors.warning.bg} fg={colors.warning.fg} />
            <Title order={2} fz={26} fw={400} mb={8}>
              Lớp học phần đã đủ chỗ
            </Title>
            <Text fz={14} lh={1.55} c={colors.textSecondary} mb={22}>
              Lớp đã đủ {modal.section.capacity} chỗ. Bạn có thể vào danh sách chờ; hệ thống sẽ tự động đăng ký
              nếu có chỗ trống.
            </Text>
            <Group justify="flex-end" gap={10}>
              <Button variant="default" onClick={() => setModal(null)}>
                Hủy
              </Button>
              <Button color="dark" loading={submitting} onClick={() => submitRegister(modal.section)}>
                Vào danh sách chờ
              </Button>
            </Group>
          </>
        )}

        {modal?.kind === 'enrolled' && (
          <>
            <IconCircle glyph="✓" bg={colors.brand} fg="#fff" />
            <Title order={2} fz={26} fw={400} mb={8}>
              Đăng ký thành công
            </Title>
            <Text fz={14} lh={1.55} c={colors.textSecondary} mb={22}>
              Đã thêm {course.code} vào lịch học của bạn.
            </Text>
            <Group justify="flex-end">
              <Button color="brand" onClick={() => navigate('/schedule')}>
                Xem lịch học
              </Button>
            </Group>
          </>
        )}

        {modal?.kind === 'waitlisted' && (
          <>
            <IconCircle glyph="◷" bg={colors.warning.bg} fg={colors.warning.fg} />
            <Title order={2} fz={26} fw={400} mb={8}>
              Bạn đã vào danh sách chờ
            </Title>
            <Text fz={14} lh={1.55} c={colors.textSecondary} mb={22}>
              Hệ thống sẽ tự động đăng ký {course.code} cho bạn nếu có chỗ trống.
            </Text>
            <Group justify="flex-end">
              <Button color="brand" onClick={() => navigate('/schedule')}>
                Xem lịch học
              </Button>
            </Group>
          </>
        )}
      </Modal>
    </Container>
  );
}
