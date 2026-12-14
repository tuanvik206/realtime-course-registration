import { useState } from 'react';
import { isAxiosError } from 'axios';
import { Alert, Anchor, Button, Container, Paper, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { homePathForRole } from '../auth/tokenStore';

interface LocationState {
  from?: { pathname: string };
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    initialValues: { email: '', password: '' },
    validate: {
      email: (value) => (/^\S+@\S+\.\S+$/.test(value) ? null : 'Vui lòng nhập địa chỉ email hợp lệ'),
      password: (value) => (value.length > 0 ? null : 'Vui lòng nhập mật khẩu'),
    },
  });

  const handleSubmit = form.onSubmit(async (values) => {
    setError(null);
    setSubmitting(true);
    try {
      const auth = await login(values);
      const state = location.state as LocationState | null;
      navigate(state?.from?.pathname ?? homePathForRole(auth.role), { replace: true });
    } catch (err) {
      setError(
        isAxiosError(err) && err.response?.status === 401
          ? 'Email hoặc mật khẩu không đúng.'
          : 'Không thể đăng nhập lúc này. Vui lòng thử lại sau.',
      );
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <Container size="xs" py={80}>
      <Stack gap="lg">
        <Stack gap={4} align="center">
          <Title order={2}>Chào mừng bạn trở lại</Title>
          <Text c="dimmed" size="sm">
            Đăng nhập để đăng ký học phần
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
              <TextInput label="Email" placeholder="tenban@example.com" required {...form.getInputProps('email')} />
              <PasswordInput label="Mật khẩu" placeholder="Nhập mật khẩu" required {...form.getInputProps('password')} />
              <Button type="submit" loading={submitting} fullWidth>
                Đăng nhập
              </Button>
            </Stack>
          </form>
        </Paper>

        <Text size="sm" ta="center">
          Chưa có tài khoản? <Anchor component={Link} to="/register">Đăng ký</Anchor>
        </Text>
      </Stack>
    </Container>
  );
}
