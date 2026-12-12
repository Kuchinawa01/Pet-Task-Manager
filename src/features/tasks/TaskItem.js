import React, { memo, useEffect } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  FadeInDown,
  LinearTransition,
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors, fonts, radii, softShadow } from '../../theme';
import { haptics } from '../../shared/services/haptics';

const SCREEN_WIDTH = Dimensions.get('window').width;
const DELETE_THRESHOLD = -96; // arrastou além disso → solta e apaga
const FLICK_VELOCITY = -900; // ...ou um "flick" rápido com algum deslocamento

/**
 * Linha da tarefa: checkbox animado + botão pequeno de lixeira + swipe-to-delete.
 */
function TaskItemBase({ task, onToggle, onDelete, accent }) {
  const translateX = useSharedValue(0);
  const checked = useSharedValue(task.done ? 1 : 0);
  const pop = useSharedValue(1);

  useEffect(() => {
    checked.value = withSpring(task.done ? 1 : 0, { damping: 14, stiffness: 200 });
  }, [task.done, checked]);

  const pan = Gesture.Pan()
    .activeOffsetX(-12)
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      translateX.value = Math.min(0, e.translationX);
    })
    .onEnd((e) => {
      const passed =
        translateX.value < DELETE_THRESHOLD ||
        (e.velocityX < FLICK_VELOCITY && translateX.value < -40);

      if (passed) {
        translateX.value = withTiming(-SCREEN_WIDTH, { duration: 180 }, (finished) => {
          if (finished) runOnJS(onDelete)(task.id);
        });
      } else {
        translateX.value = withSpring(0, { damping: 18, stiffness: 220 });
      }
    });

  useAnimatedReaction(
    () => translateX.value < DELETE_THRESHOLD,
    (armed, wasArmed) => {
      if (wasArmed != null && armed !== wasArmed) runOnJS(haptics.tap)();
    }
  );

  const handlePress = () => {
    pop.value = withSequence(
      withTiming(0.82, { duration: 70 }),
      withSpring(1, { damping: 8, stiffness: 260 })
    );
    onToggle(task.id);
  };

  const handleDeletePress = () => {
    translateX.value = withTiming(-SCREEN_WIDTH, { duration: 160 }, (finished) => {
      if (finished) runOnJS(onDelete)(task.id);
    });
  };

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value }] }));

  const deleteLayerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [-24, 0], [1, 0], Extrapolation.CLAMP),
    backgroundColor: interpolateColor(
      translateX.value,
      [DELETE_THRESHOLD, 0],
      [colors.roseDeep, colors.rose]
    ),
  }));

  const trashStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(
          translateX.value,
          [DELETE_THRESHOLD, -24],
          [1.15, 0.7],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));

  const boxStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pop.value }],
    backgroundColor: interpolateColor(checked.value, [0, 1], [colors.surface, accent]),
    borderColor: interpolateColor(checked.value, [0, 1], [colors.lilacDeep, accent]),
  }));

  const checkStyle = useAnimatedStyle(() => ({
    opacity: interpolate(checked.value, [0, 1], [0, 1], Extrapolation.CLAMP),
    transform: [{ scale: checked.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(checked.value, [0, 1], [1, 0.5], Extrapolation.CLAMP),
  }));

  return (
    <Animated.View
      entering={FadeInDown.springify().damping(16)}
      layout={LinearTransition.springify().damping(18)}
      style={styles.wrapper}
    >
      <Animated.View style={[styles.deleteLayer, deleteLayerStyle]}>
        <Animated.View style={trashStyle}>
          <Ionicons name="trash-outline" size={24} color={colors.ink} />
        </Animated.View>
      </Animated.View>

      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.row, rowStyle]}>
          <View style={styles.content}>
            <Pressable
              style={styles.mainAction}
              onPress={handlePress}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: task.done }}
              accessibilityLabel={task.title}
              accessibilityActions={[{ name: 'delete', label: 'Apagar tarefa' }]}
              onAccessibilityAction={(e) => {
                if (e.nativeEvent.actionName === 'delete') onDelete(task.id);
              }}
            >
              <Animated.View style={[styles.checkbox, boxStyle]}>
                <Animated.View style={checkStyle}>
                  <Ionicons name="checkmark" size={18} color={colors.ink} />
                </Animated.View>
              </Animated.View>

              <View style={styles.textCol}>
                <Animated.Text
                  style={[styles.title, task.done && styles.titleDone, titleStyle]}
                  numberOfLines={3}
                >
                  {task.title}
                </Animated.Text>
                {task.time ? (
                  <Text style={[styles.timeText, task.done && styles.titleDone]}>{task.time}</Text>
                ) : null}
              </View>
            </Pressable>

            <Pressable
              onPress={handleDeletePress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Apagar ${task.title}`}
              style={({ pressed }) => [
                styles.deleteBtn,
                pressed && styles.deleteBtnPressed,
              ]}
            >
              <Ionicons name="trash-outline" size={17} color={colors.inkSoft} />
            </Pressable>
          </View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

export const TaskItem = memo(TaskItemBase);

const styles = StyleSheet.create({
  wrapper: { marginBottom: 12 },
  deleteLayer: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radii.lg,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: 28,
  },
  row: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    ...softShadow(),
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 12,
  },
  mainAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  checkbox: {
    width: 30,
    height: 30,
    borderRadius: radii.pill,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1 },
  title: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  timeText: { fontFamily: fonts.bold, fontSize: 12, color: colors.inkSoft, marginTop: 2 },
  titleDone: { textDecorationLine: 'line-through', color: colors.inkSoft },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  deleteBtnPressed: {
    backgroundColor: colors.rose,
  },
});