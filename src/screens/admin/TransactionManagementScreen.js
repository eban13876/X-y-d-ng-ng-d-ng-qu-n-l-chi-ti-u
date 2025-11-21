import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../config/api';
import { formatCurrency, formatDateTime } from '../../utils/formatCurrency';

const TransactionManagementScreen = ({ navigation }) => {
  const [transactions, setTransactions] = useState([]);
  const [allTransactions, setAllTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState(null);
  const [searchText, setSearchText] = useState('');

  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
      fetchStats();
    }, [])
  );

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/transactions?limit=50');
      if (response.data.success) {
        setAllTransactions(response.data.transactions);
        setTransactions(response.data.transactions);
      }
    } catch (error) {
      console.log('Error fetching transactions:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách giao dịch');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (text) => {
    setSearchText(text);
    if (!text.trim()) {
      setTransactions(allTransactions);
    } else {
      const filtered = allTransactions.filter(t =>
        t.description?.toLowerCase().includes(text.toLowerCase()) ||
        t.note?.toLowerCase().includes(text.toLowerCase()) ||
        t.user?.name?.toLowerCase().includes(text.toLowerCase()) ||
        t.user?.email?.toLowerCase().includes(text.toLowerCase())
      );
      setTransactions(filtered);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/admin/dashboard');
      if (response.data.success) {
        setStats(response.data.stats);
      }
    } catch (error) {
      console.log('Error fetching stats:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTransactions();
    await fetchStats();
    setRefreshing(false);
  };

  const handleApproveIncome = async (transactionId) => {
    Alert.alert(
      'Duyệt thu nhập',
      'Bạn xác nhận duyệt giao dịch thu nhập này? Số tiền sẽ được cộng vào ví người dùng.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Duyệt',
          onPress: async () => {
            try {
              const response = await api.post(`/admin/transactions/${transactionId}/approve`);
              if (response.data.success) {
                Alert.alert('Thành công', 'Đã duyệt giao dịch thu nhập');
                fetchTransactions();
              }
            } catch (error) {
              Alert.alert('Lỗi', error.response?.data?.message || 'Không thể duyệt giao dịch');
            }
          }
        }
      ]
    );
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'income':
        return '#22c55e';
      case 'expense':
        return '#ef4444';
      case 'transfer':
        return '#3b82f6';
      default:
        return '#666';
    }
  };

  const getTypeName = (type) => {
    switch (type) {
      case 'income':
        return 'Tiền vào';
      case 'expense':
        return 'Chi tiêu';
      case 'transfer':
        return 'Chuyển khoản';
      default:
        return type;
    }
  };

  const renderTransaction = ({ item }) => (
    <View style={styles.transactionCard}>
      <View style={styles.transactionHeader}>
        <View style={styles.transactionUser}>
          <Text style={styles.userName}>{item.user?.name || 'Unknown'}</Text>
          <Text style={styles.userEmail}>{item.user?.email || ''}</Text>
        </View>
        <View style={styles.transactionType}>
          <Text style={[styles.typeLabel, { color: getTypeColor(item.type) }]}>
            {getTypeName(item.type)}
          </Text>
        </View>
      </View>

      <View style={styles.transactionBody}>
        <View style={styles.amountRow}>
          <Text style={styles.label}>Số tiền:</Text>
          <Text style={[styles.amount, { color: getTypeColor(item.type) }]}>
            {item.type === 'income' ? '+' : '-'}
            {formatCurrency(item.amount)}
          </Text>
        </View>

        {item.description && (
          <View style={styles.row}>
            <Text style={styles.label}>Mô tả:</Text>
            <Text style={styles.value}>{item.description}</Text>
          </View>
        )}

        <View style={styles.row}>
          <Text style={styles.label}>Ví:</Text>
          <Text style={styles.value}>{item.wallet?.name || 'N/A'}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Danh mục:</Text>
          <Text style={styles.value}>{item.category?.name || 'N/A'}</Text>
        </View>

        {item.transferToWallet && (
          <View style={styles.row}>
            <Text style={styles.label}>Chuyển đến:</Text>
            <Text style={styles.value}>{item.transferToWallet.name}</Text>
          </View>
        )}

        <View style={styles.row}>
          <Text style={styles.label}>Ngày:</Text>
          <Text style={styles.dateText}>{formatDateTime(item.date)}</Text>
        </View>

        {item.type === 'income' && (
          item.isApproved ? (
            <View style={styles.approvedBadge}>
              <Text style={styles.approvedText}>✓ Đã duyệt</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.approveButton}
              onPress={() => handleApproveIncome(item._id)}
            >
              <Text style={styles.approveButtonText}>✓ Duyệt thu nhập</Text>
            </TouchableOpacity>
          )
        )}
      </View>
    </View>
  );

  const renderStats = () => {
    if (!stats) return null;

    return (
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.overview?.totalTransactions || 0}</Text>
          <Text style={styles.statLabel}>Tổng giao dịch</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.overview?.totalUsers || 0}</Text>
          <Text style={styles.statLabel}>Người dùng</Text>
        </View>
      </View>
    );
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>← Quay lại</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Quản lý giao dịch</Text>
        <View style={{ width: 80 }} />
      </View>

      <View style={styles.content}>
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="🔍 Tìm kiếm giao dịch..."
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

        {renderStats()}

        {loading && transactions.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#667eea" />
          </View>
        ) : transactions.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Chưa có giao dịch nào</Text>
          </View>
        ) : (
          <FlatList
            data={transactions}
            renderItem={renderTransaction}
            keyExtractor={(item) => item._id}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#667eea']}
                tintColor="#667eea"
              />
            }
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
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
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 15,
    backgroundColor: 'white',
    borderRadius: 12,
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
  listContainer: {
    padding: 20,
  },
  transactionCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  transactionUser: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 12,
    color: '#999',
  },
  transactionType: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#f8f9fa',
  },
  typeLabel: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  transactionBody: {
    gap: 8,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    color: '#666',
  },
  value: {
    fontSize: 13,
    color: '#333',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
    marginLeft: 8,
  },
  dateText: {
    fontSize: 12,
    color: '#999',
  },
  approveButton: {
    backgroundColor: '#22c55e',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 12,
    alignItems: 'center',
  },
  approveButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  approvedBadge: {
    backgroundColor: '#d1fae5',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#22c55e',
  },
  approvedText: {
    color: '#15803d',
    fontWeight: 'bold',
    fontSize: 14,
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

export default TransactionManagementScreen;

