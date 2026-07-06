import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLORS } from '../theme/colors';
import { Search, AlertCircle, Clock, Users } from 'lucide-react-native';
import { calculateOverdueAmount, parseDate } from '../utils/feeLogic';

export default function DashboardScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState([]);
  const [overdueMembers, setOverdueMembers] = useState([]);
  const [dueSoonMembers, setDueSoonMembers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'members'), (snapshot) => {
      const allMembers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      const overdue = [];
      const dueSoon = [];

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const nextWeek = new Date(today);
      nextWeek.setDate(today.getDate() + 7);

      allMembers.forEach(m => {
        const dateStr = m.dueDate || m.currentPlanPaidUntil;
        if (!dateStr) return; // Ignore if no date set

        const memberDueDate = parseDate(dateStr);
        if (!memberDueDate) return; // skip members with unparseable dates
        memberDueDate.setHours(0, 0, 0, 0);

        if (memberDueDate < today) {
          overdue.push(m);
        } else if (memberDueDate <= nextWeek) {
          // Calculate days left to pass it downstream
          const diffTime = memberDueDate.getTime() - today.getTime();
          const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          dueSoon.push({ ...m, calculatedDaysLeft: daysLeft });
        }
      });

      setMembers(allMembers);
      setOverdueMembers(overdue);
      setDueSoonMembers(dueSoon);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching dashboard data:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const getTodayDateString = () => {
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    return new Date().toLocaleDateString('en-US', options);
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.logoText}>ROYAL GYM CHENGALPATTU</Text>
          <Text style={styles.dateText}>{getTodayDateString()}</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Users color={COLORS.accent} size={24} />
          <Text style={styles.statNumber}>{members.length}</Text>
          <Text style={styles.statLabel}>Total Members</Text>
        </View>
        <View style={styles.statCard}>
          <AlertCircle color={COLORS.danger} size={24} />
          <Text style={[styles.statNumber, { color: COLORS.danger }]}>{overdueMembers.length}</Text>
          <Text style={styles.statLabel}>Overdue</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.searchBar}
        onPress={() => navigation.navigate('Members', { focusSearch: true })}
      >
        <Search color={COLORS.textSecondary} size={20} />
        <Text style={styles.searchText}>Search members...</Text>
      </TouchableOpacity>

      {overdueMembers.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AlertCircle color={COLORS.danger} size={20} />
            <Text style={[styles.sectionTitle, { color: COLORS.danger }]}>Payment Overdue</Text>
          </View>

          {overdueMembers.map(member => {
            const { months, amount } = calculateOverdueAmount(member);
            return (
              <TouchableOpacity
                key={member.id}
                style={styles.memberCard}
                onPress={() => navigation.navigate('MemberDetail', { memberId: member.id })}
              >
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{member.name}</Text>
                  <Text style={styles.memberSub}>Due: {member.dueDate || member.currentPlanPaidUntil} ({months} month(s) overdue)</Text>
                </View>
                <View style={styles.amountBadgeOverdue}>
                  <Text style={styles.amountTextOverdue}>₹{amount}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {dueSoonMembers.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Clock color={COLORS.warning} size={20} />
            <Text style={[styles.sectionTitle, { color: COLORS.warning }]}>Due Soon</Text>
          </View>

          {dueSoonMembers.map(member => {
            return (
              <TouchableOpacity
                key={member.id}
                style={styles.memberCard}
                onPress={() => navigation.navigate('MemberDetail', { memberId: member.id })}
              >
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{member.name}</Text>
                  <Text style={styles.memberSub}>Due: {member.dueDate || member.currentPlanPaidUntil} (in {member.calculatedDaysLeft} days)</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {overdueMembers.length === 0 && dueSoonMembers.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>All payments are up to date! 🎉</Text>
        </View>
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 40,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.accent,
    letterSpacing: 1,
  },
  dateText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 20,
    gap: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginTop: 8,
  },
  statLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    marginHorizontal: 16,
    paddingHorizontal: 16,
    height: 50,
    borderRadius: 8,
    marginBottom: 24,
  },
  searchText: {
    color: COLORS.textSecondary,
    marginLeft: 12,
    fontSize: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  memberCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.border,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  memberSub: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  amountBadgeOverdue: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  amountTextOverdue: {
    color: COLORS.danger,
    fontWeight: 'bold',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    color: COLORS.textSecondary,
    fontSize: 16,
  }
});
