import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';

const keyFor = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export default function ActivityCalendar({ completedDays }) {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: firstDay + daysInMonth }, (_, index) => index < firstDay ? null : index - firstDay + 1);
  const title = today.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });

  return <View style={styles.card}>
    <Text style={styles.title}>Actividad</Text>
    <Text style={styles.month}>{title}</Text>
    <View style={styles.weekdays}>{['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((day, i) => <Text key={`${day}${i}`} style={styles.weekday}>{day}</Text>)}</View>
    <View style={styles.grid}>{cells.map((day, index) => {
      if (!day) return <View key={`blank-${index}`} style={styles.dayCell} />;
      const date = new Date(year, month, day);
      const done = completedDays.has(keyFor(date));
      const isToday = day === today.getDate();
      return <View key={day} style={styles.dayCell}><View style={[styles.dayCircle, done && styles.done, isToday && styles.today]}><Text style={[styles.dayText, done && styles.doneText]}>{day}</Text></View></View>;
    })}</View>
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.card, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: COLORS.border },
  title: { color: COLORS.text, fontSize: 18, fontWeight: '900' }, month: { color: COLORS.textSub, fontSize: 13, fontWeight: '700', textTransform: 'capitalize', marginTop: 4, marginBottom: 16 },
  weekdays: { flexDirection: 'row' }, weekday: { width: '14.285%', color: COLORS.textMuted, fontSize: 11, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.285%', alignItems: 'center', justifyContent: 'center', paddingVertical: 3 },
  dayCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  dayText: { color: COLORS.textSub, fontSize: 12, fontWeight: '700' }, done: { backgroundColor: COLORS.accent }, doneText: { color: '#FFFFFF' }, today: { borderWidth: 1, borderColor: COLORS.accent },
});
