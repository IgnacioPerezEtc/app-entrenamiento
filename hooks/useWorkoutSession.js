import { useEffect, useState } from 'react';
import {
  clearWorkoutSession,
  loadWorkoutSession,
  saveWorkoutSession,
} from '../storage/workoutSession';

export default function useWorkoutSession({
  routineId,
  exerciseIdx,
  currentSet,
  isComplete,
  isPaused = false,
  sessionStartedAt,
  elapsedOffsetSeconds = 0,
  setExerciseIdx,
  setCurrentSet,
  setSessionStartedAt,
  setElapsedOffsetSeconds,
  onFreshStart,
  onResumeReady,
  autoResumeSavedSession = false,
  promptSavedSession = false,
}) {
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [savedSessionPrompt, setSavedSessionPrompt] = useState(null);

  useEffect(() => {
    (async () => {
      const startFreshSession = () => {
        const startedAt = Date.now();
        setElapsedOffsetSeconds?.(0);
        setSessionStartedAt(startedAt);
        onFreshStart?.();
        setSessionLoaded(true);
      };

      const session = await loadWorkoutSession();
      if (session?.routineId === routineId) {
        if (autoResumeSavedSession) {
          setExerciseIdx?.(session.exerciseIdx);
          setCurrentSet?.(session.currentSet);
          setElapsedOffsetSeconds?.(session.elapsedSeconds ?? 0);
          setSessionStartedAt(Date.now());
          setSavedSessionPrompt(null);
          setSessionLoaded(true);
          onResumeReady?.();
          return;
        }

        if (promptSavedSession) {
          setSavedSessionPrompt(session);
          return;
        }

        startFreshSession();
      } else {
        startFreshSession();
      }
    })();
  }, [
    autoResumeSavedSession,
    promptSavedSession,
    routineId,
    setCurrentSet,
    setExerciseIdx,
    setElapsedOffsetSeconds,
    setSessionStartedAt,
  ]);

  useEffect(() => {
    if (!sessionLoaded || isComplete || !sessionStartedAt) return;

    const persistSession = () => {
      saveWorkoutSession({
        routineId,
        exerciseIdx,
        currentSet,
        sessionStartedAt,
        elapsedSeconds:
          isPaused
            ? elapsedOffsetSeconds
            : elapsedOffsetSeconds + Math.floor((Date.now() - sessionStartedAt) / 1000),
      });
    };

    persistSession();
    const timer = setInterval(persistSession, 5000);

    return () => {
      clearInterval(timer);
      persistSession();
    };
  }, [
    currentSet,
    elapsedOffsetSeconds,
    exerciseIdx,
    isComplete,
    isPaused,
    routineId,
    sessionLoaded,
    sessionStartedAt,
  ]);

  useEffect(() => {
    if (!isComplete) return;
    clearWorkoutSession();
  }, [isComplete]);

  const resumeSavedSession = () => {
    if (!savedSessionPrompt) return;

    setExerciseIdx?.(savedSessionPrompt.exerciseIdx);
    setCurrentSet?.(savedSessionPrompt.currentSet);
    setElapsedOffsetSeconds?.(savedSessionPrompt.elapsedSeconds ?? 0);
    setSessionStartedAt(Date.now());
    setSavedSessionPrompt(null);
    setSessionLoaded(true);
    onResumeReady?.();
  };

  const restartSavedSession = async () => {
    await clearWorkoutSession();
    const startedAt = Date.now();
    setElapsedOffsetSeconds?.(0);
    setSessionStartedAt(startedAt);
    setSavedSessionPrompt(null);
    setSessionLoaded(true);
    onFreshStart?.();
  };

  return {
    sessionLoaded,
    savedSessionPrompt,
    resumeSavedSession,
    restartSavedSession,
  };
}
