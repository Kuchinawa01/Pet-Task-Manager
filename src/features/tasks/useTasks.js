import { useCallback, useMemo } from 'react';
import { usePersistentState } from '../../shared/hooks/usePersistentState';
import {
  cancelTaskNotification,
  scheduleTaskNotification,
} from '../../shared/services/notifications';

const STORAGE_KEY = 'cozy:tasks:v1';

const makeId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/**
 * Chave do dia no fuso LOCAL (YYYY-MM-DD).
 * Atenção: toISOString() é UTC — no Brasil, após as 21h viraria "amanhã".
 */
export const todayKey = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const toDateKey = (date) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
};

export const fromDateKey = (dayKey) => {
  const [y, m, d] = String(dayKey || todayKey()).split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0);
};

export const formatDayHeader = (dayKey) => {
  const date = fromDateKey(dayKey);
  const formatted = date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

/**
 * Camada de domínio das tarefas.
 * Modelo: { id, title, done, day, time, notificationId, createdAt }
 */
export function useTasks(selectedDay = todayKey()) {
  const [allTasks, setAllTasks, hydrated] = usePersistentState(STORAGE_KEY, []);

  const addTask = useCallback(
    async (title, options = {}) => {
      const clean = String(title || '').trim();
      if (!clean) return false;

      const targetDay = options.day || selectedDay || todayKey();
      const cleanTime = options.time && /^\d{2}:\d{2}$/.test(options.time) ? options.time : null;
      const taskId = makeId();

      setAllTasks((prev) => [
        {
          id: taskId,
          title: clean,
          done: false,
          day: targetDay,
          time: cleanTime,
          notificationId: null,
          createdAt: Date.now(),
        },
        ...prev,
      ]);

      if (cleanTime) {
        const notificationId = await scheduleTaskNotification({
          title: clean,
          day: targetDay,
          time: cleanTime,
          petName: options.petName,
        });
        if (notificationId) {
          setAllTasks((prev) =>
            prev.map((t) => (t.id === taskId ? { ...t, notificationId } : t))
          );
        }
      }

      return true;
    },
    [setAllTasks, selectedDay]
  );

  const toggleTask = useCallback(
    (id) => {
      setAllTasks((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const nextDone = !t.done;
          if (nextDone && t.notificationId) {
            void cancelTaskNotification(t.notificationId);
          }
          return {
            ...t,
            done: nextDone,
            notificationId: nextDone ? null : t.notificationId,
          };
        })
      );
    },
    [setAllTasks]
  );

  const removeTask = useCallback(
    (id) => {
      setAllTasks((prev) => {
        const target = prev.find((t) => t.id === id);
        if (target?.notificationId) {
          void cancelTaskNotification(target.notificationId);
        }
        return prev.filter((t) => t.id !== id);
      });
    },
    [setAllTasks]
  );

  const tasks = useMemo(() => {
    const targetDay = selectedDay || todayKey();
    return allTasks
      .filter((t) => t.day === targetDay)
      .sort((a, b) => {
        const doneDiff = Number(a.done) - Number(b.done);
        if (doneDiff !== 0) return doneDiff;
        if (a.time && b.time) return a.time.localeCompare(b.time);
        if (a.time && !b.time) return -1;
        if (!a.time && b.time) return 1;
        return b.createdAt - a.createdAt;
      });
  }, [allTasks, selectedDay]);

  const daysWithTasks = useMemo(() => {
    const map = {};
    for (const t of allTasks) {
      if (!t.day) continue;
      if (!map[t.day]) map[t.day] = { total: 0, remaining: 0 };
      map[t.day].total += 1;
      if (!t.done) map[t.day].remaining += 1;
    }
    return map;
  }, [allTasks]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.done).length;
    return { total, done, remaining: total - done, progress: total ? done / total : 0 };
  }, [tasks]);

  return { tasks, stats, daysWithTasks, hydrated, addTask, toggleTask, removeTask };
}