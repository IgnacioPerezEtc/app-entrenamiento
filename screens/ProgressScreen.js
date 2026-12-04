import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS } from '../constants/colors';
import { loadWorkoutHistory } from '../storage/workoutHistory';
import useWorkoutStats from '../hooks/useWorkoutStats';
import ActivityCalendar from '../components/ActivityCalendar';
import ExercisePicker from '../components/ExercisePicker';
import RoutineEvolution from '../components/RoutineEvolution';

const duration = (seconds = 0) => `${Math.floor(seconds / 60)} min`;

function MetricCard({ icon, value, label, tone }) {
  const toneStyles = {
    cyan: [styles.metricIconCyan, styles.metricValueCyan],
    blue: [styles.metricIconBlue, styles.metricValueBlue],
    indigo: [styles.metricIconIndigo, styles.metricValueIndigo],
  };
  const [iconStyle, valueStyle] = toneStyles[tone];

  return (
    <View style={styles.metricCard}>
      <View style={[styles.metricIcon, iconStyle]}>
        <Ionicons name={icon} size={17} color={valueStyle.color} />
      </View>
      <Text style={[styles.metricValue, valueStyle]} numberOfLines={1}>{value}</Text>
      <Text style={styles.metricLabel} numberOfLines={2}>{label}</Text>
    </View>
  );
}

