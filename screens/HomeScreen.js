import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import WorkoutCard from '../components/WorkoutCard';
import ConfirmDialog from '../components/ConfirmDialog';
import { DEFAULT_ROUTINES } from '../data/defaultRoutines';
import { loadCustomRoutines, saveCustomRoutines, loadFavorites, saveFavorites } from '../storage/storage';
import { clearWorkoutSession, loadWorkoutSession } from '../storage/workoutSession';
import { loadWorkoutHistory } from '../storage/workoutHistory';
import { formatDuration } from '../hooks/useSessionTimer';
import { dismissWorkoutNotification } from '../hooks/useWorkoutNotification';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS } from '../constants/colors';

function formatHistoryDate(ts) {
  const d = new Date(ts);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((todayStart.getTime() - dayStart) / 86400000);
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

function HistoryStrip({ history }) {
  if (!history.length) return null;

  return (
    <View style={historyStyles.section}>
      <Text style={historyStyles.label}>Historial reciente</Text>
      {history.slice(0, 3).map((entry, i) => (
        <View key={i} style={historyStyles.row}>
          <View style={historyStyles.dot} />
          <View style={historyStyles.rowMain}>
            <Text style={historyStyles.rowName} numberOfLines={1}>{entry.routineName}</Text>
            <Text style={historyStyles.rowMeta}>
              {formatDuration(entry.durationSeconds)} · {entry.totalExercises} ejercicios
            </Text>
          </View>
          <Text style={historyStyles.rowDate}>{formatHistoryDate(entry.date)}</Text>
        </View>
      ))}
    </View>
  );
}

function HeroBanner({ routineCount, exerciseCount, setCount }) {
  return (
    <LinearGradient
      colors={GRADIENTS.subtle}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={hero.gradientBorder}
    >
      <View style={hero.card}>
        <LinearGradient
          colors={GRADIENTS.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={hero.accentBar}
        />
        <View style={hero.glowLarge} />
        <View style={hero.glowSmall} />

        <View style={hero.body}>
          <LinearGradient
            colors={GRADIENTS.subtle}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={hero.badge}
          >
            <Text style={hero.badgeText}>PLAN ACTIVO</Text>
          </LinearGradient>

          <View style={hero.textBlock}>
            <Text style={hero.appTitle}>Entrena con una rutina clara y simple</Text>
            <Text style={hero.tagline}>
              Elegi tu dia, entra rapido a cada bloque y entrena de manera clara y organizada.
            </Text>
          </View>
        </View>

        <View style={hero.statsRow}>
          <View style={hero.stat}>
            <Text style={hero.statNum}>{routineCount}</Text>
            <Text style={hero.statLbl}>Rutinas</Text>
          </View>
          <View style={hero.statSep} />
          <View style={hero.stat}>
            <Text style={hero.statNum}>{exerciseCount}</Text>
            <Text style={hero.statLbl}>Ejercicios</Text>
          </View>
          <View style={hero.statSep} />
          <View style={hero.stat}>
            <Text style={hero.statNum}>{setCount}</Text>
            <Text style={hero.statLbl}>Series</Text>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

function ActiveWorkoutBanner({ sessionInfo, onContinue, onDiscard, compact = false }) {
  if (!sessionInfo) return null;

  const { session, routine } = sessionInfo;
  const exercise = routine.exercises[session.exerciseIdx];

  return (
    <View style={[styles.activeWorkoutCard, compact && styles.activeWorkoutCardCompact]}>
      <View style={styles.activeWorkoutPulse}>
        <View style={styles.activeWorkoutPulseDot} />
      </View>

      <Text style={[styles.activeWorkoutTitle, compact && styles.activeWorkoutTitleCompact]}>
        Tenes un entrenamiento en curso
      </Text>
      <Text style={[styles.activeWorkoutMeta, compact && styles.activeWorkoutMetaCompact]} numberOfLines={1}>
        {routine.name}
      </Text>
      {exercise ? (
        <Text
          style={[styles.activeWorkoutDetail, compact && styles.activeWorkoutDetailCompact]}
          numberOfLines={1}
        >
          {exercise.name} · Serie {session.currentSet}/{exercise.sets}
        </Text>
      ) : null}

      <View style={styles.activeWorkoutActions}>
        <TouchableOpacity
          style={[
            styles.activeWorkoutPrimary,
            compact && styles.activeWorkoutPrimaryCompact,
          ]}
          onPress={onContinue}
          activeOpacity={0.85}
        >
          <Text
            style={styles.activeWorkoutPrimaryText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            Continuar entrenamiento
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.activeWorkoutSecondary,
            compact && styles.activeWorkoutSecondaryCompact,
          ]}
          onPress={onDiscard}
          activeOpacity={0.85}
        >
          <Text
            style={[
              styles.activeWorkoutSecondaryText,
              compact && styles.activeWorkoutSecondaryTextCompact,
            ]}
            numberOfLines={1}
          >
            Descartar
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function DashboardHighlights({ routineCount, historyCount, onOpenProgress, onCreateRoutine }) {
  return (
    <View style={highlights.grid}>
      <TouchableOpacity style={highlights.card} onPress={onCreateRoutine} activeOpacity={0.82}>
        <LinearGradient colors={GRADIENTS.subtle} style={StyleSheet.absoluteFill} />
        <View style={[highlights.icon, highlights.iconCyan]}>
          <Ionicons name="barbell-outline" size={20} color={COLORS.accent} />
        </View>
        <Text style={highlights.eyebrow}>ENTRENAMIENTO</Text>
        <Text style={highlights.value}>{routineCount}</Text>
        <Text style={highlights.caption}>rutinas listas</Text>
        <View style={highlights.actionRow}>
          <Text style={highlights.action}>Crear nueva</Text>
          <Ionicons name="add-circle-outline" size={16} color={COLORS.accent} />
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={highlights.card} onPress={onOpenProgress} activeOpacity={0.82}>
        <LinearGradient colors={['rgba(96,165,250,0.18)', 'rgba(129,140,248,0.08)']} style={StyleSheet.absoluteFill} />
        <View style={[highlights.icon, highlights.iconIndigo]}>
          <Ionicons name="trending-up-outline" size={20} color={COLORS.accentDeep} />
        </View>
        <Text style={highlights.eyebrow}>PROGRESO</Text>
        <Text style={[highlights.value, highlights.valueIndigo]}>{historyCount}</Text>
        <Text style={highlights.caption}>sesiones guardadas</Text>
        <View style={highlights.actionRow}>
          <Text style={[highlights.action, highlights.actionIndigo]}>Ver evolución</Text>
          <Ionicons name="arrow-forward" size={16} color={COLORS.accentDeep} />
        </View>
      </TouchableOpacity>
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const useCompactActiveWorkout = width < 380;
  const [routines, setRoutines] = useState(DEFAULT_ROUTINES);
  const [routinePendingDelete, setRoutinePendingDelete] = useState(null);
  const [activeSessionInfo, setActiveSessionInfo] = useState(null);
  const [filterMode, setFilterMode] = useState('all');
  const [favorites, setFavorites] = useState([]);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    AsyncStorage.getItem('filter_mode').then((val) => {
      if (val) setFilterMode(val);
    }).catch(() => {});
  }, []);

  const toggleFilter = (mode) => {
    setFilterMode(mode);
    AsyncStorage.setItem('filter_mode', mode).catch(() => {});
  };

  const toggleFavorite = async (routineId) => {
    const next = favorites.includes(routineId)
      ? favorites.filter((id) => id !== routineId)
      : [...favorites, routineId];
    setFavorites(next);
    await saveFavorites(next);
  };

  const displayedRoutines = filterMode === 'custom'
    ? routines.filter((r) => r.id.startsWith('custom_'))
    : filterMode === 'favorites'
    ? routines.filter((r) => favorites.includes(r.id))
    : routines;

  const loadRoutines = useCallback(async () => {
    const custom = await loadCustomRoutines();
    const customIds = new Set(custom.map((r) => r.id));
    const allRoutines = [...DEFAULT_ROUTINES.filter((r) => !customIds.has(r.id)), ...custom];
    const session = await loadWorkoutSession();
    const activeRoutine = session
      ? allRoutines.find((routine) => routine.id === session.routineId)
      : null;

    setRoutines(allRoutines);
    setActiveSessionInfo(
      session && activeRoutine ? { session, routine: activeRoutine } : null
    );
    setHistory(await loadWorkoutHistory());
    setFavorites(await loadFavorites());
    dismissWorkoutNotification();
  }, []);

  const totalExercises = routines.reduce(
    (sum, routine) => sum + routine.exercises.length,
    0
  );
  const totalSets = routines.reduce(
    (sum, routine) =>
      sum + routine.exercises.reduce((exerciseSum, ex) => exerciseSum + ex.sets, 0),
    0
  );

  useFocusEffect(
    useCallback(() => {
      loadRoutines();
    }, [loadRoutines])
  );

  const handleDeleteRoutine = async () => {
    if (!routinePendingDelete) return;

    const custom = await loadCustomRoutines();
    const updated = custom.filter((routine) => routine.id !== routinePendingDelete.id);
    await saveCustomRoutines(updated);
    setRoutinePendingDelete(null);
    const updatedIds = new Set(updated.map((r) => r.id));
    setRoutines([...DEFAULT_ROUTINES.filter((r) => !updatedIds.has(r.id)), ...updated]);
  };

  const continueActiveWorkout = () => {
    if (!activeSessionInfo) return;

    navigation.navigate('Workout', {
      routine: activeSessionInfo.routine,
      showCountdown: false,
      resumeStoredSession: true,
    });
  };

  const discardActiveWorkout = () => {
    setActiveSessionInfo(null);
    Promise.all([
      clearWorkoutSession(),
      dismissWorkoutNotification(),
    ]).catch(() => {
      loadRoutines();
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <View pointerEvents="none" style={styles.ambientGlowOne} />
      <View pointerEvents="none" style={styles.ambientGlowTwo} />
      <ConfirmDialog
        visible={Boolean(routinePendingDelete)}
        title="Eliminar rutina"
        message={
          routinePendingDelete
            ? `Vas a eliminar "${routinePendingDelete.name}" de forma permanente.`
            : ''
        }
        tone="danger"
        confirmText="Eliminar"
        cancelText="Cancelar"
        onCancel={() => setRoutinePendingDelete(null)}
        onConfirm={handleDeleteRoutine}
      />

      <FlatList
        data={displayedRoutines}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          {
            paddingTop: insets.top + 22,
            paddingBottom: insets.bottom + 132,
          },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.appHeader}>
              <View style={styles.appLogoFrame}>
                <Image
                  source={require('../assets/app-logo.png')}
                  style={styles.appLogo}
                  resizeMode="contain"
                />
              </View>
              <View>
                <Text style={styles.appHeaderTitle}>RutinApp</Text>
              </View>
            </View>
            <ActiveWorkoutBanner
              sessionInfo={activeSessionInfo}
              onContinue={continueActiveWorkout}
              onDiscard={discardActiveWorkout}
              compact={useCompactActiveWorkout}
            />

            <HeroBanner
              routineCount={routines.length}
              exerciseCount={totalExercises}
              setCount={totalSets}
            />

            <DashboardHighlights
              routineCount={routines.length}
              historyCount={history.length}
              onCreateRoutine={() => navigation.navigate('CreateRoutine')}
              onOpenProgress={() => navigation.navigate('Progreso')}
            />

            <HistoryStrip history={history} />

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionLabel}>Menu principal</Text>
                <Text style={styles.sectionTitle}>Tus rutinas</Text>
              </View>
              <View style={styles.filterPills}>
                {['all', 'favorites', 'custom'].map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    style={[styles.filterPill, filterMode === mode && styles.filterPillActive]}
                    onPress={() => toggleFilter(mode)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.filterPillText, filterMode === mode && styles.filterPillTextActive]}>
                      {mode === 'all' ? 'Todas' : mode === 'favorites' ? 'Favoritas' : 'Mis rutinas'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <Ionicons
                name={filterMode === 'favorites' ? 'star-outline' : 'barbell-outline'}
                size={28}
                color={COLORS.accent}
              />
            </View>
            <Text style={styles.emptyTitle}>
              {filterMode === 'favorites' ? 'Sin favoritas' : 'Sin rutinas propias'}
            </Text>
            <Text style={styles.emptyText}>
              {filterMode === 'favorites'
                ? 'Tocá la estrella en cualquier rutina para marcarla como favorita.'
                : 'Tocá "Nueva rutina" para crear tu primera rutina personalizada.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <WorkoutCard
            routine={item}
            isCustom={item.id.startsWith('custom_')}
            isFavorite={favorites.includes(item.id)}
            onPress={() => navigation.navigate('Routine', { routine: item })}
            onEdit={() => navigation.navigate('CreateRoutine', { routineToEdit: item })}
            onDelete={() => setRoutinePendingDelete(item)}
            onToggleFavorite={() => toggleFavorite(item.id)}
          />
        )}
      />

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  ambientGlowOne: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(34,211,238,0.045)',
    top: -150,
    right: -110,
  },
  ambientGlowTwo: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(129,140,248,0.035)',
    top: 320,
    left: -115,
  },
  list: {
    padding: 16,
  },
  header: {
    marginBottom: 12,
  },
  appHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 26,
    paddingHorizontal: 2,
  },
  appLogoFrame: {
    width: 62,
    height: 58,
    borderRadius: 16,
    marginRight: 14,
    overflow: 'hidden',
    backgroundColor: '#071923',
  },
  appLogo: {
    width: '100%',
    height: '100%',
  },
  appHeaderTitle: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '900',
    lineHeight: 27,
  },
  appHeaderSub: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  sectionHeader: {
    marginTop: 22,
    marginBottom: 6,
    flexDirection: 'column',
    gap: 12,
  },
  activeWorkoutCard: {
    marginBottom: 16,
    backgroundColor: 'rgba(14,165,233,0.08)',
    borderWidth: 1,
    borderColor: COLORS.accentDim,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  activeWorkoutCardCompact: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  activeWorkoutPulse: {
    alignSelf: 'center',
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.accentDim,
    marginBottom: 9,
  },
  activeWorkoutPulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
  },
  activeWorkoutTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 6,
  },
  activeWorkoutTitleCompact: {
    fontSize: 15,
  },
  activeWorkoutMeta: {
    color: COLORS.textSub,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  activeWorkoutMetaCompact: {
    fontSize: 12,
  },
  activeWorkoutDetail: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 5,
  },
  activeWorkoutDetailCompact: {
    fontSize: 11,
  },
  activeWorkoutActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  activeWorkoutPrimary: {
    flex: 1,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
    marginRight: 10,
  },
  activeWorkoutPrimaryCompact: {
    marginRight: 8,
  },
  activeWorkoutPrimaryText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
  },
  activeWorkoutSecondary: {
    width: 118,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeWorkoutSecondaryCompact: {
    width: 102,
  },
  activeWorkoutSecondaryText: {
    color: COLORS.accentAlt,
    fontSize: 12,
    fontWeight: '900',
  },
  activeWorkoutSecondaryTextCompact: {
    fontSize: 11,
  },
  sectionLabel: {
    color: COLORS.textSub,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
  },
  filterPills: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  filterPillActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  filterPillText: {
    color: COLORS.textSub,
    fontSize: 12,
    fontWeight: '700',
  },
  filterPillTextActive: {
    color: COLORS.bg,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 32,
    paddingHorizontal: 24,
  },
  emptyIconWrap: {
    width: 62,
    height: 62,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentDim,
    marginBottom: 16,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
});

