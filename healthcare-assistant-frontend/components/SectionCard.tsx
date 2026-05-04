import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AnimatedCard } from './AnimatedCard';
import { colors, radius, shadows, spacing } from '../constants/theme';

type SectionCardProps = {
  title?: string;
  subtitle?: string;
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  iconTint?: string;
  iconTintSoft?: string;
  children: React.ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  right?: React.ReactNode;
};

export function SectionCard({
  title,
  subtitle,
  icon,
  iconTint = colors.primary,
  iconTintSoft = colors.primarySoft,
  children,
  delay = 0,
  style,
  right,
}: SectionCardProps) {
  return (
    <AnimatedCard delay={delay} style={style}>
      <View style={styles.card}>
        {title || icon ? (
          <View style={styles.headerRow}>
            {icon ? (
              <View style={[styles.iconBubble, { backgroundColor: iconTintSoft }]}>
                <MaterialCommunityIcons name={icon} size={18} color={iconTint} />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              {title ? <Text style={styles.title}>{title}</Text> : null}
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            {right ? <View>{right}</View> : null}
          </View>
        ) : null}
        {children}
      </View>
    </AnimatedCard>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
