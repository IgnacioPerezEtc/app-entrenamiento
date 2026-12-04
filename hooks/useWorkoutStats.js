import { useMemo } from 'react';

const dayKey = (value) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export default function useWorkoutStats(history = []) {
  return useMemo(() => {
    const completedDays = new Set(history.map((entry) => dayKey(entry.date)));
    let streak = 0;
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    while (completedDays.has(dayKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    const exercises = new Map();
    history.forEach((entry) => (entry.exercises || []).forEach((exercise) => {
      const key = exercise.id || exercise.name;
      if (!exercises.has(key)) exercises.set(key, { id: key, name: exercise.name, sessions: [] });
      exercises.get(key).sessions.push({ ...exercise, date: entry.date, routineName: entry.routineName });
    }));
    exercises.forEach((exercise) => exercise.sessions.sort((a, b) => a.date - b.date));
    const routines = new Map();
    history.forEach((entry) => {
      const key = entry.routineId || entry.routineName;
      if (!routines.has(key)) routines.set(key, { id: key, name: entry.routineName, sessions: [] });
      routines.get(key).sessions.push(entry);
    });
    routines.forEach((routine) => routine.sessions.sort((a, b) => a.date - b.date));

    return {
      completedDays,
      streak,
      totalWorkouts: history.length,
      totalDuration: history.reduce((sum, entry) => sum + (entry.durationSeconds || 0), 0),
      exerciseOptions: [...exercises.values()].sort((a, b) => a.name.localeCompare(b.name)),
      routineOptions: [...routines.values()].sort((a, b) => b.sessions.at(-1).date - a.sessions.at(-1).date),
    };
  }, [history]);
}
