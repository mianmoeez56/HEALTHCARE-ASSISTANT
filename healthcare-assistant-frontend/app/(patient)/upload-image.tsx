import { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, Image, Platform, Pressable, Modal } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { imagesApi } from '../../services/api';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionCard } from '../../components/SectionCard';
import { LoadingPulse } from '../../components/LoadingPulse';
import { EmptyState } from '../../components/EmptyState';
import { colors, radius, shadows, spacing } from '../../constants/theme';

type AnalysisBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'bullet'; text: string }
  | { kind: 'paragraph'; text: string };

function cleanInlineMarkdown(text: string): string {
  return text.replace(/\*\*(.*?)\*\*/g, '$1').trim();
}

function formatImageType(type: string): string {
  const map: Record<string, string> = {
    prescription: 'Prescription',
    report: 'Report',
    xray: 'X-Ray',
    skin: 'Skin',
    other: 'Other',
  };
  return map[type] ?? type;
}

function parseAnalysis(text: string): AnalysisBlock[] {
  const normalized = text
    .replace(/\n[ \t]*•[ \t]*\n/g, '\n• ')
    .replace(/\n[ \t]*-[ \t]*\n/g, '\n- ');

  return normalized
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.startsWith('###')) {
        return { kind: 'heading', text: cleanInlineMarkdown(line.replace(/^###\s*/, '')) } as AnalysisBlock;
      }
      if (/^\d+\.\s+/.test(line)) {
        return { kind: 'heading', text: cleanInlineMarkdown(line) } as AnalysisBlock;
      }
      if (/^([*•-])\s+/.test(line)) {
        return { kind: 'bullet', text: cleanInlineMarkdown(line.replace(/^([*•-])\s+/, '')) } as AnalysisBlock;
      }
      return { kind: 'paragraph', text: cleanInlineMarkdown(line) } as AnalysisBlock;
    });
}

type ImageType = 'prescription' | 'report' | 'xray' | 'skin' | 'other';

const IMAGE_TYPE_OPTIONS: Array<{
  value: ImageType;
  label: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  tint: string;
  tintSoft: string;
}> = [
  { value: 'prescription', label: 'Prescription', icon: 'pill', tint: colors.primary, tintSoft: colors.primarySoft },
  { value: 'report', label: 'Report', icon: 'file-document', tint: colors.purple, tintSoft: colors.purpleSoft },
  { value: 'xray', label: 'X-Ray', icon: 'radiology-box', tint: colors.indigo, tintSoft: colors.indigoSoft },
  { value: 'skin', label: 'Skin', icon: 'face-man-shimmer', tint: colors.pink, tintSoft: colors.pinkSoft },
  { value: 'other', label: 'Other', icon: 'dots-horizontal-circle', tint: colors.teal, tintSoft: colors.tealSoft },
];

