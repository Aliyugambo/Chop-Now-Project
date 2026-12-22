import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { isAxiosError } from 'axios';
import { LogOut, Power } from 'lucide-react-native';
import { getApiErrorMessage } from '../../../src/api/client';
import {
  createRiderProfile,
  getRiderProfile,
  setRiderOffline,
  setRiderOnline,
  type RiderProfile,
} from '../../../src/api/rider';
import { AppText } from '../../../src/components/AppText';
import { PrimaryButton } from '../../../src/components/controls';
import { ScreenContainer } from '../../../src/components/ScreenContainer';
import { colors, elevation, radii, spacing } from '../../../src/constants/theme';
import { useCustomer } from '../../../src/state/CustomerProvider';

export default function RiderProfileScreen() {
  const { user, signOut } = useCustomer();
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [vehicleType, setVehicleType] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        const result = await getRiderProfile();
        if (active) setProfile(result);
      } catch (loadError) {
        if (!active) return;
        if (isAxiosError(loadError) && loadError.response?.status === 404) setProfile(null);
        else setError(getApiErrorMessage(loadError, 'Could not load rider profile.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    void hydrate();
    return () => { active = false; };
  }, []);

  const createProfile = async () => {
    setSaving(true);
    setError(null);
    try {
      setProfile(await createRiderProfile({ vehicleType: vehicleType.trim(), vehiclePlate: vehiclePlate.trim() }));
    } catch (createError) {
      setError(getApiErrorMessage(createError, 'Could not create rider profile.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleOnline = async () => {
    if (!profile) return;
    setSaving(true);
    setError(null);
    try {
      setProfile(profile.status === 'ONLINE' ? await setRiderOffline() : await setRiderOnline());
    } catch (statusError) {
      setError(getApiErrorMessage(statusError, 'Could not update availability.'));
    } finally {
      setSaving(false);
    }
  };

  const logout = async () => {
    await signOut();
    router.replace('/(auth)/sign-in');
  };

  if (loading) {
    return (
      <ScreenContainer>
        <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText size="h1" weight="bold">Rider profile</AppText>
        <AppText size="h3" weight="semibold">{user?.firstName} {user?.lastName}</AppText>
        <AppText color={colors.textSecondary}>{user?.email}</AppText>
        {error ? <AppText color={colors.error}>{error}</AppText> : null}

        {!profile ? (
          <View style={styles.card}>
            <AppText size="h3" weight="semibold">Set up your rider profile</AppText>
            <TextInput
              onChangeText={setVehicleType}
              placeholder="Vehicle type"
              style={styles.input}
              value={vehicleType}
            />
            <TextInput
              onChangeText={setVehiclePlate}
              placeholder="Vehicle plate"
              style={styles.input}
              value={vehiclePlate}
            />
            <PrimaryButton
              disabled={saving || !vehicleType.trim() || !vehiclePlate.trim()}
              onPress={() => void createProfile()}
            >
              {saving ? 'Saving...' : 'Create rider profile'}
            </PrimaryButton>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.statusRow}>
              <View>
                <AppText size="h3" weight="semibold">Availability</AppText>
                <AppText color={colors.textSecondary}>{profile.status}</AppText>
              </View>
              <Power color={profile.status === 'ONLINE' ? colors.success : colors.textSecondary} size={30} />
            </View>
            <AppText color={colors.textSecondary}>
              Vehicle: {profile.vehicleType} · {profile.vehiclePlate}
            </AppText>
            <AppText color={colors.textSecondary}>
              Verification: {profile.isVerified ? 'Verified' : 'Pending verification'}
            </AppText>
            <PrimaryButton
              disabled={saving || profile.status === 'SUSPENDED'}
              onPress={() => void toggleOnline()}
            >
              {saving
                ? 'Updating...'
                : profile.status === 'ONLINE' ? 'Go offline' : 'Go online'}
            </PrimaryButton>
          </View>
        )}

        <Pressable onPress={() => void logout()} style={styles.logout}>
          <LogOut color={colors.error} size={20} />
          <AppText color={colors.error} weight="semibold">Sign out</AppText>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...elevation.card,
  },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    minHeight: 52,
    color: colors.textPrimary,
  },
  logout: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
});
