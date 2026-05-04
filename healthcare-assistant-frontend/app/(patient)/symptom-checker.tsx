import { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, TextInput, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { symptomsApi } from '../../services/api';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionCard } from '../../components/SectionCard';
import { LoadingPulse } from '../../components/LoadingPulse';
import { EmptyState } from '../../components/EmptyState';
import { UrgencyBadge, urgencyConfig } from '../../components/UrgencyBadge';
import { colors, radius, shadows, spacing } from '../../constants/theme';

const QUICK_SUGGESTIONS = [
  { label: 'Headache + nausea', text: 'I have a throbbing headache and nausea for the past 6 hours.' },
  { label: 'Fever + sore throat', text: 'Fever of 101°F for 2 days with sore throat and body aches.' },
  { label: 'Stomach pain', text: 'Sharp stomach pain after meals for 3 days, no vomiting.' },
  { label: 'Dizziness', text: 'Frequent dizziness and light-headedness when standing up.' },
];

export default function SymptomCheckerScreen() {
  const [symptomsText, setSymptomsText] = useState('');

  const analyzeMutation = useMutation({
    mutationFn: () => symptomsApi.analyze(symptomsText.trim()),
  });

  const historyQuery = useQuery({
    queryKey: ['symptom-history'],
    queryFn: async () => (await symptomsApi.history()).data,
  });

  const latest = useMemo(
    () => analyzeMutation.data?.data ?? historyQuery.data?.[0],
    [analyzeMutation.data, historyQuery.data],
  );

  const latestConfig = latest ? urgencyConfig(latest.urgency_level) : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <ScreenHeader
          title="Symptom Checker"
          subtitle="AI-powered health insights"
          icon="stethoscope"
          gradient="heroBlue"
        />

        <View style={styles.content}>
          <SectionCard
            icon="clipboard-edit-outline"
            iconTint={colors.primary}
            iconTintSoft={colors.primarySoft}
            title="Describe your symptoms"
            subtitle="Be specific about duration, severity, and when it started."
            delay={60}
          >
            <TextInput
              mode="outlined"
              multiline
              numberOfLines={5}
              placeholder="Example: Fever for 2 days, sore throat, body aches..."
              value={symptomsText}
              onChangeText={setSymptomsText}
              outlineStyle={{ borderRadius: radius.md }}
              style={styles.textArea}
            />

            <Text style={styles.suggestionLabel}>Quick suggestions</Text>
            <View style={styles.suggestionRow}>
              {QUICK_SUGGESTIONS.map((s) => (
                <View key={s.label} style={styles.suggestionChip}>
                  <Text
                    onPress={() => setSymptomsText(s.text)}
                    style={styles.suggestionChipText}
                  >
                    {s.label}
                  </Text>
                </View>
              ))}
            </View>

            <Button
              mode="contained"
              style={styles.analyzeBtn}
              contentStyle={{ paddingVertical: 6 }}
              buttonColor={colors.primary}
              onPress={() => analyzeMutation.mutate()}
              disabled={symptomsText.trim().length < 5 || analyzeMutation.isPending}
              loading={analyzeMutation.isPending}
              labelStyle={styles.analyzeBtnLabel}
              icon="robot-happy-outline"
            >
              Analyze with AI
            </Button>

            {analyzeMutation.isError && (
              <View style={styles.errorBanner}>
                <MaterialCommunityIcons name="alert-circle" size={16} color={colors.danger} />
                <Text style={styles.errorText}>Failed to analyze symptoms. Please try again.</Text>
              </View>
            )}
          </SectionCard>

          {historyQuery.isLoading && !latest ? (
            <View style={styles.loadingWrap}>
              <LoadingPulse label="Loading your history" />
            </View>
          ) : null}

          {latest && latestConfig ? (
            <SectionCard
              icon="brain"
              iconTint={latestConfig.tint}
              iconTintSoft={latestConfig.tintSoft}
              title="Latest AI Analysis"
              delay={140}
              style={{ marginTop: spacing.md }}
              right={<UrgencyBadge level={latest.urgency_level} />}
            >
              {latest.ai_response?.possible_conditions?.length ? (
                <>
                  <Text style={styles.subHeading}>Possible Conditions</Text>
                  <View style={{ gap: spacing.md }}>
                    {latest.ai_response.possible_conditions.map((c, idx) => (
                      <View key={`${c.name}-${idx}`} style={styles.conditionCard}>
                        <View style={styles.conditionHeader}>
                          <View style={styles.conditionNumber}>
                            <Text style={styles.conditionNumberText}>{idx + 1}</Text>
                          </View>
                          <Text style={styles.conditionName}>{c.name}</Text>
                          <View style={styles.likelihoodBadge}>
                            <Text style={styles.likelihoodText}>{c.likelihood}</Text>
                          </View>
                        </View>
                        <Text style={styles.conditionDesc}>{c.description}</Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : null}

              {latest.ai_response?.general_advice ? (
                <View style={styles.adviceBox}>
                  <View style={styles.adviceHeader}>
                    <MaterialCommunityIcons name="lightbulb-on" size={16} color={colors.amber} />
                    <Text style={styles.adviceTitle}>General Advice</Text>
                  </View>
                  <Text style={styles.adviceText}>{latest.ai_response.general_advice}</Text>
                </View>
              ) : null}
            </SectionCard>
          ) : null}

          <SectionCard
            icon="history"
            iconTint={colors.purple}
            iconTintSoft={colors.purpleSoft}
            title="Recent Sessions"
            subtitle="Your last 5 symptom check-ins"
            delay={220}
            style={{ marginTop: spacing.md }}
          >
            {(historyQuery.data ?? []).slice(0, 5).map((item, idx, arr) => {
              const cfg = urgencyConfig(item.urgency_level);
              return (
                <View
                  key={item.id}
                  style={[
                    styles.historyItem,
                    idx !== arr.length - 1 && styles.historyDivider,
                  ]}
                >
                  <View style={[styles.historyIcon, { backgroundColor: cfg.tintSoft }]}>
                    <MaterialCommunityIcons name={cfg.icon} size={16} color={cfg.tint} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={2} style={styles.historyText}>
                      {item.symptoms_text}
                    </Text>
                    <Text style={styles.historyMeta}>
                      {new Date(item.created_at).toLocaleString()} · {cfg.label}
                    </Text>
                  </View>
                </View>
              );
            })}
            {!historyQuery.data?.length && !historyQuery.isLoading ? (
              <EmptyState
                icon="clipboard-text-outline"
                title="No history yet"
                description="Your analyzed symptoms will appear here."
              />
            ) : null}
          </SectionCard>

          <View style={styles.disclaimer}>
            <MaterialCommunityIcons name="shield-alert-outline" size={14} color={colors.textTertiary} />
            <Text style={styles.disclaimerText}>
              For informational use only. Not a medical diagnosis.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { paddingBottom: spacing.xxxl },
  content: { padding: spacing.xl, marginTop: -spacing.lg },
  textArea: { backgroundColor: colors.surface, minHeight: 110 },
  suggestionLabel: {
    fontSize: 12,
    color: colors.textTertiary,
    fontWeight: '700',
    marginTop: spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  suggestionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing.sm,
  },
  suggestionChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  suggestionChipText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  analyzeBtn: {
    marginTop: spacing.lg,
    borderRadius: radius.md,
    ...shadows.colored(colors.primary),
  },
  analyzeBtnLabel: { fontSize: 14, fontWeight: '700' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.md,
    backgroundColor: colors.redSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '600', flex: 1 },
  loadingWrap: { marginTop: spacing.lg },
  subHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  conditionCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  conditionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  conditionNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conditionNumberText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  conditionName: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  likelihoodBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  likelihoodText: { fontSize: 10, fontWeight: '700', color: colors.primary },
  conditionDesc: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  adviceBox: {
    marginTop: spacing.md,
    backgroundColor: colors.amberSoft,
    padding: spacing.md,
    borderRadius: radius.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.amber,
  },
  adviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  adviceTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#78350F',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  adviceText: { fontSize: 13, color: '#78350F', lineHeight: 19 },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  historyDivider: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  historyIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyText: { color: colors.textPrimary, fontSize: 13.5, lineHeight: 19 },
  historyMeta: { color: colors.textTertiary, fontSize: 11.5, marginTop: 4, fontWeight: '500' },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.lg,
  },
  disclaimerText: { color: colors.textTertiary, fontSize: 11.5, fontWeight: '500' },
});