export default function UploadImageScreen() {
  const [pickedUri, setPickedUri] = useState<string | null>(null);
  const [pickedType, setPickedType] = useState<ImageType>('other');
  const [error, setError] = useState<string | null>(null);
  const [selectedPreviewUrl, setSelectedPreviewUrl] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const queryClient = useQueryClient();

  const imagesQuery = useQuery({
    queryKey: ['medical-images'],
    queryFn: async () => (await imagesApi.list()).data,
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!pickedUri) throw new Error('No image selected');
      const form = new FormData();

      if (Platform.OS === 'web') {
        const response = await fetch(pickedUri);
        const blob = await response.blob();
        const mimeType = blob.type || 'image/jpeg';
        const ext = mimeType.includes('png') ? 'png' : 'jpg';
        form.append('image', blob, `upload.${ext}`);
      } else {
        const ext = pickedUri.split('.').pop() ?? 'jpg';
        form.append('image', {
          uri: pickedUri,
          name: `upload.${ext}`,
          type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
        } as any);
      }

      form.append('image_type', pickedType);
      return imagesApi.upload(form);
    },
    onSuccess: async () => {
      setError(null);
      setPickedUri(null);
      await queryClient.invalidateQueries({ queryKey: ['medical-images'] });
    },
    onError: () => setError('Upload failed. Please try again.'),
  });

  const pickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled) {
      setPickedUri(result.assets[0].uri);
    }
  };

  const latest = useMemo(() => imagesQuery.data?.[0], [imagesQuery.data]);
  const parsedAnalysis = useMemo(
    () => parseAnalysis(latest?.ai_analysis ?? ''),
    [latest?.ai_analysis],
  );

  const activeType = IMAGE_TYPE_OPTIONS.find((o) => o.value === pickedType) ?? IMAGE_TYPE_OPTIONS[4];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <ScreenHeader
          title="Medical Images"
          subtitle="Upload prescriptions, reports, scans, and more"
          icon="image-plus"
          gradient="heroPurple"
        />

        <View style={styles.content}>
          <SectionCard
            icon="cloud-upload"
            iconTint={activeType.tint}
            iconTintSoft={activeType.tintSoft}
            title="Upload an image"
            subtitle="Pick a category, then select a file to analyze."
            delay={60}
          >
            <Text style={styles.label}>Image Type</Text>
            <View style={styles.typeGrid}>
              {IMAGE_TYPE_OPTIONS.map((option) => {
                const selected = pickedType === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => setPickedType(option.value)}
                    style={[
                      styles.typeTile,
                      selected && {
                        borderColor: option.tint,
                        backgroundColor: option.tintSoft,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.typeIcon,
                        {
                          backgroundColor: selected ? option.tint : option.tintSoft,
                        },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={option.icon}
                        size={18}
                        color={selected ? '#fff' : option.tint}
                      />
                    </View>
                    <Text style={[styles.typeLabel, selected && { color: option.tint }]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable onPress={pickFromGallery} style={styles.dropzone}>
              {pickedUri ? (
                <Image source={{ uri: pickedUri }} style={styles.preview} resizeMode="cover" />
              ) : (
                <>
                  <View style={[styles.dropzoneIcon, { backgroundColor: activeType.tintSoft }]}>
                    <MaterialCommunityIcons
                      name="image-area"
                      size={28}
                      color={activeType.tint}
                    />
                  </View>
                  <Text style={styles.dropzoneTitle}>Tap to choose an image</Text>
                  <Text style={styles.dropzoneHint}>PNG or JPG from your gallery</Text>
                </>
              )}
            </Pressable>

            {pickedUri ? (
              <Button
                mode="outlined"
                onPress={pickFromGallery}
                style={styles.changeBtn}
                icon="image-edit-outline"
              >
                Change image
              </Button>
            ) : null}

            <Button
              mode="contained"
              style={styles.uploadBtn}
              contentStyle={{ paddingVertical: 6 }}
              buttonColor={activeType.tint}
              onPress={() => uploadMutation.mutate()}
              disabled={!pickedUri || uploadMutation.isPending}
              loading={uploadMutation.isPending}
              icon="cloud-upload-outline"
              labelStyle={styles.uploadBtnLabel}
            >
              Upload & Analyze
            </Button>

            {error ? (
              <View style={styles.errorBanner}>
                <MaterialCommunityIcons name="alert-circle" size={16} color={colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
          </SectionCard>

          {imagesQuery.isLoading && !latest ? (
            <View style={styles.loadingWrap}>
              <LoadingPulse label="Loading your uploads" />
            </View>
          ) : null}

          {latest ? (
            <SectionCard
              icon="brain"
              iconTint={colors.primary}
              iconTintSoft={colors.primarySoft}
              title={latest.ai_title || 'Latest Analysis'}
              subtitle={`${new Date(latest.uploaded_at).toLocaleString()} · ${formatImageType(latest.image_type)}`}
              delay={140}
              style={{ marginTop: spacing.md }}
            >
              {latest.ocr_text ? (
                <View style={styles.ocrBox}>
                  <View style={styles.ocrHeader}>
                    <MaterialCommunityIcons name="text-recognition" size={14} color={colors.textSecondary} />
                    <Text style={styles.ocrTitle}>Extracted Text</Text>
                  </View>
                  <Text style={styles.ocrText}>{latest.ocr_text}</Text>
                </View>
              ) : null}

              <Text style={styles.subHeading}>AI Analysis</Text>
              <View style={styles.analysisWrap}>
                {parsedAnalysis.length ? (
                  parsedAnalysis.map((block, idx) => {
                    if (block.kind === 'heading') {
                      return (
                        <Text key={`h-${idx}`} style={styles.analysisHeading}>
                          {block.text}
                        </Text>
                      );
                    }
                    if (block.kind === 'bullet') {
                      return (
                        <View key={`b-${idx}`} style={styles.bulletRow}>
                          <View style={styles.bulletDot} />
                          <Text style={styles.analysisBody}>{block.text}</Text>
                        </View>
                      );
                    }
                    return (
                      <Text key={`p-${idx}`} style={styles.analysisBody}>
                        {block.text}
                      </Text>
                    );
                  })
                ) : (
                  <Text style={styles.analysisBody}>No analysis generated.</Text>
                )}
              </View>
              {latest.presigned_url ? (
                <>
                  <Text style={styles.subHeading}>Preview</Text>
                  <Pressable
                    onPress={() => {
                      setSelectedPreviewUrl(latest.presigned_url || null);
                      setIsPreviewOpen(true);
                    }}
                  >
                    <Image source={{ uri: latest.presigned_url }} style={styles.latestPreview} />
                    <View style={styles.zoomHint}>
                      <MaterialCommunityIcons name="magnify-plus-outline" size={14} color="#fff" />
                      <Text style={styles.zoomHintText}>Tap to enlarge</Text>
                    </View>
                  </Pressable>
                </>
              ) : null}
            </SectionCard>
          ) : null}

          <SectionCard
            icon="image-multiple"
            iconTint={colors.teal}
            iconTintSoft={colors.tealSoft}
            title="Upload History"
            subtitle="Your recent uploads"
            delay={220}
            style={{ marginTop: spacing.md }}
          >
            {(imagesQuery.data ?? []).slice(0, 10).map((item, idx, arr) => {
              const typeConfig = IMAGE_TYPE_OPTIONS.find((o) => o.value === item.image_type) || IMAGE_TYPE_OPTIONS[4];
              return (
                <Pressable
                  key={item.id}
                  style={[
                    styles.historyRow,
                    idx !== arr.length - 1 && styles.historyDivider,
                  ]}
                  onPress={() => {
                    if (!item.presigned_url) return;
                    setSelectedPreviewUrl(item.presigned_url);
                    setIsPreviewOpen(true);
                  }}
                >
                  <View style={[styles.historyIcon, { backgroundColor: typeConfig.tintSoft }]}>
                    <MaterialCommunityIcons name={typeConfig.icon} size={18} color={typeConfig.tint} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.historyTitle} numberOfLines={1}>
                      {item.ai_title || item.original_filename || 'Image'}
                    </Text>
                    <Text style={styles.historyMeta}>
                      {new Date(item.uploaded_at).toLocaleString()} · {formatImageType(item.image_type)}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textTertiary} />
                </Pressable>
              );
            })}
            {!imagesQuery.data?.length && !imagesQuery.isLoading ? (
              <EmptyState
                icon="image-off-outline"
                title="No uploads yet"
                description="Upload your first medical image to get started."
              />
            ) : null}
          </SectionCard>

          <View style={styles.disclaimer}>
            <MaterialCommunityIcons name="shield-alert-outline" size={14} color={colors.textTertiary} />
            <Text style={styles.disclaimerText}>
              AI insights are preliminary and should be reviewed by a doctor.
            </Text>
          </View>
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
            <View style={styles.modalCloseBtn}>
              <MaterialCommunityIcons name="close" size={20} color="#fff" />
            </View>
          </Pressable>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { paddingBottom: spacing.xxxl },
  content: { padding: spacing.xl, marginTop: -spacing.lg },
  label: {
    fontSize: 12,
    color: colors.textTertiary,
    fontWeight: '700',
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },
  typeTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  typeIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeLabel: { color: colors.textSecondary, fontSize: 12.5, fontWeight: '600' },
  dropzone: {
    marginTop: spacing.sm,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  dropzoneIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  dropzoneTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  dropzoneHint: { marginTop: 2, fontSize: 12, color: colors.textTertiary },
  preview: { width: '100%', height: 200, borderRadius: radius.md },
  changeBtn: { marginTop: spacing.md, borderRadius: radius.md },
  uploadBtn: {
    marginTop: spacing.md,
    borderRadius: radius.md,
    ...shadows.sm,
  },
  uploadBtnLabel: { fontSize: 14, fontWeight: '700' },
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
  ocrBox: {
    backgroundColor: colors.surfaceAlt,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    marginBottom: spacing.md,
  },
  ocrHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  ocrTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  ocrText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  subHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textTertiary,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  analysisWrap: { gap: 6 },
  analysisHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 4,
  },
  analysisBody: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingLeft: 2 },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 8,
  },
  latestPreview: { width: '100%', height: 220, borderRadius: radius.md, marginTop: 4 },
  zoomHint: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  zoomHintText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  historyDivider: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTitle: { fontSize: 13.5, fontWeight: '600', color: colors.textPrimary },
  historyMeta: { color: colors.textTertiary, fontSize: 11.5, marginTop: 2 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalImage: { width: '100%', height: '100%' },
  modalCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.lg,
  },
  disclaimerText: { color: colors.textTertiary, fontSize: 11.5, fontWeight: '500' },
});
