import { useEffect, useState } from 'react';
import { Button, Group, Modal, NumberInput, Select, Stack, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { getDepartments, type DepartmentResponse } from '../../api/departments';
import type { CoursePayload } from '../../api/courses';

interface CourseFormModalProps {
  opened: boolean;
  onClose: () => void;
  onSubmit: (values: CoursePayload) => Promise<void>;
  initialValues?: CoursePayload;
}

const EMPTY_VALUES: CoursePayload = { code: '', title: '', credits: 3, description: '', departmentId: 0 };

export function CourseFormModal({ opened, onClose, onSubmit, initialValues }: CourseFormModalProps) {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const isEditing = initialValues !== undefined;

  const form = useForm<CoursePayload>({
    initialValues: initialValues ?? EMPTY_VALUES,
    validate: {
      code: (value) => (value.trim().length > 0 ? null : 'Vui lòng nhập mã học phần'),
      title: (value) => (value.trim().length > 0 ? null : 'Vui lòng nhập tên học phần'),
      credits: (value) => (value > 0 ? null : 'Số tín chỉ phải lớn hơn 0'),
      departmentId: (value) => (value > 0 ? null : 'Vui lòng chọn khoa'),
    },
  });

  useEffect(() => {
    if (opened) {
      getDepartments().then(setDepartments).catch(() => {});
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
    <Modal opened={opened} onClose={onClose} title={isEditing ? 'Chỉnh sửa học phần' : 'Thêm học phần'} centered>
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          <TextInput label="Mã học phần" placeholder="CT101" required {...form.getInputProps('code')} />
          <TextInput label="Tên học phần" placeholder="Nhập tên học phần" required {...form.getInputProps('title')} />
          <NumberInput label="Số tín chỉ" min={1} max={6} required {...form.getInputProps('credits')} />
          <Select
            label="Khoa"
            placeholder="Chọn khoa"
            nothingFoundMessage="Không tìm thấy khoa"
            data={departments.map((d) => ({ value: String(d.id), label: d.name }))}
            value={form.values.departmentId ? String(form.values.departmentId) : null}
            onChange={(value) => form.setFieldValue('departmentId', value ? Number(value) : 0)}
            error={form.errors.departmentId}
            required
          />
          <Textarea label="Mô tả" placeholder="Nhập mô tả học phần" minRows={3} {...form.getInputProps('description')} />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" loading={submitting}>
              {isEditing ? 'Lưu thay đổi' : 'Thêm học phần'}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
