import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Link, router, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Apple, Check, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { AppText } from '../../src/components/AppText';
import { AuthHero } from '../../src/components/AuthHero';
import { colors, palette, radii, spacing, typography } from '../../src/constants/theme';
import { useCustomer } from '../../src/state/CustomerProvider';
import { getApiErrorMessage } from '../../src/api/client';

export default function SignInScreen() {
  const { signIn } = useCustomer();
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const keepSignedIn = true;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const signedInUser = await signIn(emailOrPhone.trim(), password);
      router.replace(
        (signedInUser.role === 'RIDER'
          ? '/rider/(tabs)/deliveries'
          : '/(tabs)') as Href,
      );
    } catch (signInError) {
      setError(getApiErrorMessage(signInError, 'We could not sign you in. Check your details and try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar hidden />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AuthHero />

          <View
            style={[
              styles.form,
              {
                paddingHorizontal: '5%',
                paddingTop: '9.3%',
                gap: '4.5%',
              },
            ]}
          >
            <AppText size="h1" weight="bold" style={styles.title}>Welcome Back</AppText>

            <View style={styles.inputWrap}>
              <Mail color={palette.warmNeutral} size={20} strokeWidth={1.7} />
              <TextInput
                autoCapitalize="none"
                autoComplete="username"
                onChangeText={setEmailOrPhone}
                placeholder="Email or phone"
                placeholderTextColor="#A6A9A1"
                returnKeyType="next"
                style={styles.input}
                value={emailOrPhone}
              />
            </View>

            <View style={styles.inputWrap}>
              <LockKeyhole color={palette.warmNeutral} size={20} strokeWidth={1.7} />
              <TextInput
                autoCapitalize="none"
                autoComplete="password"
                onChangeText={setPassword}
                onSubmitEditing={() => void submit()}
                placeholder="Password"
                placeholderTextColor="#A6A9A1"
                returnKeyType="go"
                secureTextEntry={!showPassword}
                style={styles.input}
                value={password}
              />
              <Pressable
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setShowPassword(!showPassword)}
              >
                {showPassword
                  ? <EyeOff color={palette.warmNeutral} size={20} />
                  : <Eye color={palette.warmNeutral} size={20} />}
              </Pressable>
            </View>

            <View style={styles.optionsRow}>
              <View accessibilityLabel="Keep me signed in, enabled" style={styles.rememberOption}>
                <View style={[styles.checkbox, keepSignedIn && styles.checkboxChecked]}>
                  {keepSignedIn ? <Check color={colors.secondary} size={18} strokeWidth={3} /> : null}
                </View>
                <AppText color="#625F59" size="small" weight="medium">Keep me signed in</AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => Alert.alert('Forgot password?', 'Password reset is not available in the app yet.')}
              >
                <AppText color="#80954E" size="small" weight="bold">Forgot Password?</AppText>
              </Pressable>
            </View>

            {error ? (
              <AppText accessibilityRole="alert" color={colors.error} size="small">
                {error}
              </AppText>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={loading || !emailOrPhone.trim() || !password}
              onPress={() => void submit()}
              style={({ pressed }) => [styles.loginButton, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={['#34531D', '#67A82A', '#8DCB32']}
                end={{ x: 1, y: 0 }}
                start={{ x: 0, y: 0 }}
                style={styles.loginGradient}
              >
                <AppText color={colors.surface} size="h3" weight="bold">
                  {loading ? 'Logging in...' : 'Log In'}
                </AppText>
              </LinearGradient>
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <AppText color="#AAA9A3" size="small">Or continue with</AppText>
              <View style={styles.divider} />
            </View>

            <View style={styles.socialRow}>
              <SocialButton
                label="Google"
                icon={<AppText color="#4285F4" size="h3" weight="bold">G</AppText>}
                onPress={() => Alert.alert('Google sign-in', 'Google sign-in is not configured yet.')}
              />
              <SocialButton
                label="Apple"
                icon={<Apple color="#111111" fill="#111111" size={23} />}
                onPress={() => Alert.alert('Apple sign-in', 'Apple sign-in is not configured yet.')}
              />
            </View>

            <View style={styles.signupPrompt}>
              <AppText color="#77736F">Don’t have an account? </AppText>
              <Link href="/(auth)/sign-up" asChild>
                <Pressable accessibilityRole="link">
                  <AppText color="#80954E" weight="bold">Sign Up</AppText>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function SocialButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.socialButton, pressed && styles.pressed]}
    >
      {icon}
      <AppText size="h3" weight="semibold">{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: spacing.lg },
  form: { gap: 20 },
  title: { marginBottom: 8, letterSpacing: -0.5 },
  inputWrap: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
    borderRadius: radii.pill,
    backgroundColor: '#F5F6F1',
    shadowColor: '#A8AD9C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 2,
  },
  input: { flex: 1, color: colors.textPrimary, fontSize: typography.sizes.body, paddingVertical: 0 },
  optionsRow: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rememberOption: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#C8D1BA',
    backgroundColor: colors.surface,
  },
  checkboxChecked: { borderColor: '#9AD738', backgroundColor: '#9AD738' },
  loginButton: {
    height: 67,
    overflow: 'hidden',
    borderRadius: radii.pill,
    shadowColor: '#527F25',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  loginGradient: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 2 },
  divider: { height: StyleSheet.hairlineWidth, flex: 1, backgroundColor: '#E8E8E2' },
  socialRow: { flexDirection: 'row', gap: 14 },
  socialButton: {
    height: 56,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderRadius: radii.pill,
    backgroundColor: '#F5F6F1',
  },
  pressed: { opacity: 0.78 },
  signupPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 3,
    paddingTop: 5,
  },
});
