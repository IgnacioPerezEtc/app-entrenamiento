import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS } from '../constants/colors';
import ScrubberInput from './ScrubberInput';

export default function PauseMenu({
  visible,
  restBetweenSets,
  restBetweenExercises,
  onChangeRestBetweenSets,
  onChangeRestBetweenExercises,
  skipRest,
  onToggleSkipRest,
  onResume,
  onExit,
}) {
  const [hasChanged, setHasChanged] = useState(false);

  useEffect(() => {
    if (!visible) setHasChanged(false);
  }, [visible]);

  const handleChangeSets = (v) => {
    onChangeRestBetweenSets(v);
    setHasChanged(true);
  };

  const handleChangeExercises = (v) => {
    onChangeRestBetweenExercises(v);
    setHasChanged(true);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onResume}
    >
      <Pressable style={styles.backdrop} onPress={onResume}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>Rutina en pausa</Text>
          <Text style={styles.subtitle}>Ajustá el descanso para lo que queda de esta sesión.</Text>

          <View style={styles.settings}>
            <View style={styles.settingRow}>
              <Text style={styles.settingRowLabel}>Sin descanso</Text>
              <Switch
                value={skipRest}
                onValueChange={onToggleSkipRest}
                trackColor={{ false: COLORS.border, true: COLORS.accentDim }}
                thumbColor={skipRest ? COLORS.accent : COLORS.textMuted}
              />
            </View>

            {!skipRest && (
              <>
                <View style={styles.setting}>
                  <Text style={styles.settingLabel}>Entre series</Text>
                  <ScrubberInput
                    value={restBetweenSets}
                    onChange={handleChangeSets}
                    min={5}
                    max={300}
                  />
                  <Text style={styles.unit}>segundos</Text>
                </View>

                <View style={styles.setting}>
                  <Text style={styles.settingLabel}>Cambio de ejercicio</Text>
                  <ScrubberInput
                    value={restBetweenExercises}
                    onChange={handleChangeExercises}
                    min={5}
                    max={300}
                  />
                  <Text style={styles.unit}>segundos</Text>
                </View>

                {hasChanged && (
                  <Text style={styles.savedLabel}>✓ Ajuste guardado</Text>
                )}
              </>
            )}
          </View>

          <TouchableOpacity onPress={onResume} activeOpacity={0.85}>
            <LinearGradient colors={GRADIENTS.primary} style={styles.resumeButton}>
              <Text style={styles.resumeText}>Reanudar rutina</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.exitButton} onPress={onExit} activeOpacity={0.85}>
            <Text style={styles.exitText}>Salir de la rutina</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 6, 8, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 22,
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    color: COLORS.textSub,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
  },
  settings: {
    gap: 14,
    marginVertical: 22,
  },
  setting: {
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 14,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  settingLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
  },
  settingRowLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  savedLabel: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 2,
  },
  unit: {
    color: COLORS.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
  },
  resumeButton: {
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  resumeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  exitButton: {
    alignItems: 'center',
    paddingVertical: 15,
    marginTop: 8,
  },
  exitText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '800',
  },
});
