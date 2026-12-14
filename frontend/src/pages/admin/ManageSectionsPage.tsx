import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Container, Group, Loader, Modal, Stack, Table, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { isAxiosError } from 'axios';
import {
  createSection,
  deleteSection,
  getSections,
  updateSection,
  type SectionResponse,
} from '../../api/sections';
import { SectionFormModal, type SectionFormValues } from '../../components/admin/SectionFormModal';
import { colors } from '../../theme';
import { formatDays, formatSemester, formatTimeRange, toApiTime, toInputTime } from '../../utils/format';

export function ManageSectionsPage() {
  const [sections, setSections] = useState<SectionResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [formOpened, setFormOpened] = useState(false);
  const [editingSection, setEditingSection] = useState<SectionResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SectionResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadSections = useCallback(() => {
    getSections()
      .then(setSections)
      .catch(() => setError('Không tải được danh sách lớp học phần. Vui lòng thử lại sau.'));
  }, []);

  useEffect(() => {
    loadSections();
  }, [loadSections]);

  const openAddForm = () => {
    setEditingSection(null);
    setFormOpened(true);
  };

  const openEditForm = (section: SectionResponse) => {
    setEditingSection(section);
    setFormOpened(true);
  };

  const handleFormSubmit = async (values: SectionFormValues) => {
    const scheduleDays = values.days.join(',');
    const examSchedule = {
      examDate: values.examDate || null,
      examStartTime: values.examStartTime ? toApiTime(values.examStartTime) : null,
      examEndTime: values.examEndTime ? toApiTime(values.examEndTime) : null,
      examRoom: values.examRoom.trim() || null,
    };
    try {
      if (editingSection) {
        await updateSection(editingSection.id, {
          instructorId: values.instructorId,
          semester: values.semester,
          capacity: values.capacity,
          scheduleDays,
          startTime: toApiTime(values.startTime),
          endTime: toApiTime(values.endTime),
          ...examSchedule,
        });
        notifications.show({ title: 'Đã cập nhật lớp học phần', message: 'Thông tin lớp học phần đã được cập nhật.', color: 'teal' });
      } else {
        await createSection({
          courseId: values.courseId,
          instructorId: values.instructorId,
          semester: values.semester,
          capacity: values.capacity,
          scheduleDays,
          startTime: toApiTime(values.startTime),
          endTime: toApiTime(values.endTime),
          ...examSchedule,
        });
        notifications.show({ title: 'Đã thêm lớp học phần', message: 'Lớp học phần đã được thêm.', color: 'teal' });
      }
      loadSections();
    } catch (err) {
      const message = isAxiosError(err) && err.response?.data?.message ? err.response.data.message : 'Không thể lưu lớp học phần.';
      notifications.show({ title: 'Lưu thất bại', message, color: 'red' });
      throw err;
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSection(deleteTarget.id);
      notifications.show({ title: 'Đã xóa lớp học phần', message: 'Lớp học phần đã được xóa.', color: 'teal' });
      setDeleteTarget(null);
      loadSections();
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Không thể xóa lớp học phần.';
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
              Quản lý lớp học phần
            </Title>
            <Text fz={13.5} c={colors.textMuted}>
              Phân công giảng viên, lịch học và sĩ số
            </Text>
          </div>
          <Button color="brand" onClick={openAddForm}>
            + Thêm lớp học phần
          </Button>
        </Group>

        {error && (
          <Alert color="red" variant="light">
            {error}
          </Alert>
        )}

        {sections === null ? (
          <Group justify="center" py={60}>
            <Loader />
          </Group>
        ) : sections.length === 0 ? (
          <Card radius="md" padding="lg">
            <Text c={colors.textMuted}>Chưa có lớp học phần nào.</Text>
          </Card>
        ) : (
          <Card padding={0} radius="md" style={{ overflow: 'hidden' }}>
            <Table.ScrollContainer minWidth={980}>
              <Table verticalSpacing="sm" styles={{ thead: { background: colors.tableHead } }}>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Học phần</Table.Th>
                    <Table.Th>Giảng viên</Table.Th>
                    <Table.Th>Học kỳ</Table.Th>
                    <Table.Th>Lịch học</Table.Th>
                    <Table.Th>Lịch thi</Table.Th>
                    <Table.Th>Sĩ số</Table.Th>
                    <Table.Th />
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {sections.map((section) => (
                    <Table.Tr key={section.id}>
                      <Table.Td>
                        <Text fz={12.5} fw={600} c={colors.brand}>
                          {section.courseCode}
                        </Text>
                        <Text fz={13.5}>{section.courseTitle}</Text>
                      </Table.Td>
                      <Table.Td>{section.instructorName}</Table.Td>
                      <Table.Td>{formatSemester(section.semester)}</Table.Td>
                      <Table.Td>
                        {formatDays(section.scheduleDays)} · {formatTimeRange(section.startTime, section.endTime)}
                      </Table.Td>
                      <Table.Td>
                        {section.examDate ? (
                          <>
                            <Text fz={13}>{new Date(`${section.examDate}T00:00:00`).toLocaleDateString('vi-VN')}</Text>
                            <Text fz={12} c={colors.textMuted}>
                              {section.examStartTime && section.examEndTime
                                ? formatTimeRange(section.examStartTime, section.examEndTime)
                                : 'Chưa có giờ thi'}
                              {section.examRoom ? ` · ${section.examRoom}` : ''}
                            </Text>
                          </>
                        ) : (
                          <Text fz={12.5} c={colors.textMuted}>Chưa công bố</Text>
                        )}
                      </Table.Td>
                      <Table.Td>
                        {section.seatsTaken}/{section.capacity}
                      </Table.Td>
                      <Table.Td>
                        <Group gap="xs">
                          <Button size="xs" variant="default" onClick={() => openEditForm(section)}>
                            Sửa
                          </Button>
                          <Button size="xs" variant="default" color="red" onClick={() => setDeleteTarget(section)}>
                            Xóa
                          </Button>
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>
        )}
      </Stack>

      <SectionFormModal
        opened={formOpened}
        onClose={() => setFormOpened(false)}
        onSubmit={handleFormSubmit}
        lockCourse={editingSection !== null}
        initialValues={
          editingSection
            ? {
                courseId: editingSection.courseId,
                instructorId: editingSection.instructorId,
                semester: editingSection.semester,
                capacity: editingSection.capacity,
                days: editingSection.scheduleDays.split(',').map((d) => d.trim()).filter(Boolean),
                startTime: toInputTime(editingSection.startTime),
                endTime: toInputTime(editingSection.endTime),
                examDate: editingSection.examDate ?? '',
                examStartTime: editingSection.examStartTime ? toInputTime(editingSection.examStartTime) : '',
                examEndTime: editingSection.examEndTime ? toInputTime(editingSection.examEndTime) : '',
                examRoom: editingSection.examRoom ?? '',
              }
            : undefined
        }
      />

      <Modal opened={deleteTarget !== null} onClose={() => setDeleteTarget(null)} title="Xóa lớp học phần" centered>
        <Stack gap="md">
          <Text>
            Bạn có chắc muốn xóa lớp học phần của <strong>{deleteTarget?.courseCode}</strong>?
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
