import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { symptomsApi, imagesApi, recommendationsApi } from '../../services/api';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionCard } from '../../components/SectionCard';
import { LoadingPulse } from '../../components/LoadingPulse';
import { EmptyState } from '../../components/EmptyState';
import { StatTile } from '../../components/StatTile';
import { urgencyConfig } from '../../components/UrgencyBadge';
import { colors, radius, spacing } from '../../constants/theme';

export default function HealthRecordsScreen() {
  const symptomsQuery = useQuery({
    queryKey: ['records-symptoms'],
    queryFn: async () => (await symptomsApi.history()).data,
  });
  const imagesQuery = useQuery({
    queryKey: ['records-images'],
    queryFn: async () => (await imagesApi.list()).data,
  });
  const recsQuery = useQuery({
    queryKey: ['records-recommendations'],
    queryFn: async () => (await recommendationsApi.current()).data,
  });

  const isLoading = symptomsQuery.isLoading || imagesQuery.isLoading || recsQuery.isLoading;
  const symptoms = symptomsQuery.data ?? [];
  const images = imagesQuery.data ?? [];
  const recs = recsQuery.data ? [recsQuery.data] : [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <ScreenHeader
          title="Health Records"
          subtitle="Your complete health history"
          icon="file-document-multiple"
          gradient="heroSunset"
        />

        <View style={styles.content}>
          <View style={styles.statsGrid}>
            <StatTile
              label="Symptom Sessions"
              value={symptoms.length}
              icon="clipboard-pulse"
              tint={colors.primary}
              tintSoft={colors.primarySoft}
              delay={60}
            />
            <StatTile
              label="Medical Images"
              value={images.length}
              icon="image-multiple"
              tint={colors.purple}
              tintSoft={colors.purpleSoft}
              delay={120}
            />
            <StatTile
              label="Diet Plans"
              value={recs.length}
              icon="food-apple"
              tint={colors.green}
              tintSoft={colors.greenSoft}
              delay={180}
            />
            <StatTile
              label="All Records"
              value={symptoms.length + images.length + recs.length}
              icon="database"
              tint={colors.orange}
              tintSoft={colors.orangeSoft}
              delay={240}
            />
          </View>

          {isLoading ? (
            <View style={styles.loadingWrap}>
              <LoadingPulse label="Loading your records" />
            </View>
          ) : null}

          <SectionCard
            icon="stethoscope"
            iconTint={colors.primary}
            iconTintSoft={colors.primarySoft}
            title="Recent Symptoms"
            subtitle="Your last 5 symptom check-ins"
            delay={300}
            style={{ marginTop: spacing.md }}
          >
            {symptoms.slice(0, 5).map((s, idx, arr) => {
              const cfg = urgencyConfig(s.urgency_level);
              return (
                <View
                  key={s.id}
                  style={[
                    styles.row,
                    idx !== arr.length - 1 && styles.rowDivider,
                  ]}
                >
                  <View style={[styles.rowIcon, { backgroundColor: cfg.tintSoft }]}>
                    <MaterialCommunityIcons name={cfg.icon} size={16} color={cfg.tint} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={2} style={styles.rowTitle}>
                      {s.symptoms_text}
                    </Text>
                    <Text style={styles.rowMeta}>
                      {new Date(s.created_at).toLocaleString()} · {cfg.label}
                    </Text>
                  </View>
                </View>
              );
            })}
            {!isLoading && !symptoms.length ? (
              <EmptyState
                icon="clipboard-text-outline"
                title="No symptom records yet"
                description="Your analyzed symptoms will appear here."
              />
            ) : null}
          </SectionCard>

          <SectionCard
            icon="image-multiple"
            iconTint={colors.purple}
            iconTintSoft={colors.purpleSoft}
            title="Recent Medical Images"
            subtitle="Your last 5 uploaded images"
            delay={360}
            style={{ marginTop: spacing.md }}
          >
            {images.slice(0, 5).map((img, idx, arr) => (
              <View
                key={img.id}
                style={[
                  styles.row,
                  idx !== arr.length - 1 && styles.rowDivider,
                ]}
              >
                <View style={[styles.rowIcon, { backgroundColor: colors.purpleSoft }]}>
                  <MaterialCommunityIcons name="image" size={16} color={colors.purple} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={styles.rowTitle}>
                    {img.ai_title || img.original_filename || 'Image'}
                  </Text>
                  <Text style={styles.rowMeta}>
                    {new Date(img.uploaded_at).toLocaleString()} · {img.image_type}
                  </Text>
                </View>
              </View>
            ))}
            {!isLoading && !images.length ? (
              <EmptyState
                icon="image-off-outline"
                title="No image records yet"
                description="Upload medical images to see them here."
              />
            ) : null}
          </SectionCard>

          <SectionCard
            icon="food-apple"
            iconTint={colors.green}
            iconTintSoft={colors.greenSoft}
            title="Current Recommendation"
            delay={420}
            style={{ marginTop: spacing.md }}
          >
            {recs.slice(0, 5).map((r, idx, arr) => (
              <View
                key={r.id}
                style={[
                  styles.row,
                  idx !== arr.length - 1 && styles.rowDivider,
                ]}
              >
                <View style={[styles.rowIcon, { backgroundColor: colors.greenSoft }]}>
                  <MaterialCommunityIcons name="leaf" size={16} color={colors.green} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {(r.recommendation_data.foods_recommended ?? []).slice(0, 2).join(', ') ||
                      'Recommendation generated'}
                  </Text>
                  <Text style={styles.rowMeta}>
                    {new Date(r.generated_at).toLocaleString()}
                  </Text>
                </View>
              </View>
            ))}
            {!isLoading && !recs.length ? (
              <EmptyState
                icon="food-apple-outline"
                title="No recommendations yet"
                description="Generate a plan on the Diet tab to see it here."
              />
            ) : null}
          </SectionCard>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { paddingBottom: spacing.xxxl },
  content: { padding: spacing.xl, marginTop: -spacing.lg },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  loadingWrap: { marginTop: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { color: colors.textPrimary, fontSize: 13.5, fontWeight: '500', lineHeight: 19 },
  rowMeta: { color: colors.textTertiary, fontSize: 11.5, marginTop: 4 },
});
