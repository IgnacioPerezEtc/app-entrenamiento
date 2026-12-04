import React, { useState, useRef, useEffect } from 'react';
import { Animated, View, Text, Image, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS } from '../constants/colors';
import { GIF_MAP } from '../data/exerciseLibrary';

export default function ExerciseDisplay({
  exercise,
  currentSet,
  scaleAnim,
  nextExercise,
}) {
  const { height: screenHeight } = useWindowDimensions();
  const imageHeight = screenHeight < 680 ? 190 : screenHeight < 750 ? 220 : 260;

  const flashAnim = useRef(new Animated.Value(0)).current;
  const flipTranslateY = useRef(new Animated.Value(0)).current;
  const flipOpacity = useRef(new Animated.Value(1)).current;
  const [displaySet, setDisplaySet] = useState(currentSet);
  const prevSetRef = useRef(currentSet);
  const nextStepTitle = 'SIGUIENTE EJERCICIO';
  const nextStepLabel = nextExercise?.name ?? 'Finalizás la rutina';
  const nextStepDetail = nextExercise
    ? `${nextExercise.sets} series · ${nextExercise.reps} reps`
    : 'Último ejercicio del plan';

  useEffect(() => {
    if (prevSetRef.current === currentSet) return;
    prevSetRef.current = currentSet;
    Animated.sequence([
      Animated.timing(flashAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
      Animated.timing(flashAnim, { toValue: 0, duration: 140, useNativeDriver: true }),
    ]).start();
    Animated.parallel([
      Animated.timing(flipTranslateY, { toValue: -10, duration: 110, useNativeDriver: true }),
      Animated.timing(flipOpacity, { toValue: 0, duration: 110, useNativeDriver: true }),
    ]).start(() => {
      flipTranslateY.setValue(10);
      setDisplaySet(currentSet);
      Animated.parallel([
        Animated.timing(flipTranslateY, { toValue: 0, duration: 120, useNativeDriver: true }),
        Animated.timing(flipOpacity, { toValue: 1, duration: 120, useNativeDriver: true }),
      ]).start();
    });
  }, [currentSet, flashAnim, flipOpacity, flipTranslateY]);

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
      <Animated.View style={[styles.flashOverlay, { opacity: flashAnim }]} pointerEvents="none" />
      <View style={[styles.imageCard, { height: imageHeight }]}>
        <View style={styles.imageAccent} pointerEvents="none" />
        {(exercise.gif ?? GIF_MAP[exercise.gifKey])
          ? <Image source={exercise.gif ?? GIF_MAP[exercise.gifKey]} style={styles.image} resizeMode="contain" />
          : <View style={styles.noImageBg} />}
        <LinearGradient colors={['rgba(34,211,238,0.14)', 'transparent', 'rgba(59,130,246,0.10)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.imageSheen} pointerEvents="none" />
        <View style={styles.imageLabel}><Text style={styles.imageLabelText}>EJECUCIÓN</Text></View>
      </View>

      <View style={styles.detailsCard}>
        <View style={styles.titleRow}>
          <View style={styles.titleBlock}>
            <Text style={styles.name} numberOfLines={2}>{exercise.name}</Text>
            <Text style={styles.helper}>Deslizá para cambiar de serie</Text>
          </View>
          <View style={styles.repsBadge}>
            <Text style={styles.repsNumber}>{exercise.reps}</Text>
            <Text style={styles.repsLabel}>REPS</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.setRow}>
          <Animated.View style={{ transform: [{ translateY: flipTranslateY }], opacity: flipOpacity }}>
            <Text style={styles.setLabel}>SERIE {displaySet} <Text style={styles.setTotal}>DE {exercise.sets}</Text></Text>
          </Animated.View>
          {exercise.weight ? <Text style={styles.weightTag}>{exercise.weight} kg</Text> : null}
        </View>
        <View style={styles.dotsRow}>
          {Array.from({ length: exercise.sets }).map((_, i) => {
            const isDone = i < currentSet - 1;
            const isActive = i === currentSet - 1;
            return isDone || isActive ? (
              <LinearGradient key={i} colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.dot, isActive ? styles.dotActive : styles.dotDone]} />
            ) : <View key={i} style={[styles.dot, styles.dotPending]} />;
          })}
        </View>
      </View>

      <View style={styles.nextExerciseCard}>
        <View style={styles.nextExerciseCopy}>
          <Text style={styles.nextExerciseKicker}>{nextStepTitle}</Text>
          <Text style={styles.nextExerciseName} numberOfLines={1}>{nextStepLabel}</Text>
          <Text style={styles.nextExerciseRest}>{nextStepDetail}</Text>
        </View>
        {(nextExercise?.gif ?? GIF_MAP[nextExercise?.gifKey]) ? (
          <Image source={nextExercise.gif ?? GIF_MAP[nextExercise.gifKey]} style={styles.nextExerciseImage} resizeMode="cover" />
        ) : (
          <View style={styles.nextExerciseArrow}>
            <Text style={styles.nextExerciseArrowText}>✓</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, paddingBottom: 8, gap: 20 },
  flashOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: COLORS.accentMuted, zIndex: 10, borderRadius: 24 },
  // La foto es el bloque visual: cubre todo el espacio y usa un radio leve,
  // sin un segundo marco ni bandas laterales alrededor.
  // Se conserva el encuadre original de cada ejercicio: una foto de técnica
  // no debe recortarse para ocupar el alto libre de pantallas grandes.
  imageCard: { alignSelf: 'stretch', marginHorizontal: 4, maxWidth: 600, overflow: 'hidden', borderRadius: 22, backgroundColor: '#0A202C' },
  image: { width: '100%', height: '100%', borderRadius: 18 },
  imageAccent: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(34,211,238,0.08)', top: -95, right: -55 },
  imageSheen: { ...StyleSheet.absoluteFillObject },
  imageLabel: { position: 'absolute', top: 10, left: 10, borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4, backgroundColor: 'rgba(7,25,35,0.68)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  imageLabelText: { color: COLORS.textSub, fontSize: 8, fontWeight: '900', letterSpacing: 0.9 },
  noImageBg: { flex: 1, backgroundColor: '#0A202C' },
  // La tarjeta debe medir sólo lo que ocupa su contenido. Con flex: 1 se
  // estiraba hasta el botón inferior en pantallas altas y dejaba un bloque vacío.
  detailsCard: { minHeight: 168, borderRadius: 22, padding: 20, backgroundColor: 'rgba(14,38,52,0.92)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.15)' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14 },
  titleBlock: { flex: 1 },
  name: { color: COLORS.text, fontSize: 23, fontWeight: '900', lineHeight: 27 },
  helper: { color: COLORS.textMuted, marginTop: 5, fontSize: 12, fontWeight: '600' },
  repsBadge: { minWidth: 72, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 10, borderRadius: 15, backgroundColor: 'rgba(34,211,238,0.11)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.25)' },
  repsNumber: { color: COLORS.accent, fontSize: 28, fontWeight: '900', lineHeight: 31 },
  repsLabel: { color: COLORS.textSub, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  divider: { height: 1, backgroundColor: 'rgba(165,195,208,0.13)', marginVertical: 9 },
  setRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 },
  setLabel: { color: COLORS.text, fontSize: 13, fontWeight: '900', letterSpacing: 0.6 },
  setTotal: { color: COLORS.textMuted },
  weightTag: { color: COLORS.accentAlt, fontSize: 13, fontWeight: '800' },
  dotsRow: { flexDirection: 'row', width: '100%' },
  dot: { flex: 1, maxWidth: 58, minWidth: 12, height: 6, borderRadius: 3, marginRight: 7 },
  dotDone: { opacity: 0.48 }, dotActive: {}, dotPending: { backgroundColor: 'rgba(255,255,255,0.13)' },
  nextExerciseCard: { minHeight: 112, flexDirection: 'row', alignItems: 'center', borderRadius: 20, paddingLeft: 20, paddingRight: 12, paddingVertical: 14, backgroundColor: 'rgba(14,38,52,0.58)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.1)' },
  nextExerciseCopy: { flex: 1, minWidth: 0 },
  nextExerciseKicker: { color: COLORS.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.1, marginBottom: 4 },
  nextExerciseName: { color: COLORS.text, fontSize: 19, fontWeight: '900' },
  nextExerciseRest: { color: COLORS.textMuted, fontSize: 12, fontWeight: '800', marginTop: 5 },
  nextExerciseImage: { width: 76, height: 76, borderRadius: 14, marginLeft: 14 },
  nextExerciseArrow: { width: 42, height: 42, borderRadius: 21, marginLeft: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(34,211,238,0.1)' },
  nextExerciseArrowText: { color: COLORS.accent, fontSize: 24, fontWeight: '600', lineHeight: 27 },
});
