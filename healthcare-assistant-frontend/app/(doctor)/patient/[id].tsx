import { useState } from 'react';
import { ScrollView, StyleSheet, View, Pressable, Image, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Text, TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { doctorApi } from '../../../services/api';
import { Gradient } from '../../../components/Gradient';
import { SectionCard } from '../../../components/SectionCard';
import { LoadingPulse } from '../../../components/LoadingPulse';
import { EmptyState } from '../../../components/EmptyState';
import { urgencyConfig } from '../../../components/UrgencyBadge';
import { colors, gradients, radius, shadows, spacing } from '../../../constants/theme';

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export default function DoctorPatientDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const patientId = Number(id);
  const queryClient = useQueryClient();

  const [clinicalNote, setClinicalNote] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);
  const [selectedPreviewUrl, setSelectedPreviewUrl] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [expandedNoteId, setExpandedNoteId] = useState<number | null>(null);

  const detailQuery = useQuery({
    queryKey: ['doctor-patient-detail', patientId],
    queryFn: async () => (await doctorApi.patientDetail(patientId)).data,
    enabled: Number.isFinite(patientId),
  });

  const addNoteMutation = useMutation({
    mutationFn: () =>
      doctorApi.addNote(patientId, {
        clinical_note: clinicalNote.trim(),
        diagnosis: diagnosis.trim(),
        treatment_plan: treatmentPlan.trim(),
      }),
    onSuccess: async () => {
      setClinicalNote('');
      setDiagnosis('');
      setTreatmentPlan('');
      setNoteError(null);
      await queryClient.invalidateQueries({ queryKey: ['doctor-patient-detail', patientId] });
    },
    onError: () => setNoteError('Failed to save note. Please try again.'),
  });

  if (detailQuery.isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <LoadingPulse label="Loading patient" />
        </View>
      </SafeAreaView>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.container}>
          <EmptyState
            icon="alert-circle-outline"
            title="Couldn't load patient"
            description="Please check your connection and try again."
          />
        </View>
      </SafeAreaView>
    );
  }

  const data = detailQuery.data;
  const profile = data.patient_profile;
  const chronic = profile.chronic_conditions ?? [];
  const allergies = profile.allergies ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Gradient colors={gradients.heroPurple} style={styles.hero}>
          <View style={styles.heroDecor} />
          <View style={styles.heroTop}>
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <MaterialCommunityIcons name="arrow-left" size={20} color="#fff" />
            </Pressable>
          </View>
          <View style={styles.heroProfile}>
            <View style={styles.heroAvatar}>
              <Text style={styles.heroAvatarText}>{initialsOf(data.patient.name)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroName}>{data.patient.name}</Text>
              <Text style={styles.heroEmail}>{data.patient.email}</Text>
              <View style={styles.heroChipRow}>
                <View style={styles.heroChip}>
                  <MaterialCommunityIcons name="calendar-account" size={11} color="#fff" />
                  <Text style={styles.heroChipText}>Age {profile.age ?? 'N/A'}</Text>
                </View>
                <View style={styles.heroChip}>
                  <MaterialCommunityIcons name="water" size={11} color="#fff" />
                  <Text style={styles.heroChipText}>{profile.blood_type || 'N/A'}</Text>
                </View>
              </View>
            </View>
          </View>
        </Gradient>

        <View style={styles.content}>
          <SectionCard
            icon="account-heart"
            iconTint={colors.primary}
            iconTintSoft={colors.primarySoft}
            title="Patient Profile"
            delay={60}
          >
            <View style={styles.profileGrid}>
              <View style={styles.profileItem}>
                <Text style={styles.profileLabel}>Age</Text>
                <Text style={styles.profileValue}>{profile.age ?? 'N/A'}</Text>
              </View>
              <View style={styles.profileItem}>
                <Text style={styles.profileLabel}>Blood Type</Text>
                <Text style={styles.profileValue}>{profile.blood_type || 'N/A'}</Text>
              </View>
            </View>
            <View style={styles.tagBlock}>
              <Text style={styles.tagBlockLabel}>Chronic Conditions</Text>
              <View style={styles.tagRow}>
                {chronic.length ? (
                  chronic.map((c) => (
                    <View key={c} style={[styles.tag, { backgroundColor: colors.redSoft }]}>
                      <Text style={[styles.tagText, { color: colors.danger }]}>{c}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.noneText}>None</Text>
                )}
              </View>
            </View>
            <View style={styles.tagBlock}>
              <Text style={styles.tagBlockLabel}>Allergies</Text>
              <View style={styles.tagRow}>
                {allergies.length ? (
                  allergies.map((a) => (
                    <View key={a} style={[styles.tag, { backgroundColor: colors.amberSoft }]}>
                      <Text style={[styles.tagText, { color: colors.warning }]}>{a}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.noneText}>None</Text>
                )}
              </View>
            </View>
          </SectionCard>

          <SectionCard
            icon="clipboard-pulse"
            iconTint={colors.primary}
            iconTintSoft={colors.primarySoft}
            title="Recent Symptom Sessions"
            subtitle="Last 5 entries"
            delay={140}
            style={{ marginTop: spacing.md }}
          >
            {data.symptom_history.slice(0, 5).map((s, idx, arr) => {
              const cfg = urgencyConfig(s.urgency_level);
              return (
                <View
                  key={s.id}
                  style={[styles.row, idx !== arr.length - 1 && styles.rowDivider]}
                >
                  <View style={[styles.rowIcon, { backgroundColor: cfg.tintSoft }]}>
                    <MaterialCommunityIcons name={cfg.icon} size={14} color={cfg.tint} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowText} numberOfLines={2}>
                      {s.symptoms_text}
                    </Text>
                    <Text style={styles.rowMeta}>
                      {new Date(s.created_at).toLocaleString()} · {cfg.label}
                    </Text>
                  </View>
                </View>
              );
            })}
            {!data.symptom_history.length ? (
              <EmptyState
                icon="clipboard-outline"
                title="No symptom data"
                description="This patient hasn't logged symptoms yet."
              />
            ) : null}
          </SectionCard>

          <SectionCard
            icon="image-multiple"
            iconTint={colors.purple}
            iconTintSoft={colors.purpleSoft}
            title="Recent Medical Images"
            subtitle="Tap any image to preview"
            delay={200}
            style={{ marginTop: spacing.md }}
          >
            {data.medical_images.slice(0, 5).map((img, idx, arr) => (
              <Pressable
                key={img.id}
                style={[styles.row, idx !== arr.length - 1 && styles.rowDivider]}
                onPress={() => {
                  if (!img.presigned_url) return;
                  setSelectedPreviewUrl(img.presigned_url);
                  setIsPreviewOpen(true);
                }}
              >
                <View style={[styles.rowIcon, { backgroundColor: colors.purpleSoft }]}>
                  <MaterialCommunityIcons name="image" size={14} color={colors.purple} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowText} numberOfLines={1}>
                    {img.ai_title || img.original_filename || 'Image'}
                  </Text>
                  <Text style={styles.rowMeta}>
                    {new Date(img.uploaded_at).toLocaleString()} · {img.image_type}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={16} color={colors.textTertiary} />
              </Pressable>
            ))}
            {!data.medical_images.length ? (
              <EmptyState
                icon="image-off-outline"
                title="No images"
                description="No medical images uploaded yet."
              />
            ) : null}
          </SectionCard>

          <SectionCard
            icon="note-edit"
            iconTint={colors.teal}
            iconTintSoft={colors.tealSoft}
            title="Add Clinical Note"
            subtitle="Record observations, diagnoses, and treatment"
            delay={260}
            style={{ marginTop: spacing.md }}
          >
            <TextInput
              mode="outlined"
              label="Clinical Note"
              multiline
              value={clinicalNote}
              onChangeText={setClinicalNote}
              style={styles.input}
              outlineStyle={{ borderRadius: radius.md }}
            />
            <TextInput
              mode="outlined"
              label="Diagnosis (optional)"
              multiline
              value={diagnosis}
              onChangeText={setDiagnosis}
              style={styles.input}
              outlineStyle={{ borderRadius: radius.md }}
            />
            <TextInput
              mode="outlined"
              label="Treatment Plan (optional)"
              multiline
              value={treatmentPlan}
              onChangeText={setTreatmentPlan}
              style={styles.input}
              outlineStyle={{ borderRadius: radius.md }}
            />
            <Button
              mode="contained"
              onPress={() => addNoteMutation.mutate()}
              loading={addNoteMutation.isPending}
              disabled={addNoteMutation.isPending || clinicalNote.trim().length < 3}
              style={styles.saveButton}
              buttonColor={colors.teal}
              icon="content-save-outline"
              labelStyle={{ fontWeight: '700' }}
            >
              Save Note
            </Button>
            {noteError ? (
              <View style={styles.errorBanner}>
                <MaterialCommunityIcons name="alert-circle" size={14} color={colors.danger} />
                <Text style={styles.errorText}>{noteError}</Text>
              </View>
            ) : null}
          </SectionCard>

          <SectionCard
            icon="notebook"
            iconTint={colors.orange}
            iconTintSoft={colors.orangeSoft}
            title="Doctor Notes"
            subtitle="Tap to expand"
            delay={320}
            style={{ marginTop: spacing.md }}
          >
            {data.doctor_notes.map((n, idx, arr) => {
              const expanded = expandedNoteId === n.id;
              return (
                <Pressable
                  key={n.id}
                  onPress={() => setExpandedNoteId((prev) => (prev === n.id ? null : n.id))}
                  style={[styles.noteItem, idx !== arr.length - 1 && styles.rowDivider]}
                >
                  <View style={styles.noteHeader}>
                    <View style={[styles.rowIcon, { backgroundColor: colors.orangeSoft }]}>
                      <MaterialCommunityIcons name="note-text" size={14} color={colors.orange} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowText} numberOfLines={expanded ? undefined : 1}>
                        {n.clinical_note}
                      </Text>
                      <Text style={styles.rowMeta}>
                        {n.doctor_name} · {new Date(n.created_at).toLocaleString()}
                      </Text>
                    </View>
                    <MaterialCommunityIcons
                      name={expanded ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={colors.textTertiary}
                    />
                  </View>
                  {expanded ? (
                    <View style={styles.noteDetails}>
                      <View style={styles.noteField}>
                        <Text style={styles.noteLabel}>Diagnosis</Text>
                        <Text style={styles.noteValue}>{n.diagnosis || 'Not provided'}</Text>
                      </View>
                      <View style={styles.noteField}>
                        <Text style={styles.noteLabel}>Treatment Plan</Text>
                        <Text style={styles.noteValue}>{n.treatment_plan || 'Not provided'}</Text>
                      </View>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
            {!data.doctor_notes.length ? (
              <EmptyState
                icon="notebook-outline"
                title="No notes yet"
                description="Add your first clinical note above."
              />
            ) : null}
          </SectionCard>
        </View>

        <Modal
          visible={isPreviewOpen && !!selectedPreviewUrl}
          transparent
          animationType="fade"
          onRequestClose={() => setIsPreviewOpen(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setIsPreviewOpen(false)}>
            {selectedPreviewUrl ? (
              <Image source={{ uri: selectedPreviewUrl }} style={styles.modalImage} resizeMode="contain" />
            ) : null}
          </Pressable>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { paddingBottom: spacing.xxxl },
  hero: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    position: 'relative',
    overflow: 'hidden',
  },
  heroDecor: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -60,
    right: -50,
  },
  heroTop: { flexDirection: 'row', zIndex: 2 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  heroProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
    zIndex: 2,
  },
  heroAvatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatarText: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: 0.5 },
  heroName: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  heroEmail: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5, marginTop: 2 },
  heroChipRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  heroChipText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  content: { padding: spacing.xl, marginTop: -spacing.lg },
  profileGrid: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  profileItem: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  profileLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  profileValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 4,
  },
  tagBlock: { marginTop: spacing.sm },
  tagBlockLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tagRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  tagText: { fontSize: 12, fontWeight: '700' },
  noneText: { color: colors.textTertiary, fontSize: 12, fontStyle: 'italic' },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  rowIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { color: colors.textPrimary, fontSize: 13, lineHeight: 18 },
  rowMeta: { color: colors.textTertiary, fontSize: 11, marginTop: 4 },
  input: { marginTop: 10, backgroundColor: colors.surface },
  saveButton: {
    marginTop: spacing.md,
    borderRadius: radius.md,
    ...shadows.sm,
  },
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
  noteItem: { paddingVertical: spacing.md },
  noteHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  noteDetails: {
    marginTop: spacing.md,
    marginLeft: 28 + spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    gap: spacing.sm,
  },
  noteField: { gap: 2 },
  noteLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  noteValue: { color: colors.textPrimary, fontSize: 13, lineHeight: 18 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalImage: { width: '100%', height: '100%' },
});
