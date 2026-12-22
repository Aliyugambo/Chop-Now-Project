import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Heart, LogIn, LogOut, MapPin, ReceiptText, UserRound } from 'lucide-react-native';
import { AppText } from '../../src/components/AppText';
import { AppHeader } from '../../src/components/layout';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { colors, elevation, radii, spacing } from '../../src/constants/theme';
import { useCustomer } from '../../src/state/CustomerProvider';

export default function ProfileScreen() {
  const { user, signOut } = useCustomer();
  const fullName = user ? `${user.firstName} ${user.lastName}`.trim() : '';

  const handleSignOut = () => {
    Alert.alert('Sign out?', 'You can sign back in whenever you like.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          void signOut().catch((error: unknown) => {
            Alert.alert('Unable to sign out', error instanceof Error ? error.message : 'Please try again.');
          });
        },
      },
    ]);
  };

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.content}>
        <AppHeader locationLabel="YOUR ACCOUNT" locationValue="Profile and preferences" />
        <View style={styles.heading}>
          <AppText size="h1" weight="bold">Your profile</AppText>
          <AppText color={colors.textSecondary}>
            {user ? 'Manage your CHOP-Now account.' : 'Sign in to keep track of your orders.'}
          </AppText>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <UserRound color={colors.primary} size={28} />
          </View>
          <View style={styles.profileDetails}>
            <AppText numberOfLines={1} size="h3" weight="semibold">{user ? fullName : 'Welcome to CHOP-Now'}</AppText>
            <AppText color={colors.textSecondary} numberOfLines={1} size="small">
              {user?.email ?? 'Your food journey starts here.'}
            </AppText>
            {user?.phone ? <AppText color={colors.textSecondary} size="small">{user.phone}</AppText> : null}
          </View>
        </View>

        <View style={styles.menu}>
          {user ? (
            <ProfileLink
              icon={ReceiptText}
              label="My orders"
              description="Track current orders and view history"
              onPress={() => router.push('/orders')}
            />
          ) : (
            <ProfileLink
              icon={LogIn}
              label="Sign in"
              description="Access your orders and account"
              onPress={() => router.push('/(auth)/sign-in')}
            />
          )}
          <ProfileLink
            icon={Heart}
            label="Saved restaurants"
            description="Places you’ve saved for later"
            onPress={() => router.push('/(tabs)/saved')}
          />
          <ProfileLink
            icon={MapPin}
            label="Delivery address"
            description="Add an address when you check out"
            onPress={() => router.push(user ? '/(tabs)/cart' : '/(auth)/sign-in')}
          />
        </View>

        {user ? (
          <Pressable accessibilityRole="button" onPress={handleSignOut} style={styles.signOut}>
            <LogOut color={colors.error} size={20} />
            <AppText color={colors.error} weight="semibold">Sign out</AppText>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => router.push('/(auth)/sign-up')} style={styles.createAccount}>
            <AppText color={colors.primary} weight="semibold">New to CHOP-Now? Create an account</AppText>
            <ChevronRight color={colors.primary} size={20} />
          </Pressable>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

function ProfileLink({
  icon: Icon,
  label,
  description,
  onPress,
}: {
  icon: typeof UserRound;
  label: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <View style={styles.linkIcon}>
        <Icon color={colors.primary} size={20} />
      </View>
      <View style={styles.linkText}>
        <AppText weight="semibold">{label}</AppText>
        <AppText color={colors.textSecondary} size="small">{description}</AppText>
      </View>
      <ChevronRight color={colors.textSecondary} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingBottom: spacing.xxxl },
  heading: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...elevation.card,
  },
  avatar: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill, backgroundColor: colors.primaryTint },
  profileDetails: { flex: 1, gap: spacing.xs },
  menu: { marginHorizontal: spacing.lg, marginTop: spacing.lg, overflow: 'hidden', borderRadius: radii.lg, backgroundColor: colors.surface, ...elevation.card },
  link: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  linkIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill, backgroundColor: colors.primaryTint },
  linkText: { flex: 1, gap: spacing.xs },
  signOut: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, margin: spacing.lg, borderRadius: radii.md, backgroundColor: colors.errorTint },
  createAccount: { minHeight: 52, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.xs, margin: spacing.lg },
});
