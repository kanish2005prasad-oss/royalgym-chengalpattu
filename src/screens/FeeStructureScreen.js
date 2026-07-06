import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { COLORS } from '../theme/colors';

export default function FeeStructureScreen({ navigation }) {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Membership Plans</Text>
        <Text style={styles.subtitle}>Royal Gym Chengalpattu Official Fee Structure</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.planTitle}>1 MONTH</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Gym Only</Text>
          <Text style={styles.price}>₹600</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Gym + Cardio</Text>
          <Text style={styles.price}>₹800</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.planTitle}>3 MONTHS</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Gym Only</Text>
          <Text style={styles.price}>₹1600</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Gym + Cardio</Text>
          <Text style={styles.price}>₹2200</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.planTitle}>6 MONTHS</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Gym Only</Text>
          <Text style={styles.price}>₹3300</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Gym + Cardio</Text>
          <Text style={styles.price}>₹4500</Text>
        </View>
      </View>

      <View style={[styles.section, styles.highlightSection]}>
        <Text style={[styles.planTitle, { color: COLORS.accent }]}>First Month (New Joiners)</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Gym Only</Text>
          <Text style={styles.priceHighlight}>₹700</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Gym + Cardio</Text>
          <Text style={styles.priceHighlight}>₹900</Text>
        </View>
        <Text style={styles.noteText}>*Includes admission fee</Text>
      </View>

      <View style={styles.footerInfo}>
        <Text style={styles.footerText}>Cardio Add-on: +₹200 / month</Text>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
  },
  header: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.accent,
    letterSpacing: 1,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  highlightSection: {
    borderColor: COLORS.accent,
    backgroundColor: 'rgba(255, 215, 0, 0.05)',
  },
  planTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    letterSpacing: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 16,
  },
  price: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
  },
  priceHighlight: {
    color: COLORS.accent,
    fontSize: 18,
    fontWeight: 'bold',
  },
  noteText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 8,
  },
  footerInfo: {
    marginTop: 16,
    padding: 16,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 8,
    alignItems: 'center',
  },
  footerText: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: 'bold',
  }
});
