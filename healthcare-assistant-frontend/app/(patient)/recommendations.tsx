import { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, Animated, Easing, Pressable } from 'react-native';
import { Text, Button, TextInput, Menu } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi, recommendationsApi } from '../../services/api';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionCard } from '../../components/SectionCard';
import { LoadingPulse } from '../../components/LoadingPulse';
import { AnimatedBar } from '../../components/AnimatedBar';
import { colors, gradients, radius, shadows, spacing } from '../../constants/theme';
import { Gradient } from '../../components/Gradient';

export default function RecommendationsScreen() {
  const queryClient = useQueryClient();
  const [weight, setWeight] = useState('');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [bloodType, setBloodType] = useState('');
  const [bloodTypeMenuVisible, setBloodTypeMenuVisible] = useState(false);
  const [chronicConditions, setChronicConditions] = useState('');
  const [allergies, setAllergies] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [hasStartedQuestions, setHasStartedQuestions] = useState(false);
  const [readyToGenerate, setReadyToGenerate] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const questionnaireTranslateY = useRef(new Animated.Value(0)).current;
  const questionnaireOpacity = useRef(new Animated.Value(1)).current;

  const patientProfileQuery = useQuery({
    queryKey: ['patient-profile'],
    queryFn: async () => (await authApi.getPatientProfile()).data,
  });

  const planQuery = useQuery({
    queryKey: ['diet-recommendation-current'],
    queryFn: async () => (await recommendationsApi.current()).data,
  });

  useEffect(() => {
    if (!patientProfileQuery.data) return;
    setWeight(
      patientProfileQuery.data.weight === null || patientProfileQuery.data.weight === undefined
        ? ''
        : String(patientProfileQuery.data.weight),
    );
    if (patientProfileQuery.data.height === null || patientProfileQuery.data.height === undefined) {
      setHeightFeet('');
      setHeightInches('');
    } else {
      const totalInches = patientProfileQuery.data.height / 2.54;
      const roundedTotalInches = Math.round(totalInches);
      const feet = Math.floor(roundedTotalInches / 12);
      const inches = roundedTotalInches % 12;
      setHeightFeet(String(feet));
      setHeightInches(String(inches));
    }
    setBloodType(patientProfileQuery.data.blood_type ?? '');
    setChronicConditions((patientProfileQuery.data.chronic_conditions ?? []).join(', '));
    setAllergies((patientProfileQuery.data.allergies ?? []).join(', '));
  }, [patientProfileQuery.data]);

  const parsedWeight = Number.parseFloat(weight);
  const parsedHeightFeet = Number.parseInt(heightFeet, 10);
  const parsedHeightInches = Number.parseInt(heightInches, 10);
  const parsedHeight =
    Number.isFinite(parsedHeightFeet) && Number.isFinite(parsedHeightInches)
      ? (parsedHeightFeet * 12 + parsedHeightInches) * 2.54
      : Number.NaN;
  const normalizedBloodType = bloodType.trim();
  const chronicConditionsList = useMemo(
    () => chronicConditions.split(',').map((item) => item.trim()).filter(Boolean),
    [chronicConditions],
  );
  const allergiesList = useMemo(
    () => allergies.split(',').map((item) => item.trim()).filter(Boolean),
    [allergies],
  );
  const allStepFieldsValid = [
    Number.isFinite(parsedWeight) && parsedWeight > 0,
    Number.isFinite(parsedHeightFeet) &&
      parsedHeightFeet > 0 &&
      Number.isFinite(parsedHeightInches) &&
      parsedHeightInches >= 0 &&
      parsedHeightInches <= 11,
    normalizedBloodType.length > 0,
    chronicConditionsList.length > 0,
    allergiesList.length > 0,
  ];
  const currentPlan = planQuery.data;
  const recommendationData = currentPlan?.recommendation_data ?? {};
  const hasGeneratedPlan =
    !!currentPlan &&
    !!currentPlan.generated_at &&
    !Number.isNaN(new Date(currentPlan.generated_at).getTime()) &&
    Object.keys(recommendationData).length > 0;
  const hasActivePlan = hasGeneratedPlan && currentPlan.is_active === true;
  const hasExpiredPlan = hasGeneratedPlan && currentPlan.is_active === false;
  const stepFieldsValid = hasExpiredPlan ? [allStepFieldsValid[0]] : allStepFieldsValid;

  const isProfileComplete = hasExpiredPlan
    ? stepFieldsValid[0]
    : (
    Number.isFinite(parsedWeight) &&
    parsedWeight > 0 &&
    Number.isFinite(parsedHeight) &&
    parsedHeight > 0 &&
    normalizedBloodType.length > 0 &&
    chronicConditionsList.length > 0 &&
    allergiesList.length > 0
  );
  const fullSteps = [
    {
      title: 'What is your weight?',
      hint: 'Enter your current weight in kilograms.',
      icon: 'scale-bathroom' as const,
      field: (
        <TextInput
          label="Weight (kg)"
          value={weight}
          onChangeText={setWeight}
          keyboardType="decimal-pad"
          mode="outlined"
          style={styles.input}
          outlineStyle={{ borderRadius: radius.md }}
        />
      ),
    },
    {
      title: 'What is your height?',
      hint: 'Enter your height in feet and inches.',
      icon: 'human-male-height' as const,
      field: (
        <View style={styles.heightRow}>
          <TextInput
            label="Feet"
            value={heightFeet}
            onChangeText={setHeightFeet}
            keyboardType="number-pad"
            mode="outlined"
            style={[styles.input, styles.heightInput, styles.heightInputFirst]}
            outlineStyle={{ borderRadius: radius.md }}
          />
          <TextInput
            label="Inches"
            value={heightInches}
            onChangeText={setHeightInches}
            keyboardType="number-pad"
            mode="outlined"
            style={[styles.input, styles.heightInput]}
            outlineStyle={{ borderRadius: radius.md }}
          />
        </View>
      ),
    },
    {
      title: 'What is your blood type?',
      hint: 'This helps with safer dietary guidance context.',
      icon: 'water' as const,
      field: (
        <Menu
          visible={bloodTypeMenuVisible}
          onDismiss={() => setBloodTypeMenuVisible(false)}
          anchor={
            <Button
              mode="outlined"
              onPress={() => setBloodTypeMenuVisible(true)}
              contentStyle={styles.dropdownButtonContent}
              style={styles.dropdownButton}
              icon={bloodType ? 'water' : 'water-outline'}
            >
              {bloodType || 'Select blood type'}
            </Button>
          }
        >
          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((type) => (
            <Menu.Item
              key={type}
              title={type}
              onPress={() => {
                setBloodType(type);
                setBloodTypeMenuVisible(false);
              }}
            />
          ))}
        </Menu>
      ),
    },
    {
      title: 'Do you have chronic conditions?',
      hint: 'Add comma-separated values. Type "none" if none.',
      icon: 'heart-pulse' as const,
      field: (
        <TextInput
          label="Chronic Conditions"
          value={chronicConditions}
          onChangeText={setChronicConditions}
          mode="outlined"
          style={styles.input}
          outlineStyle={{ borderRadius: radius.md }}
          placeholder="e.g. diabetes, hypertension"
        />
      ),
    },
    {
      title: 'Any allergies we should consider?',
      hint: 'Add comma-separated values. Type "none" if none.',
      icon: 'allergy' as const,
      field: (
        <TextInput
          label="Allergies"
          value={allergies}
          onChangeText={setAllergies}
          mode="outlined"
          style={styles.input}
          outlineStyle={{ borderRadius: radius.md }}
          placeholder="e.g. peanuts, shellfish"
        />
      ),
    },
  ];
  const renewalSteps = [fullSteps[0]];
  const steps = hasExpiredPlan ? renewalSteps : fullSteps;
  const isLastStep = currentStep === steps.length - 1;

  const animateStepChange = (direction: 1 | -1, nextStep: number) => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: direction * -28,
        duration: 140,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrentStep(nextStep);
      translateX.setValue(direction * 28);
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const saveProfileMutation = useMutation({
    mutationFn: () =>
      authApi.updatePatientProfile(
        hasExpiredPlan
          ? {
              weight: parsedWeight,
            }
          : {
              weight: parsedWeight,
              height: parsedHeight,
              blood_type: normalizedBloodType,
              chronic_conditions: chronicConditionsList,
              allergies: allergiesList,
            }
      ),
    onSuccess: async () => {
      setProfileError(null);
      await queryClient.invalidateQueries({ queryKey: ['patient-profile'] });
      Animated.parallel([
        Animated.timing(questionnaireTranslateY, {
          toValue: -18,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(questionnaireOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setHasStartedQuestions(false);
        setReadyToGenerate(true);
        setCurrentStep(0);
        translateX.setValue(0);
        opacity.setValue(1);
        questionnaireTranslateY.setValue(0);
        questionnaireOpacity.setValue(1);
      });
    },
    onError: () => {
      setProfileError('Failed to save health details. Please try again.');
    },
  });

  const generateMutation = useMutation({
    mutationFn: () => recommendationsApi.generate(),
    onSuccess: async (response) => {
      setReadyToGenerate(false);
      queryClient.setQueryData(['diet-recommendation-current'], response.data);
      await queryClient.invalidateQueries({ queryKey: ['diet-recommendation-current'] });
    },
  });

  const latest = currentPlan;
  const progressPct = steps.length > 1 ? (currentStep + 1) / steps.length : 1;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <ScreenHeader
          title="Diet & Lifestyle"
          subtitle="Personalised nutrition guidance"
          icon="food-apple"
          gradient="heroGreen"
        />

        <View style={styles.content}>
          {hasActivePlan ? (
            <SectionCard
              icon="check-decagram"
              iconTint={colors.success}
              iconTintSoft={colors.greenSoft}
              title="Active Plan"
              subtitle={`Your personalized plan is running for ${latest?.days_remaining ?? 0} more day(s)`}
              delay={60}
            >
              <View style={styles.statusBanner}>
                <View style={[styles.statusIcon, { backgroundColor: colors.greenSoft }]}>
                  <MaterialCommunityIcons name="leaf-circle" size={20} color={colors.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.statusTitle}>You're on a 30-day cycle</Text>
                  <Text style={styles.statusDesc}>
                    You can generate a new plan after this cycle ends.
                  </Text>
                </View>
              </View>
            </SectionCard>
          ) : !hasStartedQuestions ? (
            <SectionCard
              icon="clipboard-text-outline"
              iconTint={colors.primary}
              iconTintSoft={colors.primarySoft}
              title="Health Details Check-in"
              delay={60}
            >
              {readyToGenerate ? (
                <View style={styles.readyWrap}>
                  <View style={styles.readyIcon}>
                    <MaterialCommunityIcons name="star-four-points" size={22} color={colors.primary} />
                  </View>
                  <Text style={styles.readyTitle}>You're all set!</Text>
                  <Text style={styles.readyDesc}>
                    We have your details and are ready to craft a personalized plan.
                  </Text>
                  <Pressable
                    onPress={() => generateMutation.mutate()}
                    disabled={
                      generateMutation.isPending ||
                      saveProfileMutation.isPending ||
                      patientProfileQuery.isLoading
                    }
                    style={styles.ctaWrap}
                  >
                    <Gradient colors={gradients.heroPurple} style={styles.ctaInner}>
                      <MaterialCommunityIcons name="auto-fix" size={18} color="#fff" />
                      <Text style={styles.ctaText}>
                        {generateMutation.isPending ? 'Generating...' : 'Generate Plan'}
                      </Text>
                    </Gradient>
                  </Pressable>
                </View>
              ) : (
                <>
                  <Text style={styles.formHint}>
                    {hasExpiredPlan
                      ? 'Your last 30-day plan has ended. Share your current weight to create the next one.'
                      : 'We need some information to build a better plan for you.'}
                  </Text>
                  <Button
                    mode="contained"
                    onPress={() => {
                      setReadyToGenerate(false);
                      setHasStartedQuestions(true);
                    }}
                    style={styles.continueBtn}
                    contentStyle={{ paddingVertical: 4 }}
                    buttonColor={colors.primary}
                    icon="arrow-right"
                    labelStyle={{ fontWeight: '700' }}
                  >
                    Continue
                  </Button>
                </>
              )}
            </SectionCard>
          ) : (
            <Animated.View
              style={{
                transform: [{ translateY: questionnaireTranslateY }],
                opacity: questionnaireOpacity,
              }}
            >
              <SectionCard
                icon={steps[currentStep].icon}
                iconTint={colors.primary}
                iconTintSoft={colors.primarySoft}
                title="Health Details Check-in"
                subtitle={`Question ${currentStep + 1} of ${steps.length}`}
                delay={60}
              >
                <View style={styles.progressTrack}>
                  <AnimatedBar
                    progress={progressPct}
                    color={colors.primary}
                    trackColor={colors.borderSoft}
                    height={6}
                  />
                </View>

                <Animated.View
                  style={[
                    styles.stepCard,
                    {
                      transform: [{ translateX }],
                      opacity,
                    },
                  ]}
                >
                  <Text style={styles.stepTitle}>{steps[currentStep].title}</Text>
                  <Text style={styles.stepHint}>{steps[currentStep].hint}</Text>
                  {steps[currentStep].field}
                </Animated.View>

                {profileError ? (
                  <View style={styles.errorBanner}>
                    <MaterialCommunityIcons name="alert-circle" size={16} color={colors.danger} />
                    <Text style={styles.errorText}>{profileError}</Text>
                  </View>
                ) : null}

                <View style={styles.navRow}>
                  <Button
                    mode="outlined"
                    onPress={() => animateStepChange(-1, currentStep - 1)}
                    disabled={currentStep === 0}
                    style={styles.navBtn}
                    icon="arrow-left"
                  >
                    Back
                  </Button>
                  {!isLastStep ? (
                    <Button
                      mode="contained"
                      onPress={() => animateStepChange(1, currentStep + 1)}
                      disabled={!stepFieldsValid[currentStep]}
                      style={styles.navBtn}
                      buttonColor={colors.primary}
                      icon="arrow-right"
                      contentStyle={{ flexDirection: 'row-reverse' }}
                    >
                      Next
                    </Button>
                  ) : (
                    <Button
                      mode="contained"
                      onPress={() => saveProfileMutation.mutate()}
                      loading={saveProfileMutation.isPending}
                      disabled={saveProfileMutation.isPending || !isProfileComplete}
                      style={styles.navBtn}
                      buttonColor={colors.success}
                      icon="check"
                    >
                      Save
                    </Button>
                  )}
                </View>
              </SectionCard>
            </Animated.View>
          )}

          {(planQuery.isLoading || patientProfileQuery.isLoading) && !hasGeneratedPlan ? (
            <View style={styles.loadingWrap}>
              <LoadingPulse label="Loading your plan" />
            </View>
          ) : null}

          {hasGeneratedPlan && latest ? (
            <>
              <SectionCard
                icon="calendar-check"
                iconTint={colors.primary}
                iconTintSoft={colors.primarySoft}
                title="Current Recommendation"
                subtitle={`Generated ${new Date(latest.generated_at).toLocaleDateString()}${latest.valid_until ? ` · valid until ${new Date(latest.valid_until).toLocaleDateString()}` : ''}`}
                delay={140}
                style={{ marginTop: spacing.md }}
              >
                <View style={styles.twoColumn}>
                  <View style={[styles.listBox, { backgroundColor: colors.greenSoft }]}>
                    <View style={styles.listHeader}>
                      <MaterialCommunityIcons name="check-circle" size={16} color={colors.success} />
                      <Text style={[styles.listTitle, { color: colors.success }]}>Recommended</Text>
                    </View>
                    {(recommendationData.foods_recommended ?? []).slice(0, 8).map((f, idx) => (
                      <View key={`${f}-${idx}`} style={styles.listItem}>
                        <View style={[styles.listDot, { backgroundColor: colors.success }]} />
                        <Text style={styles.listItemText}>{f}</Text>
                      </View>
                    ))}
                    {!(recommendationData.foods_recommended ?? []).length ? (
                      <Text style={styles.emptySmall}>None yet.</Text>
                    ) : null}
                  </View>

                  <View style={[styles.listBox, { backgroundColor: colors.redSoft }]}>
                    <View style={styles.listHeader}>
                      <MaterialCommunityIcons name="close-circle" size={16} color={colors.danger} />
                      <Text style={[styles.listTitle, { color: colors.danger }]}>Avoid</Text>
                    </View>
                    {(recommendationData.foods_to_avoid ?? []).slice(0, 8).map((f, idx) => (
                      <View key={`${f}-${idx}`} style={styles.listItem}>
                        <View style={[styles.listDot, { backgroundColor: colors.danger }]} />
                        <Text style={styles.listItemText}>{f}</Text>
                      </View>
                    ))}
                    {!(recommendationData.foods_to_avoid ?? []).length ? (
                      <Text style={styles.emptySmall}>None yet.</Text>
                    ) : null}
                  </View>
                </View>
              </SectionCard>

              <SectionCard
                icon="silverware-fork-knife"
                iconTint={colors.orange}
                iconTintSoft={colors.orangeSoft}
                title="Meal Plan"
                subtitle="Daily meal breakdown"
                delay={200}
                style={{ marginTop: spacing.md }}
              >
                {[
                  { label: 'Breakfast', value: recommendationData.meal_plan?.breakfast, icon: 'weather-sunset-up' as const, tint: colors.amber, tintSoft: colors.amberSoft },
                  { label: 'Lunch', value: recommendationData.meal_plan?.lunch, icon: 'white-balance-sunny' as const, tint: colors.orange, tintSoft: colors.orangeSoft },
                  { label: 'Dinner', value: recommendationData.meal_plan?.dinner, icon: 'weather-night' as const, tint: colors.indigo, tintSoft: colors.indigoSoft },
                  { label: 'Snacks', value: recommendationData.meal_plan?.snacks, icon: 'cookie' as const, tint: colors.pink, tintSoft: colors.pinkSoft },
                ].map((meal, idx, arr) => (
                  <View
                    key={meal.label}
                    style={[
                      styles.mealRow,
                      idx !== arr.length - 1 && styles.mealDivider,
                    ]}
                  >
                    <View style={[styles.mealIcon, { backgroundColor: meal.tintSoft }]}>
                      <MaterialCommunityIcons name={meal.icon} size={18} color={meal.tint} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.mealLabel}>{meal.label}</Text>
                      <Text style={styles.mealText}>{meal.value || 'N/A'}</Text>
                    </View>
                  </View>
                ))}
              </SectionCard>

              {recommendationData.hydration_advice ? (
                <SectionCard
                  icon="water"
                  iconTint={colors.info}
                  iconTintSoft="#DBEAFE"
                  title="Hydration Advice"
                  delay={260}
                  style={{ marginTop: spacing.md }}
                >
                  <Text style={styles.adviceText}>{recommendationData.hydration_advice}</Text>
                </SectionCard>
              ) : null}
            </>
          ) : null}

          <View style={styles.disclaimer}>
            <MaterialCommunityIcons name="shield-alert-outline" size={14} color={colors.textTertiary} />
            <Text style={styles.disclaimerText}>
              Wellness guidance only. For medical nutrition therapy, consult a professional.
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
  formHint: { color: colors.textSecondary, fontSize: 13.5, marginBottom: spacing.md, lineHeight: 19 },
  continueBtn: { borderRadius: radius.md, ...shadows.sm },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.greenSoft,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  statusIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  statusDesc: { fontSize: 12.5, color: colors.textSecondary, marginTop: 2, lineHeight: 17 },
  readyWrap: { alignItems: 'center', paddingVertical: spacing.md },
  readyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  readyTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  readyDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    lineHeight: 18,
  },
  ctaWrap: {
    borderRadius: radius.md,
    overflow: 'hidden',
    width: '100%',
    ...shadows.colored(colors.purple),
  },
  ctaInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  ctaText: { color: '#fff', fontSize: 14, fontWeight: '700', letterSpacing: 0.3 },
  progressTrack: { marginBottom: spacing.lg },
  stepCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    marginBottom: spacing.md,
  },
  stepTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 },
  stepHint: { color: colors.textSecondary, fontSize: 12.5, marginBottom: spacing.md },
  input: { backgroundColor: colors.surface },
  dropdownButton: { marginTop: 4, borderRadius: radius.md },
  dropdownButtonContent: { justifyContent: 'flex-start', paddingVertical: 4 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  navBtn: { flex: 1, borderRadius: radius.md },
  heightRow: { flexDirection: 'row' },
  heightInput: { flex: 1 },
  heightInputFirst: { marginRight: 10 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
    backgroundColor: colors.redSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '600', flex: 1 },
  loadingWrap: { marginTop: spacing.lg },
  twoColumn: { flexDirection: 'row', gap: spacing.md },
  listBox: {
    flex: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  listHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.sm },
  listTitle: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  listItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, paddingVertical: 3 },
  listDot: { width: 5, height: 5, borderRadius: 3, marginTop: 7 },
  listItemText: { flex: 1, color: colors.textPrimary, fontSize: 12.5, lineHeight: 17 },
  emptySmall: { color: colors.textTertiary, fontSize: 12 },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  mealDivider: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  mealIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  mealText: { color: colors.textPrimary, fontSize: 13.5, lineHeight: 19 },
  adviceText: { color: colors.textSecondary, fontSize: 13.5, lineHeight: 20 },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.lg,
  },
  disclaimerText: { color: colors.textTertiary, fontSize: 11.5, fontWeight: '500' },
});
