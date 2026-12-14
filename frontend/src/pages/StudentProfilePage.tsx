import { useEffect, useState } from 'react';
import { Alert, Button, Card, Container, Group, Loader, PasswordInput, SimpleGrid, Stack, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { changeMyPassword, getMyStudentProfile, updateMyStudentProfile, type StudentProfile } from '../api/students';
import { useAuth } from '../auth/useAuth';
import { colors } from '../theme';

export function StudentProfilePage() {
  const { updateName } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getMyStudentProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setName(data.name);
      })
      .catch(() => {
        if (active) setError('Không tải được hồ sơ. Vui lòng tải lại trang.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const saveProfile = async () => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 120) {
      notifications.show({ title: 'Tên chưa hợp lệ', message: 'Tên cần có từ 2 đến 120 ký tự.', color: 'red' });
      return;
    }

    setProfileSaving(true);
    try {
      await updateMyStudentProfile(trimmedName);
      setProfile((current) => current ? { ...current, name: trimmedName } : current);
      updateName(trimmedName);
      notifications.show({ title: 'Đã lưu hồ sơ', message: 'Tên hiển thị của bạn đã được cập nhật.', color: 'teal' });
    } catch {
      notifications.show({ title: 'Không thể lưu hồ sơ', message: 'Vui lòng kiểm tra kết nối và thử lại.', color: 'red' });
    } finally {
      setProfileSaving(false);
    }
  };

  const savePassword = async () => {
    if (newPassword.length < 8 || new TextEncoder().encode(newPassword).length > 72) {
      notifications.show({ title: 'Mật khẩu chưa hợp lệ', message: 'Mật khẩu mới cần tối thiểu 8 ký tự và không vượt quá 72 byte UTF-8.', color: 'red' });
      return;
    }
    if (newPassword !== confirmPassword) {
      notifications.show({ title: 'Mật khẩu xác nhận chưa khớp', message: 'Hãy nhập lại mật khẩu mới giống nhau.', color: 'red' });
      return;
    }

    setPasswordSaving(true);
    try {
      await changeMyPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notifications.show({ title: 'Đã đổi mật khẩu', message: 'Mật khẩu mới có hiệu lực ngay từ lần đăng nhập tiếp theo.', color: 'teal' });
    } catch (requestError: unknown) {
      const response = requestError as { response?: { data?: { message?: string } } };
      notifications.show({
        title: 'Không thể đổi mật khẩu',
        message: response.response?.data?.message ?? 'Vui lòng kiểm tra mật khẩu hiện tại và thử lại.',
        color: 'red',
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  if (loading) {
    return <Container size="md" py={80}><Group justify="center"><Loader /></Group></Container>;
  }

  if (!profile) {
    return <Container size="md" py="xl"><Alert color="red" variant="light">{error ?? 'Không tìm thấy hồ sơ sinh viên.'}</Alert></Container>;
  }

  return (
    <Container size="md" py="xl">
      <Stack gap="xl">
        <div>
          <Title order={1} fz={36} fw={400} mb={4}>Hồ sơ cá nhân</Title>
          <Text fz={14} c={colors.textMuted}>Quản lý thông tin liên hệ và bảo mật tài khoản của bạn.</Text>
        </div>

        {error && <Alert color="red" variant="light">{error}</Alert>}

        <Card padding="lg">
          <Stack gap="md">
            <div>
              <Text fw={600} fz={17}>Thông tin sinh viên</Text>
              <Text c={colors.textMuted} fz={13} mt={3}>Mã số và email được dùng để xác định tài khoản.</Text>
            </div>
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <TextInput label="Họ và tên" value={name} onChange={(event) => setName(event.currentTarget.value)} maxLength={120} />
              <TextInput label="Mã số sinh viên" value={profile.rollNo} readOnly />
              <TextInput label="Email" value={profile.email} readOnly />
              <TextInput label="Khoa" value={profile.departmentName} readOnly />
            </SimpleGrid>
            <Group justify="flex-end">
              <Button onClick={saveProfile} loading={profileSaving} disabled={name.trim() === profile.name}>Lưu thay đổi</Button>
            </Group>
          </Stack>
        </Card>

        <Card padding="lg">
          <Stack gap="md">
            <div>
              <Text fw={600} fz={17}>Đổi mật khẩu</Text>
              <Text c={colors.textMuted} fz={13} mt={3}>Sử dụng mật khẩu dài ít nhất 8 ký tự.</Text>
            </div>
            <PasswordInput label="Mật khẩu hiện tại" value={currentPassword} onChange={(event) => setCurrentPassword(event.currentTarget.value)} autoComplete="current-password" />
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <PasswordInput label="Mật khẩu mới" value={newPassword} onChange={(event) => setNewPassword(event.currentTarget.value)} autoComplete="new-password" />
              <PasswordInput label="Xác nhận mật khẩu mới" value={confirmPassword} onChange={(event) => setConfirmPassword(event.currentTarget.value)} autoComplete="new-password" />
            </SimpleGrid>
            <Group justify="flex-end">
              <Button onClick={savePassword} loading={passwordSaving} disabled={!currentPassword || !newPassword || !confirmPassword}>Cập nhật mật khẩu</Button>
            </Group>
          </Stack>
        </Card>
      </Stack>
    </Container>
  );
}
