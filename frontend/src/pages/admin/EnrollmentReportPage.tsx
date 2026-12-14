import { useEffect, useState } from 'react';
import { Alert, Button, Card, Container, Group, Loader, Select, Stack, Table, Text, Title } from '@mantine/core';
import { getSectionEnrollments, getSections, type SectionEnrollmentResponse, type SectionResponse } from '../../api/sections';
import { EnrollmentStatusBadge } from '../../components/StatusBadge';
import { colors } from '../../theme';
import { formatSemester } from '../../utils/format';

function toCsv(rows: SectionEnrollmentResponse[]): string {
  const header = ['Sinh viên', 'Mã số sinh viên', 'Trạng thái', 'Ngày đăng ký'];
  const statusLabels: Record<SectionEnrollmentResponse['status'], string> = {
    Enrolled: 'Đã đăng ký',
    Waitlisted: 'Trong danh sách chờ',
    Dropped: 'Đã hủy',
  };
  const lines = rows.map((r) => [
    r.studentName,
    r.rollNo,
    statusLabels[r.status],
    new Date(r.registeredOn).toLocaleString('vi-VN'),
  ]);
  return [header, ...lines].map((line) => line.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n');
}

function downloadCsv(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function EnrollmentReportPage() {
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [enrollments, setEnrollments] = useState<SectionEnrollmentResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSections()
      .then(setSections)
      .catch(() => setError('Không tải được danh sách lớp học phần. Vui lòng thử lại sau.'));
  }, []);

  useEffect(() => {
    if (!selectedSectionId) {
      return;
    }

    let active = true;
    getSectionEnrollments(Number(selectedSectionId))
      .then((items) => {
        if (active) setEnrollments(items);
      })
      .catch(() => {
        if (active) setError('Không tải được báo cáo đăng ký. Vui lòng thử lại sau.');
      });

    return () => {
      active = false;
    };
  }, [selectedSectionId]);

  const handleSectionChange = (value: string | null) => {
    setError(null);
    setEnrollments(null);
    setSelectedSectionId(value);
  };

  const selectedSection = sections.find((s) => s.id === Number(selectedSectionId));
  const enrolledCount = enrollments?.filter((e) => e.status === 'Enrolled').length ?? 0;

  return (
    <Container size="lg" py="xl">
      <Stack gap={20}>
        <div>
          <Title order={1} fz={32} fw={400} mb={4}>
            {selectedSection ? `${selectedSection.courseCode} — ${selectedSection.courseTitle}` : 'Báo cáo đăng ký'}
          </Title>
          <Text fz={13.5} c={colors.textMuted}>
            {selectedSection
              ? `${selectedSection.instructorName} · ${enrolledCount} sinh viên đã đăng ký · ${formatSemester(selectedSection.semester)}`
              : 'Chọn lớp học phần để xem danh sách đã đăng ký và danh sách chờ'}
          </Text>
        </div>

        <Select
          placeholder="Chọn lớp học phần"
          nothingFoundMessage="Không tìm thấy lớp học phần"
          maw={420}
          data={sections.map((s) => ({
            value: String(s.id),
            label: `${s.courseCode} - ${formatSemester(s.semester)} (${s.instructorName})`,
          }))}
          value={selectedSectionId}
          onChange={handleSectionChange}
        />

        {error && (
          <Alert color="red" variant="light">
            {error}
          </Alert>
        )}

        {selectedSectionId && (
          <>
            {enrollments === null ? (
              <Group justify="center" py={40}>
                <Loader />
              </Group>
            ) : enrollments.length === 0 ? (
              <Card radius="md" padding="lg">
                <Text c={colors.textMuted}>Chưa có sinh viên đăng ký lớp học phần này.</Text>
              </Card>
            ) : (
              <Stack gap="sm">
                <Group justify="flex-end">
                  <Button
                    color="brand"
                    size="xs"
                    onClick={() =>
                      downloadCsv(`${selectedSection?.courseCode ?? 'lop-hoc-phan'}-danh-sach-dang-ky.csv`, toCsv(enrollments))
                    }
                  >
                    Xuất CSV
                  </Button>
                </Group>
                <Card padding={0} radius="md" style={{ overflow: 'hidden' }}>
                  <Table.ScrollContainer minWidth={600}>
                    <Table verticalSpacing="sm" styles={{ thead: { background: colors.tableHead } }}>
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Mã số sinh viên</Table.Th>
                          <Table.Th>Sinh viên</Table.Th>
                          <Table.Th>Trạng thái</Table.Th>
                          <Table.Th>Ngày đăng ký</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {enrollments.map((row) => (
                          <Table.Tr key={row.enrollmentId}>
                            <Table.Td ff="ui-monospace, Menlo, monospace" fz={12.5} c={colors.textMuted}>
                              {row.rollNo}
                            </Table.Td>
                            <Table.Td fw={500}>{row.studentName}</Table.Td>
                            <Table.Td>
                              <EnrollmentStatusBadge status={row.status} />
                            </Table.Td>
                            <Table.Td c={colors.textMuted}>{new Date(row.registeredOn).toLocaleString('vi-VN')}</Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  </Table.ScrollContainer>
                </Card>
              </Stack>
            )}
          </>
        )}
      </Stack>
    </Container>
  );
}
