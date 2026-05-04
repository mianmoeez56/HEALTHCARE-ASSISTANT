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

type Role = 'patient' | 'doctor';
type Gender = 'male' | 'female';

function RoleCard({
  role,
  active,
  icon,
  label,
  description,
  tint,
  tintSoft,
  onPress,
}: {
  role: Role;
  active: boolean;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  description: string;
  tint: string;
  tintSoft: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.roleCard,
        active && { borderColor: tint, backgroundColor: tintSoft },
      ]}
    >
      <View style={[styles.roleIcon, { backgroundColor: active ? tint : tintSoft }]}>
        <MaterialCommunityIcons name={icon} size={20} color={active ? '#fff' : tint} />
      </View>
      <Text style={[styles.roleLabel, active && { color: tint }]}>{label}</Text>
      <Text style={styles.roleDesc}>{description}</Text>
      {active ? (
        <View style={[styles.roleCheck, { backgroundColor: tint }]}>
          <MaterialCommunityIcons name="check" size={12} color="#fff" />
        </View>
      ) : null}
    </Pressable>
  );
}

function GenderPill({
  value,
  active,
  icon,
  label,
  tint,
  tintSoft,
  onPress,
}: {
  value: Gender;
  active: boolean;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  tint: string;
  tintSoft: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.genderPill,
        active && { backgroundColor: tintSoft, borderColor: tint },
      ]}
    >
      <MaterialCommunityIcons name={icon} size={18} color={active ? tint : colors.textSecondary} />
      <Text style={[styles.genderLabel, active && { color: tint, fontWeight: '700' }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function RegisterScreen() {
  const [role, setRole] = useState<Role>('patient');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { setTokens, setUser } = useAuthStore();
  const router = useRouter();

  const heroOpacity = useRef(new Animated.Value(0)).current;
  const heroTranslate = useRef(new Animated.Value(-16)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardTranslate = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroOpacity, { toValue: 1, duration: 520, useNativeDriver: true }),
      Animated.timing(heroTranslate, {
        toValue: 0,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 520,
        delay: 140,
        useNativeDriver: true,
      }),
      Animated.timing(cardTranslate, {
        toValue: 0,
        duration: 560,
        delay: 140,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const registerMutation = useMutation({
    mutationFn: () =>
      authApi.register({
        email: email.trim().toLowerCase(),
        name: name.trim(),
        role,
        phone: phone.trim(),
        age: role === 'patient' ? Number(age) : undefined,
        gender: role === 'patient' ? gender : undefined,
        password,
        password_confirm: passwordConfirm,
      }),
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
      const data = err.response?.data;
      if (data && typeof data === 'object') {
        const fieldErrors: Record<string, string> = {};
        Object.entries(data).forEach(([key, val]) => {
          fieldErrors[key] = Array.isArray(val) ? val[0] : String(val);
        });
        setErrors(fieldErrors);
      } else {
        setErrors({ general: 'Registration failed. Please try again.' });
      }
    },
  });

  const handleRegister = () => {
    setErrors({});
    registerMutation.mutate();
  };

  return (
    <View style={styles.root}>
      <Gradient colors={gradients.authBg} style={StyleSheet.absoluteFill}>
        <FloatingOrb
          size={220}
          color="rgba(124, 58, 237, 0.16)"
          top={-70}
          left={-60}
          duration={5600}
        />
        <FloatingOrb
          size={160}
          color="rgba(236, 72, 153, 0.14)"
          top={200}
          right={-40}
          duration={4800}
          delay={200}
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
            <View style={styles.logoBubble}>
              <MaterialCommunityIcons name="account-plus" size={26} color="#fff" />
            </View>
            <Text style={styles.title}>Create your account</Text>
            <Text style={styles.subtitle}>
              Join as a patient or a doctor to get started
            </Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.card,
              { opacity: cardOpacity, transform: [{ translateY: cardTranslate }] },
            ]}
          >
            <Text style={styles.label}>I am a</Text>
            <View style={styles.roleRow}>
              <RoleCard
                role="patient"
                active={role === 'patient'}
                icon="account-heart"
                label="Patient"
                description="Track symptoms & get insights"
                tint={colors.primary}
                tintSoft={colors.primarySoft}
                onPress={() => setRole('patient')}
              />
              <RoleCard
                role="doctor"
                active={role === 'doctor'}
                icon="stethoscope"
                label="Doctor"
                description="Manage patients & records"
                tint={colors.purple}
                tintSoft={colors.purpleSoft}
                onPress={() => setRole('doctor')}
              />
            </View>

            <View style={styles.form}>
              <TextInput
                label="Full Name"
                value={name}
                onChangeText={setName}
                mode="outlined"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                left={<TextInput.Icon icon="account-outline" />}
                error={!!errors.name}
              />
              {errors.name && <HelperText type="error">{errors.name}</HelperText>}

              <TextInput
                label="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                mode="outlined"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                left={<TextInput.Icon icon="email-outline" />}
                error={!!errors.email}
              />
              {errors.email && <HelperText type="error">{errors.email}</HelperText>}

              <TextInput
                label="Phone (optional)"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                mode="outlined"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                left={<TextInput.Icon icon="phone-outline" />}
              />

              {role === 'patient' ? (
                <>
                  <TextInput
                    label="Age"
                    value={age}
                    onChangeText={setAge}
                    keyboardType="number-pad"
                    mode="outlined"
                    style={styles.input}
                    outlineStyle={styles.inputOutline}
                    left={<TextInput.Icon icon="calendar-outline" />}
                    error={!!errors.age}
                  />
                  {errors.age && <HelperText type="error">{errors.age}</HelperText>}

                  <Text style={[styles.label, { marginTop: 6 }]}>Gender</Text>
                  <View style={styles.genderRow}>
                    <GenderPill
                      value="male"
                      active={gender === 'male'}
                      icon="human-male"
                      label="Male"
                      tint={colors.primary}
                      tintSoft={colors.primarySoft}
                      onPress={() => setGender('male')}
                    />
                    <GenderPill
                      value="female"
                      active={gender === 'female'}
                      icon="human-female"
                      label="Female"
                      tint={colors.pink}
                      tintSoft={colors.pinkSoft}
                      onPress={() => setGender('female')}
                    />
                  </View>
                  {errors.gender && <HelperText type="error">{errors.gender}</HelperText>}
                </>
              ) : null}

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
                error={!!errors.password}
              />
              {errors.password && <HelperText type="error">{errors.password}</HelperText>}

              <TextInput
                label="Confirm Password"
                value={passwordConfirm}
                onChangeText={setPasswordConfirm}
                secureTextEntry={!showPassword}
                mode="outlined"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                left={<TextInput.Icon icon="lock-check-outline" />}
                error={!!errors.password_confirm}
              />
              {errors.password_confirm && (
                <HelperText type="error">{errors.password_confirm}</HelperText>
              )}

              {errors.general && (
                <HelperText type="error" visible>
                  {errors.general}
                </HelperText>
              )}

              <Button
                mode="contained"
                onPress={handleRegister}
                loading={registerMutation.isPending}
                disabled={registerMutation.isPending}
                style={styles.button}
                contentStyle={styles.buttonContent}
                buttonColor={role === 'doctor' ? colors.purple : colors.primary}
                labelStyle={styles.buttonLabel}
              >
                Create Account
              </Button>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Already have an account? </Text>
                <Pressable onPress={() => router.push('/(auth)/login')}>
                  <Text style={{ ...styles.footerLink, color: role === 'doctor' ? colors.purple : colors.primary }}>
                    Sign In
                  </Text>
                </Pressable>
              </View>
            </View>
          </Animated.View>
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
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  hero: { alignItems: 'center', marginBottom: spacing.xl, marginTop: spacing.md },
  logoBubble: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    ...shadows.colored(colors.primary),
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 4,
    color: colors.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.lg,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  roleRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  roleCard: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    padding: spacing.md,
    position: 'relative',
  },
  roleIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  roleLabel: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  roleDesc: { fontSize: 11, color: colors.textSecondary, marginTop: 2, lineHeight: 14 },
  roleCheck: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: { gap: 10 },
  input: { backgroundColor: colors.surface },
  inputOutline: { borderRadius: radius.md },
  genderRow: { flexDirection: 'row', gap: spacing.md, marginBottom: 4 },
  genderPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 12,
    backgroundColor: colors.surfaceAlt,
  },
  genderLabel: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  button: {
    marginTop: spacing.md,
    borderRadius: radius.md,
  },
  buttonContent: { paddingVertical: 6 },
  buttonLabel: { fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  footerText: { color: colors.textSecondary, fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: '700' },
});
