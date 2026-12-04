import { useEffect, useState } from 'react';

export function formatDuration(totalSeconds) {
  const safeSeconds = Math.max(0, totalSeconds);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function useSessionTimer({
  sessionLoaded,
  isComplete,
  isPaused = false,
  sessionStartedAt,
  elapsedOffsetSeconds = 0,
}) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!sessionLoaded || isComplete || isPaused || !sessionStartedAt) return;

    setElapsedSeconds(
      elapsedOffsetSeconds + Math.floor((Date.now() - sessionStartedAt) / 1000)
    );
    const timer = setInterval(() => {
      setElapsedSeconds(
        elapsedOffsetSeconds + Math.floor((Date.now() - sessionStartedAt) / 1000)
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [sessionLoaded, isComplete, isPaused, sessionStartedAt, elapsedOffsetSeconds]);

  useEffect(() => {
    if (sessionStartedAt) return;
    setElapsedSeconds(0);
  }, [sessionStartedAt]);

  return { elapsedSeconds };
}
