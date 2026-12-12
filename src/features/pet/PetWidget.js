import React, { memo, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeIn,
  ZoomIn,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { PET_MOOD } from './usePetMood';
import { colors, fonts, radii, softShadow, spacing } from '../../theme';

const PET_PAT_LINES = [
  'Opa! Carinho no momento certo 🐾',
  'Ronronando por aqui! ✨',
  'Adorei esse carinho! 💕',
  'Pronto para mais uma tarefa!',
];

const SWIPE_THRESHOLD = 48;
const SWIPE_VELOCITY = 550;

export const PetWidget = memo(function PetWidget({
  pet,
  mood,
  remaining,
  total,
  onPetPress,
  onSwipePet,
  petPulseSignal = 0,
}) {
  const { motion } = pet;
  const y = useSharedValue(0);
  const rotate = useSharedValue(0);
  const scale = useSharedValue(1);
  const cardTranslateX = useSharedValue(0);

  const [pattedActive, setPattedActive] = useState(false);
  const [patLine, setPatLine] = useState(PET_PAT_LINES[0]);

  useEffect(() => {
    if (petPulseSignal === 0) return;
    setPatLine(PET_PAT_LINES[petPulseSignal % PET_PAT_LINES.length]);
    setPattedActive(true);
    scale.value = withSequence(
      withSpring(1.18, { damping: 6, stiffness: 260 }),
      withSpring(1, { damping: 10 })
    );
    rotate.value = withSequence(
      withTiming(-10, { duration: 90 }),
      withTiming(10, { duration: 90 }),
      withTiming(0, { duration: 110 })
    );
    const timer = setTimeout(() => setPattedActive(false), 1400);
    return () => clearTimeout(timer);
  }, [petPulseSignal, scale, rotate]);

  useEffect(() => {
    cardTranslateX.value = withSequence(
      withTiming(0, { duration: 1 }),
      withSpring(0, { damping: 18, stiffness: 240 })
    );
  }, [pet.id, cardTranslateX]);

  useEffect(() => {
    if (mood === PET_MOOD.IDLE) {
      y.value = withRepeat(
        withSequence(
          withTiming(-motion.idleAmp, { duration: motion.idlePeriod, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: motion.idlePeriod, easing: Easing.in(Easing.quad) })
        ),
        -1
      );
      rotate.value = withRepeat(
        withSequence(
          withTiming(motion.wobbleDeg, { duration: motion.idlePeriod * 2 }),
          withTiming(-motion.wobbleDeg, { duration: motion.idlePeriod * 2 })
        ),
        -1,
        true
      );
      scale.value = withTiming(1, { duration: 200 });
    } else if (mood === PET_MOOD.REWARD) {
      y.value = withRepeat(
        withSequence(
          withTiming(-motion.hopHeight, { duration: 170, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 170, easing: Easing.in(Easing.quad) })
        ),
        motion.hops
      );
      rotate.value = withRepeat(
        withSequence(withTiming(-12, { duration: 170 }), withTiming(12, { duration: 170 })),
        motion.hops,
        true
      );
      scale.value = withSequence(withSpring(1.15, { damping: 6 }), withSpring(1));
    } else {
      y.value = withTiming(5, { duration: 600 });
      rotate.value = withTiming(0, { duration: 600 });
      scale.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) })
        ),
        -1
      );
    }
    return () => {
      cancelAnimation(y);
      cancelAnimation(rotate);
      cancelAnimation(scale);
    };
  }, [mood, pet.id, motion, y, rotate, scale]);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-18, 18])
    .failOffsetY([-14, 14])
    .onUpdate((e) => {
      cardTranslateX.value = e.translationX * 0.45;
    })
    .onEnd((e) => {
      const goNext =
        e.translationX < -SWIPE_THRESHOLD ||
        (e.velocityX < -SWIPE_VELOCITY && e.translationX < -24);
      const goPrev =
        e.translationX > SWIPE_THRESHOLD ||
        (e.velocityX > SWIPE_VELOCITY && e.translationX > 24);

      cardTranslateX.value = withSpring(0, { damping: 18, stiffness: 260 });

      if (goNext && onSwipePet) {
        runOnJS(onSwipePet)(1);
      } else if (goPrev && onSwipePet) {
        runOnJS(onSwipePet)(-1);
      }
    });

  const spriteStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { rotate: `${rotate.value}deg` }, { scale: scale.value }],
  }));

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cardTranslateX.value }],
  }));

  const baseMessage =
    mood === PET_MOOD.REWARD
      ? pet.lines.reward()
      : mood === PET_MOOD.COZY
        ? pet.lines.cozy()
        : total === 0
          ? pet.lines.empty()
          : pet.lines.idle(remaining);

  const message = pattedActive ? patLine : baseMessage;

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={cardAnimStyle}>
        <Pressable
          onPress={onPetPress}
          accessibilityRole="button"
          accessibilityLabel={`Interagir com ${pet.name}. Arraste para os lados para trocar de pet.`}
          style={[styles.card, { backgroundColor: pet.tint }]}
        >
          <View style={styles.stage}>
            <Animated.View style={spriteStyle}>
              <Animated.Image
                key={mood}
                entering={ZoomIn.duration(220)}
                source={pet.sprites[mood]}
                style={styles.sprite}
                resizeMode="contain"
              />
            </Animated.View>

            {(mood === PET_MOOD.REWARD || pattedActive) && (
              <View pointerEvents="none" style={styles.fx}>
                {[0, 1, 2].map((i) => (
                  <Heart key={`${petPulseSignal}-${i}`} index={i} />
                ))}
              </View>
            )}
            {mood === PET_MOOD.COZY && !pattedActive && <Zzz />}
          </View>

          <View style={styles.info}>
            <Text style={styles.name}>{pet.name}</Text>
            <Text style={styles.personality}>{pet.personality}</Text>
            <Animated.Text
              key={message}
              entering={FadeIn.duration(250)}
              style={styles.message}
              accessibilityLiveRegion="polite"
            >
              {message}
            </Animated.Text>
          </View>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
});

function Heart({ index }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(index * 140, withTiming(1, { duration: 1000, easing: Easing.out(Easing.cubic) }));
  }, [index, p]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.15, 0.8, 1], [0, 1, 1, 0]),
    transform: [
      { translateY: -56 * p.value },
      { translateX: (index - 1) * 24 * p.value },
      { scale: 0.6 + 0.55 * p.value },
    ],
  }));

  return <Animated.Text style={[styles.heart, style]}>{['💗', '💖', '💕'][index % 3]}</Animated.Text>;
}

function Zzz() {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(t);
  }, [t]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.2, 0.8, 1], [0, 1, 1, 0]),
    transform: [{ translateY: -24 * t.value }, { translateX: 12 * t.value }],
  }));

  return <Animated.Text style={[styles.zzz, style]}>z Z z</Animated.Text>;
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    ...softShadow(),
  },
  stage: {
    width: 82,
    height: 82,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sprite: {
    width: 60,
    height: 60,
  },
  fx: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  heart: { position: 'absolute', fontSize: 18 },
  zzz: { position: 'absolute', top: 4, right: 6, fontFamily: fonts.black, fontSize: 14, color: colors.inkSoft },
  info: { flex: 1 },
  name: { fontFamily: fonts.black, fontSize: 19, color: colors.ink },
  personality: { fontFamily: fonts.bold, fontSize: 12, color: colors.inkSoft, marginBottom: 4 },
  message: { fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 19, color: colors.ink },
});