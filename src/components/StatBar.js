import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const COLORS = {
  hunger: '#FF6B6B',
  happiness: '#FFD93D',
  energy: '#6BCB77',
  health: '#4D96FF',
};

export default function StatBar({ label, value, type, icon }) {
  const color = COLORS[type] || '#aaa';
  const pct = Math.max(0, Math.min(100, value));
  const barColor = pct > 50 ? color : pct > 25 ? '#FFA500' : '#FF4444';

  return (
    <View style={styles.container}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.barBg}>
        <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: barColor }]} />
      </View>
      <Text style={styles.value}>{Math.round(pct)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
    paddingHorizontal: 16,
  },
  icon: {
    fontSize: 16,
    width: 24,
  },
  label: {
    color: '#ccc',
    fontSize: 12,
    width: 40,
    marginRight: 6,
  },
  barBg: {
    flex: 1,
    height: 10,
    backgroundColor: '#333',
    borderRadius: 5,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 5,
  },
  value: {
    color: '#ccc',
    fontSize: 12,
    width: 28,
    textAlign: 'right',
    marginLeft: 6,
  },
});
