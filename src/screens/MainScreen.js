import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts, spacing } from '../theme';
import { haptics } from '../shared/services/haptics';
import { usePersistentState } from '../shared/hooks/usePersistentState';
import { formatDayHeader, todayKey, useTasks } from '../features/tasks/useTasks';
import { TaskItem } from '../features/tasks/TaskItem';
import { PETS, DEFAULT_PET_ID } from '../features/pet/petConfig';
import { usePetMood } from '../features/pet/usePetMood';
import { PetWidget } from '../features/pet/PetWidget';
import { ProgressYarn } from '../components/ProgressYarn';
import { TaskInput } from '../components/TaskInput';
import { CalendarStrip } from '../components/CalendarStrip';

const keyExtractor = (t) => t.id;

export default function MainScreen() {
  const [selectedDay, setSelectedDay] = useState(() => todayKey());
  const { tasks, stats, daysWithTasks, hydrated, addTask, toggleTask, removeTask } =
    useTasks(selectedDay);
  const [petId, setPetId, petReady] = usePersistentState('cozy:pet:v1', DEFAULT_PET_ID);
  const [rewardSignal, setRewardSignal] = useState(0);
  const [petPulseSignal, setPetPulseSignal] = useState(0);

  const petKeys = useMemo(() => Object.keys(PETS), []);
  const pet = PETS[petId] ?? PETS[DEFAULT_PET_ID];
  const mood = usePetMood({ total: stats.total, done: stats.done, rewardSignal });

  const latest = useRef({ tasks, stats });
  latest.current = { tasks, stats };

  const handleAdd = useCallback(
    (text, meta) => {
      const added = addTask(text, meta);
      if (added) haptics.add();
      return added;
    },
    [addTask]
  );

  const handleToggle = useCallback(
    (id) => {
      const { tasks: current, stats: s } = latest.current;
      const task = current.find((t) => t.id === id);
      if (!task) return;

      toggleTask(id);

      if (task.done) {
        haptics.tap();
        return;
      }
      setRewardSignal((n) => n + 1);
      if (s.done + 1 === s.total) haptics.success();
      else haptics.check();
    },
    [toggleTask]
  );

  const handleDelete = useCallback(
    (id) => {
      const { tasks: current, stats: s } = latest.current;
      const task = current.find((t) => t.id === id);
      removeTask(id);

      const pendingAfter = s.remaining - (task && !task.done ? 1 : 0);
      if (task && !task.done && pendingAfter === 0 && s.total - 1 > 0) haptics.success();
      else haptics.remove();
    },
    [removeTask]
  );

  const handleSwipePet = useCallback(
    (direction) => {
      if (!petKeys.length) return;
      const currentIdx = Math.max(0, petKeys.indexOf(pet.id));
      const nextIdx = (currentIdx + direction + petKeys.length) % petKeys.length;
      haptics.tap();
      setPetId(petKeys[nextIdx]);
    },
    [pet.id, petKeys, setPetId]
  );

  const handleSelectDay = useCallback((dayKey) => {
    haptics.tap();
    setSelectedDay(dayKey);
  }, []);

  const handlePetPress = useCallback(() => {
    haptics.tap();
    setPetPulseSignal((n) => n + 1);
  }, []);

  const renderItem = useCallback(
    ({ item }) => (
      <TaskItem task={item} accent={pet.accent} onToggle={handleToggle} onDelete={handleDelete} />
    ),
    [pet.accent, handleToggle, handleDelete]
  );

  if (!hydrated || !petReady) return null;

  const isViewingToday = selectedDay === todayKey();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View style={styles.flex}>
            <View style={styles.header}>
              <Text style={styles.title}>{isViewingToday ? 'Hoje' : 'Agenda'}</Text>
              <Text style={styles.date}>{formatDayHeader(selectedDay)}</Text>
            </View>

            <CalendarStrip
              selectedDay={selectedDay}
              onSelectDay={handleSelectDay}
              daysWithTasks={daysWithTasks}
              accent={pet.accent}
            />

            <View style={styles.petSection}>
              <PetWidget
                pet={pet}
                mood={mood}
                remaining={stats.remaining}
                total={stats.total}
                onPetPress={handlePetPress}
                onSwipePet={handleSwipePet}
                petPulseSignal={petPulseSignal}
              />
            </View>

            <View style={styles.progressSection}>
              <ProgressYarn
                progress={stats.progress}
                icon={pet.progressIcon}
                color={pet.accent}
                label={`${stats.done}/${stats.total}`}
              />
            </View>

            <FlatList
              style={styles.flex}
              data={tasks}
              keyExtractor={keyExtractor}
              renderItem={renderItem}
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTitle}>Tudo calmo por aqui.</Text>
                  <Text style={styles.emptySubtitle}>
                    {`O ${pet.name} está de olho... adicione uma tarefa!`}
                  </Text>
                </View>
              }
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
            />

            <TaskInput
              onSubmit={handleAdd}
              accent={pet.accent}
              tint={pet.tint}
              selectedDay={selectedDay}
              onSelectDay={handleSelectDay}
            />
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 2,
  },
  title: { fontFamily: fonts.black, fontSize: 32, color: colors.ink },
  date: { fontFamily: fonts.bold, fontSize: 14, color: colors.inkSoft },
  petSection: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
  },
  progressSection: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.inkSoft,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.inkSoft,
    textAlign: 'center',
  },
});