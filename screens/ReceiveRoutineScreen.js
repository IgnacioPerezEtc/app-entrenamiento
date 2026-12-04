import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { COLORS, GRADIENTS } from '../constants/colors';
import { loadCustomRoutines, saveCustomRoutines } from '../storage/storage';

export default function ReceiveRoutineScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { routine } = route.params;
  const [name, setName] = useState(routine.name);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Nombre requerido', 'Poné un nombre para la rutina antes de guardar.');
      return;
    }
    setSaving(true);
    try {
      const existing = await loadCustomRoutines();
      const newRoutine = {
        id: `custom_${Date.now()}`,
        name: trimmed,
        exercises: routine.exercises.map((ex, i) => ({
          id: `custom_ex_${Date.now()}_${i}`,
          name: ex.name,
          sets: ex.sets,
          reps: ex.reps,
          rest: 60,
        })),
      };
      await saveCustomRoutines([...existing, newRoutine]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch {
      setSaving(false);
      Alert.alert('Error', 'No se pudo guardar la rutina. Intentá de nuevo.');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          activeOpacity={0.75}
        >
          <Ionicons name="chevron-back" size={28} color={COLORS.accent} />
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.headerKicker}>RUTINA COMPARTIDA</Text>
          <Text style={styles.headerTitle}>Alguien te mandó un entrenamiento</Text>
        </View>
      </View>

      <FlatList
        data={routine.exercises}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 140 }]}
        ListHeaderComponent={
          <View style={styles.nameSection}>
            <Text style={styles.nameLabel}>NOMBRE DE LA RUTINA</Text>
            <TextInput
              style={styles.nameInput}
              value={name}
              onChangeText={setName}
              placeholder="Nombre de la rutina"
              placeholderTextColor={COLORS.textMuted}
              maxLength={60}
              returnKeyType="done"
            />
            <Text style={styles.exercisesHeading}>
              {routine.exercises.length} ejercicio{routine.exercises.length !== 1 ? 's' : ''}
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <View style={styles.exerciseRow}>
            <View style={styles.exerciseBadge}>
              <Text style={styles.exerciseBadgeNum}>{index + 1}</Text>
            </View>
            <View style={styles.exerciseInfo}>
              <Text style={styles.exerciseName}>{item.name}</Text>
              <Text style={styles.exerciseMeta}>{item.sets} series × {item.reps} reps</Text>
            </View>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />

      <View style={[styles.actions, { paddingBottom: insets.bottom + 24 }]}>
        <TouchableOpacity
          onPress={handleSave}
          activeOpacity={0.85}
          disabled={saving}
          style={styles.saveBtnOuter}
        >
          <LinearGradient
            colors={GRADIENTS.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.saveBtn}
          >
            <Text style={styles.saveBtnText}>{saving ? 'Guardando...' : 'Guardar rutina'}</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.discardBtn}
          activeOpacity={0.75}
        >
          <Text style={styles.discardText}>Descartar</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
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
  headerKicker: {
    color: COLORS.accent,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 3,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
    lineHeight: 22,
  },
  list: {
    paddingHorizontal: 16,
  },
  nameSection: {
    marginBottom: 20,
  },
  nameLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  nameInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.accentDim,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 24,
  },
  exercisesHeading: {
    color: COLORS.textSub,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  exerciseBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentDim,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  exerciseBadgeNum: {
    color: COLORS.accent,
    fontSize: 14,
    fontWeight: '900',
  },
  exerciseInfo: { flex: 1 },
  exerciseName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 3,
  },
  exerciseMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  separator: {
    height: 8,
  },
  actions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  saveBtnOuter: {
    borderRadius: 18,
    marginBottom: 8,
  },
  saveBtn: {
    paddingVertical: 18,
    borderRadius: 18,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  discardBtn: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  discardText: {
    color: COLORS.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
});
