import { Redirect, type Href } from 'expo-router';

export default function RiderTabsIndex() {
  return <Redirect href={'/rider/(tabs)/deliveries' as Href} />;
}
