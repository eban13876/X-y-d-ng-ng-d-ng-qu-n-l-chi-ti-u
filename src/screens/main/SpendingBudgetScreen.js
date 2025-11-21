import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Modal,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../config/api';
import { formatCurrency } from '../../utils/formatCurrency';
import CurrencyInput from '../../components/CurrencyInput';

const SpendingBudgetScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [wallets, setWallets] = useState([]);
  const [currentBudget, setCurrentBudget] = useState(null);
  const [showWalletPicker, setShowWalletPicker] = useState(false);
  const [formData, setFormData] = useState({
    amount: '',
    sourceWallet: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch wallets
      const walletsRes = await api.get('/wallets');
      if (walletsRes.data.success) {
        setWallets(walletsRes.data.wallets);
        const defaultBank = walletsRes.data.wallets.find(w => w.type === 'bank' && w.isDefaultBank);
        if (defaultBank) {
          setFormData(prev => ({ ...prev, sourceWallet: defaultBank._id }));
        }
      }

      // Fetch current spending budget
      const budgetRes = await api.get('/spending-budget/current');
      if (budgetRes.data.success && budgetRes.data.spendingBudget) {
        setCurrentBudget(budgetRes.data.spendingBudget);
        setFormData({
          amount: budgetRes.data.spendingBudget.totalAmount.toString(),
          sourceWallet: budgetRes.data.spendingBudget.sourceWallet._id || budgetRes.data.spendingBudget.sourceWallet
        });
      }
    } catch (error) {
      console.log('Error fetching data:', error);
      Alert.alert('Lỗi', 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      Alert.alert('Lỗi', 'Vui lòng nhập số tiền hợp lệ');
      return;
    }

    if (!formData.sourceWallet) {
      Alert.alert('Lỗi', 'Vui lòng chọn ví nguồn');
      return;
    }

    const parsedAmount = parseFloat(formData.amount);
    const sourceWallet = wallets.find(w => w._id === formData.sourceWallet);
    
    // Check if amount exceeds wallet balance
    if (sourceWallet && parsedAmount > sourceWallet.balance) {
      Alert.alert(
        '⚠️ Vượt ngân sách',
        `Số tiền bạn muốn thiết lập (${formatCurrency(parsedAmount)}) vượt quá số dư ví nguồn (${formatCurrency(sourceWallet.balance)}).\n\nVui lòng kiểm tra lại số dư hoặc chọn ví nguồn khác.`,
        [{ text: 'Đã hiểu', style: 'default' }]
      );
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/spending-budget', {
        amount: parsedAmount,
        sourceWallet: formData.sourceWallet
      });

      if (response.data.success) {
        Alert.alert('Thành công', response.data.message);
        navigation.goBack();
      }
    } catch (error) {
      console.log('Error creating spending budget:', error);
      const errorMessage = error.response?.data?.message || 'Không thể tạo chi tiêu tháng này';
      Alert.alert('Lỗi', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getCurrentMonth = () => {
    const months = [
      'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4',
      'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8',
      'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];
    const now = new Date();
    return `${months[now.getMonth()]} ${now.getFullYear()}`;
  };

  const getSelectedWalletName = () => {
    if (!formData.sourceWallet) return 'Chọn ví...';
    const wallet = wallets.find(w => w._id === formData.sourceWallet);
    return wallet ? `${wallet.name} (${formatCurrency(wallet.balance)})` : 'Chọn ví...';
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>← Quay lại</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Chi tiêu tháng này</Text>
        <View style={{ width: 80 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.subtitle}>Thiết lập chi tiêu cho {getCurrentMonth()}</Text>
          <Text style={styles.description}>
            Phân bổ số tiền từ ví ngân hàng để chi tiêu trong tháng này. 
            Khi tạo giao dịch chi tiêu, tiền sẽ được trừ từ khoản này thay vì trực tiếp từ ví ngân hàng.
          </Text>

          {currentBudget && (
            <View style={styles.currentBudget}>
              <Text style={styles.currentLabel}>Chi tiêu hiện tại:</Text>
              <Text style={styles.currentAmount}>{formatCurrency(currentBudget.totalAmount)}</Text>
              <View style={styles.currentStats}>
                <Text style={styles.currentSpent}>Đã chi: {formatCurrency(currentBudget.spent)}</Text>
                <Text style={styles.currentRemaining}>Còn lại: {formatCurrency(currentBudget.remaining)}</Text>
              </View>
            </View>
          )}

          <View style={styles.form}>
            <Text style={styles.label}>Ví nguồn</Text>
            <TouchableOpacity 
              style={styles.pickerButton}
              onPress={() => setShowWalletPicker(true)}
            >
              <Text style={styles.pickerButtonText}>{getSelectedWalletName()}</Text>
              <Text style={styles.pickerArrow}>▼</Text>
            </TouchableOpacity>

            <CurrencyInput
              label="Số tiền chi tiêu *"
              value={formData.amount}
              onChangeText={(text) => updateFormData('amount', text)}
              style={styles.input}
              maxAmount={formData.sourceWallet ? (wallets.find(w => w._id === formData.sourceWallet)?.balance || 0) : undefined}
            />

            <TouchableOpacity
              style={[styles.submitButton, loading && styles.disabledButton]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {currentBudget ? 'Cập nhật' : 'Thiết lập'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Wallet Picker Modal */}
      <Modal
        visible={showWalletPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowWalletPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn ví nguồn</Text>
              <TouchableOpacity onPress={() => setShowWalletPicker(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={wallets}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.walletOption,
                    formData.sourceWallet === item._id && styles.selectedWallet
                  ]}
                  onPress={() => {
                    updateFormData('sourceWallet', item._id);
                    setShowWalletPicker(false);
                  }}
                >
                  <Text style={styles.walletName}>{item.name}</Text>
                  <Text style={styles.walletBalance}>{formatCurrency(item.balance)}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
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
  content: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 20,
  },
  card: {
    backgroundColor: 'white',
  },
  subtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 20,
  },
  currentBudget: {
    backgroundColor: '#f3f4f6',
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
  },
  currentLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  currentAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: 10,
  },
  currentStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  currentSpent: {
    fontSize: 13,
    color: '#ef4444',
  },
  currentRemaining: {
    fontSize: 13,
    color: '#22c55e',
  },
  form: {
    marginTop: 10,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  pickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
    backgroundColor: 'white',
  },
  pickerButtonText: {
    fontSize: 14,
    color: '#333',
  },
  pickerArrow: {
    fontSize: 12,
    color: '#999',
  },
  input: {
    marginBottom: 20,
  },
  submitButton: {
    backgroundColor: '#667eea',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalClose: {
    fontSize: 24,
    color: '#999',
  },
  walletOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  selectedWallet: {
    backgroundColor: '#e0e7ff',
  },
  walletName: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  walletBalance: {
    fontSize: 14,
    color: '#22c55e',
    fontWeight: '600',
  },
});

export default SpendingBudgetScreen;

