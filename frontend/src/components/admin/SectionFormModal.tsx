import { useEffect, useState } from 'react';
import { Button, Group, Modal, MultiSelect, NumberInput, Select, Stack, TextInput } from '@mantine/core';
import { TimeInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { getCourses, type CourseResponse } from '../../api/courses';
import { getInstructors, type InstructorResponse } from '../../api/instructors';

const DAY_OPTIONS = [
  { value: 'Mon', label: 'Thứ 2' },
  { value: 'Tue', label: 'Thứ 3' },
  { value: 'Wed', label: 'Thứ 4' },
  { value: 'Thu', label: 'Thứ 5' },
  { value: 'Fri', label: 'Thứ 6' },
  { value: 'Sat', label: 'Thứ 7' },
  { value: 'Sun', label: 'Chủ nhật' },
];

export interface SectionFormValues {
  courseId: number;
  instructorId: number;
  semester: string;
  capacity: number;
  days: string[];
  startTime: string;
  endTime: string;
  examDate: string;
  examStartTime: string;
  examEndTime: string;
  examRoom: string;
}

interface SectionFormModalProps {
  opened: boolean;
  onClose: () => void;
  onSubmit: (values: SectionFormValues) => Promise<void>;
  initialValues?: SectionFormValues;
  lockCourse?: boolean;
}

const EMPTY_VALUES: SectionFormValues = {
  courseId: 0,
  instructorId: 0,
  semester: '',
  capacity: 30,
  days: [],
  startTime: '09:00',
  endTime: '10:00',
  examDate: '',
  examStartTime: '',
  examEndTime: '',
  examRoom: '',
};

export function SectionFormModal({ opened, onClose, onSubmit, initialValues, lockCourse }: SectionFormModalProps) {
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [instructors, setInstructors] = useState<InstructorResponse[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const isEditing = initialValues !== undefined;

  const form = useForm<SectionFormValues>({
    initialValues: initialValues ?? EMPTY_VALUES,
    validate: {
      courseId: (value) => (value > 0 ? null : 'Vui lòng chọn học phần'),
      instructorId: (value) => (value > 0 ? null : 'Vui lòng chọn giảng viên'),
      semester: (value) => (value.trim().length > 0 ? null : 'Vui lòng nhập học kỳ'),
      capacity: (value) => (value > 0 ? null : 'Sĩ số phải lớn hơn 0'),
      days: (value) => (value.length > 0 ? null : 'Vui lòng chọn ít nhất một ngày học'),
      endTime: (value, values) => (value > values.startTime ? null : 'Giờ kết thúc phải sau giờ bắt đầu'),
      examStartTime: (value, values) => (value && !values.examDate ? 'Vui lòng chọn ngày thi trước' : null),
      examEndTime: (value, values) => {
        if (Boolean(value) !== Boolean(values.examStartTime)) return 'Hãy nhập cả giờ bắt đầu và kết thúc';
        return value && value <= values.examStartTime ? 'Giờ kết thúc phải sau giờ bắt đầu' : null;
      },
    },
  });

  useEffect(() => {
    if (opened) {
      getCourses().then(setCourses).catch(() => {});
      getInstructors().then(setInstructors).catch(() => {});
      form.setValues(initialValues ?? EMPTY_VALUES);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, initialValues]);

  const handleSubmit = form.onSubmit(async (values) => {
    setSubmitting(true);
    try {
      await onSubmit(values);
      onClose();
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <Modal opened={opened} onClose={onClose} title={isEditing ? 'Chỉnh sửa lớp học phần' : 'Thêm lớp học phần'} centered>
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          <Select
            label="Học phần"
            placeholder="Chọn học phần"
            nothingFoundMessage="Không tìm thấy học phần"
            data={courses.map((c) => ({ value: String(c.id), label: `${c.code} - ${c.title}` }))}
            value={form.values.courseId ? String(form.values.courseId) : null}
            onChange={(value) => form.setFieldValue('courseId', value ? Number(value) : 0)}
            error={form.errors.courseId}
            disabled={lockCourse}
            required
          />
          <Select
            label="Giảng viên"
            placeholder="Chọn giảng viên"
            nothingFoundMessage="Không tìm thấy giảng viên"
            data={instructors.map((i) => ({ value: String(i.id), label: `${i.name} (${i.departmentName})` }))}
            value={form.values.instructorId ? String(form.values.instructorId) : null}
            onChange={(value) => form.setFieldValue('instructorId', value ? Number(value) : 0)}
            error={form.errors.instructorId}
            required
          />
          <TextInput label="Học kỳ" placeholder="Học kỳ Thu 2026" required {...form.getInputProps('semester')} />
          <NumberInput label="Sĩ số tối đa" min={1} required {...form.getInputProps('capacity')} />
          <MultiSelect
            label="Ngày học"
            placeholder="Chọn ngày học"
            nothingFoundMessage="Không tìm thấy ngày học"
            data={DAY_OPTIONS}
            required
            {...form.getInputProps('days')}
          />
          <Group grow>
            <TimeInput label="Giờ bắt đầu" required {...form.getInputProps('startTime')} />
            <TimeInput label="Giờ kết thúc" required {...form.getInputProps('endTime')} />
          </Group>
          <TextInput
            type="date"
            label="Ngày thi"
            description="Có thể để trống đến khi trường công bố lịch thi."
            value={form.values.examDate}
            onChange={(event) => {
              const value = event.currentTarget.value;
              form.setFieldValue('examDate', value);
              if (!value) {
                form.setFieldValue('examStartTime', '');
                form.setFieldValue('examEndTime', '');
                form.setFieldValue('examRoom', '');
              }
            }}
          />
          <Group grow>
            <TextInput type="time" label="Bắt đầu thi" disabled={!form.values.examDate} {...form.getInputProps('examStartTime')} />
            <TextInput type="time" label="Kết thúc thi" disabled={!form.values.examDate} {...form.getInputProps('examEndTime')} />
          </Group>
          <TextInput label="Phòng thi" placeholder="Ví dụ: B3-201" disabled={!form.values.examDate} {...form.getInputProps('examRoom')} />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" loading={submitting}>
              {isEditing ? 'Lưu thay đổi' : 'Thêm lớp học phần'}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
