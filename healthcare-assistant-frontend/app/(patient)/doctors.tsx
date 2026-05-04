import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Searchbar, Text, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { doctorApi } from '../../services/api';
import { ScreenHeader } from '../../components/ScreenHeader';
import { AnimatedCard } from '../../components/AnimatedCard';
import { LoadingPulse } from '../../components/LoadingPulse';
import { EmptyState } from '../../components/EmptyState';
import { colors, radius, shadows, spacing } from '../../constants/theme';

function initialsOf(name: string) {
  return name
    .replace(/^Dr\.?\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

const AVATAR_COLORS = [
  { tint: colors.primary, soft: colors.primarySoft },
  { tint: colors.purple, soft: colors.purpleSoft },
  { tint: colors.teal, soft: colors.tealSoft },
  { tint: colors.orange, soft: colors.orangeSoft },
  { tint: colors.pink, soft: colors.pinkSoft },
  { tint: colors.indigo, soft: colors.indigoSoft },
];

export default function DoctorsDirectoryScreen() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');

  const doctorsQuery = useQuery({
    queryKey: ['patient-doctor-directory', search],
    queryFn: async () => (await doctorApi.directory(search.trim() || undefined)).data,
  });

  const assignMutation = useMutation({
    mutationFn: (doctorId: number) => doctorApi.assignDoctor(doctorId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['patient-doctor-directory'] });
    },
  });

  const unassignMutation = useMutation({
    mutationFn: (doctorId: number) => doctorApi.unassignDoctor(doctorId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['patient-doctor-directory'] });
    },
  });

  const doctors = doctorsQuery.data ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <ScreenHeader
          title="Find Doctors"
          subtitle="Connect with specialists"
          icon="doctor"
          gradient="heroPink"
        />

        <View style={styles.content}>
          <Searchbar
            placeholder="Search specialty, system, or name"
            value={search}
            onChangeText={setSearch}
            style={styles.search}
            inputStyle={styles.searchInput}
            iconColor={colors.textSecondary}
            placeholderTextColor={colors.textTertiary}
          />

          {doctorsQuery.isLoading ? (
            <View style={styles.loadingWrap}>
              <LoadingPulse label="Finding doctors" />
            </View>
          ) : null}

          {doctors.map((doctor, idx) => {
            const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];
            const isBusy = assignMutation.isPending || unassignMutation.isPending;
            return (
              <AnimatedCard key={doctor.id} delay={idx * 60} style={styles.cardWrap}>
                <View style={styles.card}>
                  <View style={styles.cardTop}>
                    <View style={[styles.avatar, { backgroundColor: color.soft }]}>
                      <Text style={[styles.avatarText, { color: color.tint }]}>
                        {initialsOf(doctor.name)}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.nameRow}>
                        <Text style={styles.name}>{doctor.name}</Text>
                        {doctor.is_assigned ? (
                          <View style={styles.assignedBadge}>
                            <MaterialCommunityIcons
                              name="check-circle"
                              size={12}
                              color={colors.success}
                            />
                            <Text style={styles.assignedText}>Assigned</Text>
                          </View>
                        ) : null}
                      </View>
                      <View style={styles.metaRow}>
                        <MaterialCommunityIcons
                          name="medical-bag"
                          size={12}
                          color={color.tint}
                        />
                        <Text style={[styles.metaText, { color: color.tint }]}>
                          {doctor.specialty_label || 'General'}
                        </Text>
                      </View>
                      {doctor.hospital ? (
                        <View style={styles.metaRow}>
                          <MaterialCommunityIcons
                            name="hospital-building"
                            size={12}
                            color={colors.textTertiary}
                          />
                          <Text style={styles.metaText}>{doctor.hospital}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                  <View style={styles.actions}>
                    {doctor.is_assigned ? (
                      <Button
                        mode="outlined"
                        onPress={() => unassignMutation.mutate(doctor.id)}
                        disabled={isBusy}
                        style={styles.actionBtn}
                        textColor={colors.danger}
                        icon="account-minus-outline"
                        compact
                      >
                        Unassign
                      </Button>
                    ) : (
                      <Button
                        mode="contained"
                        onPress={() => assignMutation.mutate(doctor.id)}
                        disabled={isBusy}
                        style={styles.actionBtn}
                        buttonColor={color.tint}
                        icon="account-plus"
                        compact
                      >
                        Assign
                      </Button>
                    )}
                  </View>
                </View>
              </AnimatedCard>
            );
          })}

          {!doctorsQuery.isLoading && !doctors.length ? (
            <EmptyState
              icon="account-search-outline"
              title="No doctors found"
              description="Try a different specialty or keyword."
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
  search: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    marginBottom: spacing.md,
    elevation: 0,
    shadowOpacity: 0,
  },
  searchInput: { fontSize: 14, color: colors.textPrimary },
  loadingWrap: { marginTop: spacing.lg },
  cardWrap: { marginBottom: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  name: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, flexShrink: 1 },
  assignedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.greenSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  assignedText: { color: colors.success, fontSize: 10.5, fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  metaText: { color: colors.textSecondary, fontSize: 12, fontWeight: '500' },
  actions: { marginTop: spacing.md, alignItems: 'flex-start' },
  actionBtn: { borderRadius: radius.md },
});
