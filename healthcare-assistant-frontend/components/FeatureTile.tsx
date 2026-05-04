import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AnimatedCard } from './AnimatedCard';
import { colors, radius, shadows, spacing } from '../constants/theme';

type FeatureTileProps = {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  description: string;
  tint: string;
  tintSoft: string;
  onPress?: () => void;
  delay?: number;
  badge?: string;
};

export function FeatureTile({
  icon,
  title,
  description,
  tint,
  tintSoft,
  onPress,
  delay = 0,
  badge,
}: FeatureTileProps) {
  return (
    <AnimatedCard onPress={onPress} delay={delay} style={styles.wrap}>
      <View style={styles.card}>
        <View style={[styles.iconBubble, { backgroundColor: tintSoft }]}>
          <MaterialCommunityIcons name={icon} size={26} color={tint} />
        </View>
        <View style={styles.textWrap}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {badge ? (
              <View style={[styles.badge, { backgroundColor: tintSoft }]}>
                <Text style={[styles.badgeText, { color: tint }]}>{badge}</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.desc} numberOfLines={2}>
            {description}
          </Text>
        </View>
        <View style={[styles.chevron, { backgroundColor: tintSoft }]}>
          <MaterialCommunityIcons name="chevron-right" size={18} color={tint} />
        </View>
      </View>
    </AnimatedCard>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  iconBubble: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.lg,
  },
  textWrap: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  desc: {
    color: colors.textSecondary,
    fontSize: 12.5,
    marginTop: 3,
    lineHeight: 17,
  },
  chevron: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  badgeText: { fontSize: 10, fontWeight: '700' },
});
