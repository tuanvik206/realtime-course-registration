import { Card, Group, Stack, Text } from '@mantine/core';
import { Link } from 'react-router-dom';
import type { CourseResponse } from '../api/courses';
import { colors } from '../theme';

export function CourseCard({ course }: { course: CourseResponse }) {
  return (
    <Card
      component={Link}
      to={`/courses/${course.id}`}
      radius="md"
      padding="lg"
      className="course-card"
      style={{ textDecoration: 'none', color: 'inherit' }}
    >
      <Stack gap={12}>
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Text fz={12} fw={700} c={colors.brand} style={{ letterSpacing: '.05em' }}>
            {course.code}
          </Text>
          <Text
            fz={11}
            fw={600}
            c={colors.brand}
            style={{ border: `1px solid ${colors.cardBorder}`, borderRadius: 999, padding: '3px 9px', whiteSpace: 'nowrap' }}
          >
            {course.credits} tín chỉ
          </Text>
        </Group>
        <Text fz={16.5} fw={600} lh={1.3}>
          {course.title}
        </Text>
        <Text fz={13} c={colors.textMuted} lh={1.5} lineClamp={2}>
          {course.description}
        </Text>
        <Text fz={12.5} c={colors.textMuted} pt={12} mt="auto" style={{ borderTop: `1px solid ${colors.divider}` }}>
          {course.departmentName}
        </Text>
      </Stack>
    </Card>
  );
}
