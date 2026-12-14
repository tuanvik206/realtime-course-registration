import { useEffect, useState } from 'react';
import {
  Alert,
  Anchor,
  Button,
  Container,
  Paper,
  PasswordInput,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { Link, useNavigate } from 'react-router-dom';
import { getDepartments, type DepartmentResponse } from '../api/departments';
import { useAuth } from '../auth/useAuth';
import { isAxiosError } from 'axios';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getDepartments()
      .then(setDepartments)
      .catch(() => setError('Không tải được danh sách khoa. Vui lòng tải lại trang và thử lại.'))
      .finally(() => setLoadingDepartments(false));
  }, []);

  const form = useForm({
    initialValues: { name: '', email: '', password: '', rollNo: '', departmentId: '' },
    validate: {
      name: (value) => (value.trim().length > 0 ? null : 'Vui lòng nhập họ và tên'),
      email: (value) => (/^\S+@\S+\.\S+$/.test(value) ? null : 'Vui lòng nhập địa chỉ email hợp lệ'),
      password: (value) => (value.length >= 8 ? null : 'Mật khẩu phải có ít nhất 8 ký tự'),
      rollNo: (value) => (value.trim().length > 0 ? null : 'Vui lòng nhập mã số sinh viên'),
      departmentId: (value) => (value ? null : 'Vui lòng chọn khoa'),
    },
  });

  const handleSubmit = form.onSubmit(async (values) => {
    setError(null);
    setSubmitting(true);
    try {
      await register({ ...values, departmentId: Number(values.departmentId) });
      navigate('/', { replace: true });
    } catch (err) {
      if (isAxiosError(err) && (err.response?.status === 409 || err.response?.status === 400)) {
        setError(err.response.data?.message ?? 'Không thể tạo tài khoản.');
      } else {
        setError('Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <Container size="xs" py={60}>
      <Stack gap="lg">
        <Stack gap={4} align="center">
          <Title order={2}>Tạo tài khoản</Title>
          <Text c="dimmed" size="sm">
            Đăng ký tài khoản sinh viên để xem danh mục học phần
          </Text>
        </Stack>

        <Paper withBorder shadow="sm" p="xl" radius="md">
          <form onSubmit={handleSubmit}>
            <Stack gap="md">
              {error && (
                <Alert color="red" variant="light">
                  {error}
                </Alert>
              )}
              <TextInput label="Họ và tên" placeholder="Nguyễn Văn A" required {...form.getInputProps('name')} />
              <TextInput label="Email" placeholder="tenban@example.com" required {...form.getInputProps('email')} />
              <PasswordInput
                label="Mật khẩu"
                placeholder="Ít nhất 8 ký tự"
                required
                {...form.getInputProps('password')}
              />
              <TextInput label="Mã số sinh viên" placeholder="SV-2026-001" required {...form.getInputProps('rollNo')} />
              <Select
                label="Khoa"
                placeholder={loadingDepartments ? 'Đang tải...' : 'Chọn khoa'}
                nothingFoundMessage="Không tìm thấy khoa"
                data={departments.map((d) => ({ value: String(d.id), label: d.name }))}
                disabled={loadingDepartments}
                required
                {...form.getInputProps('departmentId')}
              />
              <Button type="submit" loading={submitting} fullWidth>
                Tạo tài khoản
              </Button>
            </Stack>
          </form>
        </Paper>

        <Text size="sm" ta="center">
          Đã có tài khoản? <Anchor component={Link} to="/login">Đăng nhập</Anchor>
        </Text>
      </Stack>
    </Container>
  );
}
