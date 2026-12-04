import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, GRADIENTS } from '../constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { DEFAULT_ROUTINES } from '../data/defaultRoutines';
import { loadCustomRoutines } from '../storage/storage';

export default function WorkoutDetailScreen({ route, navigation }) {
  const { entry } = route.params; const insets = useSafeAreaInsets(); const [starting, setStarting] = useState(false);
  const repeat = useCallback(async () => {
    setStarting(true);
    const custom = await loadCustomRoutines();
    const existing = [...DEFAULT_ROUTINES, ...custom].find((routine) => routine.id === entry.routineId);
    const sameSnapshot = existing && entry.exercises && JSON.stringify(existing.exercises) === JSON.stringify(entry.exercises);
    const routine = sameSnapshot || (existing && !entry.exercises)
      ? existing
      : entry.exercises
        ? { id: `temp_repeat_${entry.date}`, name: entry.routineName, exercises: entry.exercises }
        : null;
    setStarting(false);
    if (routine) navigation.navigate('Workout', { routine });
  }, [entry, navigation]);
  const exercises = entry.exercises || [];
  return <SafeAreaView style={styles.page} edges={['top', 'left', 'right']}><View style={styles.header}><TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}><Ionicons name="chevron-back" size={24} color={COLORS.accent} /></TouchableOpacity><View style={styles.headerCopy}><Text style={styles.headerKicker}>DETALLE DE SESIÓN</Text><Text numberOfLines={1} style={styles.headerTitle}>{entry.routineName}</Text></View></View><FlatList data={exercises} keyExtractor={(item, i) => `${item.id}-${i}`} contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 40 }]} ListHeaderComponent={<><Text style={styles.title}>{entry.routineName}</Text><Text style={styles.meta}>{new Date(entry.date).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })} · {entry.totalSets} series · {Math.floor((entry.durationSeconds || 0) / 60)} min</Text><Text style={styles.section}>Ejercicios</Text>{!exercises.length && <View style={styles.noDetail}><Text style={styles.noDetailText}>Sin detalle disponible para este entrenamiento.</Text></View>}</>} renderItem={({ item, index }) => <View style={styles.exercise}><Text style={styles.index}>{String(index + 1).padStart(2, '0')}</Text><View style={styles.exerciseBody}><Text style={styles.exerciseName}>{item.name}</Text><Text style={styles.exerciseMeta}>{item.sets} series × {item.reps} reps{item.weight ? ` · ${item.weight} kg` : ''}</Text></View></View>} ListFooterComponent={exercises.length ? <TouchableOpacity disabled={starting} onPress={repeat} activeOpacity={.85} style={styles.repeat}><LinearGradient colors={GRADIENTS.primary} style={StyleSheet.absoluteFill} /><Text style={styles.repeatText}>{starting ? 'Preparando...' : 'Repetir entrenamiento'}</Text></TouchableOpacity> : null} /></SafeAreaView>;
}
const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: COLORS.bg }, header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 18 }, backBtn: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 12, backgroundColor: COLORS.cardAlt, borderWidth: 1, borderColor: COLORS.border }, headerCopy: { flex: 1 }, headerKicker: { color: COLORS.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginBottom: 3 }, headerTitle: { color: COLORS.text, fontWeight: '900', fontSize: 19, lineHeight: 25 }, list: { padding: 16 }, title: { color: COLORS.text, fontSize: 28, fontWeight: '900', marginTop: 8 }, meta: { color: COLORS.textSub, lineHeight: 20, fontSize: 13, marginTop: 7 }, section: { color: COLORS.text, fontSize: 19, fontWeight: '900', marginTop: 28, marginBottom: 8 }, exercise: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, padding: 15, borderRadius: 15, marginTop: 9, borderWidth: 1, borderColor: COLORS.border }, index: { color: COLORS.accent, fontSize: 13, fontWeight: '900', marginRight: 13 }, exerciseBody: { flex: 1 }, exerciseName: { color: COLORS.text, fontSize: 16, fontWeight: '800' }, exerciseMeta: { color: COLORS.textSub, fontSize: 13, marginTop: 4 }, noDetail: { backgroundColor: COLORS.card, padding: 18, borderRadius: 16 }, noDetailText: { color: COLORS.textSub, lineHeight: 20 }, repeat: { marginTop: 25, paddingVertical: 16, alignItems: 'center', borderRadius: 16, overflow: 'hidden' }, repeatText: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 } });
