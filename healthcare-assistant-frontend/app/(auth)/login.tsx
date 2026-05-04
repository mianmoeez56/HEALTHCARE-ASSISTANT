import { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  Easing,
  Pressable,
} from 'react-native';
import { Text, TextInput, Button, HelperText } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { Gradient } from '../../components/Gradient';
import { FloatingOrb } from '../../components/FloatingOrb';
import { colors, gradients, radius, shadows, spacing } from '../../constants/theme';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const { setTokens, setUser } = useAuthStore();
  const router = useRouter();

  const heroTranslate = useRef(new Animated.Value(-20)).current;
  const heroOpacity = useRef(new Animated.Value(0)).current;
  const cardTranslate = useRef(new Animated.Value(40)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroTranslate, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(heroOpacity, {
        toValue: 1,
        duration: 560,
        useNativeDriver: true,
      }),
      Animated.timing(cardTranslate, {
        toValue: 0,
        duration: 620,
        delay: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 520,
        delay: 160,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  const loginMutation = useMutation({
    mutationFn: () => authApi.login(email.trim().toLowerCase(), password),
    onSuccess: async ({ data }) => {
      await setTokens(data.access, data.refresh);
      setUser(data.user);
      if (data.user.role === 'doctor') {
        router.replace('/(doctor)/dashboard');
      } else {
        router.replace('/(patient)/dashboard');
      }
    },
    onError: (err: any) => {
      setError(err.response?.data?.error ?? 'Login failed. Please try again.');
    },
  });

  const handleLogin = () => {
    setError('');
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    loginMutation.mutate();
  };

  return (
    <View style={styles.root}>
      <Gradient colors={gradients.authBg} style={StyleSheet.absoluteFill}>
        <FloatingOrb
          size={240}
          color="rgba(124, 58, 237, 0.18)"
          top={-60}
          right={-60}
          duration={5200}
        />
        <FloatingOrb
          size={180}
          color="rgba(59, 130, 246, 0.22)"
          bottom={120}
          left={-50}
          duration={4600}
          delay={300}
        />
        <FloatingOrb
          size={120}
          color="rgba(236, 72, 153, 0.16)"
          top={220}
          left={40}
          duration={5800}
          delay={800}
        />
      </Gradient>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={[
              styles.hero,
              { opacity: heroOpacity, transform: [{ translateY: heroTranslate }] },
            ]}
          >
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <View style={styles.logoRing}>
                <View style={styles.logoInner}>
                  <MaterialCommunityIcons name="heart-pulse" size={40} color="#fff" />
                </View>
              </View>
            </Animated.View>
            <Text style={styles.brand}>MediCare</Text>
            <Text style={styles.tagline}>Your AI-powered health companion</Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.card,
              { opacity: cardOpacity, transform: [{ translateY: cardTranslate }] },
            ]}
          >
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSubtitle}>Sign in to continue to your account</Text>

            <View style={styles.form}>
              <TextInput
                label="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                mode="outlined"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                left={<TextInput.Icon icon="email-outline" />}
              />

              <TextInput
                label="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                mode="outlined"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                left={<TextInput.Icon icon="lock-outline" />}
                right={
                  <TextInput.Icon
                    icon={showPassword ? 'eye-off' : 'eye'}
                    onPress={() => setShowPassword((v) => !v)}
                  />
                }
              />

              {!!error && (
                <HelperText type="error" visible>
                  {error}
                </HelperText>
              )}

              <Button
                mode="contained"
                onPress={handleLogin}
                loading={loginMutation.isPending}
                disabled={loginMutation.isPending}
                style={styles.button}
                contentStyle={styles.buttonContent}
                buttonColor={colors.primary}
                labelStyle={styles.buttonLabel}
              >
                Sign In
              </Button>

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Don't have an account? </Text>
                <Pressable onPress={() => router.push('/(auth)/register')}>
                  <Text style={styles.footerLink}>Create one</Text>
                </Pressable>
              </View>
            </View>
          </Animated.View>

          <View style={styles.disclaimer}>
            <MaterialCommunityIcons name="shield-lock-outline" size={14} color={colors.textTertiary} />
            <Text style={styles.disclaimerText}>Your data is encrypted and HIPAA-aligned</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxxl,
  },
  hero: { alignItems: 'center', marginBottom: spacing.xxl },
  logoRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(21, 101, 192, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(21, 101, 192, 0.18)',
  },
  logoInner: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.colored(colors.primary),
  },
  brand: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: spacing.lg,
    letterSpacing: -0.6,
  },
  tagline: {
    marginTop: 4,
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.lg,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    marginTop: 4,
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: spacing.lg,
  },
  form: { gap: 10 },
  input: { backgroundColor: colors.surface },
  inputOutline: { borderRadius: radius.md },
  button: {
    marginTop: spacing.md,
    borderRadius: radius.md,
    ...shadows.colored(colors.primary),
  },
  buttonContent: { paddingVertical: 6 },
  buttonLabel: { fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.divider },
  dividerText: { color: colors.textTertiary, fontSize: 12, fontWeight: '600' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  footerText: { color: colors.textSecondary, fontSize: 14 },
  footerLink: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  disclaimer: {
    marginTop: spacing.xl,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  disclaimerText: { color: colors.textTertiary, fontSize: 11.5, fontWeight: '500' },
});
