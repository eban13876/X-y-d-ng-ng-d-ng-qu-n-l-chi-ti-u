import React, { useState, useEffect } from 'react';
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
import { useAuth } from '../../context/AuthContext';
import api from '../../config/api';
import { formatCurrency, formatDateTime } from '../../utils/formatCurrency';
import CurrencyInput from '../../components/CurrencyInput';

const UserManagementScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    isActive: ''
  });
  const [bankModalVisible, setBankModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [bankInfo, setBankInfo] = useState(null);
  const [bankLoading, setBankLoading] = useState(false);
  const [amount, setAmount] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [txLoading, setTxLoading] = useState(false);
  const [bankTransactions, setBankTransactions] = useState([]);

  useEffect(() => {
    fetchUsers();
  }, [filters]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      Object.keys(filters).forEach(key => {
        if (filters[key]) {
          params.append(key, filters[key]);
        }
      });
      if (searchText) {
        params.append('search', searchText);
      }

      const response = await api.get(`/admin/users?${params.toString()}`);
      if (response.data.success) {
        setUsers(response.data.users);
      }
    } catch (error) {
      console.log('Error fetching users:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách người dùng');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchUsers();
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  };

  const handleToggleUserStatus = async (userId, currentStatus) => {
    try {
      const response = await api.put(`/admin/users/${userId}`, {
        isActive: !currentStatus
      });

      if (response.data.success) {
        Alert.alert('Thành công', 'Cập nhật trạng thái người dùng thành công');
        fetchUsers();
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Cập nhật trạng thái thất bại');
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    Alert.alert(
      'Xác nhận xóa',
      `Bạn có chắc chắn muốn xóa người dùng "${userName}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await api.delete(`/admin/users/${userId}`);
              if (response.data.success) {
                Alert.alert('Thành công', 'Xóa người dùng thành công');
                fetchUsers();
              }
            } catch (error) {
              Alert.alert('Lỗi', 'Xóa người dùng thất bại');
            }
          }
        }
      ]
    );
  };

  const openBankModal = async (u) => {
    setSelectedUser(u);
    setBankModalVisible(true);
    await fetchBankInfo(u._id);
  };

  const fetchBankInfo = async (userId) => {
    try {
      setBankLoading(true);
      const res = await api.get(`/admin/users/${userId}/bank`);
      if (res.data.success) {
        setBankInfo(res.data.bankAccount);
        await fetchBankTransactions(userId);
      }
    } catch (e) {
      setBankInfo(null);
    } finally {
      setBankLoading(false);
    }
  };

  const fetchBankTransactions = async (userId) => {
    try {
      const res = await api.get(`/admin/users/${userId}/bank/transactions?limit=5`);
      if (res.data.success) {
        setBankTransactions(res.data.transactions || []);
      }
    } catch (e) {
      setBankTransactions([]);
    }
  };

  const createBankForUser = async () => {
    if (!selectedUser) return;
    try {
      setBankLoading(true);
      const res = await api.post(`/admin/users/${selectedUser._id}/bank`);
      if (res.data.success) {
        setBankInfo(res.data.bankAccount);
        Alert.alert('Thành công', 'Đã tạo tài khoản ngân hàng');
        await fetchBankTransactions(selectedUser._id);
      }
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể tạo tài khoản ngân hàng');
    } finally {
      setBankLoading(false);
    }
  };

  const updateAccountNumber = async () => {
    if (!selectedUser) return;
    
    try {
      setBankLoading(true);
      // Backend will auto-generate random account number
      const res = await api.put(`/admin/users/${selectedUser._id}/bank/account-number`);
      if (res.data.success) {
        setBankInfo(res.data.bankAccount);
        Alert.alert('Thành công', `Đã cấp STK: ${res.data.bankAccount.accountNumber}`);
      }
    } catch (e) {
      Alert.alert('Lỗi', e.response?.data?.message || 'Không thể cấp số tài khoản');
    } finally {
      setBankLoading(false);
    }
  };

  const submitAdjust = async (action) => {
    if (!selectedUser) return;
    const value = parseFloat(amount);
    if (isNaN(value) || value <= 0) {
      Alert.alert('Lỗi', 'Số tiền không hợp lệ');
      return;
    }

    // Check if withdraw amount exceeds balance
    if (action === 'withdraw' && bankInfo && value > bankInfo.balance) {
      Alert.alert(
        '⚠️ Vượt ngân sách',
        `Số tiền bạn muốn rút (${formatCurrency(value)}) vượt quá số dư tài khoản (${formatCurrency(bankInfo.balance)}).\n\nVui lòng kiểm tra lại số dư.`,
        [{ text: 'Đã hiểu', style: 'default' }]
      );
      return;
    }
    try {
      setTxLoading(true);
      const url = action === 'deposit'
        ? `/admin/users/${selectedUser._id}/bank/deposit`
        : `/admin/users/${selectedUser._id}/bank/withdraw`;
      const res = await api.post(url, { amount: value });
      if (res.data.success) {
        setBankInfo(res.data.bankAccount);
        setAmount('');
        await fetchBankTransactions(selectedUser._id);
        Alert.alert('Thành công', action === 'deposit' ? 'Đã nạp tiền' : 'Đã rút tiền');
      }
    } catch (e) {
      Alert.alert('Lỗi', e.response?.data?.message || 'Thao tác thất bại');
    } finally {
      setTxLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRoleName = (role) => {
    const roles = {
      user: 'Người dùng',
      admin: 'Quản trị viên'
    };
    return roles[role] || role;
  };

  const renderUser = ({ item }) => (
    <View style={styles.userCard}>
      <View style={styles.userHeader}>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{item.name}</Text>
          <Text style={styles.userEmail}>{item.email}</Text>
          <Text style={styles.userRole}>{getRoleName(item.role)}</Text>
        </View>
        <View style={styles.userStatus}>
          <View style={[
            styles.statusBadge,
            { backgroundColor: item.isActive ? '#4CAF50' : '#F44336' }
          ]}>
            <Text style={styles.statusText}>
              {item.isActive ? 'Hoạt động' : 'Không hoạt động'}
            </Text>
          </View>
        </View>
      </View>
      
      <View style={styles.userDetails}>
        <Text style={styles.userDetail}>
          Ngày tạo: {formatDate(item.createdAt)}
        </Text>
        {item.phone && (
          <Text style={styles.userDetail}>
            SĐT: {item.phone}
          </Text>
        )}
      </View>

      <View style={styles.userActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.toggleButton]}
          onPress={() => handleToggleUserStatus(item._id, item.isActive)}
        >
          <Text style={styles.actionButtonText}>
            {item.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.bankButton]}
          onPress={() => openBankModal(item)}
        >
          <Text style={styles.actionButtonText}>Ngân hàng</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDeleteUser(item._id, item.name)}
        >
          <Text style={[styles.actionButtonText, styles.deleteButtonText]}>
            Xóa
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderFilterBar = () => (
    <View style={styles.filterBar}>
      <TouchableOpacity
        style={[
          styles.filterButton,
          filters.role === '' && styles.filterButtonActive
        ]}
        onPress={() => setFilters(prev => ({ ...prev, role: '' }))}
      >
        <Text style={[
          styles.filterButtonText,
          filters.role === '' && styles.filterButtonTextActive
        ]}>
          Tất cả
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.filterButton,
          filters.role === 'user' && styles.filterButtonActive
        ]}
        onPress={() => setFilters(prev => ({ ...prev, role: 'user' }))}
      >
        <Text style={[
          styles.filterButtonText,
          filters.role === 'user' && styles.filterButtonTextActive
        ]}>
          Người dùng
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.filterButton,
          filters.role === 'admin' && styles.filterButtonActive
        ]}
        onPress={() => setFilters(prev => ({ ...prev, role: 'admin' }))}
      >
        <Text style={[
          styles.filterButtonText,
          filters.role === 'admin' && styles.filterButtonTextActive
        ]}>
          Admin
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.filterButton,
          filters.isActive === 'true' && styles.filterButtonActive
        ]}
        onPress={() => setFilters(prev => ({ 
          ...prev, 
          isActive: prev.isActive === 'true' ? '' : 'true' 
        }))}
      >
        <Text style={[
          styles.filterButtonText,
          filters.isActive === 'true' && styles.filterButtonTextActive
        ]}>
          Hoạt động
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>👥</Text>
      <Text style={styles.emptyTitle}>Không có người dùng nào</Text>
      <Text style={styles.emptyDescription}>
        Không tìm thấy người dùng phù hợp với bộ lọc
      </Text>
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
        <Text style={styles.title}>Quản lý người dùng</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="🔍 Tìm kiếm người dùng..."
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {searchText.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => {
                setSearchText('');
                fetchUsers();
              }}
            >
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {renderFilterBar()}
        
        {users.length === 0 ? (
          renderEmptyState()
        ) : (
          <FlatList
            data={users}
            renderItem={renderUser}
            keyExtractor={(item) => item._id}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#667eea']}
                tintColor="#667eea"
              />
            }
            contentContainerStyle={styles.userList}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {bankModalVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Quản lý tài khoản ngân hàng</Text>
              <TouchableOpacity onPress={() => setBankModalVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {bankLoading ? (
              <Text style={styles.modalLoading}>Đang tải...</Text>
            ) : bankInfo ? (
              <View>
                <Text style={styles.modalLabel}>Người dùng: {selectedUser?.name}</Text>
                <Text style={styles.modalLabel}>Ngân hàng: {bankInfo.provider}</Text>
                <Text style={styles.modalLabel}>Chủ tài khoản: {bankInfo.accountHolderName || selectedUser?.name}</Text>
                {bankInfo.accountNumber ? (
                  <Text style={styles.modalLabel}>Số tài khoản: {bankInfo.accountNumber}</Text>
                ) : (
                  <>
                    <Text style={[styles.modalLabel, { color: '#f59e0b' }]}>
                      Số tài khoản: Chưa cấp
                    </Text>
                    <TouchableOpacity
                      style={styles.generateAccountBtn}
                      onPress={updateAccountNumber}
                      disabled={bankLoading}
                    >
                      <Text style={styles.generateAccountBtnText}>
                        {bankLoading ? 'Đang tạo...' : '🎲 Cấp STK tự động'}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
                <Text style={styles.modalBalance}>Số dư: {formatCurrency(bankInfo.balance)}</Text>

                <CurrencyInput
                  label="Số tiền"
                  value={amount}
                  onChangeText={setAmount}
                  style={styles.currencyInput}
                  maxAmount={bankInfo?.balance || 0}
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.depositBtn]}
                    onPress={() => submitAdjust('deposit')}
                    disabled={txLoading}
                  >
                    <Text style={styles.modalBtnText}>{txLoading ? '...' : 'Nạp tiền'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.withdrawBtn]}
                    onPress={() => submitAdjust('withdraw')}
                    disabled={txLoading}
                  >
                    <Text style={styles.modalBtnText}>{txLoading ? '...' : 'Rút tiền'}</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.txTitle}>Giao dịch gần đây</Text>
                {bankTransactions.length === 0 ? (
                  <Text style={styles.txEmpty}>Chưa có giao dịch</Text>
                ) : (
                  bankTransactions.map(tx => (
                    <View key={tx._id} style={styles.txRow}>
                      <Text style={styles.txType}>{tx.type === 'income' ? '➕' : '➖'}</Text>
                      <Text style={styles.txAmount}>{formatCurrency(tx.amount)}</Text>
                      <Text style={styles.txDesc} numberOfLines={1}>{tx.description || tx.category?.name}</Text>
                    </View>
                  ))
                )}
              </View>
            ) : (
              <View>
                <Text style={styles.modalLabel}>Người dùng: {selectedUser?.name}</Text>
                <Text style={styles.modalLabel}>Chưa có tài khoản ngân hàng</Text>
                <TouchableOpacity style={[styles.modalButton, styles.createBtn]} onPress={createBankForUser}>
                  <Text style={styles.modalBtnText}>Tạo tài khoản ngân hàng</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      )}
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
  placeholder: {
    width: 80,
  },
  content: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#f8f9fa',
  },
  filterButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
    marginRight: 10,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  filterButtonActive: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  filterButtonText: {
    fontSize: 12,
    color: '#333',
  },
  filterButtonTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  userList: {
    padding: 20,
  },
  userCard: {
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
  userHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  userRole: {
    fontSize: 12,
    color: '#999',
  },
  userStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 12,
    color: 'white',
    fontWeight: 'bold',
  },
  userDetails: {
    marginBottom: 15,
  },
  userDetail: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  userActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  toggleButton: {
    backgroundColor: '#FF9800',
  },
  deleteButton: {
    backgroundColor: '#F44336',
  },
  bankButton: {
    backgroundColor: '#3b82f6',
  },
  actionButtonText: {
    fontSize: 12,
    color: 'white',
    fontWeight: 'bold',
  },
  deleteButtonText: {
    color: 'white',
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
    lineHeight: 24,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    width: '100%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalClose: {
    fontSize: 18,
    color: '#999',
  },
  modalLoading: {
    textAlign: 'center',
    paddingVertical: 20,
    color: '#666',
  },
  modalLabel: {
    fontSize: 14,
    color: '#555',
    marginBottom: 6,
  },
  modalBalance: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#16a34a',
    marginBottom: 12,
  },
  currencyInput: {
    marginBottom: 12,
    backgroundColor: 'white',
  },
  generateAccountBtn: {
    backgroundColor: '#667eea',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginVertical: 12,
    alignItems: 'center',
  },
  generateAccountBtnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  depositBtn: {
    backgroundColor: '#22c55e',
  },
  withdrawBtn: {
    backgroundColor: '#ef4444',
  },
  createBtn: {
    backgroundColor: '#3b82f6',
    marginTop: 10,
  },
  modalBtnText: {
    color: 'white',
    fontWeight: 'bold',
  },
  txTitle: {
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 6,
    color: '#333',
  },
  txEmpty: {
    color: '#777',
    textAlign: 'center',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  txType: {
    width: 20,
    textAlign: 'center',
  },
  txAmount: {
    width: 120,
    color: '#111',
  },
  txDesc: {
    flex: 1,
    color: '#555',
    marginLeft: 8,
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

export default UserManagementScreen;
