import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, fonts, radii, softShadow, spacing } from '../theme';
import { fromDateKey, toDateKey, todayKey } from '../features/tasks/useTasks';

const shiftDayKey = (baseKey, daysToAdd) => {
  const d = fromDateKey(baseKey || todayKey());
  d.setDate(d.getDate() + daysToAdd);
  return toDateKey(d);
};

const formatPlaceholderDate = (dayKey) => {
  const today = todayKey();
  const tomorrow = shiftDayKey(today, 1);
  if (dayKey === today) return 'Hoje';
  if (dayKey === tomorrow) return 'Amanhã';
  const [, m, d] = dayKey.split('-');
  return `${d}/${m}`;
};

const dateFromHHMM = (hhmm) => {
  const base = new Date();
  if (hhmm && /^\d{2}:\d{2}$/.test(hhmm)) {
    const [h, m] = hhmm.split(':').map(Number);
    base.setHours(h, m, 0, 0);
  }
  return base;
};

export function TaskInput({
  onSubmit,
  accent,
  tint,
  selectedDay = todayKey(),
  onSelectDay,
}) {
  const [text, setText] = useState('');
  const [day, setDay] = useState(selectedDay);
  const [time, setTime] = useState(null);

  const [pickerMode, setPickerMode] = useState(null); // null | 'date' | 'time'
  const [iosDraftDate, setIosDraftDate] = useState(() => fromDateKey(selectedDay || todayKey()));
  const [iosDraftTime, setIosDraftTime] = useState(() => dateFromHHMM(null));

  useEffect(() => {
    setDay(selectedDay);
  }, [selectedDay]);

  const scale = useSharedValue(1);
  const canAdd = text.trim().length > 0;

  const btnStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const today = todayKey();
  const effectiveDay = day || today;
  const hasCustomDate = effectiveDay !== today;
  const normalizedTime = time && /^\d{2}:\d{2}$/.test(time) ? time : null;
  const hasCustomTime = Boolean(normalizedTime);

  const dateLabel = formatPlaceholderDate(effectiveDay);
  const placeholderText = normalizedTime
    ? `Para ${dateLabel} às ${normalizedTime}...`
    : `Para ${dateLabel}...`;

  const submit = () => {
    if (!canAdd) return;
    const ok = onSubmit(text, { day: effectiveDay, time: normalizedTime });
    if (ok !== false) {
      setText('');
    }
  };

  const openTimePicker = () => {
    if (Platform.OS === 'ios') {
      setIosDraftTime(dateFromHHMM(normalizedTime));
    }
    setPickerMode('time');
  };

  const openDatePicker = () => {
    if (Platform.OS === 'ios') {
      setIosDraftDate(fromDateKey(effectiveDay));
    }
    setPickerMode('date');
  };

  const handleAndroidChange = (event, selectedDate) => {
    const mode = pickerMode;
    setPickerMode(null);
    if (event.type !== 'set' || !selectedDate) return;

    if (mode === 'date') {
      const nextKey = toDateKey(selectedDate);
      setDay(nextKey);
      onSelectDay?.(nextKey);
    } else if (mode === 'time') {
      const h = String(selectedDate.getHours()).padStart(2, '0');
      const m = String(selectedDate.getMinutes()).padStart(2, '0');
      setTime(`${h}:${m}`);
    }
  };

  const confirmIos = () => {
    if (pickerMode === 'date') {
      const nextKey = toDateKey(iosDraftDate);
      setDay(nextKey);
      onSelectDay?.(nextKey);
    } else if (pickerMode === 'time') {
      const h = String(iosDraftTime.getHours()).padStart(2, '0');
      const m = String(iosDraftTime.getMinutes()).padStart(2, '0');
      setTime(`${h}:${m}`);
    }
    setPickerMode(null);
  };

  const activeAccent = accent || colors.peachDeep;
  const activeSoft = tint || colors.peach;

  const activeIconCircleStyle = {
    backgroundColor: activeSoft,
    borderWidth: 1,
    borderColor: activeAccent,
  };

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.bar,
          { borderColor: activeSoft },
          softShadow(activeAccent),
        ]}
      >
        <View style={styles.leftIcons}>
          <Pressable
            onPress={openTimePicker}
            accessibilityRole="button"
            accessibilityLabel={
              hasCustomTime ? `Hora escolhida: ${normalizedTime}` : 'Escolher hora'
            }
            hitSlop={6}
            style={[
              styles.iconCircle,
              hasCustomTime ? activeIconCircleStyle : styles.iconCircleIdle,
            ]}
          >
            <Ionicons
              name={hasCustomTime ? 'time' : 'time-outline'}
              size={18}
              color={hasCustomTime ? colors.ink : colors.inkSoft}
            />
          </Pressable>

          <Pressable
            onPress={openDatePicker}
            accessibilityRole="button"
            accessibilityLabel={
              hasCustomDate ? `Data escolhida: ${dateLabel}` : 'Escolher dia no calendário'
            }
            hitSlop={6}
            style={[
              styles.iconCircle,
              hasCustomDate ? activeIconCircleStyle : styles.iconCircleIdle,
            ]}
          >
            <Ionicons
              name={hasCustomDate ? 'calendar' : 'calendar-outline'}
              size={18}
              color={hasCustomDate ? colors.ink : colors.inkSoft}
            />
          </Pressable>
        </View>

        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder={placeholderText}
          placeholderTextColor={colors.inkSoft}
          returnKeyType="done"
          blurOnSubmit={false}
          onSubmitEditing={submit}
          enablesReturnKeyAutomatically
          autoCapitalize="sentences"
          maxLength={80}
          selectionColor={activeAccent}
        />

        <Pressable
          onPress={submit}
          onPressIn={() => (scale.value = withSpring(0.88))}
          onPressOut={() => (scale.value = withSpring(1, { damping: 8 }))}
          accessibilityRole="button"
          accessibilityLabel="Adicionar tarefa"
          accessibilityState={{ disabled: !canAdd }}
          hitSlop={8}
        >
          <Animated.View
            style={[
              styles.addButton,
              { backgroundColor: activeSoft, opacity: canAdd ? 1 : 0.75 },
              btnStyle,
            ]}
          >
            <Ionicons name="add" size={28} color={colors.ink} />
          </Animated.View>
        </Pressable>
      </View>

      {Platform.OS !== 'ios' && pickerMode === 'date' && (
        <DateTimePicker
          value={fromDateKey(effectiveDay)}
          mode="date"
          display="default"
          onChange={handleAndroidChange}
        />
      )}

      {Platform.OS !== 'ios' && pickerMode === 'time' && (
        <DateTimePicker
          value={dateFromHHMM(normalizedTime)}
          mode="time"
          display="default"
          is24Hour
          onChange={handleAndroidChange}
        />
      )}

      {Platform.OS === 'ios' && pickerMode !== null && (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setPickerMode(null)}
        >
          <Pressable style={styles.backdrop} onPress={() => setPickerMode(null)}>
            <Pressable
              style={[styles.iosSheet, softShadow(activeAccent)]}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.iosHeader}>
                <Text style={styles.iosTitle}>
                  {pickerMode === 'date' ? 'Escolher data' : 'Escolher hora'}
                </Text>
                {pickerMode === 'time' && (
                  <Pressable
                    onPress={() => {
                      setTime(null);
                      setPickerMode(null);
                    }}
                    hitSlop={8}
                  >
                    <Text style={styles.clearTimeText}>Sem hora</Text>
                  </Pressable>
                )}
              </View>

              {pickerMode === 'date' ? (
                <DateTimePicker
                  value={iosDraftDate}
                  mode="date"
                  display="inline"
                  locale="pt-BR"
                  themeVariant="light"
                  accentColor={activeAccent}
                  onChange={(_, d) => d && setIosDraftDate(d)}
                />
              ) : (
                <DateTimePicker
                  value={iosDraftTime}
                  mode="time"
                  display="spinner"
                  locale="pt-BR"
                  themeVariant="light"
                  accentColor={activeAccent}
                  is24Hour
                  onChange={(_, d) => d && setIosDraftTime(d)}
                />
              )}

              <View style={styles.iosActions}>
                <Pressable style={styles.cancelBtn} onPress={() => setPickerMode(null)}>
                  <Text style={styles.cancelText}>Cancelar</Text>
                </Pressable>
                <Pressable
                  style={[styles.confirmBtn, { backgroundColor: activeAccent }]}
                  onPress={confirmIos}
                >
                  <Text style={styles.confirmText}>Confirmar</Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.sm,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 6,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  leftIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleIdle: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    flex: 1,
    height: 44,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.ink,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 63, 85, 0.35)',
    justifyContent: 'flex-end',
  },
  iosSheet: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  iosHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  iosTitle: {
    fontFamily: fonts.black,
    fontSize: 19,
    color: colors.ink,
  },
  clearTimeText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.inkSoft,
  },
  iosActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.ink,
  },
  confirmBtn: {
    flex: 2,
    height: 48,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    fontFamily: fonts.black,
    fontSize: 15,
    color: colors.ink,
  },
});