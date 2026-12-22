import { Stack } from 'expo-router';
import { BrandedSplashScreen } from '../src/components/BrandedSplashScreen';
import { CustomerProvider, useCustomer } from '../src/state/CustomerProvider';
import { OrderSocketProvider } from '../src/context/OrderSocketContext';

function AppNavigation() {
  const { ready } = useCustomer();
  if (!ready) return <BrandedSplashScreen />;

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <CustomerProvider>
      <OrderSocketProvider>
        <AppNavigation />
      </OrderSocketProvider>
    </CustomerProvider>
  );
}
