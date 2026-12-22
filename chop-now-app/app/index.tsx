import { Redirect, type Href } from 'expo-router';
import { useCustomer } from '../src/state/CustomerProvider';

export default function IndexRoute() {
  const { user } = useCustomer();
  return (
    <Redirect
      href={
        (user?.role === 'RIDER'
          ? '/rider/(tabs)/deliveries'
          : '/(tabs)') as Href
      }
    />
  );
}
