import { useEffect, useState } from 'react';
import { Alert, Card, Container, Group, Loader, Select, SimpleGrid, Stack, Text, TextInput, Title } from '@mantine/core';
import { getDepartments, type DepartmentResponse } from '../api/departments';
import { getCourses, type CourseFilters, type CourseResponse } from '../api/courses';
import { CourseCard } from '../components/CourseCard';
import { colors } from '../theme';
import { Link } from 'react-router-dom';

export function CourseCatalogPage() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState<string | null>(null);
  const [credits, setCredits] = useState<string | null>(null);
  const [semester, setSemester] = useState('');

  useEffect(() => {
    getDepartments().then(setDepartments).catch(() => {});
  }, []);

  useEffect(() => {
    const filters: CourseFilters = {
      search: search.trim() || undefined,
      departmentId: departmentId ? Number(departmentId) : undefined,
      credits: credits ? Number(credits) : undefined,
      semester: semester.trim() || undefined,
    };

    let active = true;
    const timeout = setTimeout(() => {
      getCourses(filters)
        .then((items) => {
          if (!active) return;
          setCourses(items);
          setError(null);
        })
        .catch(() => {
          if (active) setError('Không tải được danh mục học phần. Vui lòng thử lại sau.');
        });
    }, 300);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [search, departmentId, credits, semester]);

  const segBtn = (active: boolean) => ({
    background: active ? colors.brand : '#fff',
    color: active ? '#fff' : colors.textMuted,
    border: 'none',
    padding: '9px 14px',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer' as const,
  });

  return (
    <Container size="lg" py="xl">
      <Stack gap="lg">
        <div>
          <Title order={1} fz={36} fw={400} mb={4}>
            Danh mục học phần
          </Title>
          <Text fz={14} c={colors.textMuted}>
              {courses ? `${courses.length} học phần` : ' '}
          </Text>
        </div>

        <Card radius="md" padding="md">
          <Group gap={12} wrap="wrap" align="flex-end">
            <TextInput
              placeholder="Tìm theo mã hoặc tên học phần"
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              style={{ flex: 1, minWidth: 240 }}
            />
            <Select
              placeholder="Tất cả khoa"
              nothingFoundMessage="Không tìm thấy khoa"
              clearable
              data={departments.map((d) => ({ value: String(d.id), label: d.name }))}
              value={departmentId}
              onChange={setDepartmentId}
            />
            <Select
              placeholder="Mọi số tín chỉ"
              nothingFoundMessage="Không tìm thấy kết quả"
              clearable
              data={['1', '2', '3', '4', '5']}
              value={credits}
              onChange={setCredits}
            />
            <TextInput
              placeholder="Học kỳ, ví dụ: Học kỳ Thu 2026"
              value={semester}
              onChange={(e) => setSemester(e.currentTarget.value)}
            />
            <Group gap={0} style={{ border: `1px solid ${colors.cardBorder}`, borderRadius: 8, overflow: 'hidden' }}>
              <button style={segBtn(view === 'grid')} onClick={() => setView('grid')}>
                Lưới
              </button>
              <button style={segBtn(view === 'list')} onClick={() => setView('list')}>
                Danh sách
              </button>
            </Group>
          </Group>
        </Card>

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
          <Card radius="md" padding={72} style={{ borderStyle: 'dashed', textAlign: 'center' }}>
            <Text fz={17} fw={600} mb={6}>
              Không tìm thấy học phần phù hợp
            </Text>
            <Text fz={13.5} c={colors.textMuted}>
              Hãy bỏ bớt bộ lọc hoặc thử tìm ở khoa khác.
            </Text>
          </Card>
        ) : view === 'grid' ? (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </SimpleGrid>
        ) : (
          <Card padding={0} radius="md" style={{ overflow: 'hidden' }}>
            {courses.map((course, i) => (
              <Link
                key={course.id}
                to={`/courses/${course.id}`}
                className="list-row"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 20,
                  padding: '15px 20px',
                  textDecoration: 'none',
                  color: 'inherit',
                  cursor: 'pointer',
                  borderBottom: i === courses.length - 1 ? 'none' : `1px solid ${colors.divider}`,
                }}
              >
                <Text fz={12.5} fw={700} c={colors.brand} w={86} style={{ flex: 'none' }}>
                  {course.code}
                </Text>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Text fz={14.5} fw={600}>
                    {course.title}
                  </Text>
                  <Text fz={12.5} c={colors.textMuted} mt={2}>
                    {course.departmentName}
                  </Text>
                </div>
                <Text fz={12.5} c={colors.textMuted} w={70} style={{ flex: 'none' }}>
                  {course.credits} tín chỉ
                </Text>
              </Link>
            ))}
          </Card>
        )}
      </Stack>
    </Container>
  );
}
