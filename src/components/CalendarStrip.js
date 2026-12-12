import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radii, softShadow, spacing } from '../theme';
import { fromDateKey, toDateKey, todayKey } from '../features/tasks/useTasks';

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function CalendarStrip({
  selectedDay,
  onSelectDay,
  daysWithTasks = {},
  accent = colors.peachDeep,
}) {
  const today = todayKey();

  const days = useMemo(() => {
    const anchor = fromDateKey(selectedDay || today);
    const list = [];
    for (let offset = -3; offset <= 10; offset += 1) {
      const d = new Date(anchor);
      d.setDate(anchor.getDate() + offset);
      const key = toDateKey(d);
      list.push({
        key,
        dayNumber: d.getDate(),
        weekday: WEEKDAY_SHORT[d.getDay()],
        isToday: key === today,
        isSelected: key === selectedDay,
        meta: daysWithTasks[key] || null,
      });
    }
    return list;
  }, [selectedDay, today, daysWithTasks]);

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {days.map((item) => {
          const hasTasks = Boolean(item.meta && item.meta.total > 0);
          const hasPending = Boolean(item.meta && item.meta.remaining > 0);

          return (
            <Pressable
              key={item.key}
              onPress={() => onSelectDay(item.key)}
              style={[
                styles.dayPill,
                item.isSelected && { backgroundColor: accent, borderColor: accent },
                !item.isSelected && item.isToday && styles.todayBorder,
              ]}
            >
              <Text
                style={[
                  styles.weekday,
                  item.isSelected && styles.weekdaySelected,
                ]}
              >
                {item.weekday}
              </Text>
              <Text style={styles.dayNumber}>{item.dayNumber}</Text>
              <View style={styles.dotWrap}>
                {hasTasks ? (
                  <View
                    style={[
                      styles.dot,
                      {
                        backgroundColor: item.isSelected
                          ? colors.ink
                          : hasPending
                            ? accent
                            : colors.mintDeep,
                      },
                    ]}
                  />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 4,
    gap: spacing.sm,
  },
  dayPill: {
    width: 52,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...softShadow(colors.peachDeep),
  },
  todayBorder: {
    borderColor: colors.peachDeep,
  },
  weekday: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.peachDeep,
  },
  weekdaySelected: {
    color: colors.ink,
  },
  dayNumber: {
    fontFamily: fonts.black,
    fontSize: 18,
    color: colors.ink,
    marginTop: 4,
  },
  dotWrap: {
    height: 8,
    marginTop: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
  },
});