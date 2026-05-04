import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { doctorApi } from '../../services/api';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { AnimatedCard } from '../../components/AnimatedCard';
import { LoadingPulse } from '../../components/LoadingPulse';
import { EmptyState } from '../../components/EmptyState';
import { colors, radius, shadows, spacing } from '../../constants/theme';

const AVATAR_COLORS = [
  { tint: colors.primary, soft: colors.primarySoft },
  { tint: colors.purple, soft: colors.purpleSoft },
  { tint: colors.teal, soft: colors.tealSoft },
  { tint: colors.orange, soft: colors.orangeSoft },
  { tint: colors.pink, soft: colors.pinkSoft },
  { tint: colors.indigo, soft: colors.indigoSoft },
];

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export default function PatientsScreen() {
  const router = useRouter();
  const patientsQuery = useQuery({
    queryKey: ['doctor-patients'],
    queryFn: async () => (await doctorApi.listPatients()).data,
  });

  const patients = patientsQuery.data ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <ScreenHeader
          title="My Patients"
          subtitle={`${patients.length} assigned patient${patients.length === 1 ? '' : 's'}`}
          icon="account-group"
          gradient="heroPurple"
        />

        <View style={styles.content}>
          {patientsQuery.isLoading ? (
            <View style={styles.loadingWrap}>
              <LoadingPulse label="Loading patients" />
            </View>
          ) : null}

          {patients.map((p, idx) => {
            const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];
            return (
              <AnimatedCard
                key={p.id}
                delay={idx * 60}
                onPress={() => router.push(`/(doctor)/patient/${p.id}`)}
                style={styles.cardWrap}
              >
                <View style={styles.card}>
                  <View style={[styles.avatar, { backgroundColor: color.soft }]}>
                    <Text style={[styles.avatarText, { color: color.tint }]}>
                      {initialsOf(p.name) || '?'}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{p.name}</Text>
                    <Text style={styles.email} numberOfLines={1}>
                      {p.email}
                    </Text>
                    <View style={styles.chipRow}>
                      <View style={styles.chip}>
                        <MaterialCommunityIcons
                          name="calendar-account"
                          size={11}
                          color={colors.textSecondary}
                        />
                        <Text style={styles.chipText}>
                          Age {p.profile?.age ?? 'N/A'}
                        </Text>
                      </View>
                      <View style={styles.chip}>
                        <MaterialCommunityIcons
                          name="water"
                          size={11}
                          color={colors.danger}
                        />
                        <Text style={styles.chipText}>
                          {p.profile?.blood_type || 'N/A'}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={22}
                    color={colors.textTertiary}
                  />
                </View>
              </AnimatedCard>
            );
          })}

          {!patientsQuery.isLoading && !patients.length ? (
            <EmptyState
              icon="account-off-outline"
              title="No patients assigned"
              description="Once patients assign you, they'll appear here."
            />
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { paddingBottom: spacing.xxxl },
  content: { padding: spacing.xl, marginTop: -spacing.lg },
  loadingWrap: { marginTop: spacing.lg },
  cardWrap: { marginBottom: spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  name: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  email: { fontSize: 12, color: colors.textTertiary, marginTop: 2 },
  chipRow: { flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.bgAlt,
  },
  chipText: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
});
