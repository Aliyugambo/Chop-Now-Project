import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Link, router, type Href } from 'expo-router';
import { ArrowLeft, LockKeyhole, Mail, UserRound } from 'lucide-react-native';
import { AppText } from '../../src/components/AppText';
import { AuthHero } from '../../src/components/AuthHero';
import { PrimaryButton } from '../../src/components/controls';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { colors, radii, spacing, typography } from '../../src/constants/theme';
import { useCustomer } from '../../src/state/CustomerProvider';
import { getApiErrorMessage } from '../../src/api/client';
import { ImageUploadField } from '../../src/components/ImageUploadField';

export default function SignUpScreen() {
  const { signUp, signUpRider } = useCustomer();
  const [accountType, setAccountType] = useState<'CUSTOMER' | 'RIDER'>('CUSTOMER');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [licenseUrl, setLicenseUrl] = useState('');
  const [registrationUrl, setRegistrationUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (accountType === 'RIDER') {
        await signUpRider({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          vehicleType: vehicleType.trim(),
          vehiclePlate: vehiclePlate.trim(),
          documents: {
            licenseUrl,
            vehicleRegistrationUrl: registrationUrl,
          },
        });
        router.replace('/rider/(tabs)/profile' as Href);
      } else {
        await signUp({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim(), password });
        router.replace('/(tabs)');
      }
    } catch (signUpError) {
      setError(getApiErrorMessage(signUpError, 'Your account could not be created.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable accessibilityLabel="Back to home" onPress={() => router.replace('/(tabs)')} style={styles.backButton}>
            <ArrowLeft color={colors.textPrimary} size={22} />
          </Pressable>
          <AuthHero />

          <View style={styles.form}>
            <AppText size="h1" weight="bold">Create account</AppText>
            <AppText color={colors.textSecondary}>A few details and you’re ready to explore.</AppText>
            <View style={styles.accountTypeRow}>
              <Pressable
                onPress={() => setAccountType('CUSTOMER')}
                style={[styles.accountType, accountType === 'CUSTOMER' && styles.accountTypeSelected]}
              >
                <AppText weight="semibold">Customer</AppText>
              </Pressable>
              <Pressable
                onPress={() => setAccountType('RIDER')}
                style={[styles.accountType, accountType === 'RIDER' && styles.accountTypeSelected]}
              >
                <AppText weight="semibold">Rider</AppText>
              </Pressable>
            </View>
            <View style={styles.nameRow}>
              <View style={[styles.inputWrap, styles.nameInput]}>
                <UserRound color={colors.textSecondary} size={18} />
                <TextInput autoCapitalize="words" onChangeText={setFirstName} placeholder="First name" placeholderTextColor={colors.textSecondary} style={styles.input} value={firstName} />
              </View>
              <View style={[styles.inputWrap, styles.nameInput]}>
                <TextInput autoCapitalize="words" onChangeText={setLastName} placeholder="Last name" placeholderTextColor={colors.textSecondary} style={styles.input} value={lastName} />
              </View>
            </View>
            <View style={styles.inputWrap}>
              <Mail color={colors.textSecondary} size={20} />
              <TextInput autoCapitalize="none" autoComplete="email" keyboardType="email-address" onChangeText={setEmail} placeholder="Email address" placeholderTextColor={colors.textSecondary} style={styles.input} value={email} />
            </View>
            {accountType === 'RIDER' ? (
              <View style={styles.inputWrap}>
                <TextInput
                  autoComplete="tel"
                  keyboardType="phone-pad"
                  onChangeText={setPhone}
                  placeholder="Phone number"
                  placeholderTextColor={colors.textSecondary}
                  style={styles.input}
                  value={phone}
                />
              </View>
            ) : null}
            {accountType === 'RIDER' ? (
              <>
                <View style={styles.inputWrap}>
                  <TextInput
                    onChangeText={setVehicleType}
                    placeholder="Vehicle type"
                    placeholderTextColor={colors.textSecondary}
                    style={styles.input}
                    value={vehicleType}
                  />
                </View>
                <View style={styles.inputWrap}>
                  <TextInput
                    onChangeText={setVehiclePlate}
                    placeholder="Vehicle plate"
                    placeholderTextColor={colors.textSecondary}
                    style={styles.input}
                    value={vehiclePlate}
                  />
                </View>
                <ImageUploadField
                  label="Driver license (required)"
                  value={licenseUrl}
                  onChange={setLicenseUrl}
                  uploadEndpoint="/uploads/rider-documents"
                />
                <ImageUploadField
                  label="Vehicle registration (required)"
                  value={registrationUrl}
                  onChange={setRegistrationUrl}
                  uploadEndpoint="/uploads/rider-documents"
                />
              </>
            ) : null}
            <View style={styles.inputWrap}>
              <LockKeyhole color={colors.textSecondary} size={20} />
              <TextInput autoCapitalize="none" autoComplete="new-password" onChangeText={setPassword} placeholder="Password (at least 8 characters)" placeholderTextColor={colors.textSecondary} secureTextEntry style={styles.input} value={password} />
            </View>
            <View style={styles.inputWrap}>
              <LockKeyhole color={colors.textSecondary} size={20} />
              <TextInput autoCapitalize="none" onChangeText={setConfirmPassword} onSubmitEditing={() => void submit()} placeholder="Confirm password" placeholderTextColor={colors.textSecondary} returnKeyType="go" secureTextEntry style={styles.input} value={confirmPassword} />
            </View>
            {error ? <AppText color={colors.error} size="small">{error}</AppText> : null}
            <PrimaryButton
              disabled={
                loading
                || !firstName.trim()
                || !lastName.trim()
                || !email.trim()
                || password.length < 8
                || !confirmPassword
                || (accountType === 'RIDER' && (
                  !phone.trim()
                  || !vehicleType.trim()
                  || !vehiclePlate.trim()
                  || !licenseUrl
                  || !registrationUrl
                ))
              }
              onPress={() => void submit()}
            >
              {loading ? 'Creating account...' : 'Sign up'}
            </PrimaryButton>
            <View style={styles.bottomPrompt}>
              <AppText color={colors.textSecondary}>Already have an account? </AppText>
              <Link href="/(auth)/sign-in" asChild>
                <Pressable><AppText color={colors.primary} weight="bold">Log in</AppText></Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: spacing.xl },
  backButton: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    zIndex: 1,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
  form: { padding: spacing.lg, paddingTop: spacing.xl, gap: spacing.md },
  accountTypeRow: { flexDirection: 'row', gap: spacing.sm },
  accountType: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  accountTypeSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  nameRow: { flexDirection: 'row', gap: spacing.sm },
  nameInput: { flex: 1, minWidth: 0 },
  inputWrap: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  input: { flex: 1, minWidth: 0, color: colors.textPrimary, fontSize: typography.sizes.body, paddingVertical: spacing.md },
  bottomPrompt: { flexDirection: 'row', justifyContent: 'center', paddingTop: spacing.md },
});
