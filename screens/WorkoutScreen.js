import React, { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  PanResponder,
  AppState,
  BackHandler,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import ProgressBar from '../components/ProgressBar';
import ExerciseDisplay from '../components/ExerciseDisplay';
import RestTimer from '../components/RestTimer';
import ConfirmDialog from '../components/ConfirmDialog';
import PauseMenu from '../components/PauseMenu';
import { COLORS, GRADIENTS } from '../constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import GradientText from '../components/GradientText';
import useWorkoutAudio from '../hooks/useWorkoutAudio';
import useSessionTimer, { formatDuration } from '../hooks/useSessionTimer';
import useWorkoutSession from '../hooks/useWorkoutSession';
import useWorkoutNotification from '../hooks/useWorkoutNotification';
import { saveWorkoutEntry } from '../storage/workoutHistory';

export default function WorkoutScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const {
    routine,
    restBetweenSets = 60,
    restBetweenExercises = 60,
    showCountdown = true,
    resumeStoredSession = false,
  } = route.params;
  const exercises = routine.exercises;
  const {
    playSetComplete,
    playExerciseStart,
    playWorkoutComplete,
    playCountdownBeep,
  } = useWorkoutAudio();

  useKeepAwake();

  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [isResting, setIsResting] = useState(false);
  const [restTime, setRestTime] = useState(0);
  const [restTotal, setRestTotal] = useState(60);
  const [isComplete, setIsComplete] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showPauseMenu, setShowPauseMenu] = useState(false);
  const [activeRestBetweenSets, setActiveRestBetweenSets] = useState(String(restBetweenSets));
  const [activeRestBetweenExercises, setActiveRestBetweenExercises] = useState(String(restBetweenExercises));
  const [skipRest, setSkipRest] = useState(false);
  const [sessionStartedAt, setSessionStartedAt] = useState(null);
  const [elapsedOffsetSeconds, setElapsedOffsetSeconds] = useState(0);
  const [countdown, setCountdown] = useState(null);

  const advanceAfterRest = useRef(false);
  const lastCountdownPlayed = useRef(null);
  const shouldPlayExerciseStartCue = useRef(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const swipeTranslate = useRef(new Animated.Value(0)).current;
  const cdScaleAnim = useRef(new Animated.Value(1)).current;
  const cdOpacityAnim = useRef(new Animated.Value(1)).current;
  const badgeScaleAnim = useRef(new Animated.Value(0)).current;
  const titleOpacityAnim = useRef(new Animated.Value(0)).current;
  const titleTranslateAnim = useRef(new Animated.Value(20)).current;
  const subtitleOpacityAnim = useRef(new Animated.Value(0)).current;
  const subtitleTranslateAnim = useRef(new Animated.Value(20)).current;
  const btnOpacityAnim = useRef(new Animated.Value(0)).current;
  const btnTranslateAnim = useRef(new Animated.Value(20)).current;
  const badgeGlowAnim = useRef(new Animated.Value(0.3)).current;
  const particleAnims = useRef(
    Array.from({ length: 8 }, () => new Animated.Value(0))
  ).current;
  const [displayTime, setDisplayTime] = useState(0);
  // Timestamp when app went to background during rest
  const backgroundEnteredAt = useRef(null);

  const exercise = exercises[exerciseIdx];
  const {
    sessionLoaded,
    savedSessionPrompt,
    resumeSavedSession,
    restartSavedSession,
  } = useWorkoutSession({
    routineId: routine.id,
    exerciseIdx,
    currentSet,
    isComplete,
    isPaused,
    sessionStartedAt,
    elapsedOffsetSeconds,
    setExerciseIdx,
    setCurrentSet,
    setSessionStartedAt,
    setElapsedOffsetSeconds,
    autoResumeSavedSession: resumeStoredSession,
    onFreshStart: () => {
      if (showCountdown) {
        setCountdown(3);
      } else {
        shouldPlayExerciseStartCue.current = true;
      }
    },
    onResumeReady: () => {
      shouldPlayExerciseStartCue.current = true;
    },
  });
  const { elapsedSeconds } = useSessionTimer({
    sessionLoaded,
    isComplete,
    isPaused,
    sessionStartedAt,
    elapsedOffsetSeconds,
  });

  const returnToHome = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainTabs', state: { routes: [{ name: 'Inicio' }] } }],
    });
  };

  const handleCompleteSet = () => {
    const ex = exercises[exerciseIdx];
    const isLastSet = currentSet >= ex.sets;
    const isLastExercise = exerciseIdx + 1 >= exercises.length;

    triggerSetAnimation();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    if (isLastSet && isLastExercise) {
      playWorkoutComplete();
      setIsComplete(true);
      return;
    }

    playSetComplete();

    if (isLastSet) {
      advanceAfterRest.current = true;
      lastCountdownPlayed.current = null;
    } else {
      setCurrentSet((s) => s + 1);
      advanceAfterRest.current = false;
      lastCountdownPlayed.current = null;
    }

    if (skipRest) {
      finishRest();
      return;
    }

    const targetRest = Number(isLastSet ? activeRestBetweenExercises : activeRestBetweenSets);
    setRestTotal(targetRest);
    setRestTime(targetRest);
    setIsResting(true);
  };
  const confirmExitWorkout = () => {
    setShowExitDialog(true);
  };

  const finishRest = useCallback(() => {
    setIsResting(false);
    setRestTime(0);
    lastCountdownPlayed.current = null;

    if (advanceAfterRest.current) {
      advanceAfterRest.current = false;
      const next = exerciseIdx + 1;
      if (next >= exercises.length) {
        playWorkoutComplete();
        setIsComplete(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        shouldPlayExerciseStartCue.current = true;
        setExerciseIdx(next);
        setCurrentSet(1);
      }
    }
  }, [exerciseIdx, exercises.length, playWorkoutComplete]);

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  // Android hardware back button
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      confirmExitWorkout();
      return true;
    });
    return () => sub.remove();
  }, []);

  // Reset card position whenever exercise/set/rest state changes
  useEffect(() => {
    swipeTranslate.stopAnimation();
    swipeTranslate.setValue(0);
  }, [exerciseIdx, currentSet, isResting]);

  // 3-2-1 countdown logic
  useEffect(() => {
    if (countdown === null) return;
    playCountdownBeep();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    if (countdown === 1) {
      const t = setTimeout(() => {
        playExerciseStart();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setCountdown(null);
      }, 1000);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, playCountdownBeep, playExerciseStart]);

  useEffect(() => {
    if (countdown === null) return;
    cdScaleAnim.setValue(1);
    cdOpacityAnim.setValue(1);
    Animated.sequence([
      Animated.spring(cdScaleAnim, { toValue: 1.04, useNativeDriver: true, speed: 80, bounciness: 2 }),
      Animated.spring(cdScaleAnim, { toValue: 1, useNativeDriver: true, speed: 80, bounciness: 2 }),
    ]).start();
  }, [countdown]);

  useEffect(() => {
    if (!isComplete) return;

    saveWorkoutEntry({
      routineId: routine.id,
      routineName: routine.name,
      date: Date.now(),
      durationSeconds: elapsedSeconds,
      totalExercises: exercises.length,
      totalSets: exercises.reduce((sum, ex) => sum + ex.sets, 0),
      // Snapshot planificado: por ahora no se registran reps/peso reales por serie.
      exercises: exercises.map(({ id, name, sets, reps, rest, weight }) => ({
        id, name, sets, reps, rest, weight: weight ?? '',
      })),
    });

    badgeScaleAnim.setValue(0);
    titleOpacityAnim.setValue(0);
    titleTranslateAnim.setValue(20);
    subtitleOpacityAnim.setValue(0);
    subtitleTranslateAnim.setValue(20);
    btnOpacityAnim.setValue(0);
    btnTranslateAnim.setValue(20);
    particleAnims.forEach((a) => a.setValue(0));
    setDisplayTime(0);

    Animated.spring(badgeScaleAnim, {
      toValue: 1,
      damping: 8,
      stiffness: 180,
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(badgeGlowAnim, { toValue: 0.7, duration: 1000, useNativeDriver: true }),
          Animated.timing(badgeGlowAnim, { toValue: 0.3, duration: 1000, useNativeDriver: true }),
        ])
      ).start();
    }, 400);

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(titleOpacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(titleTranslateAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    }, 200);

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(subtitleOpacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(subtitleTranslateAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    }, 350);

    setTimeout(() => {
      const target = elapsedSeconds;
      const steps = 50;
      let step = 0;
      const interval = setInterval(() => {
        step++;
        setDisplayTime(Math.floor((step / steps) * target));
        if (step >= steps) {
          clearInterval(interval);
          setDisplayTime(target);
        }
      }, 16);
    }, 500);

    setTimeout(() => {
      particleAnims.forEach((anim, i) => {
        Animated.timing(anim, {
          toValue: 1,
          duration: 700,
          delay: i * 80,
          useNativeDriver: true,
        }).start();
      });
    }, 600);

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(btnOpacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(btnTranslateAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    }, 800);
  }, [isComplete]);

  // Background timer: track elapsed time while app is minimized during rest
  useEffect(() => {
    const handleAppStateChange = (nextState) => {
      if (nextState === 'background') {
        if (isResting) {
          backgroundEnteredAt.current = Date.now();
        }
      } else if (nextState === 'active') {
        if (backgroundEnteredAt.current !== null) {
          const elapsed = Math.floor((Date.now() - backgroundEnteredAt.current) / 1000);
          backgroundEnteredAt.current = null;
          if (isResting && !isPaused) {
            if (elapsed >= restTime) {
              finishRest();
            } else {
              setRestTime((t) => Math.max(0, t - elapsed));
            }
          }
        }
      }
    };
    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => sub.remove();
  }, [finishRest, isPaused, isResting, restTime]);

  useEffect(() => {
    if (!sessionLoaded || savedSessionPrompt || isResting || isComplete || countdown !== null) return;
    if (!shouldPlayExerciseStartCue.current) return;

    shouldPlayExerciseStartCue.current = false;
    playExerciseStart();
  }, [
    sessionLoaded,
    savedSessionPrompt,
    isResting,
    isComplete,
    countdown,
    exerciseIdx,
    playExerciseStart,
  ]);

  // Rest countdown tick
  useEffect(() => {
    if (!isResting || isPaused || restTime <= 0) return;
    const t = setTimeout(() => setRestTime((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [isPaused, isResting, restTime]);

  useEffect(() => {
    if (!isResting || isPaused || restTime <= 0 || restTime > 3) return;
    if (lastCountdownPlayed.current === restTime) return;

    lastCountdownPlayed.current = restTime;
    playCountdownBeep();
  }, [isPaused, isResting, restTime, playCountdownBeep]);

  // When rest reaches 0 → auto-advance after 1.5s
  useEffect(() => {
    if (!isResting || isPaused || restTime > 0) return;
    const t = setTimeout(finishRest, 1500);
    return () => clearTimeout(t);
  }, [finishRest, isPaused, isResting, restTime]);

  const handlePreviousSet = () => {
    if (currentSet > 1) {
      setCurrentSet((s) => s - 1);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else if (exerciseIdx > 0) {
      const prevEx = exercises[exerciseIdx - 1];
      setExerciseIdx(exerciseIdx - 1);
      setCurrentSet(prevEx.sets);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  // Refs so PanResponder callbacks always call the latest version of each handler
  const handleCompleteSetRef = useRef(null);
  handleCompleteSetRef.current = handleCompleteSet;
  const handlePreviousSetRef = useRef(null);
  handlePreviousSetRef.current = handlePreviousSet;

  const swipePanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.5,
      onPanResponderMove: (_, { dx }) => {
        swipeTranslate.setValue(dx * 0.62);
      },
      onPanResponderRelease: (_, { dx, vx }) => {
        const isSwipe = Math.abs(dx) > 84 || Math.abs(vx) > 0.45;
        if (!isSwipe) {
          Animated.spring(swipeTranslate, {
            toValue: 0,
            useNativeDriver: true,
            tension: 95,
            friction: 9,
          }).start();
          return;
        }
        if (dx < 0) {
          handleCompleteSetRef.current();
        } else {
          handlePreviousSetRef.current();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(swipeTranslate, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  const triggerSetAnimation = () => {
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1.055,
        useNativeDriver: true,
        speed: 50,
        bounciness: 4,
      }),
      Animated.spring(scaleAnim, {
        toValue: 0.975,
        useNativeDriver: true,
        speed: 60,
        bounciness: 2,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 50,
        bounciness: 3,
      }),
    ]).start();
  };

  const handleSkipRest = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    finishRest();
  }, [finishRest]);

  const pauseWorkout = () => {
    setElapsedOffsetSeconds(elapsedSeconds);
    setSessionStartedAt(Date.now());
    setIsPaused(true);
    setShowPauseMenu(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const resumeWorkout = () => {
    setSessionStartedAt(Date.now());
    setIsPaused(false);
    setShowPauseMenu(false);

    if (isResting) {
      const newTotal = Number(
        advanceAfterRest.current ? activeRestBetweenExercises : activeRestBetweenSets
      );
      setRestTotal(newTotal);
      setRestTime((t) => Math.min(t, newTotal));
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const exitFromPauseMenu = () => {
    setShowPauseMenu(false);
    returnToHome();
  };

  const handleNotificationNextStep = useCallback(() => {
    if (isResting) {
      handleSkipRest();
      return;
    }

    handleCompleteSetRef.current?.();
  }, [handleSkipRest, isResting]);

  const notificationNextExerciseName =
    isResting && advanceAfterRest.current
      ? exercises[exerciseIdx + 1]?.name
      : exercise?.name;

  useWorkoutNotification({
    routineName: routine.name,
    exerciseName: exercise?.name ?? '',
    currentSet,
    totalSets: exercise?.sets ?? 1,
    isResting,
    restTime,
    isComplete,
    sessionLoaded,
    reps: exercise?.reps ?? 0,
    nextExerciseName: notificationNextExerciseName ?? '',
    sessionStartedAt,
    elapsedSeconds,
    onNextStep: handleNotificationNextStep,
    onExit: returnToHome,
  });

  const nextEx = advanceAfterRest.current ? exercises[exerciseIdx + 1] : null;

  const gradientColors = isComplete || countdown !== null
    ? ['rgba(34,211,238,0.22)', 'rgba(96,165,250,0.09)', 'rgba(129,140,248,0.04)', COLORS.bg]
    : isResting
    ? ['rgba(34,211,238,0.2)', 'rgba(96,165,250,0.08)', 'rgba(129,140,248,0.045)', COLORS.bg]
    : ['rgba(34,211,238,0.18)', 'rgba(96,165,250,0.08)', 'rgba(129,140,248,0.035)', COLORS.bg];

  const gradientLocations = countdown !== null ? [0, 0.35, 0.72, 1] : isComplete || isResting ? [0, 0.34, 0.72, 1] : [0, 0.32, 0.68, 1];

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <LinearGradient
        colors={gradientColors}
        locations={gradientLocations}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.25, y: 1 }}
        style={styles.workoutGlow}
        pointerEvents="none"
      />

      <ConfirmDialog
        visible={showExitDialog}
        title="Salir de la rutina"
        message="Se guardara tu progreso actual para que puedas retomarlo mas tarde. Si salis ahora, vas a volver al menu principal."
        tone="danger"
        confirmText="Salir"
        cancelText="Seguir"
        onCancel={() => setShowExitDialog(false)}
        onConfirm={() => {
          setShowExitDialog(false);
          returnToHome();
        }}
      />

      <ConfirmDialog
        visible={Boolean(savedSessionPrompt)}
        title="Sesion guardada"
        message={
          savedSessionPrompt
            ? `Tenes progreso guardado en el ejercicio ${savedSessionPrompt.exerciseIdx + 1}, serie ${savedSessionPrompt.currentSet}.`
            : ''
        }
        confirmText="Continuar"
        cancelText="Empezar de nuevo"
        onCancel={restartSavedSession}
        onConfirm={resumeSavedSession}
      />

      <PauseMenu
        visible={showPauseMenu}
        restBetweenSets={activeRestBetweenSets}
        restBetweenExercises={activeRestBetweenExercises}
        onChangeRestBetweenSets={setActiveRestBetweenSets}
        onChangeRestBetweenExercises={setActiveRestBetweenExercises}
        skipRest={skipRest}
        onToggleSkipRest={setSkipRest}
        onResume={resumeWorkout}
        onExit={exitFromPauseMenu}
      />

      {countdown !== null ? (
        <View style={styles.countdownWrap}>
          <View style={styles.countdownPanel}>
            <Text style={styles.countdownLabel}>COMENZANDO</Text>
            <View style={styles.countdownRingWrap}>
              <View style={styles.countdownGlow} />
              <LinearGradient
                colors={GRADIENTS.primary}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.countdownRingGradient}
              >
                <View style={styles.countdownRingInner}>
                  <Animated.View style={{
                    transform: [{ scale: cdScaleAnim }],
                    opacity: cdOpacityAnim,
                  }}>
                    <Text style={styles.countdownNum}>{countdown}</Text>
                  </Animated.View>
                </View>
              </LinearGradient>
            </View>
            <Text style={styles.countdownSub}>{exercise?.name}</Text>
          </View>
        </View>
      ) : isComplete ? (
        <View style={styles.completeWrap}>
          <View style={styles.completePanel}>
            <View style={styles.badgeContainer}>
              {particleAnims.map((anim, i) => (
                <Animated.View
                  key={i}
                  style={[styles.particle, {
                    backgroundColor: i % 2 === 0 ? COLORS.accent : GRADIENTS.primary[1],
                    transform: [
                      {
                        translateX: anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, PARTICLE_CONFIGS[i].dx],
                        }),
                      },
                      {
                        translateY: anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, PARTICLE_CONFIGS[i].dy],
                        }),
                      },
                      {
                        rotate: anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['0deg', '360deg'],
                        }),
                      },
                    ],
                    opacity: anim.interpolate({
                      inputRange: [0, 0.4, 1],
                      outputRange: [1, 0.8, 0],
                    }),
                  }]}
                />
              ))}

              <Animated.View style={{ transform: [{ scale: badgeScaleAnim }] }}>
                <Animated.View style={[styles.completeBadgeGlow, { opacity: badgeGlowAnim }]} />
                <LinearGradient
                  colors={GRADIENTS.primary}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.completeBadgeGradientBorder}
                >
                  <View style={styles.completeBadgeInner}>
                    <GradientText style={styles.completeBadgeText}>✓</GradientText>
                  </View>
                </LinearGradient>
              </Animated.View>
            </View>

            <Animated.Text
              style={[styles.completeTitle, {
                opacity: titleOpacityAnim,
                transform: [{ translateY: titleTranslateAnim }],
              }]}
            >
              Rutina completada
            </Animated.Text>

            <Animated.Text
              style={[styles.completeSub, {
                opacity: subtitleOpacityAnim,
                transform: [{ translateY: subtitleTranslateAnim }],
              }]}
            >
              {routine.name}
            </Animated.Text>

            <View style={styles.completeSummary}>
              <View style={styles.completeSummaryItem}>
                <Text style={styles.completeSummaryLabel}>Tiempo</Text>
                <Text style={styles.completeTime}>
                  {formatDuration(displayTime)}
                </Text>
              </View>
              <View style={styles.completeSummaryDivider} />
              <View style={styles.completeSummaryItem}>
                <Text style={styles.completeSummaryLabel}>Ejercicios</Text>
                <Text style={styles.completeSummaryValue}>
                  {exercises.length}
                </Text>
              </View>
            </View>

            <Animated.View style={[styles.doneBtnWrap, {
              opacity: btnOpacityAnim,
              transform: [{ translateY: btnTranslateAnim }],
            }]}>
              <TouchableOpacity onPress={returnToHome} activeOpacity={0.85}>
                <LinearGradient
                  colors={GRADIENTS.primary}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.doneBtn}
                >
                  <Text style={styles.doneBtnText}>Volver al inicio</Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </View>
      ) : isResting ? (
        <>
          <RestTimer
            timeLeft={restTime}
            totalTime={restTotal}
            nextExercise={nextEx}
            onSkip={handleSkipRest}
          />
          <TouchableOpacity onPress={pauseWorkout} style={styles.restPauseBtn} activeOpacity={0.8}>
            <Ionicons name="pause" size={20} color={COLORS.text} />
          </TouchableOpacity>
        </>
      ) : (
        <>
          <View style={styles.sessionShell}>
            <View style={styles.sessionPanel}>
              <View style={[styles.topBar, { paddingTop: insets.top + 18 }]}>
                <View style={styles.timerBadge}>
                  <Text style={styles.sessionTimer}>{formatDuration(elapsedSeconds)}</Text>
                </View>

                <View style={styles.routineBlock}>
                  <Text style={styles.routineKicker}>Rutina activa</Text>
                  <Text style={styles.routineName} numberOfLines={1}>
                    {routine.name}
                  </Text>
                </View>

                <View style={styles.pauseSlot}>
                  <TouchableOpacity onPress={pauseWorkout} style={styles.exitBtn} activeOpacity={0.8}>
                    <Ionicons name="pause" size={20} color={COLORS.text} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.progressWrap}>
                <ProgressBar
                  current={exerciseIdx + 1}
                  total={exercises.length}
                  label={`Ejercicio ${exerciseIdx + 1} de ${exercises.length}`}
                />
              </View>

              <View style={styles.exerciseSection} {...swipePanResponder.panHandlers}>
                <Animated.View style={[styles.exerciseSectionInner, { transform: [{ translateX: swipeTranslate }] }]}>
                  <ExerciseDisplay
                    exercise={exercise}
                    currentSet={currentSet}
                    scaleAnim={scaleAnim}
                    nextExercise={exercises[exerciseIdx + 1]}
                  />
                </Animated.View>
              </View>
            </View>
          </View>

          <LinearGradient
            colors={['rgba(7,25,35,0)', COLORS.bg]}
            locations={[0, 0.32]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[styles.controls, { paddingBottom: insets.bottom + 24 }]}
          >
            <TouchableOpacity
              onPress={handleCompleteSet}
              activeOpacity={0.85}
              style={styles.completeBtnOuter}
            >
              <LinearGradient
                colors={GRADIENTS.primary}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.completeBtn}
              >
                <Text style={styles.completeBtnText}>COMPLETAR SERIE</Text>
              </LinearGradient>
            </TouchableOpacity>
          </LinearGradient>
        </>
      )}
    </SafeAreaView>
  );
}

