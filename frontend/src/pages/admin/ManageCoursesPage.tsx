import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Container, Group, Loader, Modal, Stack, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { isAxiosError } from 'axios';
import {
  createCourse,
  deleteCourse,
  getCourses,
  updateCourse,
  type CoursePayload,
  type CourseResponse,
} from '../../api/courses';
import { getSections, type SectionResponse } from '../../api/sections';
import { CourseFormModal } from '../../components/admin/CourseFormModal';
import { colors } from '../../theme';

const COLUMNS = 'minmax(80px,.7fr) minmax(120px,2fr) minmax(100px,1.3fr) 44px minmax(110px,1.2fr) 118px';

function enrollmentRatio(courseId: number, sections: SectionResponse[]): { taken: number; capacity: number } {
  const courseSections = sections.filter((s) => s.courseId === courseId);
  return {
    taken: courseSections.reduce((sum, s) => sum + s.seatsTaken, 0),
    capacity: courseSections.reduce((sum, s) => sum + s.capacity, 0),
  };
}

export function ManageCoursesPage() {
  const [courses, setCourses] = useState<CourseResponse[] | null>(null);
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [formOpened, setFormOpened] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CourseResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCourses = useCallback(() => {
    getCourses(search.trim() ? { search: search.trim() } : {})
      .then(setCourses)
      .catch(() => setError('Không tải được danh sách học phần. Vui lòng thử lại sau.'));
  }, [search]);

  useEffect(() => {
    const timeout = setTimeout(loadCourses, 300);
    return () => clearTimeout(timeout);
  }, [loadCourses]);

  useEffect(() => {
    getSections().then(setSections).catch(() => {});
  }, [courses]);

  const openAddForm = () => {
    setEditingCourse(null);
    setFormOpened(true);
  };

  const openEditForm = (course: CourseResponse) => {
    setEditingCourse(course);
    setFormOpened(true);
  };

  const handleFormSubmit = async (values: CoursePayload) => {
    try {
      if (editingCourse) {
        await updateCourse(editingCourse.id, values);
        notifications.show({ title: 'Đã cập nhật học phần', message: `Đã cập nhật ${values.code}.`, color: 'teal' });
      } else {
        await createCourse(values);
        notifications.show({ title: 'Đã thêm học phần', message: `Đã thêm ${values.code} vào danh mục.`, color: 'teal' });
      }
      loadCourses();
    } catch (err) {
      const message = isAxiosError(err) && err.response?.data?.message ? err.response.data.message : 'Không thể lưu học phần.';
      notifications.show({ title: 'Lưu thất bại', message, color: 'red' });
      throw err;
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCourse(deleteTarget.id);
      notifications.show({ title: 'Đã xóa học phần', message: `Đã xóa ${deleteTarget.code}.`, color: 'teal' });
      setDeleteTarget(null);
      loadCourses();
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Không thể xóa học phần.';
      notifications.show({ title: 'Xóa thất bại', message, color: 'red' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Container size="lg" py="xl">
      <Stack gap={20}>
        <Group justify="space-between" align="flex-end">
          <div>
            <Title order={1} fz={32} fw={400} mb={4}>
              Quản lý học phần
            </Title>
            <Text fz={13.5} c={colors.textMuted}>
              {courses ? `${courses.length} học phần trong danh mục` : ' '}
            </Text>
          </div>
          <Button color="brand" onClick={openAddForm}>
            + Thêm học phần
          </Button>
        </Group>

        <TextInput
          placeholder="Tìm học phần"
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          maw={340}
        />

        {error && (
          <Alert color="red" variant="light">
            {error}
          </Alert>
        )}

        {courses === null ? (
          <Group justify="center" py={60}>
            <Loader />
          </Group>
        ) : courses.length === 0 ? (
          <Card radius="md" padding="lg">
            <Text c={colors.textMuted}>Không tìm thấy học phần nào.</Text>
          </Card>
        ) : (
          <Card padding={0} radius="md" style={{ overflowX: 'auto' }}>
            <div
              style={{
                display: 'grid',
                minWidth: 640,
                gridTemplateColumns: COLUMNS,
                gap: 12,
                padding: '11px 18px',
                background: colors.tableHead,
                borderBottom: `1px solid ${colors.cardBorder}`,
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: '.06em',
                textTransform: 'uppercase',
                color: colors.textMuted,
              }}
            >
              <div>Mã học phần</div>
              <div>Tên học phần</div>
              <div>Khoa</div>
              <div>TC</div>
              <div>Đăng ký</div>
              <div style={{ textAlign: 'right' }}>Thao tác</div>
            </div>
            {courses.map((course, i) => {
              const { taken, capacity } = enrollmentRatio(course.id, sections);
              const pct = capacity > 0 ? Math.round((taken / capacity) * 100) : 0;
              return (
                <div
                  key={course.id}
                  className="list-row"
                  style={{
                    display: 'grid',
                    minWidth: 640,
                    gridTemplateColumns: COLUMNS,
                    gap: 12,
                    padding: '13px 18px',
                    borderBottom: i === courses.length - 1 ? 'none' : `1px solid ${colors.divider}`,
                    alignItems: 'center',
                    fontSize: 13.5,
                  }}
                >
                  <div style={{ fontWeight: 600, color: colors.brand, fontSize: 12.5 }}>{course.code}</div>
                  <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{course.title}</div>
                  <div style={{ color: colors.textMuted, fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {course.departmentName}
                  </div>
                  <div style={{ color: colors.textMuted }}>{course.credits}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, height: 5, background: colors.divider, borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: colors.brand }} />
                    </div>
                    <span style={{ fontSize: 11.5, color: colors.textMuted, whiteSpace: 'nowrap' }}>
                      {capacity > 0 ? `${taken}/${capacity}` : 'Chưa mở lớp'}
                    </span>
                  </div>
                  <Group gap={6} justify="flex-end">
                    <Button size="xs" variant="default" onClick={() => openEditForm(course)}>
                      Sửa
                    </Button>
                    <Button size="xs" variant="default" color="red" onClick={() => setDeleteTarget(course)}>
                      Xóa
                    </Button>
                  </Group>
                </div>
              );
            })}
          </Card>
        )}
      </Stack>

      <CourseFormModal
        opened={formOpened}
        onClose={() => setFormOpened(false)}
        onSubmit={handleFormSubmit}
        initialValues={
          editingCourse
            ? {
                code: editingCourse.code,
                title: editingCourse.title,
                credits: editingCourse.credits,
                description: editingCourse.description,
                departmentId: editingCourse.departmentId,
              }
            : undefined
        }
      />

      <Modal opened={deleteTarget !== null} onClose={() => setDeleteTarget(null)} title="Xóa học phần" centered>
        <Stack gap="md">
          <Text>
            Bạn có chắc muốn xóa <strong>{deleteTarget?.code}</strong> - {deleteTarget?.title}?
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setDeleteTarget(null)}>
              Hủy
            </Button>
            <Button color="red" loading={deleting} onClick={handleDelete}>
              Xóa
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  );
}
