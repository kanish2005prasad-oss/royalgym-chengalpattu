import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Modal, TouchableOpacity } from 'react-native';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLORS } from '../theme/colors';
import { useFocusEffect } from '@react-navigation/native';
import { getMemberStatus } from '../utils/feeLogic';

export default function StatisticsScreen() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    monthlyTarget: 0,
    collected: 0,
    paidMembers: 0,
    overdueMembers: 0,
  });
  const [recentPayments, setRecentPayments] = useState([]);
  const [targetModalVisible, setTargetModalVisible] = useState(false);
  const [targetMembers, setTargetMembers] = useState([]);

  const fetchStats = async () => {
    try {
      const parseDate = (dateStr) => {
        if (!dateStr) return null;

        const cleaned = dateStr.trim();

        // Handle YYYY-MM-DD format (ISO)
        if (cleaned.includes('-')) {
          const d = new Date(cleaned);
          return isNaN(d.getTime()) ? null : d;
        }

        const parts = cleaned.split('/');
        if (parts.length !== 3) return null;

        const day   = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10);
        let   year  = parseInt(parts[2], 10);

        // Handle both "26" (2-digit) and "2026" (4-digit) year formats
        if (year < 100) year = 2000 + year;

        // month is 1-indexed in the string, 0-indexed in Date
        return new Date(year, month - 1, day);
      };

      const today = new Date();
      const currentMonth = today.getMonth();
      const currentYear  = today.getFullYear();

      // Fetch members for ratio & target
      const membersSnap = await getDocs(collection(db, 'members'));
      let paid = 0;
      let overdue = 0;
      let target = 0;
      const targetMembersList = [];

      membersSnap.docs.forEach(doc => {
        const data = doc.data();

        // Collection Ratio
        const { status } = getMemberStatus(data.dueDate || data.currentPlanPaidUntil);
        if (status === 'overdue') {
          overdue++;
        } else {
          paid++;
        }

        // Monthly Target — ONLY members whose dueDate is in the current month & year
        const dateStr = data.dueDate || data.currentPlanPaidUntil;
        if (!dateStr) return; // no date → skip

        const due = parseDate(dateStr);
        if (!due) return; // unparseable → skip

        const dueMonth = due.getMonth();   // 0-indexed
        const dueYear  = due.getFullYear();

        if (dueMonth === currentMonth && dueYear === currentYear) {
          let amount = 600; // default: 1 month gym-only
          const plan = data.plan || 'oneMonth';
          if (plan === 'threeMonth' || plan === '3months') amount = 1600;
          if (plan === 'sixMonth'   || plan === '6months') amount = 3300;
          if (data.cardio === true || data.cardioActive === true) amount += 200;

          target += amount;
          targetMembersList.push({
            id: doc.id,
            name: data.name,
            dueDate: data.dueDate,
            plan: data.plan || 'oneMonth',
            cardio: data.cardio || false,
            amount,
          });
        }
      });

      setTargetMembers(targetMembersList);

      // Fetch all payments for collected & recent txs
      const paymentsSnap = await getDocs(collection(db, 'payments'));
      let collected = 0;
      
      const currentMonthStr = new Date().toISOString().substring(0, 7); // "YYYY-MM"
      
      const allPayments = paymentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      allPayments.forEach(p => {
        if (p.paidOn && p.paidOn.startsWith(currentMonthStr)) {
          collected += p.amount;
        }
      });

      // Sort recent payments
      allPayments.sort((a, b) => {
        const dateA = a.createdAt?.toMillis() || 0;
        const dateB = b.createdAt?.toMillis() || 0;
        return dateB - dateA;
      });

      setStats({
        monthlyTarget: target,
        collected: collected,
        paidMembers: paid,
        overdueMembers: overdue
      });
      setRecentPayments(allPayments.slice(0, 10));

    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [])
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  const totalMembers = stats.paidMembers + stats.overdueMembers;
  const paidRatio = totalMembers === 0 ? 0 : Math.round((stats.paidMembers / totalMembers) * 100);

  return (
    <>
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Financial Overview</Text>
      </View>

      {/* Revenue Cards */}
      <View style={styles.revenueContainer}>
        <TouchableOpacity onPress={() => setTargetModalVisible(true)} style={{ flex: 1 }}>
          <View style={styles.revenueCard}>
            <Text style={styles.revenueLabel}>Monthly Target</Text>
            <Text style={styles.revenueValue}>₹{stats.monthlyTarget.toLocaleString()}</Text>
            <Text style={styles.tapHint}>Tap to view members</Text>
          </View>
        </TouchableOpacity>
        <View style={[styles.revenueCard, styles.revenueCardAlt]}>
          <Text style={styles.revenueLabel}>Collected</Text>
          <Text style={[styles.revenueValue, { color: COLORS.accent }]}>₹{stats.collected.toLocaleString()}</Text>
        </View>
      </View>

      {/* Ratio Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Collection Ratio</Text>
        <View style={styles.ratioBarContainer}>
          <View style={[styles.ratioBarPaid, { width: `${paidRatio}%` }]} />
          <View style={[styles.ratioBarOverdue, { width: `${100 - paidRatio}%` }]} />
        </View>
        <View style={styles.ratioLabels}>
          <View style={styles.ratioLegend}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.success }]} />
            <Text style={styles.legendText}>Paid ({stats.paidMembers})</Text>
          </View>
          <View style={styles.ratioLegend}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.danger }]} />
            <Text style={styles.legendText}>Overdue ({stats.overdueMembers})</Text>
          </View>
        </View>
      </View>

      {/* Recent Payments */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        {recentPayments.length === 0 ? (
          <Text style={styles.emptyText}>No recent transactions.</Text>
        ) : (
          recentPayments.map(payment => (
            <View key={payment.id} style={styles.txCard}>
              <View style={styles.txLeft}>
                <Text style={styles.txName}>{payment.memberName}</Text>
                <Text style={styles.txDate}>{payment.paidOn} • {payment.plan}</Text>
              </View>
              <Text style={styles.txAmount}>+₹{payment.amount}</Text>
            </View>
          ))
        )}
      </View>
      <View style={{ height: 40 }} />
    </ScrollView>

    {/* Monthly Target Modal */}
    <Modal
      visible={targetModalVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setTargetModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>

          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>Due This Month</Text>
              <Text style={styles.modalSubtitle}>
                {new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setTargetModalVisible(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalList}>
            {targetMembers.length === 0 ? (
              <Text style={styles.emptyText}>No dues this month</Text>
            ) : (
              targetMembers.map((member, index) => (
                <View key={member.id || index} style={styles.modalMemberRow}>
                  <View style={styles.modalMemberLeft}>
                    <Text style={styles.modalMemberName}>{member.name}</Text>
                    <Text style={styles.modalMemberDate}>Due: {member.dueDate}</Text>
                    <View style={styles.badgeRow}>
                      <View style={styles.planBadge}>
                        <Text style={styles.planBadgeText}>
                          {member.plan === 'threeMonth' || member.plan === '3months'
                            ? '3 Months'
                            : member.plan === 'sixMonth' || member.plan === '6months'
                              ? '6 Months'
                              : '1 Month'}
                        </Text>
                      </View>
                      {member.cardio && (
                        <View style={styles.cardioBadge}>
                          <Text style={styles.cardioBadgeText}>Cardio</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Text style={styles.modalMemberAmount}>₹{member.amount}</Text>
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.modalFooter}>
            <Text style={styles.modalFooterLabel}>Total Target</Text>
            <Text style={styles.modalFooterAmount}>₹{stats.monthlyTarget.toLocaleString()}</Text>
          </View>

        </View>
      </View>
    </Modal>
    </>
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
    padding: 20,
    paddingTop: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  revenueContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 16,
    marginBottom: 20,
  },
  revenueCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  revenueCardAlt: {
    borderColor: COLORS.accent,
    borderWidth: 1,
  },
  revenueLabel: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginBottom: 8,
  },
  revenueValue: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  ratioBarContainer: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 16,
  },
  ratioBarPaid: {
    backgroundColor: COLORS.success,
    height: '100%',
  },
  ratioBarOverdue: {
    backgroundColor: COLORS.danger,
    height: '100%',
  },
  ratioLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ratioLegend: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  legendText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  section: {
    paddingHorizontal: 16,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  txCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.success,
  },
  txLeft: {
    flex: 1,
  },
  txName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  txDate: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  txAmount: {
    color: COLORS.success,
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  tapHint: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: 30,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  modalClose: {
    color: COLORS.textSecondary,
    fontSize: 18,
    padding: 4,
  },
  modalList: {
    padding: 16,
  },
  modalMemberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalMemberLeft: {
    flex: 1,
  },
  modalMemberName: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  modalMemberDate: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginBottom: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  planBadge: {
    backgroundColor: '#1a1a2e',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  planBadgeText: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  cardioBadge: {
    backgroundColor: '#2a1f00',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  cardioBadgeText: {
    color: COLORS.accent,
    fontSize: 11,
  },
  modalMemberAmount: {
    color: COLORS.accent,
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  modalFooterLabel: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalFooterAmount: {
    color: COLORS.accent,
    fontSize: 20,
    fontWeight: 'bold',
  },
});
