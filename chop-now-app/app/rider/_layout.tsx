import { Redirect, Stack } from 'expo-router';
import { useCustomer } from '../../src/state/CustomerProvider';

export default function RiderLayout() {
  const { user } = useCustomer();
  if (!user) return <Redirect href="/(auth)/sign-in" />;
  if (user.role !== 'RIDER') return <Redirect href="/(tabs)" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="delivery/[id]" />
    </Stack>
  );
}
