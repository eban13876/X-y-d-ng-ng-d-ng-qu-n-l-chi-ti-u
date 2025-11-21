import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import api from '../../config/api';

const { width } = Dimensions.get('window');

const ReportScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('monthly');
  const [budgetWallets, setBudgetWallets] = useState([]);
  const [spendingBudget, setSpendingBudget] = useState(null);

  useEffect(() => {
    fetchStats();
    fetchBudgetWallets();
  }, [selectedPeriod]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await api.get('/transactions/stats/overview');
      if (response.data.success) {
        setStats(response.data.stats);
      }
    } catch (error) {
      console.log('Error fetching stats:', error);
      Alert.alert('Lỗi', 'Không thể tải báo cáo');
    } finally {
      setLoading(false);
    }
  };

  const fetchBudgetWallets = async () => {
    try {
      // Fetch spending budget
      const budgetRes = await api.get('/spending-budget/current');
      if (budgetRes.data.success) {
        setSpendingBudget(budgetRes.data.spendingBudget);
      }

      // Fetch budget wallets
      const walletsRes = await api.get('/spending-budget/budget-wallets');
      if (walletsRes.data.success) {
        setBudgetWallets(walletsRes.data.budgetWallets || []);
      }
    } catch (error) {
      console.log('Error fetching budget wallets:', error);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const getPeriodName = (period) => {
    const periods = {
      daily: 'Hôm nay',
      weekly: 'Tuần này',
      monthly: 'Tháng này',
      yearly: 'Năm nay'
    };
    return periods[period] || period;
  };

  const getCycleName = (cycle) => {
    const names = {
      none: 'Không chu kỳ',
      daily: 'Chu kỳ ngày',
      weekly: 'Chu kỳ tuần',
      monthly: 'Chu kỳ tháng',
      yearly: 'Chu kỳ năm'
    };
    return names[cycle] || 'Không chu kỳ';
  };

  const getTotalBudgetWallets = () => {
    return budgetWallets.reduce((sum, wallet) => sum + wallet.balance, 0);
  };

  const getWalletsByCycle = () => {
    const byCycle = {
      none: [],
      daily: [],
      weekly: [],
      monthly: [],
      yearly: []
    };
    budgetWallets.forEach(wallet => {
      const cycle = wallet.allocationCycle || 'none';
      byCycle[cycle].push(wallet);
    });
    return byCycle;
  };

  const renderPeriodSelector = () => (
    <View style={styles.periodSelector}>
      {['daily', 'weekly', 'monthly', 'yearly'].map((period) => (
        <TouchableOpacity
          key={period}
          style={[
            styles.periodButton,
            selectedPeriod === period && styles.periodButtonActive
          ]}
          onPress={() => setSelectedPeriod(period)}
        >
          <Text style={[
            styles.periodButtonText,
            selectedPeriod === period && styles.periodButtonTextActive
          ]}>
            {getPeriodName(period)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderSpendingBudgetCard = () => {
    if (!spendingBudget) return null;

    return (
      <View style={styles.overviewCard}>
        <Text style={styles.cardTitle}>📊 Chi tiêu tháng này</Text>
        <View style={styles.budgetSummary}>
          <View style={styles.budgetRow}>
            <Text style={styles.budgetLabel}>Tổng ngân sách:</Text>
            <Text style={styles.budgetValue}>{formatCurrency(spendingBudget.totalAmount)}</Text>
          </View>
          <View style={styles.budgetRow}>
            <Text style={styles.budgetLabel}>Đã chi:</Text>
            <Text style={[styles.budgetValue, { color: '#F44336' }]}>
              {formatCurrency(spendingBudget.spent)}
            </Text>
          </View>
          <View style={styles.budgetRow}>
            <Text style={styles.budgetLabel}>Còn lại:</Text>
            <Text style={[styles.budgetValue, { color: '#4CAF50', fontWeight: 'bold' }]}>
              {formatCurrency(spendingBudget.remaining)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderBudgetWalletsCard = () => {
    if (budgetWallets.length === 0) {
      return (
        <View style={styles.overviewCard}>
          <Text style={styles.cardTitle}>💰 Ví danh mục</Text>
          <Text style={styles.emptyText}>Chưa có ví danh mục nào</Text>
        </View>
      );
    }

    const totalBalance = getTotalBudgetWallets();

    return (
      <View style={styles.overviewCard}>
        <Text style={styles.cardTitle}>💰 Ví danh mục chi tiết</Text>
        
        {/* Total */}
        <View style={styles.totalSection}>
          <Text style={styles.totalLabel}>Tổng số dư tất cả ví:</Text>
          <Text style={styles.totalValue}>{formatCurrency(totalBalance)}</Text>
        </View>

        {/* All Wallets */}
        <View style={styles.walletsList}>
          {budgetWallets.map((wallet, index) => (
            <View key={wallet._id} style={styles.walletItem}>
              <View style={styles.walletHeader}>
                <View style={styles.walletLeft}>
                  <Text style={styles.walletIcon}>{wallet.icon}</Text>
                  <View>
                    <Text style={styles.walletName}>{wallet.name}</Text>
                    {wallet.allocationCycle && wallet.allocationCycle !== 'none' && (
                      <Text style={styles.walletCycle}>
                        {getCycleName(wallet.allocationCycle)}
                      </Text>
                    )}
                  </View>
                </View>
                <View style={styles.walletRight}>
                  <Text style={[
                    styles.walletBalance,
                    { color: wallet.balance > 0 ? '#22c55e' : wallet.balance === 0 ? '#666' : '#ef4444' }
                  ]}>
                    {formatCurrency(wallet.balance)}
                  </Text>
                  {wallet.balance === 0 && (
                    <Text style={styles.walletStatus}>Chưa phân bổ</Text>
                  )}
                  {wallet.balance > 0 && (
                    <Text style={styles.walletStatus}>Còn lại</Text>
                  )}
                </View>
              </View>
              {/* Cycle Info */}
              {wallet.allocationCycle !== 'none' && wallet.cycleLimit > 0 && (
                <View style={styles.cycleInfo}>
                  <Text style={styles.cycleLabel}>Giới hạn chu kỳ:</Text>
                  <Text style={styles.cycleValue}>{formatCurrency(wallet.cycleLimit)}</Text>
                </View>
              )}
              {wallet.allocationCycle !== 'none' && wallet.cycleSpent > 0 && (
                <View style={styles.cycleInfo}>
                  <Text style={styles.cycleLabel}>Đã chi trong chu kỳ:</Text>
                  <Text style={[
                    styles.cycleValue,
                    { color: wallet.cycleSpent > wallet.cycleLimit ? '#ef4444' : '#666' }
                  ]}>
                    {formatCurrency(wallet.cycleSpent)}
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderWalletsByCycleCard = () => {
    if (budgetWallets.length === 0) return null;

    const walletsByCycle = getWalletsByCycle();
    const cycles = ['daily', 'weekly', 'monthly', 'yearly', 'none'];

    return (
      <View style={styles.overviewCard}>
        <Text style={styles.cardTitle}>📅 Thống kê theo chu kỳ</Text>
        
        {cycles.map(cycle => {
          const walletsInCycle = walletsByCycle[cycle];
          if (walletsInCycle.length === 0) return null;

          const totalInCycle = walletsInCycle.reduce((sum, w) => sum + w.balance, 0);

          return (
            <View key={cycle} style={styles.cycleSection}>
              <Text style={styles.cycleSectionTitle}>{getCycleName(cycle)}</Text>
              <View style={styles.cycleSummary}>
                <Text style={styles.cycleSummaryLabel}>
                  Số ví: {walletsInCycle.length}
                </Text>
                <Text style={styles.cycleSummaryValue}>
                  Tổng còn lại: {formatCurrency(totalInCycle)}
                </Text>
              </View>
              {walletsInCycle.map(wallet => (
                <View key={wallet._id} style={styles.miniWalletItem}>
                  <Text style={styles.miniWalletIcon}>{wallet.icon}</Text>
                  <Text style={styles.miniWalletName}>{wallet.name}</Text>
                  <Text style={styles.miniWalletBalance}>
                    {formatCurrency(wallet.balance)}
                  </Text>
                </View>
              ))}
            </View>
          );
        })}
      </View>
    );
  };

  const renderCategoryChart = () => {
    if (!stats || !stats.categoryStats) return null;

    return (
      <View style={styles.chartCard}>
        <Text style={styles.cardTitle}>Chi tiêu theo danh mục</Text>
        {stats.categoryStats.slice(0, 5).map((item, index) => (
          <View key={index} style={styles.categoryItem}>
            <View style={styles.categoryInfo}>
              <Text style={styles.categoryName}>{item.category}</Text>
              <Text style={styles.categoryAmount}>
                {formatCurrency(item.total)}
              </Text>
            </View>
            <View style={styles.categoryBar}>
              <View
                style={[
                  styles.categoryBarFill,
                  {
                    width: `${(item.total / stats.expense.total) * 100}%`,
                    backgroundColor: `hsl(${index * 60}, 70%, 50%)`
                  }
                ]}
              />
            </View>
            <Text style={styles.categoryCount}>
              {item.count} giao dịch
            </Text>
          </View>
        ))}
      </View>
    );
  };

  const renderMonthlyTrend = () => {
    if (!stats || !stats.monthlyTrend) return null;

    return (
      <View style={styles.chartCard}>
        <Text style={styles.cardTitle}>Xu hướng hàng tháng</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.trendContainer}>
            {stats.monthlyTrend.map((item, index) => (
              <View key={index} style={styles.trendItem}>
                <Text style={styles.trendMonth}>
                  {item._id.month}/{item._id.year}
                </Text>
                <View style={styles.trendBar}>
                  <View
                    style={[
                      styles.trendBarFill,
                      {
                        height: `${Math.max((item.total / Math.max(...stats.monthlyTrend.map(t => t.total))) * 100, 10)}%`,
                        backgroundColor: item._id.type === 'income' ? '#4CAF50' : '#F44336'
                      }
                    ]}
                  />
                </View>
                <Text style={styles.trendAmount}>
                  {formatCurrency(item.total)}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderQuickActions = () => (
    <View style={styles.actionsCard}>
      <Text style={styles.cardTitle}>Thao tác nhanh</Text>
      <View style={styles.actionsGrid}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Transaction')}
        >
          <Text style={styles.actionIcon}>📝</Text>
          <Text style={styles.actionText}>Xem giao dịch</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Budget')}
        >
          <Text style={styles.actionIcon}>💰</Text>
          <Text style={styles.actionText}>Danh mục ví</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Category')}
        >
          <Text style={styles.actionIcon}>📁</Text>
          <Text style={styles.actionText}>Danh mục</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => Alert.alert('Thông báo', 'Tính năng đang phát triển')}
        >
          <Text style={styles.actionIcon}>📊</Text>
          <Text style={styles.actionText}>Xuất báo cáo</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.container}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← Quay lại</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Báo cáo thống kê</Text>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={fetchStats}
        >
          <Text style={styles.refreshButtonText}>🔄</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {renderSpendingBudgetCard()}
        {renderBudgetWalletsCard()}
        {renderWalletsByCycleCard()}
        {renderQuickActions()}
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    padding: 10,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  refreshButton: {
    padding: 10,
  },
  refreshButtonText: {
    color: 'white',
    fontSize: 20,
  },
  content: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  periodSelector: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#f8f9fa',
  },
  periodButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
    marginRight: 10,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  periodButtonActive: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  periodButtonText: {
    fontSize: 12,
    color: '#333',
  },
  periodButtonTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  overviewCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3,
  },
  budgetSummary: {
    marginTop: 10,
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  budgetLabel: {
    fontSize: 14,
    color: '#666',
  },
  budgetValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 14,
    marginTop: 10,
  },
  totalSection: {
    backgroundColor: '#eff6ff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  totalLabel: {
    fontSize: 14,
    color: '#1e40af',
    marginBottom: 8,
  },
  totalValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e3a8a',
  },
  walletsList: {
    marginTop: 10,
  },
  walletItem: {
    backgroundColor: '#f9fafb',
    padding: 15,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  walletLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  walletIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  walletName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  walletCycle: {
    fontSize: 11,
    color: '#667eea',
    fontWeight: '500',
  },
  walletRight: {
    alignItems: 'flex-end',
  },
  walletBalance: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  walletStatus: {
    fontSize: 11,
    color: '#999',
  },
  cycleInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  cycleLabel: {
    fontSize: 12,
    color: '#666',
  },
  cycleValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  cycleSection: {
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  cycleSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: 10,
  },
  cycleSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#eff6ff',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  cycleSummaryLabel: {
    fontSize: 13,
    color: '#1e40af',
  },
  cycleSummaryValue: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1e3a8a',
  },
  miniWalletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: 'white',
    borderRadius: 8,
    marginBottom: 6,
  },
  miniWalletIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  miniWalletName: {
    flex: 1,
    fontSize: 13,
    color: '#333',
  },
  miniWalletBalance: {
    fontSize: 13,
    fontWeight: '600',
    color: '#22c55e',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  overviewGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  overviewItem: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
  },
  overviewValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
    textAlign: 'center',
  },
  overviewLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
    textAlign: 'center',
  },
  overviewCount: {
    fontSize: 10,
    color: '#999',
    textAlign: 'center',
  },
  chartCard: {
    backgroundColor: 'white',
    margin: 20,
    marginTop: 0,
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  categoryItem: {
    marginBottom: 15,
  },
  categoryInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  categoryAmount: {
    fontSize: 14,
    color: '#666',
  },
  categoryBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginBottom: 5,
  },
  categoryBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  categoryCount: {
    fontSize: 12,
    color: '#999',
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingVertical: 10,
  },
  trendItem: {
    alignItems: 'center',
    marginRight: 15,
    minWidth: 60,
  },
  trendMonth: {
    fontSize: 10,
    color: '#666',
    marginBottom: 5,
  },
  trendBar: {
    width: 20,
    height: 100,
    backgroundColor: '#e0e0e0',
    borderRadius: 10,
    marginBottom: 5,
    justifyContent: 'flex-end',
  },
  trendBarFill: {
    width: '100%',
    borderRadius: 10,
  },
  trendAmount: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
  },
  actionsCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginBottom: 10,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
  },
});

export default ReportScreen;
