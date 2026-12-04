import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Modal,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import ExerciseItem from '../components/ExerciseItem';
import ScrubberInput from '../components/ScrubberInput';
import { COLORS, GRADIENTS } from '../constants/colors';
import * as Haptics from 'expo-haptics';
import { shareRoutine, copyRoutineLink } from '../utils/shareRoutine';

const PREFS_KEY = 'workout_prefs';

export default function RoutineScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const isSmallScreen = screenWidth < 380;
  const { routine } = route.params;
  const [showStartConfig, setShowStartConfig] = useState(false);
  const [restBetweenSets, setRestBetweenSets] = useState('60');
  const [restBetweenExercises, setRestBetweenExercises] = useState('60');
  const [showCountdown, setShowCountdown] = useState(true);
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    await copyRoutineLink(routine);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  useEffect(() => {
    AsyncStorage.getItem(PREFS_KEY).then((raw) => {
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.restBetweenSets) setRestBetweenSets(String(saved.restBetweenSets));
      if (saved.restBetweenExercises) setRestBetweenExercises(String(saved.restBetweenExercises));
      if (saved.showCountdown !== undefined) setShowCountdown(saved.showCountdown);
    }).catch(() => {});
  }, []);

  const totalSets = routine.exercises.reduce((sum, ex) => sum + ex.sets, 0);

  const startWorkout = () => {
    const parsedRestBetweenSets = Number.parseInt(restBetweenSets, 10);
    const parsedRestBetweenExercises = Number.parseInt(restBetweenExercises, 10);

    const safeRestBetweenSets =
      Number.isInteger(parsedRestBetweenSets) && parsedRestBetweenSets > 0
        ? parsedRestBetweenSets
        : 60;
    const safeRestBetweenExercises =
      Number.isInteger(parsedRestBetweenExercises) && parsedRestBetweenExercises > 0
        ? parsedRestBetweenExercises
        : 60;

    setRestBetweenSets(String(safeRestBetweenSets));
    setRestBetweenExercises(String(safeRestBetweenExercises));

    AsyncStorage.setItem(PREFS_KEY, JSON.stringify({
      restBetweenSets: safeRestBetweenSets,
      restBetweenExercises: safeRestBetweenExercises,
      showCountdown,
    })).catch(() => {});

    setShowStartConfig(false);
    navigation.navigate('Workout', {
      routine,
      restBetweenSets: safeRestBetweenSets,
      restBetweenExercises: safeRestBetweenExercises,
      showCountdown,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <View pointerEvents="none" style={styles.ambientGlowOne} />
      <View pointerEvents="none" style={styles.ambientGlowTwo} />
      <View style={[styles.customHeader, { paddingTop: insets.top + 14 }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          activeOpacity={0.75}
        >
          <Ionicons name="chevron-back" size={28} color={COLORS.accent} />
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.headerKicker}>RUTINA PREPARADA</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>{routine.name}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleCopyLink} style={styles.headerBtn} activeOpacity={0.75}>
            <Ionicons
              name={copied ? 'checkmark' : 'copy-outline'}
              size={20}
              color={copied ? COLORS.accent : COLORS.textSub}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => shareRoutine(routine)} style={styles.headerBtn} activeOpacity={0.75}>
            <Ionicons name="share-outline" size={20} color={COLORS.textSub} />
          </TouchableOpacity>
        </View>
      </View>
      <Modal
        visible={showStartConfig}
        transparent
        animationType="fade"
        onRequestClose={() => setShowStartConfig(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setShowStartConfig(false)}
        >
          <Pressable style={styles.modalInner} onPress={() => {}}>
            <View style={[styles.configModal, isSmallScreen && styles.configModalSmall]}>
            <Text style={[styles.configTitle, isSmallScreen && styles.configTitleSmall]}>Configurar descanso</Text>
            <Text style={[styles.modalText, isSmallScreen && styles.modalTextSmall]} selectable={false}>
              Elegí cuántos segundos querés descansar
            </Text>

            <View style={[styles.configGrid, isSmallScreen && styles.configGridSmall]}>
              <View style={styles.configBox}>
                <Text style={styles.configBoxLabel} selectable={false}>Entre series</Text>
                <ScrubberInput
                  value={restBetweenSets}
                  onChange={setRestBetweenSets}
                  min={5}
                  max={300}
                />
                <Text style={styles.configHint} selectable={false}>seg</Text>
              </View>

              <View style={styles.configBox}>
                <Text style={styles.configBoxLabel} selectable={false}>Cambio de ejercicio</Text>
                <ScrubberInput
                  value={restBetweenExercises}
                  onChange={setRestBetweenExercises}
                  min={5}
                  max={300}
                />
                <Text style={styles.configHint} selectable={false}>seg</Text>
              </View>

              <View style={styles.configBox}>
                <View style={styles.configToggleRow}>
                  <View>
                    <Text style={styles.configBoxLabel} selectable={false}>Cuenta regresiva al inicio</Text>
                  
                  </View>
                  <Switch
                    value={showCountdown}
                    onValueChange={setShowCountdown}
                    trackColor={{ false: COLORS.border, true: COLORS.accentDim }}
                    thumbColor={showCountdown ? COLORS.accent : COLORS.textMuted}
                  />
                </View>
              </View>
            </View>

            <View style={[styles.modalActions, isSmallScreen && styles.modalActionsSmall]}>
              <TouchableOpacity
                style={styles.modalSecondaryBtn}
                onPress={() => setShowStartConfig(false)}
                activeOpacity={0.85}
              >
                <Text style={styles.modalSecondaryText} selectable={false}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={startWorkout} activeOpacity={0.85}>
                <LinearGradient
                  colors={GRADIENTS.primary}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.startBtn}
                >
                  <Text style={styles.startBtnText} selectable={false}>Empezar</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <FlatList
        data={routine.exercises}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          {
            paddingBottom: insets.bottom + 132,
          },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            <LinearGradient colors={GRADIENTS.subtle} style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View>
                  <Text style={styles.summaryKicker}>PLAN DE HOY</Text>
                  <Text style={styles.summaryTitle}>Todo listo para entrenar</Text>
                </View>
                <View style={styles.summaryIcon}><Ionicons name="barbell-outline" size={22} color={COLORS.accent} /></View>
              </View>
              <View style={styles.summaryMetrics}>
                <View style={styles.summaryMetric}><Text style={styles.summaryValue}>{routine.exercises.length}</Text><Text style={styles.summaryLabel}>EJERCICIOS</Text></View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryMetric}><Text style={[styles.summaryValue, styles.summaryValueAlt]}>{totalSets}</Text><Text style={styles.summaryLabel}>SERIES</Text></View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryMetric}><Text style={[styles.summaryValue, styles.summaryValueDeep]}>{Math.ceil(totalSets * 0.75)}</Text><Text style={styles.summaryLabel}>MIN EST.</Text></View>
              </View>
            </LinearGradient>
            <View style={styles.listHeading}><Text style={styles.listKicker}>TU PLAN</Text><Text style={styles.listTitle}>Ejercicios de la rutina</Text></View>
          </View>
        }
        renderItem={({ item, index }) => (
          <ExerciseItem exercise={item} index={index} />
        )}
      />

      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 40 }]}
        onPress={() => setShowStartConfig(true)}
        activeOpacity={0.85}
      >
        <LinearGradient
          colors={GRADIENTS.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Text style={styles.fabText}>Comenzar Rutina</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  ambientGlowOne: { position: 'absolute', width: 270, height: 270, borderRadius: 135, backgroundColor: 'rgba(34,211,238,0.05)', top: -120, right: -95 },
  ambientGlowTwo: { position: 'absolute', width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(129,140,248,0.035)', top: 300, left: -145 },
  list: {
    padding: 16,
  },
  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 15,
    paddingHorizontal: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerCopy: { flex: 1 },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 8,
  },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerKicker: { color: COLORS.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginBottom: 3 },
  headerTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
    lineHeight: 25,
  },
  header: {
    marginBottom: 14,
  },
  summaryCard: { borderRadius: 22, padding: 18, borderWidth: 1, borderColor: 'rgba(34,211,238,0.18)', overflow: 'hidden' },
  summaryTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryKicker: { color: COLORS.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.3 },
  summaryTitle: { color: COLORS.text, fontSize: 20, fontWeight: '900', marginTop: 5 },
  summaryIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(34,211,238,0.12)' },
  summaryMetrics: { flexDirection: 'row', marginTop: 20, paddingTop: 15, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  summaryMetric: { flex: 1, alignItems: 'center' },
  summaryValue: { color: COLORS.accent, fontSize: 21, fontWeight: '900' },
  summaryValueAlt: { color: COLORS.accentAlt },
  summaryValueDeep: { color: COLORS.accentDeep },
  summaryLabel: { color: COLORS.textMuted, fontSize: 9, fontWeight: '800', letterSpacing: 0.5, marginTop: 4 },
  summaryDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.09)', marginVertical: 3 },
  listHeading: { marginTop: 22, marginBottom: 5 },
  listKicker: { color: COLORS.textMuted, fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  listTitle: { color: COLORS.text, fontSize: 22, fontWeight: '900', marginTop: 5 },
  fab: {
    position: 'absolute',
    bottom: 28,
    alignSelf: 'center',
    overflow: 'hidden',
    paddingHorizontal: 52,
    paddingVertical: 17,
    borderRadius: 30,
  },
  fabText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(21, 50, 74, 0.72)',
    justifyContent: 'center',
    alignItems: 'stretch',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  modalInner: {
    width: '100%',
    maxWidth: 430,
    alignSelf: 'center',
  },
  configModal: {
    width: '100%',
    backgroundColor: COLORS.card,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    overflow: 'hidden',
  },
  configModalSmall: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 16,
    borderRadius: 22,
  },
  configTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 2,
  },
  configTitleSmall: {
    fontSize: 19,
  },
  modalText: {
    color: COLORS.textSub,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },
  modalTextSmall: {
    fontSize: 12,
    lineHeight: 17,
  },
  configGrid: {
    marginTop: 18,
    gap: 10,
  },
  configGridSmall: {
    marginTop: 12,
    gap: 8,
  },
  configBox: {
    backgroundColor: COLORS.cardAlt,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  configBoxLabel: {
    color: COLORS.textSub,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  configToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  configHint: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  configHintInline: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  modalActionsSmall: {
    marginTop: 12,
    gap: 8,
  },
  modalSecondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    paddingVertical: 15,
    alignItems: 'center',
  },
  modalSecondaryText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  startBtn: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 14,
    alignItems: 'center',
  },
  startBtnText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16,
  },
});
