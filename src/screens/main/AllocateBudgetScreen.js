import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
  Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import api from '../../config/api';
import CurrencyInput from '../../components/CurrencyInput';
import { formatCurrency } from '../../utils/formatCurrency';

const AllocateBudgetScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [spendingBudget, setSpendingBudget] = useState(null);
  const [budgetWallets, setBudgetWallets] = useState([]);
  const [allocations, setAllocations] = useState({});
  const [cycles, setCycles] = useState({});
  const [alerts, setAlerts] = useState({});
  const [emergencyAmounts, setEmergencyAmounts] = useState({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/spending-budget/budget-wallets');
      if (response.data.success) {
        setSpendingBudget(response.data.spendingBudget);
        setBudgetWallets(response.data.budgetWallets);
        // Initialize allocations, cycles, and alerts
        const initAllocations = {};
        const initCycles = {};
        const initAlerts = {};
        const initEmergency = {};
        response.data.budgetWallets.forEach(wallet => {
          initAllocations[wallet._id] = '';
          initCycles[wallet._id] = wallet.allocationCycle || 'none';
          initAlerts[wallet._id] = wallet.alertOnOverspend || false;
          initEmergency[wallet._id] = '';
        });
        setAllocations(initAllocations);
        setCycles(initCycles);
        setAlerts(initAlerts);
        setEmergencyAmounts(initEmergency);
      }
    } catch (error) {
      console.log('Error fetching data:', error);
      Alert.alert('Lỗi', error.response?.data?.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const handleAllocate = async (walletId) => {
    const amount = parseFloat(allocations[walletId]);
    if (!amount || amount <= 0) {
      Alert.alert('Lỗi', 'Vui lòng nhập số tiền hợp lệ');
      return;
    }

    // Check if amount exceeds remaining budget
    if (spendingBudget && amount > spendingBudget.remaining) {
      Alert.alert(
        '⚠️ Vượt ngân sách',
        `Số tiền bạn muốn phân bổ (${formatCurrency(amount)}) vượt quá số tiền còn lại (${formatCurrency(spendingBudget.remaining)}).\n\nVui lòng kiểm tra lại số tiền còn lại trong "Chi tiêu tháng này".`,
        [{ text: 'Đã hiểu', style: 'default' }]
      );
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/spending-budget/allocate', {
        walletId,
        amount,
        allocationCycle: cycles[walletId] || 'none',
        alertOnOverspend: alerts[walletId] || false
      });

      if (response.data.success) {
        Alert.alert('Thành công', 'Phân bổ tiền thành công');
        // Reset allocation input
        setAllocations(prev => ({ ...prev, [walletId]: '' }));
        // Refresh data
        await fetchData();
      }
    } catch (error) {
      console.log('Error allocating:', error);
      const message = error.response?.data?.message || 'Phân bổ thất bại';
      Alert.alert('Lỗi', message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmergencyTopUp = async (walletId) => {
    const amount = parseFloat(emergencyAmounts[walletId]);
    if (!amount || amount <= 0) {
      Alert.alert('Lỗi', 'Vui lòng nhập số tiền hợp lệ cho phí phát sinh');
      return;
    }

    const sourceWalletId = spendingBudget?.sourceWallet?._id;
    if (!sourceWalletId) {
      Alert.alert('Lỗi', 'Không tìm thấy ví nguồn (tài khoản ngân hàng)');
      return;
    }

    // Check if amount exceeds source wallet balance
    const sourceWallet = spendingBudget?.sourceWallet;
    if (sourceWallet && amount > sourceWallet.balance) {
      Alert.alert(
        '⚠️ Vượt ngân sách',
        `Số tiền bạn muốn ứng (${formatCurrency(amount)}) vượt quá số dư tài khoản ngân hàng (${formatCurrency(sourceWallet.balance)}).\n\nVui lòng kiểm tra lại số dư hoặc nhập số tiền nhỏ hơn.`,
        [{ text: 'Đã hiểu', style: 'default' }]
      );
      return;
    }

    try {
      setLoading(true);
      // Step 1: Nạp thêm vào chi tiêu tháng này từ tài khoản ngân hàng
      await api.post('/spending-budget/add-more', {
        amount,
        sourceWallet: sourceWalletId
      });

      // Step 2: Phân bổ ngay khoản phí phát sinh này cho ví danh mục
      await api.post('/spending-budget/allocate', {
        walletId,
        amount,
        allocationCycle: cycles[walletId] || 'none',
        alertOnOverspend: alerts[walletId] || false
      });

      Alert.alert('Thành công', 'Đã ứng phí phát sinh cho ví này');
      setEmergencyAmounts(prev => ({ ...prev, [walletId]: '' }));
      // Làm mới dữ liệu
      await fetchData();
    } catch (error) {
      console.log('Error emergency top up:', error);
      const message = error.response?.data?.message || 'Ứng phí phát sinh thất bại';
      Alert.alert('Lỗi', message);
    } finally {
      setLoading(false);
    }
  };

  const getCycleName = (cycle) => {
    const names = {
      none: 'Không chọn',
      daily: 'Ngày',
      weekly: 'Tuần',
      monthly: 'Tháng',
      yearly: 'Năm'
    };
    return names[cycle] || 'Không chọn';
  };

  const getTotalAllocated = () => {
    return budgetWallets.reduce((sum, wallet) => sum + wallet.balance, 0);
  };

  if (loading && !spendingBudget) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="white" />
        </View>
      </LinearGradient>
    );
  }

  if (!spendingBudget) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>← Quay lại</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Phân bổ ngân sách</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>⚠️ Chưa thiết lập chi tiêu cho tháng này</Text>
          <TouchableOpacity
            style={styles.setupButton}
            onPress={() => navigation.navigate('SpendingBudget')}
          >
            <Text style={styles.setupButtonText}>Thiết lập ngay</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← Quay lại</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Phân bổ ngân sách</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {/* Overview Card */}
        <View style={styles.overviewCard}>
          <Text style={styles.overviewTitle}>📊 Tổng quan</Text>
          <View style={styles.overviewRow}>
            <Text style={styles.overviewLabel}>Tổng chi tiêu tháng này:</Text>
            <Text style={styles.overviewValue}>{formatCurrency(spendingBudget.totalAmount)}</Text>
          </View>
          <View style={styles.overviewRow}>
            <Text style={styles.overviewLabel}>Đã phân bổ vào ví:</Text>
            <Text style={[styles.overviewValue, { color: '#ef4444' }]}>
              {formatCurrency(getTotalAllocated())}
            </Text>
          </View>
          <View style={styles.overviewRow}>
            <Text style={styles.overviewLabel}>Còn lại chưa phân bổ:</Text>
            <Text style={[styles.overviewValue, { color: '#22c55e', fontWeight: 'bold' }]}>
              {formatCurrency(spendingBudget.remaining)}
            </Text>
          </View>
        </View>

        {/* Info Box */}
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            💡 Phân bổ tiền từ "Chi tiêu tháng này" vào các ví danh mục. Mỗi lần phân bổ, tiền sẽ được chuyển vào ví tương ứng.
          </Text>
        </View>

        {/* Budget Wallets List */}
        <View style={styles.walletsSection}>
          <Text style={styles.sectionTitle}>Danh sách ví chi tiêu</Text>
          {budgetWallets.map((wallet) => (
            <View key={wallet._id} style={styles.walletCard}>
              <View style={styles.walletHeader}>
                <View style={styles.walletInfo}>
                  <Text style={styles.walletIcon}>{wallet.icon}</Text>
                  <View>
                    <Text style={styles.walletName}>{wallet.name}</Text>
                    <Text style={styles.walletBalance}>
                      Số dư: {formatCurrency(wallet.balance)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Allocation Input */}
              <View style={styles.allocationForm}>
                <CurrencyInput
                  label="Số tiền muốn phân bổ"
                  value={allocations[wallet._id]}
                  onChangeText={(text) => setAllocations(prev => ({ ...prev, [wallet._id]: text }))}
                  style={styles.input}
                  maxAmount={spendingBudget?.remaining || 0}
                />

                {/* Cycle Selection */}
                <View style={styles.cycleSection}>
                  <Text style={styles.cycleLabel}>📅 Chu kỳ phân bổ:</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cycleScroll}>
                    {['none', 'daily', 'weekly', 'monthly', 'yearly'].map((cycle) => (
                      <TouchableOpacity
                        key={cycle}
                        style={[
                          styles.cycleButton,
                          cycles[wallet._id] === cycle && styles.cycleButtonActive
                        ]}
                        onPress={() => setCycles(prev => ({ ...prev, [wallet._id]: cycle }))}
                      >
                        <Text style={[
                          styles.cycleButtonText,
                          cycles[wallet._id] === cycle && styles.cycleButtonTextActive
                        ]}>
                          {getCycleName(cycle)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* Alert Toggle */}
                <View style={styles.alertSection}>
                  <View style={styles.alertLeft}>
                    <Text style={styles.alertIcon}>🔔</Text>
                    <View style={styles.alertTextContainer}>
                      <Text style={styles.alertTitle}>Bật cảnh báo</Text>
                      <Text style={styles.alertSubtitle}>
                        Nhận thông báo khi chi quá số tiền trước khi hết chu kỳ
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={alerts[wallet._id] || false}
                    onValueChange={(value) => setAlerts(prev => ({ ...prev, [wallet._id]: value }))}
                    trackColor={{ false: '#d1d5db', true: '#a78bfa' }}
                    thumbColor={alerts[wallet._id] ? '#667eea' : '#f3f4f6'}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.allocateButton, loading && styles.allocateButtonDisabled]}
                  onPress={() => handleAllocate(wallet._id)}
                  disabled={loading}
                >
                  <Text style={styles.allocateButtonText}>
                    {loading ? 'Đang xử lý...' : '💸 Phân bổ'}
                  </Text>
                </TouchableOpacity>

                {/* Emergency (Phí phát sinh) */}
                <View style={styles.emergencySection}>
                  <Text style={styles.emergencyLabel}>⚠️ Phí phát sinh</Text>
                  <Text style={styles.emergencyDescription}>
                    Khi ví này hết tiền, bạn có thể ứng thêm từ tài khoản ngân hàng.
                    Nguồn: {spendingBudget?.sourceWallet?.name || '—'}
                  </Text>
                  <CurrencyInput
                    label="Số tiền muốn ứng thêm"
                    value={emergencyAmounts[wallet._id]}
                    onChangeText={(text) => setEmergencyAmounts(prev => ({ ...prev, [wallet._id]: text }))}
                    style={styles.input}
                    maxAmount={spendingBudget?.sourceWallet?.balance || 0}
                  />
                  <TouchableOpacity
                    style={[styles.emergencyButton, loading && styles.allocateButtonDisabled]}
                    onPress={() => handleEmergencyTopUp(wallet._id)}
                    disabled={loading}
                  >
                    <Text style={styles.emergencyButtonText}>
                      {loading ? 'Đang xử lý...' : '⚡ Ứng phí phát sinh'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </View>

        {budgetWallets.length === 0 && (
          <View style={styles.emptyWallets}>
            <Text style={styles.emptyWalletsText}>
              Không có ví chi tiêu nào. Hệ thống sẽ tự động tạo ví theo danh mục chi tiêu của bạn.
            </Text>
          </View>
        )}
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
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  scrollContent: {
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    marginBottom: 20,
  },
  setupButton: {
    backgroundColor: 'white',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 10,
  },
  setupButtonText: {
    color: '#667eea',
    fontSize: 16,
    fontWeight: 'bold',
  },
  overviewCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  overviewTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  overviewLabel: {
    fontSize: 14,
    color: '#666',
  },
  overviewValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  infoBox: {
    backgroundColor: '#e0e7ff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#667eea',
  },
  infoText: {
    fontSize: 13,
    color: '#1e40af',
    lineHeight: 20,
  },
  walletsSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  walletCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3,
  },
  walletHeader: {
    marginBottom: 15,
  },
  walletInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  walletName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  walletBalance: {
    fontSize: 14,
    color: '#22c55e',
    fontWeight: '600',
  },
  allocationForm: {
    gap: 10,
  },
  input: {
    marginBottom: 10,
  },
  cycleSection: {
    marginBottom: 15,
  },
  cycleLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  cycleScroll: {
    flexGrow: 0,
  },
  cycleButton: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cycleButtonActive: {
    backgroundColor: '#e0e7ff',
    borderColor: '#667eea',
  },
  cycleButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  cycleButtonTextActive: {
    color: '#667eea',
    fontWeight: '600',
  },
  alertSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  alertLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  alertIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  alertTextContainer: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  alertSubtitle: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
  emergencySection: {
    marginTop: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fde68a',
    backgroundColor: '#fef9c3',
    borderRadius: 10,
  },
  emergencyLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#b45309',
    marginBottom: 4,
  },
  emergencyDescription: {
    fontSize: 12,
    color: '#92400e',
    marginBottom: 8,
    lineHeight: 16,
  },
  allocateButton: {
    backgroundColor: '#667eea',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  allocateButtonDisabled: {
    backgroundColor: '#ccc',
  },
  allocateButtonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: 'bold',
  },
  emergencyButton: {
    backgroundColor: '#f97316',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  emergencyButtonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: 'bold',
  },
  emptyWallets: {
    padding: 40,
    alignItems: 'center',
  },
  emptyWalletsText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default AllocateBudgetScreen;