function EmptyProgress({ onStart }) {
  return (
    <SafeAreaView style={styles.emptyPage} edges={['top', 'left', 'right']}>
      <View pointerEvents="none" style={styles.ambientGlowOne} />
      <View pointerEvents="none" style={styles.ambientGlowTwo} />
      <View style={styles.emptyIconRing}>
        <LinearGradient colors={GRADIENTS.secondary} style={StyleSheet.absoluteFill} />
        <Ionicons name="trending-up-outline" size={36} color="#FFFFFF" />
      </View>
      <Text style={styles.emptyKicker}>TU PRÓXIMO HITO</Text>
      <Text style={styles.emptyTitle}>Tu progreso empieza acá</Text>
      <Text style={styles.emptyText}>Completá tu primer entrenamiento y vamos a transformar cada sesión en datos claros.</Text>
      <TouchableOpacity style={styles.emptyButton} onPress={onStart} activeOpacity={0.85}>
        <Ionicons name="barbell-outline" size={18} color="#FFFFFF" />
        <Text style={styles.emptyButtonText}>Ver mis rutinas</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

export default function ProgressScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  useFocusEffect(useCallback(() => {
    loadWorkoutHistory().then(setHistory);
  }, []));

  const stats = useWorkoutStats(history);
  const selected = stats.routineOptions.find((item) => item.id === selectedId) || stats.routineOptions[0];

  if (!history.length) return <EmptyProgress onStart={() => navigation.navigate('Inicio')} />;

  return (
    <SafeAreaView style={styles.page} edges={['left', 'right']}>
      <View pointerEvents="none" style={styles.ambientGlowOne} />
      <View pointerEvents="none" style={styles.ambientGlowTwo} />
      <FlatList
        data={history}
        keyExtractor={(item, index) => `${item.date}-${index}`}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 92 }]}
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <View style={styles.headerCopy}>
                <Text style={styles.kicker}>PROGRESO PERSONAL</Text>
                <Text style={styles.title}>Tu evolución</Text>
                <Text style={styles.subtitle}>Cada sesión cuenta. Mirá cómo venís avanzando.</Text>
              </View>
              <View style={styles.sessionsBadge}>
                <Ionicons name="flame-outline" size={18} color={COLORS.accent} />
                <Text style={styles.sessionsBadgeValue}>{history.length}</Text>
                <Text style={styles.sessionsBadgeLabel}>sesiones</Text>
              </View>
            </View>

            <View style={styles.metrics}>
              <MetricCard icon="flash-outline" value={stats.streak} label="Racha actual" tone="cyan" />
              <MetricCard icon="barbell-outline" value={stats.totalWorkouts} label="Entrenamientos" tone="blue" />
              <MetricCard icon="time-outline" value={duration(stats.totalDuration)} label="Tiempo total" tone="indigo" />
            </View>

            <ActivityCalendar completedDays={stats.completedDays} />
            <ExercisePicker label="ELEGÍ UNA RUTINA PARA ANALIZAR" options={stats.routineOptions} selectedId={selected?.id} onSelect={setSelectedId} />
            <RoutineEvolution routine={selected} onViewDetail={() => selected && navigation.navigate('RoutineProgressDetail', { routine: selected })} />

            <View style={styles.historyHeader}>
              <View>
                <Text style={styles.historyKicker}>ÚLTIMOS REGISTROS</Text>
                <Text style={styles.historyTitle}>Historial de sesiones</Text>
              </View>
              <View style={styles.historyCount}><Text style={styles.historyCountText}>{history.length}</Text></View>
            </View>
          </>
        }
        renderItem={({ item, index }) => (
          <TouchableOpacity onPress={() => navigation.navigate('WorkoutDetail', { entry: item })} style={styles.row} activeOpacity={0.8}>
            <View style={[styles.rowIcon, index % 2 ? styles.rowIconIndigo : styles.rowIconBlue]}>
              <Ionicons name="checkmark" size={17} color="#FFFFFF" />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowName}>{item.routineName}</Text>
              <Text style={styles.rowMeta}>{new Date(item.date).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })} · {item.totalSets} series</Text>
            </View>
            <View style={styles.rowTimeWrap}>
              <Text style={styles.rowTime}>{duration(item.durationSeconds)}</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.textMuted} />
            </View>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.bg },
  list: { paddingHorizontal: 16 },
  ambientGlowOne: { position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: 'rgba(34,211,238,0.045)', top: -160, right: -110 },
  ambientGlowTwo: { position: 'absolute', width: 230, height: 230, borderRadius: 115, backgroundColor: 'rgba(129,140,248,0.04)', top: 360, left: -150 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22 },
  headerCopy: { flex: 1, paddingRight: 12 },
  kicker: { color: COLORS.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  title: { color: COLORS.text, fontSize: 31, fontWeight: '900', marginTop: 5 },
  subtitle: { color: COLORS.textSub, fontSize: 13, lineHeight: 19, marginTop: 7, maxWidth: 235 },
  sessionsBadge: { minWidth: 68, alignItems: 'center', borderRadius: 17, backgroundColor: 'rgba(34,211,238,0.08)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.18)', paddingVertical: 10, paddingHorizontal: 8 },
  sessionsBadgeValue: { color: COLORS.text, fontSize: 17, fontWeight: '900', marginTop: 3 },
  sessionsBadgeLabel: { color: COLORS.textMuted, fontSize: 9, fontWeight: '800', marginTop: 1 },
  metrics: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  metricCard: { flex: 1, minHeight: 118, padding: 12, borderRadius: 17, backgroundColor: COLORS.cardAlt, borderWidth: 1, borderColor: COLORS.border },
  metricIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  metricIconCyan: { backgroundColor: 'rgba(34,211,238,0.12)' },
  metricIconBlue: { backgroundColor: 'rgba(96,165,250,0.13)' },
  metricIconIndigo: { backgroundColor: 'rgba(129,140,248,0.14)' },
  metricValue: { fontSize: 18, fontWeight: '900' },
  metricValueCyan: { color: COLORS.accent },
  metricValueBlue: { color: COLORS.accentAlt },
  metricValueIndigo: { color: COLORS.accentDeep },
  metricLabel: { color: COLORS.textSub, fontSize: 10, fontWeight: '700', lineHeight: 13, marginTop: 4 },
  historyHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 28, marginBottom: 10 },
  historyKicker: { color: COLORS.textMuted, fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  historyTitle: { color: COLORS.text, fontSize: 21, fontWeight: '900', marginTop: 4 },
  historyCount: { minWidth: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.accentMuted },
  historyCountText: { color: COLORS.accent, fontSize: 12, fontWeight: '900' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 13, marginBottom: 8, borderRadius: 16, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  rowIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  rowIconBlue: { backgroundColor: COLORS.accentAlt },
  rowIconIndigo: { backgroundColor: COLORS.accentDeep },
  rowBody: { flex: 1 },
  rowName: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  rowMeta: { color: COLORS.textMuted, fontSize: 11, fontWeight: '600', marginTop: 4 },
  rowTimeWrap: { flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 8 },
  rowTime: { color: COLORS.textSub, fontSize: 12, fontWeight: '800' },
  emptyPage: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bg, padding: 32, overflow: 'hidden' },
  emptyIconRing: { width: 86, height: 86, borderRadius: 29, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', elevation: 6, shadowColor: COLORS.accent, shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  emptyKicker: { color: COLORS.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.5, marginTop: 28 },
  emptyTitle: { color: COLORS.text, fontWeight: '900', fontSize: 27, textAlign: 'center', marginTop: 8 },
  emptyText: { color: COLORS.textSub, fontSize: 14, textAlign: 'center', lineHeight: 21, marginTop: 10, maxWidth: 290 },
  emptyButton: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.accentAlt, borderRadius: 15, paddingVertical: 14, paddingHorizontal: 20, marginTop: 26 },
  emptyButtonText: { color: '#FFFFFF', fontWeight: '900', fontSize: 14 },
});
