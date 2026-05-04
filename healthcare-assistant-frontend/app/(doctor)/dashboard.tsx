import { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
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
import { authApi, doctorApi } from '../../services/api';
import { useQuery } from '@tanstack/react-query';
import { Gradient } from '../../components/Gradient';
import { StatTile } from '../../components/StatTile';
import { FeatureTile } from '../../components/FeatureTile';
import { SectionCard } from '../../components/SectionCard';
import { AnimatedBar } from '../../components/AnimatedBar';
import { LoadingPulse } from '../../components/LoadingPulse';
import { colors, gradients, radius, spacing } from '../../constants/theme';

export default function DoctorDashboard() {
  const { user, logout, refreshToken } = useAuthStore();
  const router = useRouter();
  const [menuVisible, setMenuVisible] = useState(false);

  const patientsQuery = useQuery({
    queryKey: ['doctor-patients'],
    queryFn: async () => (await doctorApi.listPatients()).data,
  });
  const statsQuery = useQuery({
    queryKey: ['doctor-dashboard-stats'],
    queryFn: async () => (await doctorApi.dashboardStats()).data,
  });

  const handleLogout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch { /* ignore */ }
    await logout();
    router.replace('/(auth)/login');
  };

  const urgencyLabel = (value: string) => {
    if (value === 'self-care') return 'Self Care';
    if (value === 'see_a_doctor') return 'See Doctor';
    if (value === 'emergency') return 'Emergency';
    return value;
  };

  const urgencyColor = (value: string) => {
    if (value === 'self-care') return colors.success;
    if (value === 'see_a_doctor') return colors.warning;
    if (value === 'emergency') return colors.danger;
    return colors.primary;
  };

  const stats = statsQuery.data;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Gradient colors={gradients.heroPurple} style={styles.hero}>
          <View style={styles.heroOrbLarge} />
          <View style={styles.heroOrbSmall} />
          <View style={styles.heroTopRow}>
            <View style={styles.heroTextWrap}>
              <Text style={styles.heroGreeting}>Welcome back</Text>
              <Text style={styles.heroName}>
                Dr. {user?.name?.split(' ')[0] ?? 'Doctor'}
              </Text>
              <Text style={styles.heroTagline}>Your clinical overview for today</Text>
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
                    <MaterialCommunityIcons name="doctor" size={24} color="#fff" />
                  </View>
                </TouchableRipple>
              }
            >
              <Menu.Item title={user?.name || 'Doctor'} onPress={() => {}} disabled />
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
        </Gradient>

        <View style={styles.content}>
          <View style={styles.statsGrid}>
            <StatTile
              label="Patients"
              value={stats?.total_assigned_patients ?? patientsQuery.data?.length ?? 0}
              icon="account-group"
              tint={colors.primary}
              tintSoft={colors.primarySoft}
              delay={60}
            />
            <StatTile
              label="Sessions"
              value={stats?.total_symptom_sessions ?? 0}
              icon="clipboard-pulse"
              tint={colors.purple}
              tintSoft={colors.purpleSoft}
              delay={120}
            />
            <StatTile
              label="Images"
              value={stats?.total_medical_images ?? 0}
              icon="image-multiple"
              tint={colors.teal}
              tintSoft={colors.tealSoft}
              delay={180}
            />
            <StatTile
              label="Notes"
              value={stats?.total_notes_written ?? 0}
              icon="note-edit"
              tint={colors.orange}
              tintSoft={colors.orangeSoft}
              delay={240}
            />
          </View>

          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Quick Access</Text>
          </View>

          <FeatureTile
            icon="account-group"
            title="My Patients"
            description="View assigned patients, records and AI insights"
            tint={colors.primary}
            tintSoft={colors.primarySoft}
            onPress={() => router.push('/(doctor)/patients')}
            delay={300}
            badge={String(patientsQuery.data?.length ?? 0)}
          />

          <SectionCard
            icon="chart-donut-variant"
            iconTint={colors.purple}
            iconTintSoft={colors.purpleSoft}
            title="Urgency Distribution"
            subtitle="AI-assisted summaries — validate clinically"
            delay={360}
            style={{ marginTop: spacing.md }}
          >
            {statsQuery.isLoading ? <LoadingPulse label="Loading clinical trends" /> : null}
            {stats ? (
              <View style={{ gap: spacing.md }}>
                {[
                  { key: 'self-care', value: stats.urgency_counts['self-care'] },
                  { key: 'see_a_doctor', value: stats.urgency_counts.see_a_doctor },
                  { key: 'emergency', value: stats.urgency_counts.emergency },
                ].map((row, idx) => {
                  const total = Math.max(
                    1,
                    stats.urgency_counts['self-care'],
                    stats.urgency_counts.see_a_doctor,
                    stats.urgency_counts.emergency,
                  );
                  const progress = row.value / total;
                  return (
                    <View key={row.key}>
                      <View style={styles.trendHeader}>
                        <View style={styles.trendLabelWrap}>
                          <View
                            style={[
                              styles.trendDot,
                              { backgroundColor: urgencyColor(row.key) },
                            ]}
                          />
                          <Text style={styles.trendLabel}>{urgencyLabel(row.key)}</Text>
                        </View>
                        <Text style={styles.trendCount}>{row.value}</Text>
                      </View>
                      <AnimatedBar
                        progress={progress}
                        color={urgencyColor(row.key)}
                        height={10}
                        delay={400 + idx * 80}
                      />
                    </View>
                  );
                })}
              </View>
            ) : null}
          </SectionCard>

          <SectionCard
            icon="trophy-award"
            iconTint={colors.amber}
            iconTintSoft={colors.amberSoft}
            title="Top Patients by Sessions"
            subtitle="Most active patients this cycle"
            delay={440}
            style={{ marginTop: spacing.md }}
          >
            {(stats?.top_patients_by_sessions || []).length ? (
              <View style={{ gap: spacing.md }}>
                {(stats?.top_patients_by_sessions || []).map((p, idx) => {
                  const maxSessions = Math.max(
                    1,
                    ...(stats?.top_patients_by_sessions || []).map(
                      (item) => item.symptom_sessions,
                    ),
                  );
                  const progress = p.symptom_sessions / maxSessions;
                  return (
                    <View key={p.patient_id}>
                      <View style={styles.trendHeader}>
                        <View style={styles.rank}>
                          <Text style={styles.rankText}>#{idx + 1}</Text>
                        </View>
                        <Text
                          style={styles.patientName}
                          numberOfLines={1}
                        >
                          {p.patient_name}
                        </Text>
                        <Text style={styles.trendCount}>{p.symptom_sessions}</Text>
                      </View>
                      <AnimatedBar
                        progress={progress}
                        color={colors.primary}
                        height={6}
                        delay={500 + idx * 80}
                      />
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.emptyText}>No patient session data yet.</Text>
            )}
          </SectionCard>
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
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    fontWeight: '600',
  },
  heroName: {
    color: '#fff',
    fontSize: 26,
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
  content: { padding: spacing.xl },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: -spacing.xxl,
    marginBottom: spacing.xl,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  trendLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  trendDot: { width: 10, height: 10, borderRadius: 5 },
  trendLabel: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  trendCount: { color: colors.textPrimary, fontSize: 13, fontWeight: '700' },
  rank: {
    width: 26,
    height: 22,
    borderRadius: 6,
    backgroundColor: colors.amberSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: { fontSize: 10, fontWeight: '800', color: colors.warning },
  patientName: { flex: 1, color: colors.textPrimary, fontSize: 13, fontWeight: '600' },
  emptyText: { color: colors.textSecondary, fontSize: 13 },
});
