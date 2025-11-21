import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import api from '../../config/api';
import { formatCurrency } from '../../utils/formatCurrency';

const HomeScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const [bankWallet, setBankWallet] = useState(null);
  const [spendingBudget, setSpendingBudget] = useState(null);
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [budgetWallets, setBudgetWallets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      fetchData();
      fetchUnreadCount();
    }, [])
  );

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch bank wallet
      const walletsRes = await api.get('/wallets');
      if (walletsRes.data.success) {
        const bank = walletsRes.data.wallets.find(w => w.type === 'bank' && w.isDefaultBank);
        setBankWallet(bank);
      }

      // Fetch spending budget and category breakdown
      const spendingRes = await api.get('/spending-budget/current');
      if (spendingRes.data.success) {
        setSpendingBudget(spendingRes.data.spendingBudget);
        setCategoryBreakdown(spendingRes.data.categoryBreakdown || []);
      }

      // Fetch budget wallets
      try {
        const budgetWalletsRes = await api.get('/spending-budget/budget-wallets');
        if (budgetWalletsRes.data.success) {
          setBudgetWallets(budgetWalletsRes.data.budgetWallets || []);
        }
      } catch (error) {
        // Budget wallets might not exist yet
        setBudgetWallets([]);
      }
    } catch (error) {
      console.log('Error fetching home data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const response = await api.get('/notifications/unread-count');
      if (response.data.success) {
        setUnreadCount(response.data.count);
      }
    } catch (error) {
      console.log('Error fetching unread count:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.container}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#667eea']}
            tintColor="white"
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.welcomeText}>Chào mừng!</Text>
            <Text style={styles.userName}>{user?.name}</Text>
          </View>
          <TouchableOpacity 
            style={styles.notificationButton}
            onPress={() => navigation.navigate('NotificationCenter')}
          >
            <Text style={styles.notificationIcon}>🔔</Text>
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="white" />
          </View>
        ) : (
          <>
            {/* Spending Budget Card */}
            {spendingBudget ? (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Tổng quan chi tiêu</Text>
                  <View style={styles.headerButtons}>
                    <TouchableOpacity 
                      style={styles.addMoneyButton}
                      onPress={() => navigation.navigate('AddSpendingBudget')}
                    >
                      <Text style={styles.addMoneyButtonText}>+ Thêm tiền</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => navigation.navigate('SpendingBudget')}>
                      <Text style={styles.editButton}>Sửa</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.spendingContainer}>
                  <View style={styles.spendingRow}>
                    <Text style={styles.spendingLabel}>Chi tiêu tháng này:</Text>
                    <Text style={styles.spendingTotal}>{formatCurrency(spendingBudget.remaining)}</Text>
                  </View>
                  <View style={styles.progressBar}>
                    <View 
                      style={[
                        styles.progressFill, 
                        { width: `${Math.min((spendingBudget.spent / spendingBudget.totalAmount) * 100, 100)}%` }
                      ]} 
                    />
                  </View>
                  <View style={styles.spendingRow}>
                    <Text style={styles.spendingSpent}>Đã chi: {formatCurrency(spendingBudget.spent)}</Text>
                  </View>
                </View>

                {/* Category Breakdown */}
                {categoryBreakdown.length > 0 && (
                  <View style={styles.breakdownContainer}>
                    <Text style={styles.breakdownTitle}>Chi tiết theo danh mục:</Text>
                    {categoryBreakdown.slice(0, 5).map((cat) => (
                      <View key={cat._id} style={styles.breakdownRow}>
                        <Text style={styles.breakdownCategory}>
                          {cat.icon} {cat.name}
                        </Text>
                        <Text style={styles.breakdownAmount}>{formatCurrency(cat.total)}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ) : (
              <TouchableOpacity 
                style={styles.card}
                onPress={() => navigation.navigate('SpendingBudget')}
              >
                <Text style={styles.cardTitle}>Tổng quan chi tiêu</Text>
                <Text style={styles.emptyText}>Chưa thiết lập chi tiêu tháng này</Text>
                <Text style={styles.setupButton}>Nhấn để thiết lập →</Text>
              </TouchableOpacity>
            )}

            {/* Budget Wallets Card */}
            {budgetWallets.length > 0 && (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>💰 Ví chi tiêu</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('AllocateBudget')}>
                    <Text style={styles.editButton}>Phân bổ →</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.budgetWalletsContainer}>
                  {budgetWallets.slice(0, 6).map((wallet) => {
                    // Check if wallet has overspent in cycle
                    const hasOverspent = wallet.alertOnOverspend && 
                                        wallet.allocationCycle !== 'none' && 
                                        wallet.cycleLimit > 0 && 
                                        wallet.cycleSpent > wallet.cycleLimit;
                    
                    // Check if wallet is empty (balance = 0)
                    const isEmpty = wallet.balance === 0;
                    
                    // Determine background color
                    let itemStyle = styles.budgetWalletItem;
                    if (hasOverspent) {
                      itemStyle = [styles.budgetWalletItem, styles.budgetWalletItemOverspent];
                    } else if (isEmpty) {
                      itemStyle = [styles.budgetWalletItem, styles.budgetWalletItemEmpty];
                    }
                    
                    return (
                      <TouchableOpacity
                        key={wallet._id}
                        style={itemStyle}
                        onPress={() => navigation.navigate('WalletDetail', { wallet })}
                      >
                        <Text style={styles.budgetWalletIcon}>{wallet.icon}</Text>
                        <Text style={styles.budgetWalletName} numberOfLines={1}>{wallet.name}</Text>
                        <Text style={[
                          styles.budgetWalletBalance,
                          hasOverspent && styles.budgetWalletBalanceOverspent,
                          isEmpty && styles.budgetWalletBalanceEmpty
                        ]}>
                          {formatCurrency(wallet.balance)}
                        </Text>
                        {hasOverspent && (
                          <Text style={styles.overspentBadge}>⚠️</Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {budgetWallets.length > 6 && (
                  <TouchableOpacity 
                    style={styles.viewAllButton}
                    onPress={() => navigation.navigate('Wallet')}
                  >
                    <Text style={styles.viewAllText}>Xem tất cả ({budgetWallets.length}) →</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Bank Wallet Card */}
            {bankWallet && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Tài khoản ngân hàng</Text>
                <View style={styles.bankRow}>
                  <View>
                    <Text style={styles.bankProvider}>🏦 {bankWallet.bankProvider}</Text>
                    {bankWallet.accountNumber && (
                      <Text style={styles.accountNumber}>STK: {bankWallet.accountNumber}</Text>
                    )}
                  </View>
                  <Text style={styles.bankBalance}>
                    {formatCurrency(bankWallet.balance)}
                  </Text>
                </View>
              </View>
            )}
          </>
        )}

        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Thao tác nhanh</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('Transaction')}
            >
              <Text style={styles.actionIcon}>📝</Text>
              <Text style={styles.actionText}>Giao dịch</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('Wallet')}
            >
              <Text style={styles.actionIcon}>💳</Text>
              <Text style={styles.actionText}>Ví</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('Report')}
            >
              <Text style={styles.actionIcon}>📊</Text>
              <Text style={styles.actionText}>Báo cáo</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('Notebook')}
            >
              <Text style={styles.actionIcon}>📓</Text>
              <Text style={styles.actionText}>Sổ tay ghi chú</Text>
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
              onPress={() => navigation.navigate('CreateTransaction')}
            >
              <Text style={styles.actionIcon}>➕</Text>
              <Text style={styles.actionText}>Thêm giao dịch</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('Profile')}
            >
              <Text style={styles.actionIcon}>👤</Text>
              <Text style={styles.actionText}>Hồ sơ</Text>
            </TouchableOpacity>
            {user?.role === 'admin' && (
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => navigation.navigate('AdminDashboard')}
              >
                <Text style={styles.actionIcon}>👑</Text>
                <Text style={styles.actionText}>Admin</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Đăng xuất</Text>
        </TouchableOpacity>
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 30,
    marginTop: 50,
  },
  notificationButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notificationIcon: {
    fontSize: 20,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: '#667eea',
  },
  badgeText: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
  },
  welcomeText: {
    fontSize: 24,
    color: 'white',
    fontWeight: '300',
  },
  userName: {
    fontSize: 32,
    color: 'white',
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  addMoneyButton: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
  },
  addMoneyButtonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  editButton: {
    color: '#667eea',
    fontSize: 14,
    fontWeight: '600',
  },
  spendingContainer: {
    marginBottom: 15,
  },
  spendingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  spendingLabel: {
    fontSize: 14,
    color: '#666',
  },
  spendingTotal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#667eea',
  },
  spendingSpent: {
    fontSize: 13,
    color: '#ef4444',
  },
  spendingRemaining: {
    fontSize: 13,
    color: '#22c55e',
  },
  progressBar: {
    height: 10,
    backgroundColor: '#e5e7eb',
    borderRadius: 5,
    overflow: 'hidden',
    marginVertical: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#667eea',
    borderRadius: 5,
  },
  breakdownContainer: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 15,
    marginTop: 10,
  },
  breakdownTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  breakdownCategory: {
    fontSize: 13,
    color: '#666',
  },
  breakdownAmount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 10,
  },
  setupButton: {
    fontSize: 14,
    color: '#667eea',
    textAlign: 'center',
    marginTop: 10,
    fontWeight: '600',
  },
  bankRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bankProvider: {
    fontSize: 16,
    color: '#333',
    marginBottom: 4,
  },
  accountNumber: {
    fontSize: 12,
    color: '#666',
  },
  bankBalance: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#22c55e',
  },
  budgetWalletsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  budgetWalletItem: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginBottom: 10,
    position: 'relative',
  },
  budgetWalletItemOverspent: {
    backgroundColor: '#fee2e2',
    borderWidth: 2,
    borderColor: '#ef4444',
  },
  budgetWalletItemEmpty: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#d1d5db',
    opacity: 0.7,
  },
  budgetWalletIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  budgetWalletName: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    textAlign: 'center',
  },
  budgetWalletBalance: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#667eea',
  },
  budgetWalletBalanceOverspent: {
    color: '#dc2626',
  },
  budgetWalletBalanceEmpty: {
    color: '#9ca3af',
  },
  overspentBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    fontSize: 16,
  },
  viewAllButton: {
    marginTop: 10,
    padding: 10,
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    color: '#667eea',
    fontWeight: '600',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  quickActions: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 15,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    width: '48%',
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  actionIcon: {
    fontSize: 30,
    marginBottom: 10,
  },
  actionText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  logoutButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default HomeScreen;
