import { useCallback, useEffect } from 'react';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';

export default function useWorkoutAudio() {
  const setCompletePlayer = useAudioPlayer(
    require('../assets/sounds/set-complete.wav')
  );
  const exerciseStartPlayer = useAudioPlayer(
    require('../assets/sounds/exercise-start.wav')
  );
  const workoutCompletePlayer = useAudioPlayer(
    require('../assets/sounds/workout-complete.wav')
  );
  const countdownBeepPlayer = useAudioPlayer(
    require('../assets/sounds/countdown-beep.wav')
  );

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
      shouldPlayInBackground: false,
    }).catch(() => {
      // Keep the workout flow working even if audio setup fails.
    });
  }, []);

  return {
    playSetComplete: useCallback(() => { setCompletePlayer.seekTo(0); setCompletePlayer.play(); }, [setCompletePlayer]),
    playExerciseStart: useCallback(() => { exerciseStartPlayer.seekTo(0); exerciseStartPlayer.play(); }, [exerciseStartPlayer]),
    playWorkoutComplete: useCallback(() => { workoutCompletePlayer.seekTo(0); workoutCompletePlayer.play(); }, [workoutCompletePlayer]),
    playCountdownBeep: useCallback(() => { countdownBeepPlayer.seekTo(0); countdownBeepPlayer.play(); }, [countdownBeepPlayer]),
  };
}
