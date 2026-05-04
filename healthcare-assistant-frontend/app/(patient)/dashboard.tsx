import { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import {
  Text,
  Menu,
  TouchableRipple,
  Divider,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { authApi, symptomsApi } from '../../services/api';
import { useQuery } from '@tanstack/react-query';
import { Gradient } from '../../components/Gradient';
import { FeatureTile } from '../../components/FeatureTile';
import { SectionCard } from '../../components/SectionCard';
import { AnimatedBar } from '../../components/AnimatedBar';
import { LoadingPulse } from '../../components/LoadingPulse';
import { colors, gradients, radius, shadows, spacing } from '../../constants/theme';

export default function PatientDashboard() {
  const { user, logout, refreshToken } = useAuthStore();
  const router = useRouter();
  const [menuVisible, setMenuVisible] = useState(false);
  const userGender = user?.patient_profile?.gender;
  const avatarIcon =
    userGender === 'female'
      ? 'human-female'
      : userGender === 'male'
        ? 'human-male'
        : 'account';
  const statsQuery = useQuery({
    queryKey: ['patient-symptom-stats'],
    queryFn: async () => (await symptomsApi.stats()).data,
  });

  const handleLogout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch { /* ignore errors on logout */ }
    await logout();
    router.replace('/(auth)/login');
  };

  const stats = statsQuery.data;
  const maxTrend = stats
    ? Math.max(1, ...stats.trend_last_7_days.map((d) => d.count))
    : 1;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Gradient colors={gradients.heroBlue} style={styles.hero}>
          <View style={styles.heroOrbLarge} />
          <View style={styles.heroOrbSmall} />
          <View style={styles.heroTopRow}>
            <View style={styles.heroTextWrap}>
              <Text style={styles.heroGreeting}>Good day</Text>
              <Text style={styles.heroName}>
                {user?.name?.split(' ')[0] ?? 'Patient'} 👋
              </Text>
              <Text style={styles.heroTagline}>
                How are you feeling today?
              </Text>
            </View>
            <Menu
              visible={menuVisible}
              onDismiss={() => setMenuVisible(false)}
              anchor={
                <TouchableRipple
                  onPress={() => setMenuVisible(true)}
                  borderless
                  style={styles.avatarButton}
                  accessibilityLabel="Open user menu"
                >
                  <View style={styles.avatar}>
                    <MaterialCommunityIcons name={avatarIcon} size={24} color="#fff" />
                  </View>
                </TouchableRipple>
              }
            >
              <Menu.Item
                title={`${user?.name || 'Patient'}${user?.patient_profile?.age ? `, ${user.patient_profile.age}` : ''}`}
                onPress={() => {}}
                disabled
              />
              <Divider />
              <Menu.Item
                leadingIcon="logout"
                title="Sign Out"
                onPress={async () => {
                  setMenuVisible(false);
                  await handleLogout();
                }}
              />
            </Menu>
          </View>

          <View style={styles.heroMetrics}>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricValue}>
                {stats?.total_sessions ?? 0}
              </Text>
              <Text style={styles.heroMetricLabel}>Total Sessions</Text>
            </View>
            <View style={styles.heroMetricDivider} />
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricValue}>
                {stats?.urgency_counts['self-care'] ?? 0}
              </Text>
              <Text style={styles.heroMetricLabel}>Self Care</Text>
            </View>
            <View style={styles.heroMetricDivider} />
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricValue}>
                {stats?.urgency_counts.emergency ?? 0}
              </Text>
              <Text style={styles.heroMetricLabel}>Emergency</Text>
            </View>
          </View>
        </Gradient>

        <View style={styles.content}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <Text style={styles.sectionSubtitle}>Tap any service</Text>
          </View>

          <FeatureTile
            icon="stethoscope"
            title="Symptom Checker"
            description="Describe your symptoms for instant AI analysis"
            tint={colors.primary}
            tintSoft={colors.primarySoft}
            onPress={() => router.push('/(patient)/symptom-checker')}
            delay={60}
          />
          <FeatureTile
            icon="image-plus"
            title="Upload Medical Image"
            description="Prescriptions, reports, X-rays or skin images"
            tint={colors.purple}
            tintSoft={colors.purpleSoft}
            onPress={() => router.push('/(patient)/upload-image')}
            delay={120}
          />
          <FeatureTile
            icon="food-apple"
            title="Diet & Lifestyle"
            description="Personalised nutrition and wellness tips"
            tint={colors.green}
            tintSoft={colors.greenSoft}
            onPress={() => router.push('/(patient)/recommendations')}
            delay={180}
          />
          <FeatureTile
            icon="file-document-multiple"
            title="Health Records"
            description="Your full history in one organised view"
            tint={colors.orange}
            tintSoft={colors.orangeSoft}
            onPress={() => router.push('/(patient)/health-records')}
            delay={240}
          />
          <FeatureTile
            icon="robot-happy"
            title="AI Chatbot"
            description="Ask general health and wellness questions"
            tint={colors.teal}
            tintSoft={colors.tealSoft}
            onPress={() => router.push('/(patient)/chatbot')}
            delay={300}
          />
          <FeatureTile
            icon="doctor"
            title="Find Doctors"
            description="Connect with specialists from our directory"
            tint={colors.pink}
            tintSoft={colors.pinkSoft}
            onPress={() => router.push('/(patient)/doctors')}
            delay={360}
          />

          <View style={[styles.sectionTitleRow, { marginTop: spacing.lg }]}>
            <Text style={styles.sectionTitle}>Health Trends</Text>
            <Text style={styles.sectionSubtitle}>Last 7 days</Text>
          </View>

          <SectionCard
            icon="chart-timeline-variant"
            iconTint={colors.primary}
            iconTintSoft={colors.primarySoft}
            title="Symptom Activity"
            subtitle="AI outputs are advisory, not a diagnosis."
            delay={420}
          >
            {statsQuery.isLoading ? <LoadingPulse label="Loading your trends" /> : null}
            {stats ? (
              <>
                <View style={styles.urgencyRow}>
                  <View style={[styles.pill, { backgroundColor: colors.greenSoft }]}>
                    <MaterialCommunityIcons name="leaf" size={14} color={colors.success} />
                    <Text style={[styles.pillText, { color: colors.success }]}>
                      {stats.urgency_counts['self-care']} self-care
                    </Text>
                  </View>
                  <View style={[styles.pill, { backgroundColor: colors.amberSoft }]}>
                    <MaterialCommunityIcons name="stethoscope" size={14} color={colors.warning} />
                    <Text style={[styles.pillText, { color: colors.warning }]}>
                      {stats.urgency_counts.see_a_doctor} doctor
                    </Text>
                  </View>
                  <View style={[styles.pill, { backgroundColor: colors.redSoft }]}>
                    <MaterialCommunityIcons name="alert-octagon" size={14} color={colors.danger} />
                    <Text style={[styles.pillText, { color: colors.danger }]}>
                      {stats.urgency_counts.emergency} emergency
                    </Text>
                  </View>
                </View>

                <View style={styles.trendWrap}>
                  {stats.trend_last_7_days.map((item, idx) => {
                    const progress = item.count / maxTrend;
                    const label = item.date ? item.date.slice(5) : `D${idx + 1}`;
                    return (
                      <View key={`${item.date}-${idx}`} style={styles.trendRow}>
                        <Text style={styles.trendLabel}>{label}</Text>
                        <View style={styles.trendBarWrap}>
                          <AnimatedBar
                            progress={progress}
                            color={colors.primary}
                            trackColor={colors.borderSoft}
                            height={8}
                            delay={480 + idx * 60}
                          />
                        </View>
                        <Text style={styles.trendCount}>{item.count}</Text>
                      </View>
                    );
                  })}
                </View>
              </>
            ) : null}
          </SectionCard>

          <Pressable
            onPress={() => router.push('/(patient)/symptom-checker')}
            style={styles.ctaCard}
          >
            <Gradient colors={gradients.heroPurple} style={styles.ctaGradient}>
              <View style={styles.ctaInner}>
                <View>
                  <Text style={styles.ctaTitle}>Feeling unwell?</Text>
                  <Text style={styles.ctaDesc}>
                    Get an instant AI symptom analysis in under a minute.
                  </Text>
                </View>
                <View style={styles.ctaIcon}>
                  <MaterialCommunityIcons name="arrow-right" size={20} color="#fff" />
                </View>
              </View>
            </Gradient>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { paddingBottom: spacing.xxxl },
  hero: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    position: 'relative',
  },
  heroOrbLarge: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -70,
    right: -60,
  },
  heroOrbSmall: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -40,
    left: -30,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  heroTextWrap: { flex: 1, paddingRight: 8 },
  heroGreeting: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  heroName: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  heroTagline: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    marginTop: 4,
    fontWeight: '500',
  },
  avatarButton: { borderRadius: 999 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMetrics: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    zIndex: 2,
  },
  heroMetric: { flex: 1, alignItems: 'center' },
  heroMetricValue: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  heroMetricLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    marginTop: 2,
    fontWeight: '600',
  },
  heroMetricDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginVertical: 4,
  },
  content: { padding: spacing.xl, gap: 0 },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  sectionSubtitle: { color: colors.textTertiary, fontSize: 12, fontWeight: '600' },
  urgencyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  pillText: { fontSize: 11.5, fontWeight: '700' },
  trendWrap: { gap: 8, marginTop: 4 },
  trendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  trendLabel: { width: 44, color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  trendBarWrap: { flex: 1 },
  trendCount: {
    width: 24,
    textAlign: 'right',
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  ctaCard: { marginTop: spacing.lg, borderRadius: radius.lg, overflow: 'hidden', ...shadows.md },
  ctaGradient: { borderRadius: radius.lg, padding: spacing.lg },
  ctaInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  ctaTitle: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  ctaDesc: { color: 'rgba(255,255,255,0.92)', fontSize: 13, marginTop: 4, maxWidth: 240 },
  ctaIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
});
