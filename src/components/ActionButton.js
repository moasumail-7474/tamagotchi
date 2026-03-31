import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

export default function ActionButton({ icon, label, onPress, disabled, color = '#444' }) {
  return (
    <TouchableOpacity
      style={[styles.btn, { backgroundColor: disabled ? '#222' : color }, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.label, disabled && styles.disabledText]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    borderRadius: 16,
    width: 72,
    height: 72,
    margin: 6,
  },
  disabled: {
    opacity: 0.4,
  },
  icon: {
    fontSize: 28,
  },
  label: {
    color: '#fff',
    fontSize: 11,
    marginTop: 2,
    fontWeight: '600',
  },
  disabledText: {
    color: '#666',
  },
});