const PARTICLE_CONFIGS = [
  { dx: 0,   dy: -70 },
  { dx: 50,  dy: -50 },
  { dx: 70,  dy: 0   },
  { dx: 50,  dy: 50  },
  { dx: 0,   dy: 70  },
  { dx: -50, dy: 50  },
  { dx: -70, dy: 0   },
  { dx: -50, dy: -50 },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  workoutGlow: {
    ...StyleSheet.absoluteFillObject,
  },

  // ── Session panel ──
  sessionShell: {
    flex: 1,
  },
  sessionPanel: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 24,
  },
  exitBtn: {
    width: 48,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.18)',
  },
  restPauseBtn: {
    position: 'absolute',
    top: 18,
    right: 18,
    width: 48,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.18)',
  },
  routineBlock: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  pauseSlot: {
    width: 78,
    alignItems: 'flex-end',
  },
  routineKicker: {
    color: COLORS.accent,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  routineName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
  },
  timerBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 78,
    height: 46,
    borderRadius: 16,
    backgroundColor: 'rgba(14,165,233,0.055)',
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.18)',
  },
  sessionTimer: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },

  // ── Progress ──
  progressWrap: {
    paddingHorizontal: 16,
    paddingBottom: 36,
  },

  // ── Exercise display ──
  exerciseSection: {
    flex: 1,
  },
  exerciseSectionInner: {
    flex: 1,
  },

  // ── Bottom controls ──
  controls: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  completeBtnOuter: {
    borderRadius: 20,
  },
  completeBtn: {
    paddingVertical: 21,
    borderRadius: 20,
    alignItems: 'center',
  },
  completeBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  // ── Completion ──
  completeWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 28,
  },
  completePanel: {
    width: '100%',
    maxWidth: 520,
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 28,
  },
  badgeContainer: {
    width: 128,
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },
  particle: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 3,
  },
  completeBadgeGlow: {
    position: 'absolute',
    width: 126,
    height: 126,
    borderRadius: 63,
    backgroundColor: 'rgba(14,165,233,0.22)',
  },
  completeBadgeGradientBorder: {
    width: 108,
    height: 108,
    borderRadius: 54,
    padding: 3,
  },
  completeBadgeInner: {
    flex: 1,
    borderRadius: 51,
    backgroundColor: 'rgba(21,50,74,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeBadgeText: {
    fontSize: 48,
    fontWeight: '900',
    lineHeight: 54,
  },
  completeTitle: {
    color: COLORS.text,
    fontSize: 34,
    fontWeight: '900',
    marginBottom: 8,
    textAlign: 'center',
  },
  completeSub: {
    color: COLORS.textSub,
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center',
    fontWeight: '700',
  },
  completeSummary: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 28,
    backgroundColor: 'rgba(14,165,233,0.045)',
    borderWidth: 1,
    borderColor: 'rgba(14,165,233,0.12)',
  },
  completeSummaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  completeSummaryLabel: {
    color: COLORS.textSub,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  completeSummaryDivider: {
    width: 1,
    height: 48,
    backgroundColor: 'rgba(14,165,233,0.14)',
  },
  completeTime: {
    color: COLORS.accent,
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 34,
  },
  completeSummaryValue: {
    color: COLORS.accent,
    fontSize: 30,
    fontWeight: '900',
    lineHeight: 34,
  },
  doneBtnWrap: {
    width: '100%',
  },
  doneBtn: {
    width: '100%',
    paddingVertical: 18,
    borderRadius: 18,
    alignItems: 'center',
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16,
  },

  // ── Countdown ──
  countdownWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  countdownPanel: {
    width: '100%',
    maxWidth: 520,
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 28,
  },
  countdownLabel: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 3,
    marginBottom: 32,
  },
  countdownRingWrap: {
    width: 192,
    height: 192,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 36,
  },
  countdownGlow: {
    position: 'absolute',
    width: 192,
    height: 192,
    borderRadius: 96,
    opacity: 0.22,
  },
  countdownRingGradient: {
    width: 168,
    height: 168,
    borderRadius: 84,
    padding: 4,
  },
  countdownRingInner: {
    flex: 1,
    borderRadius: 80,
    backgroundColor: 'rgba(21,50,74,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownNum: {
    color: COLORS.text,
    fontSize: 58,
    fontWeight: '900',
    lineHeight: 64,
  },
  countdownSub: {
    color: COLORS.textSub,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});
