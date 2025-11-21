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
import { formatCurrency } from '../../utils/formatCurrency';

const WalletScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [wallets, setWallets] = useState([]);
  const [allWallets, setAllWallets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');

  useFocusEffect(
    useCallback(() => {
    fetchWallets();
    }, [])
  );

  const fetchWallets = async () => {
    try {
      setLoading(true);
      const response = await api.get('/wallets');
      if (response.data.success) {
        setAllWallets(response.data.wallets);
        setWallets(response.data.wallets);
      }
    } catch (error) {
      console.log('Error fetching wallets:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách ví');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (text) => {
    setSearchText(text);
    if (!text.trim()) {
      setWallets(allWallets);
    } else {
      const filtered = allWallets.filter(w =>
        w.name.toLowerCase().includes(text.toLowerCase()) ||
        w.description?.toLowerCase().includes(text.toLowerCase()) ||
        w.accountNumber?.toLowerCase().includes(text.toLowerCase())
      );
      setWallets(filtered);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchWallets();
    setRefreshing(false);
  };

  const getWalletTypeName = (type) => {
    const types = {
      cash: 'Tiền mặt',
      bank: 'Ngân hàng',
      credit_card: 'Thẻ tín dụng',
      digital_wallet: 'Ví điện tử',
      investment: 'Đầu tư',
      budget_wallet: 'Ví chi tiêu',
      other: 'Khác'
    };
    return types[type] || 'Khác';
  };

  const getBudgetWallets = () => {
    return wallets.filter(w => w.type === 'budget_wallet');
  };

  const getRegularWallets = () => {
    return wallets.filter(w => w.type !== 'budget_wallet');
  };

  const hasBankWallet = () => {
    return wallets.some(w => w.type === 'bank' && w.isDefaultBank);
  };

  const renderWallet = ({ item }) => (
    <TouchableOpacity
      style={[styles.walletCard, { borderLeftColor: item.color }]}
      onPress={() => navigation.navigate('WalletDetail', { wallet: item })}
    >
      <View style={styles.walletHeader}>
        <Text style={styles.walletIcon}>{item.icon}</Text>
        <View style={styles.walletInfo}>
          <Text style={styles.walletName}>{item.name}</Text>
          <Text style={styles.walletType}>{getWalletTypeName(item.type)}</Text>
        </View>
        <Text style={styles.walletBalance}>
          {formatCurrency(item.balance)}
        </Text>
      </View>
      {item.description && (
        <Text style={styles.walletDescription}>{item.description}</Text>
      )}
    </TouchableOpacity>
  );

  const handleRequestBankWallet = async () => {
    Alert.alert(
      'Yêu cầu tạo thẻ ngân hàng',
      'Hệ thống sẽ tạo ví ngân hàng Vietcombank cho bạn. Admin sẽ cấp số tài khoản sau.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Tạo ví',
          onPress: async () => {
            try {
              // Create bank wallet without account number (admin will assign later)
              const response = await api.post('/wallets/request-bank');
              if (response.data.success) {
                Alert.alert('Thành công', 'Đã tạo ví ngân hàng. Admin sẽ cấp số tài khoản cho bạn.');
                fetchWallets(); // Refresh wallet list
              } else {
                Alert.alert('Lỗi', response.data.message);
              }
            } catch (error) {
              Alert.alert('Lỗi', error.response?.data?.message || 'Không thể tạo ví ngân hàng');
            }
          }
        }
      ]
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>💰</Text>
      <Text style={styles.emptyTitle}>Chưa có ví nào</Text>
      <Text style={styles.emptyDescription}>
        {user?.role === 'admin' 
          ? 'Tạo ví đầu tiên để bắt đầu quản lý chi tiêu'
          : 'Bạn chưa có thẻ ngân hàng. Vui lòng yêu cầu admin tạo thẻ cho bạn.'}
      </Text>
      {user?.role === 'admin' ? (
      <TouchableOpacity
        style={styles.createButton}
        onPress={() => navigation.navigate('CreateWallet')}
      >
        <Text style={styles.createButtonText}>Tạo ví mới</Text>
      </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={styles.createButton}
          onPress={handleRequestBankWallet}
        >
          <Text style={styles.createButtonText}>Yêu cầu tạo thẻ ngân hàng</Text>
        </TouchableOpacity>
      )}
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
        <Text style={styles.title}>Quản lý ví</Text>
        {user?.role === 'admin' && (
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('CreateWallet')}
        >
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
        )}
      </View>

      <View style={styles.content}>
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="🔍 Tìm kiếm ví..."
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

        {/* Show request button if user doesn't have bank wallet */}
        {!hasBankWallet() && user?.role !== 'admin' && (
          <View style={styles.requestBanner}>
            <Text style={styles.requestText}>Bạn chưa có ví ngân hàng</Text>
            <TouchableOpacity
              style={styles.requestButton}
              onPress={handleRequestBankWallet}
            >
              <Text style={styles.requestButtonText}>Yêu cầu tạo thẻ</Text>
            </TouchableOpacity>
          </View>
        )}

        {wallets.length === 0 ? (
          renderEmptyState()
        ) : (
          <ScrollView
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#667eea']}
                tintColor="#667eea"
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {/* Budget Wallets Section */}
            {getBudgetWallets().length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>💰 Ví chi tiêu tháng này</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('AllocateBudget')}>
                    <Text style={styles.sectionLink}>Phân bổ →</Text>
                  </TouchableOpacity>
                </View>
                {getBudgetWallets().map((item) => (
                  <View key={item._id}>
                    {renderWallet({ item })}
                  </View>
                ))}
              </View>
            )}

            {/* Regular Wallets Section */}
            {getRegularWallets().length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>🏦 Ví thường</Text>
                {getRegularWallets().map((item) => (
                  <View key={item._id}>
                    {renderWallet({ item })}
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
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
    paddingTop: 20,
  },
  walletList: {
    padding: 20,
  },
  section: {
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  sectionLink: {
    fontSize: 14,
    color: '#667eea',
    fontWeight: '600',
  },
  walletCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  walletIcon: {
    fontSize: 30,
    marginRight: 15,
  },
  walletInfo: {
    flex: 1,
  },
  walletName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  walletType: {
    fontSize: 14,
    color: '#666',
  },
  walletBalance: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#667eea',
  },
  walletDescription: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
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
  requestBanner: {
    backgroundColor: '#fef3c7',
    padding: 16,
    margin: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  requestText: {
    fontSize: 14,
    color: '#92400e',
    marginBottom: 12,
    fontWeight: '600',
  },
  requestButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  requestButtonText: {
    color: 'white',
    fontSize: 14,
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

export default WalletScreen;
