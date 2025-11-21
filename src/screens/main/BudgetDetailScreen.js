import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { formatCurrency, formatDateTime } from '../../utils/formatCurrency';

const BudgetDetailScreen = ({ route, navigation }) => {
  const { budget } = route.params || {};

  const getPeriodName = (period) => {
    const periods = {
      daily: 'Hàng ngày',
      weekly: 'Hàng tuần',
      monthly: 'Hàng tháng',
      yearly: 'Hàng năm'
    };
    return periods[period] || period;
  };

  const calculateRemaining = () => {
    return (budget?.amount || 0) - (budget?.spent || 0);
  };

  const calculatePercentage = () => {
    if (!budget?.amount) return 0;
    return Math.round(((budget?.spent || 0) / budget.amount) * 100);
  };

  const isOverBudget = () => {
    return (budget?.spent || 0) > (budget?.amount || 0);
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>← Quay lại</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Chi tiết ngân sách</Text>
        <View style={{ width: 80 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {!budget ? (
          <Text style={styles.empty}>Không tìm thấy ngân sách</Text>
        ) : (
          <>
            {/* Summary Card */}
            <View style={styles.summaryCard}>
              <Text style={styles.budgetName}>{budget.name}</Text>
              <Text style={styles.periodText}>{getPeriodName(budget.period)}</Text>
              
              <View style={styles.amountRow}>
                <Text style={styles.amountLabel}>Tổng số tiền</Text>
                <Text style={styles.amountValue}>{formatCurrency(budget.amount)}</Text>
              </View>
              
              <View style={styles.amountRow}>
                <Text style={styles.amountLabel}>Đã chi</Text>
                <Text style={[styles.amountValue, styles.spentValue]}>
                  {formatCurrency(budget.spent || 0)}
                </Text>
              </View>
              
              <View style={styles.amountRow}>
                <Text style={styles.amountLabel}>Còn lại</Text>
                <Text style={[
                  styles.amountValue,
                  isOverBudget() ? styles.overBudget : styles.remaining
                ]}>
                  {formatCurrency(calculateRemaining())}
                </Text>
              </View>

              {/* Progress Bar */}
              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { 
                        width: `${Math.min(calculatePercentage(), 100)}%`,
                        backgroundColor: isOverBudget() ? '#ef4444' : '#667eea'
                      }
                    ]} 
                  />
                </View>
                <Text style={styles.progressText}>{calculatePercentage()}%</Text>
              </View>
            </View>

            {/* Details Card */}
            <View style={styles.detailsCard}>
              <Text style={styles.sectionTitle}>Thông tin chi tiết</Text>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Ví</Text>
                <Text style={styles.detailValue}>
                  {budget.wallet?.icon} {budget.wallet?.name}
                </Text>
              </View>

              {budget.category && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Danh mục</Text>
                  <Text style={styles.detailValue}>
                    {budget.category?.icon} {budget.category?.name}
                  </Text>
                </View>
              )}

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Ngày bắt đầu</Text>
                <Text style={styles.detailValue}>{formatDateTime(budget.startDate)}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Ngày kết thúc</Text>
                <Text style={styles.detailValue}>{formatDateTime(budget.endDate)}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Ngưỡng cảnh báo</Text>
                <Text style={styles.detailValue}>{budget.alertThreshold}%</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Cảnh báo</Text>
                <Text style={styles.detailValue}>
                  {budget.isAlertEnabled ? '✅ Đã bật' : '❌ Đã tắt'}
                </Text>
              </View>

              {budget.description && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Mô tả</Text>
                  <Text style={styles.detailValue}>{budget.description}</Text>
                </View>
              )}
            </View>

            {/* Warning if over budget */}
            {isOverBudget() && (
              <View style={styles.warningCard}>
                <Text style={styles.warningIcon}>⚠️</Text>
                <Text style={styles.warningText}>
                  Bạn đã vượt ngân sách {Math.abs(calculatePercentage() - 100)}%
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: { padding: 10 },
  backButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  title: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  content: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  empty: { textAlign: 'center', color: '#666', marginTop: 20 },
  summaryCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  budgetName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  periodText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  amountLabel: {
    fontSize: 16,
    color: '#666',
  },
  amountValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  spentValue: {
    color: '#f59e0b',
  },
  remaining: {
    color: '#22c55e',
  },
  overBudget: {
    color: '#ef4444',
  },
  progressContainer: {
    marginTop: 16,
  },
  progressBar: {
    height: 12,
    backgroundColor: '#e5e7eb',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  progressText: {
    textAlign: 'right',
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
  },
  detailsCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
  warningCard: {
    backgroundColor: '#fef3c7',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  warningIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#92400e',
  },
});

export default BudgetDetailScreen;

