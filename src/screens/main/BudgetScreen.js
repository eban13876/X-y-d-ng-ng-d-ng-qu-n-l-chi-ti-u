import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  RefreshControl,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import api from '../../config/api';
import { formatCurrency, formatDateTime } from '../../utils/formatCurrency';

const BudgetScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [budgets, setBudgets] = useState([]);
  const [allBudgets, setAllBudgets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');

  useFocusEffect(
    useCallback(() => {
      fetchBudgets();
    }, [])
  );

  const fetchBudgets = async () => {
    try {
      setLoading(true);
      const response = await api.get('/budgets');
      if (response.data.success) {
        setAllBudgets(response.data.budgets);
        setBudgets(response.data.budgets);
      }
    } catch (error) {
      console.log('Error fetching budgets:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách ngân sách');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (text) => {
    setSearchText(text);
    if (!text.trim()) {
      setBudgets(allBudgets);
    } else {
      const filtered = allBudgets.filter(b => 
        b.name.toLowerCase().includes(text.toLowerCase()) ||
        b.description?.toLowerCase().includes(text.toLowerCase())
      );
      setBudgets(filtered);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBudgets();
    setRefreshing(false);
  };

  const getPeriodName = (period) => {
    const periods = {
      daily: 'Hàng ngày',
      weekly: 'Hàng tuần',
      monthly: 'Hàng tháng',
      yearly: 'Hàng năm'
    };
    return periods[period] || period;
  };

  const getProgressColor = (percentage) => {
    if (percentage >= 100) return '#F44336';
    if (percentage >= 80) return '#FF9800';
    return '#4CAF50';
  };

  const renderBudget = ({ item }) => {
    const percentage = item.spentPercentage || 0;
    const remaining = item.remaining || 0;
    const isOverBudget = item.isOverBudget || false;

    return (
      <TouchableOpacity
        style={styles.budgetCard}
        onPress={() => navigation.navigate('WalletDetail', { wallet: item.wallet })}
      >
        <View style={styles.budgetHeader}>
          <View style={styles.budgetInfo}>
            <Text style={styles.budgetName}>{item.name}</Text>
            <Text style={styles.budgetPeriod}>{getPeriodName(item.period)}</Text>
            <Text style={styles.budgetWallet}>
              {item.wallet?.name || 'Không có ví'}
            </Text>
          </View>
          <View style={styles.budgetAmount}>
            <Text style={styles.budgetTotal}>
              {formatCurrency(item.amount, item.wallet?.currency)}
            </Text>
          </View>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(percentage, 100)}%`,
                  backgroundColor: getProgressColor(percentage)
                }
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {percentage.toFixed(1)}%
          </Text>
        </View>

        <View style={styles.spendingInfo}>
          <Text style={styles.budgetSpent}>
            Đã chi: {formatCurrency(item.spent, item.wallet?.currency)}
          </Text>
          <Text style={[
            styles.remainingText,
            { color: isOverBudget ? '#F44336' : '#4CAF50' }
          ]}>
            {isOverBudget ? 'Vượt quá' : 'Còn lại'}: {formatCurrency(remaining, item.wallet?.currency)}
          </Text>
        </View>

        <View style={styles.budgetFooter}>
          <Text style={styles.budgetDates}>
            {formatDateTime(item.startDate)} - {formatDateTime(item.endDate)}
          </Text>
        </View>

        {item.isAlertEnabled && percentage >= item.alertThreshold && (
          <View style={styles.alertBanner}>
            <Text style={styles.alertText}>
              ⚠️ Cảnh báo: Đã sử dụng {percentage.toFixed(1)}% ngân sách
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>💰</Text>
      <Text style={styles.emptyTitle}>Chưa có danh mục ví nào</Text>
      <Text style={styles.emptyDescription}>
        Tạo danh mục ví để quản lý chi tiêu của bạn
      </Text>
      <TouchableOpacity
        style={styles.createButton}
        onPress={() => navigation.navigate('CreateBudget')}
      >
        <Text style={styles.createButtonText}>Tạo danh mục ví</Text>
      </TouchableOpacity>
    </View>
  );

  const renderStats = () => {
    const totalBudgets = budgets.length;
    const activeBudgets = budgets.filter(b => b.isActive).length;
    const overBudget = budgets.filter(b => b.isOverBudget).length;
    const totalAmount = budgets.reduce((sum, b) => sum + b.amount, 0);
    const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);

    return (
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{activeBudgets}</Text>
          <Text style={styles.statLabel}>Danh mục ví hoạt động</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{overBudget}</Text>
          <Text style={styles.statLabel}>Vượt quá</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {formatCurrency(totalAmount)}
          </Text>
          <Text style={styles.statLabel}>Tổng số tiền</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {formatCurrency(totalSpent)}
          </Text>
          <Text style={styles.statLabel}>Đã chi</Text>
        </View>
      </View>
    );
  };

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
        <Text style={styles.title}>Danh mục ví</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('CreateBudget')}
        >
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="🔍 Tìm kiếm danh mục ví..."
            value={searchText}
            onChangeText={handleSearch}
            returnKeyType="search"
          />
          {searchText.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => handleSearch('')}
            >
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {budgets.length > 0 && renderStats()}
        
        {budgets.length === 0 ? (
          renderEmptyState()
        ) : (
          <FlatList
            data={budgets}
            renderItem={renderBudget}
            keyExtractor={(item) => item._id}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#667eea']}
                tintColor="#667eea"
              />
            }
            contentContainerStyle={styles.budgetList}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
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
  addButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  budgetList: {
    padding: 20,
  },
  budgetCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  budgetInfo: {
    flex: 1,
  },
  budgetName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  budgetPeriod: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  budgetWallet: {
    fontSize: 12,
    color: '#999',
  },
  budgetAmount: {
    alignItems: 'flex-end',
  },
  budgetTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginRight: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
    minWidth: 40,
    textAlign: 'right',
  },
  spendingInfo: {
    marginBottom: 10,
  },
  budgetSpent: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  budgetFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  remainingText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  footerLeft: {
    flex: 1,
  },
  budgetDates: {
    fontSize: 12,
    color: '#999',
  },
  alertBanner: {
    backgroundColor: '#fff3cd',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  alertText: {
    fontSize: 12,
    color: '#856404',
    textAlign: 'center',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  createButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'white',
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
  },
  clearButton: {
    marginLeft: 8,
    padding: 8,
  },
  clearText: {
    fontSize: 18,
    color: '#999',
  },
});

export default BudgetScreen;
