import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius } from '../constants/theme';

type UrgencyBadgeProps = {
  level: string;
};

export function urgencyConfig(level: string) {
  if (level === 'emergency') {
    return {
      label: 'Emergency',
      tint: colors.danger,
      tintSoft: colors.redSoft,
      icon: 'alert-octagon' as const,
    };
  }
  if (level === 'see_a_doctor') {
    return {
      label: 'See a Doctor',
      tint: colors.warning,
      tintSoft: colors.amberSoft,
      icon: 'stethoscope' as const,
    };
  }
  if (level === 'self-care') {
    return {
      label: 'Self Care',
      tint: colors.success,
      tintSoft: colors.greenSoft,
      icon: 'leaf' as const,
    };
  }
  return {
    label: level,
    tint: colors.primary,
    tintSoft: colors.primarySoft,
    icon: 'information' as const,
  };
}

export function UrgencyBadge({ level }: UrgencyBadgeProps) {
  const c = urgencyConfig(level);
  return (
    <View style={[styles.badge, { backgroundColor: c.tintSoft }]}>
      <MaterialCommunityIcons name={c.icon} size={14} color={c.tint} />
      <Text style={[styles.text, { color: c.tint }]}>{c.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  text: { fontSize: 12, fontWeight: '700' },
});
