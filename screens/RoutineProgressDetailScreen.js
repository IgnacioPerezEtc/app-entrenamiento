import React, { useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';

const weightValue = (value) => Number.parseFloat(String(value || '').replace(',', '.'));

function buildExerciseProgress(sessions) {
  const exercises = new Map();
  sessions.forEach((session) => (session.exercises || []).forEach((exercise) => {
    const key = exercise.id || exercise.name;
    if (!exercises.has(key)) exercises.set(key, { id: key, name: exercise.name, records: [] });
    exercises.get(key).records.push({ ...exercise, date: session.date });
  }));
  return [...exercises.values()].map((exercise) => ({ ...exercise, first: exercise.records[0], last: exercise.records.at(-1) }));
}

export default function RoutineProgressDetailScreen({ route, navigation }) {
  const { routine } = route.params; const insets = useSafeAreaInsets();
  const exercises = useMemo(() => buildExerciseProgress(routine.sessions), [routine.sessions]);
  return <SafeAreaView style={styles.page} edges={['top', 'left', 'right']}><View style={styles.header}><TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}><Ionicons name="chevron-back" size={24} color={COLORS.accent} /></TouchableOpacity><View style={styles.headerCopy}><Text style={styles.headerKicker}>PROGRESO DE RUTINA</Text><Text numberOfLines={1} style={styles.headerTitle}>{routine.name}</Text></View></View><FlatList data={exercises} keyExtractor={(item) => item.id} contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 36 }]} ListHeaderComponent={<><Text style={styles.title}>{routine.name}</Text><Text style={styles.description}>Comparación entre la primera y última sesión registrada. Los pesos son los planificados en cada rutina.</Text><Text style={styles.section}>Ejercicios</Text>{!exercises.length && <View style={styles.empty}><Text style={styles.emptyText}>Todavía no hay detalle de ejercicios para esta rutina. Los próximos entrenamientos lo irán registrando.</Text></View>}</>} renderItem={({ item }) => <ExerciseRow item={item} />} /></SafeAreaView>;
}

function ExerciseRow({ item }) {
  const firstWeight = weightValue(item.first.weight); const lastWeight = weightValue(item.last.weight);
  const hasWeight = Number.isFinite(firstWeight) && Number.isFinite(lastWeight);
  const change = hasWeight ? lastWeight - firstWeight : null;
  const changeLabel = change === null ? 'Sin peso registrado' : change === 0 ? 'Sin cambios' : change > 0 ? `+${change} kg` : `${change} kg`;
  return <View style={styles.card}><View style={styles.cardTop}><Text style={styles.exerciseName}>{item.name}</Text><Text style={[styles.change, change <= 0 && styles.neutral]}>{changeLabel}</Text></View><View style={styles.columns}><View style={styles.column}><Text style={styles.columnLabel}>PRIMERA</Text><Text style={styles.columnValue}>{item.first.sets}×{item.first.reps}{item.first.weight ? ` · ${item.first.weight} kg` : ''}</Text></View><View style={styles.arrow}><Ionicons name="arrow-forward" size={17} color={COLORS.textMuted} /></View><View style={styles.column}><Text style={styles.columnLabel}>ÚLTIMA</Text><Text style={styles.columnValue}>{item.last.sets}×{item.last.reps}{item.last.weight ? ` · ${item.last.weight} kg` : ''}</Text></View></View></View>;
}
const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: COLORS.bg }, header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 18 }, backBtn: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 12, backgroundColor: COLORS.cardAlt, borderWidth: 1, borderColor: COLORS.border }, headerCopy: { flex: 1 }, headerKicker: { color: COLORS.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginBottom: 3 }, headerTitle: { color: COLORS.text, fontWeight: '900', fontSize: 19, lineHeight: 25 }, list: { padding: 16 }, title: { color: COLORS.text, fontSize: 27, fontWeight: '900', marginTop: 8 }, description: { color: COLORS.textSub, lineHeight: 20, fontSize: 13, marginTop: 9 }, section: { color: COLORS.text, fontSize: 19, fontWeight: '900', marginTop: 27, marginBottom: 8 }, empty: { backgroundColor: COLORS.card, padding: 18, borderRadius: 16 }, emptyText: { color: COLORS.textSub, lineHeight: 20 }, card: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 16, padding: 15, marginTop: 9 }, cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 }, exerciseName: { color: COLORS.text, fontSize: 16, fontWeight: '900', flex: 1 }, change: { color: COLORS.accent, fontSize: 13, fontWeight: '900' }, neutral: { color: COLORS.textSub }, columns: { flexDirection: 'row', alignItems: 'center', marginTop: 15 }, column: { flex: 1 }, arrow: { paddingHorizontal: 5 }, columnLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: .8 }, columnValue: { color: COLORS.text, fontSize: 13, fontWeight: '800', marginTop: 4 } });
