import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

type FloatingOrbProps = {
  size?: number;
  color?: string;
  top?: number;
  left?: number;
  right?: number;
  bottom?: number;
  delay?: number;
  duration?: number;
};

/**
 * Soft, slow-floating decorative blob used for auth and splash-style backgrounds.
 * Purely decorative — pointerEvents none.
 */
export function FloatingOrb({
  size = 180,
  color = 'rgba(66, 165, 245, 0.25)',
  top,
  left,
  right,
  bottom,
  delay = 0,
  duration = 4200,
}: FloatingOrbProps) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration,
          delay,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 22] });
  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 14] });
  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.orb,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          top,
          left,
          right,
          bottom,
          transform: [{ translateX }, { translateY }, { scale }],
        },
      ]}
    >
      <View
        style={{
          position: 'absolute',
          top: size * 0.2,
          left: size * 0.2,
          width: size * 0.3,
          height: size * 0.3,
          borderRadius: size * 0.15,
          backgroundColor: 'rgba(255,255,255,0.25)',
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  orb: { position: 'absolute' },
});
