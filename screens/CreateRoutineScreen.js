import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Modal,
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  PanResponder,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { loadCustomRoutines, saveCustomRoutines } from '../storage/storage';
import { GIF_MAP, EXERCISE_LIBRARY } from '../data/exerciseLibrary';
import { COLORS, GRADIENTS } from '../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const ROW_SWAP_DISTANCE = 42;

function ExerciseRow({
  item,
  index,
  total,
  isActive,
  onEdit,
  onRemove,
  onDrop,
}) {
  const translateY = useRef(new Animated.Value(0)).current;
  const [isDragging, setIsDragging] = useState(false);

  const fromIndexRef = useRef(index);
  const draggedIdRef = useRef(item.id);
  const gestureRef = useRef(0);
  const wasDroppedRef = useRef(false);
  const prevIndexRef = useRef(index);

  useLayoutEffect(() => {
    if (index !== prevIndexRef.current) {
      if (wasDroppedRef.current) {
        // Item soltado: mantener posición visual y luego animar al slot final
        const shift = (index - prevIndexRef.current) * ROW_SWAP_DISTANCE;
        translateY.setValue(gestureRef.current - shift);
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          speed: 24,
          bounciness: 4,
        }).start();
        wasDroppedRef.current = false;
      } else {
        // Item desplazado: animar desde su posición anterior a la nueva
        const visualDelta = (prevIndexRef.current - index) * ROW_SWAP_DISTANCE;
        translateY.stopAnimation();
        translateY.setValue(visualDelta);
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          speed: 20,
          bounciness: 0,
        }).start();
      }
      prevIndexRef.current = index;
    }
  }, [index]);

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 4,
    onPanResponderGrant: () => {
      fromIndexRef.current = index;
      draggedIdRef.current = item.id;
      gestureRef.current = 0;
      translateY.setValue(0);
      setIsDragging(true);
    },
    onPanResponderMove: (_, gesture) => {
      gestureRef.current = gesture.dy;
      translateY.setValue(gesture.dy);
    },
    onPanResponderRelease: () => {
      setIsDragging(false);
      const fromIndex = fromIndexRef.current;
      const toIndex = Math.max(0, Math.min(total - 1,
        fromIndex + Math.round(gestureRef.current / ROW_SWAP_DISTANCE)));

      if (toIndex !== fromIndex) {
        wasDroppedRef.current = true;
        onDrop(draggedIdRef.current, toIndex);
      } else {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          speed: 24,
          bounciness: 4,
        }).start();
      }
    },
    onPanResponderTerminate: () => {
      setIsDragging(false);
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        speed: 24,
        bounciness: 4,
      }).start();
    },
  });

  return (
    <Animated.View
      style={[
        styles.exerciseRow,
        styles.noTextSelection,
        isActive && styles.exerciseRowActive,
        isDragging && styles.exerciseRowDragging,
        { transform: [{ translateY }] },
      ]}
    >
      <View
        style={styles.dragHandle}
        {...panResponder.panHandlers}
        accessibilityLabel={`Arrastrar ${item.name}`}
      >
        <Text style={styles.dragHandleText} selectable={false}>≡</Text>
      </View>
      {GIF_MAP[item.gifKey] ? (
        <Image source={GIF_MAP[item.gifKey]} style={styles.rowThumb} resizeMode="cover" />
      ) : null}
      <Text style={styles.exerciseName} selectable={false} numberOfLines={1}>{item.name}</Text>
      <Text style={styles.exerciseMeta} selectable={false}>
        {item.sets}×{item.reps}{item.weight ? ` · ${item.weight}kg` : ''}
      </Text>
      <TouchableOpacity
        onPress={() => onEdit(item)}
        style={styles.editBtn}
        activeOpacity={0.85}
      >
        <Text style={styles.editText} selectable={false}>Editar</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => onRemove(item.id)}
        style={styles.removeBtn}
        activeOpacity={0.85}
      >
        <Text style={styles.removeText} selectable={false}>×</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function CreateRoutineScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const routineToEdit = route.params?.routineToEdit ?? null;
  const isEditing = Boolean(routineToEdit);

  const [routineName, setRoutineName] = useState(routineToEdit?.name ?? '');
  const [exercises, setExercises] = useState(routineToEdit?.exercises ?? []);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [showPicker, setShowPicker] = useState(false);
  const [search, setSearch] = useState('');
  const [exerciseSets, setExerciseSets] = useState('4');
  const [exerciseReps, setExerciseReps] = useState('10');
  const [exerciseWeight, setExerciseWeight] = useState('');
  const [editingExerciseId, setEditingExerciseId] = useState(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const filteredLibrary = search.trim()
    ? EXERCISE_LIBRARY.filter(
        (e) =>
          e.name.toLowerCase().includes(search.toLowerCase()) ||
          e.muscle.toLowerCase().includes(search.toLowerCase())
      )
    : EXERCISE_LIBRARY;

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation, isEditing]);

  const resetExerciseForm = () => {
    setSelectedExercise(null);
    setExerciseSets('4');
    setExerciseReps('10');
    setExerciseWeight('');
    setEditingExerciseId(null);
  };

  const submitExercise = () => {
    if (!selectedExercise) return;
    const sets = Number.parseInt(exerciseSets, 10);
    const reps = Number.parseInt(exerciseReps, 10);

    if (!Number.isInteger(sets) || sets <= 0) {
      Alert.alert('Series invalidas', 'Ingresa una cantidad de series mayor a 0.');
      return;
    }
    if (!Number.isInteger(reps) || reps <= 0) {
      Alert.alert('Repeticiones invalidas', 'Ingresa una cantidad de repeticiones mayor a 0.');
      return;
    }

    const weight = exerciseWeight.trim() ? exerciseWeight.trim() : undefined;

    if (editingExerciseId) {
      setExercises((prev) =>
        prev.map((exercise) =>
          exercise.id === editingExerciseId
            ? { ...exercise, name: selectedExercise.name, gifKey: selectedExercise.gifKey, sets, reps, weight }
            : exercise
        )
      );
      resetExerciseForm();
      return;
    }

    setExercises((prev) => [
      ...prev,
      {
        id: `custom_ex_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: selectedExercise.name,
        gifKey: selectedExercise.gifKey,
        sets,
        reps,
        rest: 60,
        weight,
      },
    ]);
    resetExerciseForm();
  };

  const removeExercise = (id) => {
    setExercises((prev) => prev.filter((e) => e.id !== id));
    if (editingExerciseId === id) {
      resetExerciseForm();
    }
  };

  const moveExercise = (exerciseId, toIndex) => {
    setExercises((prev) => {
      const fromIndex = prev.findIndex((exercise) => exercise.id === exerciseId);
      if (fromIndex === -1 || toIndex < 0 || toIndex >= prev.length) return prev;
      const next = [...prev];
      const [exerciseToMove] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, exerciseToMove);
      return next;
    });
  };

  const startEditingExercise = (exercise) => {
    const libEx = EXERCISE_LIBRARY.find((e) => e.gifKey === exercise.gifKey) ?? null;
    setSelectedExercise(libEx);
    setExerciseSets(String(exercise.sets));
    setExerciseReps(String(exercise.reps));
    setExerciseWeight(exercise.weight ?? '');
    setEditingExerciseId(exercise.id);
  };

  const handleSave = async () => {
    if (!routineName.trim()) {
      Alert.alert('Falta el nombre', 'Ingresá un nombre para la rutina.');
      return;
    }
    if (exercises.length === 0) {
      Alert.alert('Sin ejercicios', 'Agregá al menos un ejercicio.');
      return;
    }

    const newRoutine = {
      id: routineToEdit?.id ?? `custom_${Date.now()}`,
      name: routineName.trim(),
      exercises,
    };

    const existing = await loadCustomRoutines();
    const existingIdx = isEditing ? existing.findIndex((r) => r.id === routineToEdit.id) : -1;
    const updatedRoutines = existingIdx >= 0
      ? existing.map((r) => r.id === routineToEdit.id ? newRoutine : r)
      : [...existing, newRoutine];

    await saveCustomRoutines(updatedRoutines);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <Modal visible={showPicker} animationType="slide" onRequestClose={() => setShowPicker(false)}>
        <SafeAreaView style={picker.container} edges={['top', 'left', 'right']}>
          <View style={picker.header}>
            <TouchableOpacity onPress={() => { setShowPicker(false); setSearch(''); }} style={picker.closeBtn}>
              <Ionicons name="chevron-down" size={26} color={COLORS.accent} />
            </TouchableOpacity>
            <Text style={picker.title}>Elegí un ejercicio</Text>
          </View>
          <View style={picker.searchWrap}>
            <Ionicons name="search-outline" size={16} color={COLORS.textMuted} style={picker.searchIcon} />
            <TextInput
              style={picker.searchInput}
              placeholder="Buscar por nombre o músculo..."
              placeholderTextColor={COLORS.textMuted}
              value={search}
              onChangeText={setSearch}
              autoFocus
              returnKeyType="search"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>
          <FlatList
            data={filteredLibrary}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={picker.list}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={picker.item}
                onPress={() => { setSelectedExercise(item); setShowPicker(false); setSearch(''); }}
                activeOpacity={0.8}
              >
                <Image source={GIF_MAP[item.gifKey]} style={picker.thumb} resizeMode="cover" />
                <View style={picker.itemText}>
                  <Text style={picker.itemName}>{item.name}</Text>
                  <Text style={picker.itemMuscle}>{item.muscle}</Text>
                </View>
                <Ionicons name="add-circle-outline" size={22} color={COLORS.accent} />
              </TouchableOpacity>
            )}
          />
        </SafeAreaView>
      </Modal>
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
          <Text style={styles.headerKicker}>{isEditing ? 'AJUSTÁ TU PLAN' : 'ARMÁ TU PLAN'}</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>{isEditing ? 'Editar rutina' : 'Nueva rutina'}</Text>
        </View>
      </View>
      <View style={styles.flex}>
        <View
          style={[
            styles.inner,
            {
              paddingTop: 32,
              paddingBottom: insets.bottom + 40,
            },
          ]}
        >

          <View style={styles.introRow}>
            <View><Text style={styles.introTitle}>Dale forma a tu entrenamiento</Text><Text style={styles.introSub}>Sumá ejercicios y definí cada bloque.</Text></View>
            <View style={styles.introIcon}><Ionicons name="sparkles-outline" size={20} color={COLORS.accent} /></View>
          </View>
          <Text style={styles.label}>Nombre de la rutina</Text>
          <TextInput
            style={styles.routineNameInput}
            placeholder="Ej: Día 4 - Espalda"
            placeholderTextColor={COLORS.textMuted}
            value={routineName}
            onChangeText={setRoutineName}
          />

          <Text style={styles.label}>Ejercicios</Text>
          <View style={styles.exerciseComposer}>
            <View style={styles.exerciseComposerHeader}>
              <Text style={styles.exerciseComposerTitle}>
                {editingExerciseId ? 'Editar ejercicio' : 'Agregar ejercicio'}
              </Text>
              {editingExerciseId ? (
                <TouchableOpacity
                  style={styles.cancelEditBtn}
                  onPress={resetExerciseForm}
                  activeOpacity={0.85}
                >
                  <Text style={styles.cancelEditText}>Cancelar</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <TouchableOpacity
              style={[styles.input, styles.exerciseNameInput, styles.pickerBtn]}
              onPress={() => setShowPicker(true)}
              activeOpacity={0.8}
            >
              {selectedExercise ? (
                <View style={styles.pickerSelected}>
                  <Image source={GIF_MAP[selectedExercise.gifKey]} style={styles.pickerThumb} resizeMode="cover" />
                  <View style={styles.pickerSelectedText}>
                    <Text style={styles.pickerSelectedName} numberOfLines={1}>{selectedExercise.name}</Text>
                    <Text style={styles.pickerSelectedMuscle}>{selectedExercise.muscle}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
                </View>
              ) : (
                <View style={styles.pickerPlaceholder}>
                  <Ionicons name="search-outline" size={16} color={COLORS.textMuted} style={{ marginRight: 8 }} />
                  <Text style={styles.pickerPlaceholderText}>Seleccionar ejercicio...</Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.configRow}>
              <View style={styles.configFieldSmall}>
                <Text style={styles.configLabel}>Series</Text>
                <TextInput
                  style={[styles.input, styles.numberInput]}
                  placeholder="4"
                  placeholderTextColor={COLORS.textMuted}
                  value={exerciseSets}
                  onChangeText={setExerciseSets}
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </View>

              <View style={styles.configFieldSmall}>
                <Text style={styles.configLabel}>Reps</Text>
                <TextInput
                  style={[styles.input, styles.numberInput]}
                  placeholder="10"
                  placeholderTextColor={COLORS.textMuted}
                  value={exerciseReps}
                  onChangeText={setExerciseReps}
                  keyboardType="number-pad"
                  maxLength={3}
                />
              </View>

              <View style={styles.configFieldSmall}>
                <Text style={styles.configLabel}>Peso (kg)</Text>
                <TextInput
                  style={[styles.input, styles.numberInput]}
                  placeholder="—"
                  placeholderTextColor={COLORS.textMuted}
                  value={exerciseWeight}
                  onChangeText={setExerciseWeight}
                  keyboardType="decimal-pad"
                  maxLength={6}
                />
              </View>

              <TouchableOpacity
                style={[styles.addBtn, !selectedExercise && styles.addBtnDisabled]}
                onPress={submitExercise}
                activeOpacity={selectedExercise ? 0.85 : 1}
              >
                <Text style={styles.addBtnText}>
                  {editingExerciseId ? 'Guardar' : 'Agregar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <FlatList
            data={exercises}
            keyExtractor={(item) => item.id}
            style={styles.exerciseList}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item, index }) => (
              <ExerciseRow
                item={item}
                index={index}
                total={exercises.length}
                isActive={editingExerciseId === item.id}
                onEdit={startEditingExercise}
                onRemove={removeExercise}
                onDrop={moveExercise}
              />
            )}
            ListEmptyComponent={<View style={styles.emptyState}><View style={styles.emptyIcon}><Ionicons name="barbell-outline" size={25} color={COLORS.accentAlt} /></View><Text style={styles.emptyTitle}>Tu rutina espera su primer ejercicio</Text><Text style={styles.emptyText}>Usá el formulario de arriba para empezar a armarla.</Text></View>}
          />
        </View>

        <TouchableOpacity
          onPress={handleSave}
          activeOpacity={0.85}
          pointerEvents={keyboardVisible ? 'none' : 'auto'}
          style={[
            styles.saveBtn,
            { marginHorizontal: 16, marginBottom: insets.bottom + 40 },
            keyboardVisible && { opacity: 0 },
          ]}
        >
          <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.saveBtnGradient}>
            <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>{isEditing ? 'Guardar cambios' : 'Guardar rutina'}</Text>
          </LinearGradient>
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
  ambientGlowOne: { position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(34,211,238,0.045)', top: -130, right: -110 },
  ambientGlowTwo: { position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(129,140,248,0.035)', top: 430, left: -120 },
  flex: {
    flex: 1,
  },
  inner: {
    flex: 1,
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
  headerKicker: { color: COLORS.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginBottom: 3 },
  headerTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
    lineHeight: 25,
  },
  introRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  introTitle: { color: COLORS.text, fontSize: 20, fontWeight: '900' },
  introSub: { color: COLORS.textSub, fontSize: 12, marginTop: 5 },
  introIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.accentMuted, borderWidth: 1, borderColor: COLORS.accentDim },
  label: {
    color: COLORS.textSub,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.cardAlt,
    color: COLORS.text,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  routineNameInput: {
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 20,
  },
  exerciseComposer: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 14,
  },
  exerciseComposerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  exerciseComposerTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  cancelEditBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelEditText: {
    color: COLORS.textSub,
    fontSize: 12,
    fontWeight: '700',
  },
  exerciseNameInput: {
    marginBottom: 12,
    paddingVertical: 0,
  },
  pickerBtn: {
    justifyContent: 'center',
    minHeight: 50,
  },
  pickerSelected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pickerThumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
  },
  pickerSelectedText: {
    flex: 1,
  },
  pickerSelectedName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  pickerSelectedMuscle: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  pickerPlaceholder: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerPlaceholderText: {
    color: COLORS.textMuted,
    fontSize: 15,
  },
  rowThumb: {
    width: 36,
    height: 36,
    borderRadius: 8,
    marginRight: 8,
  },
  addBtnDisabled: {
    opacity: 0.35,
  },
  configRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  configFieldSmall: {
    width: 66,
    marginRight: 8,
  },
  configLabel: {
    color: COLORS.textSub,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  numberInput: {
    textAlign: 'center',
    paddingHorizontal: 10,
    marginBottom: 0,
    height: 50,
  },
  addBtn: {
    backgroundColor: COLORS.accent,
    flex: 1,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  exerciseList: {
    flex: 1,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(14,165,233,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(14,165,233,0.1)',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  noTextSelection: {
    userSelect: 'none',
  },
  exerciseRowActive: {
    borderColor: COLORS.accentDim,
    backgroundColor: COLORS.accentMuted,
  },
  exerciseRowDragging: {
    borderColor: COLORS.accent,
    elevation: 8,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    zIndex: 1,
  },
  dragHandle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  dragHandleText: {
    color: COLORS.accent,
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 25,
  },
  exerciseIndex: {
    color: COLORS.accent,
    fontWeight: '800',
    width: 22,
    fontSize: 13,
  },
  exerciseName: {
    color: COLORS.text,
    flex: 1,
    fontSize: 14,
  },
  exerciseMeta: {
    color: COLORS.textSub,
    fontSize: 12,
    marginRight: 8,
  },
  editBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 4,
  },
  editText: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  removeBtn: {
    marginRight: 10,
    paddingHorizontal: 6,
  },
  removeText: {
    color: COLORS.textMuted,
    fontSize: 20,
    lineHeight: 22,
  },
  emptyState: { alignItems: 'center', paddingTop: 34, paddingHorizontal: 24 },
  emptyIcon: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(96,165,250,0.12)', marginBottom: 13 },
  emptyTitle: { color: COLORS.text, fontSize: 15, fontWeight: '800', textAlign: 'center' },
  emptyText: {
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    fontSize: 13,
    lineHeight: 20,
  },
  saveBtn: {
    borderRadius: 16,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16,
  },
  saveBtnGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 18, borderRadius: 16, overflow: 'hidden' },
});

const picker = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.cardAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  searchIcon: {},
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
  },
  list: {
    paddingHorizontal: 14,
    paddingBottom: 40,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: COLORS.cardAlt,
  },
  itemText: {
    flex: 1,
  },
  itemName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  itemMuscle: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },
});