const highlights = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  card: {
    flex: 1,
    minHeight: 172,
    borderRadius: 20,
    padding: 15,
    overflow: 'hidden',
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  iconCyan: {
    backgroundColor: 'rgba(34,211,238,0.12)',
  },
  iconIndigo: {
    backgroundColor: 'rgba(129,140,248,0.14)',
  },
  eyebrow: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  value: {
    color: COLORS.accent,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '900',
    marginTop: 3,
  },
  valueIndigo: {
    color: COLORS.accentDeep,
  },
  caption: {
    color: COLORS.textSub,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 1,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 'auto',
  },
  action: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '800',
  },
  actionIndigo: {
    color: COLORS.accentDeep,
  },
});

const historyStyles = StyleSheet.create({
  section: {
    marginTop: 20,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  label: {
    color: COLORS.textSub,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.accent,
    marginTop: 5,
    marginRight: 12,
    flexShrink: 0,
  },
  rowMain: {
    flex: 1,
  },
  rowName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  rowMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  rowDate: {
    color: COLORS.textSub,
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 8,
    marginTop: 3,
    flexShrink: 0,
  },
});

const hero = StyleSheet.create({
  gradientBorder: {
    borderRadius: 29,
    padding: 1,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 28,
    overflow: 'hidden',
    position: 'relative',
  },
  accentBar: {
    height: 4,
  },
  glowLarge: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: COLORS.accentMuted,
    top: -90,
    right: -40,
  },
  glowSmall: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.04)',
    bottom: -35,
    left: -30,
  },
  body: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 18,
  },
  badge: {
    borderWidth: 1,
    borderColor: 'rgba(14,165,233,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  badgeText: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  textBlock: {
    flex: 1,
  },
  appTitle: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '900',
    lineHeight: 36,
  },
  tagline: {
    color: COLORS.textSub,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    maxWidth: '92%',
  },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 16,
    paddingHorizontal: 18,
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statNum: {
    color: COLORS.accent,
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 26,
  },
  statLbl: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 4,
  },
  statSep: {
    width: 1,
    backgroundColor: COLORS.border,
    marginVertical: 6,
  },
});
