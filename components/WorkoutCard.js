import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, GRADIENTS } from '../constants/colors';

export default function WorkoutCard({ routine, onPress, isCustom = false, isFavorite = false, onEdit, onDelete, onToggleFavorite }) {
  const totalSets = routine.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const exercisePreview = routine.exercises
    .slice(0, 2)
    .map((ex) => ex.name)
    .join(' · ');

  return (
    <LinearGradient
      colors={[...GRADIENTS.subtle, 'transparent']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradientBorder}
    >
      <View style={styles.card}>
        <View style={styles.glow} />
        <TouchableOpacity style={styles.starBtn} onPress={onToggleFavorite} activeOpacity={0.75}>
          <Ionicons
            name={isFavorite ? 'star' : 'star-outline'}
            size={20}
            color={isFavorite ? '#FBBF24' : COLORS.textMuted}
          />
        </TouchableOpacity>
        <TouchableOpacity style={styles.pressableArea} onPress={onPress} activeOpacity={0.75}>
          <View style={styles.topRow}>
            <LinearGradient
              colors={isCustom
                ? ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']
                : GRADIENTS.subtle}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.dayChip, isCustom && styles.customChip]}
            >
              <Text style={styles.dayChipText}>{isCustom ? 'Personalizada' : 'Rutina'}</Text>
            </LinearGradient>
          </View>
          <Text style={styles.name}>{routine.name}</Text>
          <View style={styles.detailsRow}>
            <View style={styles.detailPill}>
              <Text style={styles.detailValue}>{routine.exercises.length}</Text>
              <Text style={styles.detailLabel}>ejercicios</Text>
            </View>
            <View style={[styles.detailPill, styles.detailPillAlt]}>
              <Text style={[styles.detailValue, styles.detailValueAlt]}>{totalSets}</Text>
              <Text style={styles.detailLabel}>series</Text>
            </View>
          </View>
          <Text style={styles.preview}>
            {exercisePreview}
            {routine.exercises.length > 2 ? '...' : ''}
          </Text>
        </TouchableOpacity>

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.secondaryAction} onPress={onEdit} activeOpacity={0.85}>
            <Text style={styles.secondaryActionText}>Editar</Text>
          </TouchableOpacity>
          {isCustom && (
            <TouchableOpacity style={styles.dangerAction} onPress={onDelete} activeOpacity={0.85}>
              <Text style={styles.dangerActionText}>Eliminar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientBorder: {
    borderRadius: 23,
    padding: 1,
    marginVertical: 8,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 20,
    overflow: 'hidden',
  },
  pressableArea: {
    flex: 1,
  },
  glow: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: COLORS.accentMuted,
    top: -56,
    right: -30,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  dayChip: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.accentDim,
  },
  customChip: {
    borderColor: 'rgba(255,255,255,0.14)',
  },
  dayChipText: {
    color: COLORS.accentAlt,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  name: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  detailsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  detailPill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(34,211,238,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.13)',
  },
  detailPillAlt: {
    backgroundColor: 'rgba(129,140,248,0.08)',
    borderColor: 'rgba(129,140,248,0.16)',
  },
  detailValue: {
    color: COLORS.accent,
    fontSize: 14,
    fontWeight: '900',
  },
  detailValueAlt: {
    color: COLORS.accentDeep,
  },
  detailLabel: {
    color: COLORS.textSub,
    fontSize: 10,
    fontWeight: '700',
  },
  preview: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 12,
    maxWidth: '90%',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    gap: 10,
  },
  secondaryAction: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  secondaryActionText: {
    color: COLORS.textSub,
    fontSize: 12,
    fontWeight: '800',
  },
  dangerAction: {
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.2)',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  dangerActionText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '800',
  },
  starBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 4,
    zIndex: 1,
  },
});
