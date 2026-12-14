import { useEffect, useState } from 'react';
import { Alert, Card, Container, Group, Loader, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { BarChart } from '@mantine/charts';
import { getAdminStats, type AdminStatsResponse } from '../../api/admin';
import { getSections, type SectionResponse } from '../../api/sections';
import { colors } from '../../theme';
import { formatSemester } from '../../utils/format';

function formatShortDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'short' });
}

interface AttentionItem {
  title: string;
  sub: string;
  dotColor: string;
}

function buildAttentionItems(sections: SectionResponse[]): AttentionItem[] {
  const full = sections.filter((s) => s.seatsAvailable === 0);
  const nearlyFull = sections.filter((s) => s.seatsAvailable > 0 && s.seatsAvailable / s.capacity <= 0.15);
  const underfilled = sections.filter((s) => s.seatsTaken === 0 && s.capacity > 0);

  const items: AttentionItem[] = [
    ...full.map((s) => ({
      title: `${s.courseCode} đã đủ chỗ`,
      sub: `${formatSemester(s.semester)} · ${s.instructorName}`,
      dotColor: colors.danger.fg,
    })),
    ...nearlyFull.map((s) => ({
      title: `${s.courseCode} còn ${s.seatsAvailable} chỗ`,
      sub: `${formatSemester(s.semester)} · ${s.instructorName}`,
      dotColor: colors.warning.fg,
    })),
    ...underfilled.map((s) => ({
      title: `${s.courseCode} chưa có sinh viên đăng ký`,
      sub: `${s.capacity} chỗ trống · ${formatSemester(s.semester)}`,
      dotColor: colors.textMuted,
    })),
  ];

  return items.slice(0, 4);
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [sections, setSections] = useState<SectionResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAdminStats()
      .then(setStats)
      .catch(() => setError('Không tải được số liệu tổng quan. Vui lòng thử lại sau.'));
    getSections().then(setSections).catch(() => setSections([]));
  }, []);

  if (error) {
    return (
      <Container size="lg" py="xl">
        <Alert color="red" variant="light">
          {error}
        </Alert>
      </Container>
    );
  }

  if (!stats || sections === null) {
    return (
      <Container size="lg" py={80}>
        <Group justify="center">
          <Loader />
        </Group>
      </Container>
    );
  }

  const chartData = stats.enrollmentTrend.map((point) => ({
    date: formatShortDate(point.date),
    count: point.count,
  }));
  const attention = buildAttentionItems(sections);

  const cards = [
    { label: 'Tổng số sinh viên', value: stats.totalStudents },
    { label: 'Tổng số học phần', value: stats.totalCourses },
    { label: 'Tổng số lớp học phần', value: stats.totalSections },
    { label: 'Lượt đăng ký hiện tại', value: stats.activeEnrollments },
  ];

  return (
    <Container size="lg" py="xl">
      <Stack gap={24}>
        <div>
          <Title order={1} fz={32} fw={400} mb={4}>
            Tổng quan
          </Title>
          <Text fz={13.5} c={colors.textMuted}>
            Hoạt động đăng ký trên toàn bộ học phần
          </Text>
        </div>

        <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }}>
          {cards.map((c) => (
            <Card key={c.label} radius="md" padding="lg">
              <Text fz={11} fw={600} tt="uppercase" c={colors.textMuted} style={{ letterSpacing: '.07em' }}>
                {c.label}
              </Text>
              <Text fz={28} fw={600} mt={6} lh={1} style={{ letterSpacing: '-.02em' }}>
                {c.value}
              </Text>
            </Card>
          ))}
        </SimpleGrid>

        <SimpleGrid cols={{ base: 1, md: 2 }} spacing={20}>
          <Card radius="md" padding="lg">
            <Group justify="space-between" align="baseline" mb={20}>
              <Text fz={14} fw={600}>
                Lượt đăng ký trong 14 ngày qua
              </Text>
            </Group>
            <BarChart
              h={200}
              data={chartData}
              dataKey="date"
              series={[{ name: 'Số lượt', color: 'brand.7' }]}
              withLegend={false}
              barProps={{ radius: [3, 3, 0, 0] }}
            />
          </Card>

          <Card radius="md" padding="lg">
            <Text fz={14} fw={600} mb={14}>
              Cần chú ý
            </Text>
            {attention.length === 0 ? (
              <Text fz={13} c={colors.textMuted}>
                Hiện không có mục nào cần chú ý.
              </Text>
            ) : (
              attention.map((a, i) => (
                <Group key={i} gap={11} py={11} align="flex-start" style={{ borderTop: i === 0 ? 'none' : `1px solid ${colors.divider}` }}>
                  <div style={{ width: 8, height: 8, borderRadius: 999, background: a.dotColor, marginTop: 5, flex: 'none' }} />
                  <div>
                    <Text fz={13} fw={600} lh={1.35}>
                      {a.title}
                    </Text>
                    <Text fz={12} c={colors.textMuted} mt={2}>
                      {a.sub}
                    </Text>
                  </div>
                </Group>
              ))
            )}
          </Card>
        </SimpleGrid>
      </Stack>
    </Container>
  );
}
