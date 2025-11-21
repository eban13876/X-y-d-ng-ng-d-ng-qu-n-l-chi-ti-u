import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import { TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import api from '../../config/api';
import CurrencyInput from '../../components/CurrencyInput';
import { formatCurrency } from '../../utils/formatCurrency';

const AddSpendingBudgetScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [wallets, setWallets] = useState([]);
  const [currentBudget, setCurrentBudget] = useState(null);
  const [amount, setAmount] = useState('');
  const [sourceWallet, setSourceWallet] = useState('');
  const [showWalletPicker, setShowWalletPicker] = useState(false);
  const [note, setNote] = useState('');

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
        // Auto-select bank wallet
        const bankWallet = walletsRes.data.wallets.find(w => w.type === 'bank' && w.isDefaultBank);
        if (bankWallet) {
          setSourceWallet(bankWallet._id);
        }
      }

      // Fetch current spending budget
      const budgetRes = await api.get('/spending-budget/current');
      if (budgetRes.data.success) {
        setCurrentBudget(budgetRes.data.spendingBudget);
      }
    } catch (error) {
      console.log('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!amount || !sourceWallet) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin');
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Lỗi', 'Số tiền phải lớn hơn 0');
      return;
    }

    // Check if amount exceeds wallet balance
    const walletBalance = getSelectedWalletBalance();
    if (parsedAmount > walletBalance) {
      Alert.alert(
        '⚠️ Vượt ngân sách',
        `Số tiền bạn muốn thêm (${formatCurrency(parsedAmount)}) vượt quá số dư ví nguồn (${formatCurrency(walletBalance)}).\n\nVui lòng kiểm tra lại số dư hoặc chọn ví nguồn khác.`,
        [{ text: 'Đã hiểu', style: 'default' }]
      );
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/spending-budget/add-more', {
        amount: parsedAmount,
        sourceWallet,
        note: note?.trim() || ''
      });

      if (response.data.success) {
        setCurrentBudget(response.data.spendingBudget);
        setAmount('');
        setNote('');
        Alert.alert('Thành công', 'Thêm tiền chi tiêu thành công');
      }
    } catch (error) {
      console.log('Error adding budget:', error);
      const message = error.response?.data?.message || 'Thêm tiền thất bại';
      Alert.alert('Lỗi', message);
    } finally {
      setLoading(false);
    }
  };

  const handleExceedMax = (enteredAmount, maxAmount) => {
    // This will be called by CurrencyInput when amount exceeds max
    // The error message is already shown in the component
  };

  const getSelectedWalletName = () => {
    const wallet = wallets.find(w => w._id === sourceWallet);
    return wallet ? `${wallet.icon} ${wallet.name}` : 'Chọn ví nguồn';
  };

  const getSelectedWalletBalance = () => {
    const wallet = wallets.find(w => w._id === sourceWallet);
    return wallet ? wallet.balance : 0;
  };

  if (loading && wallets.length === 0) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="white" />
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
        <Text style={styles.title}>Thêm tiền chi tiêu</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {/* Current Budget Info */}
        {currentBudget && (
          <View style={styles.currentBudgetCard}>
            <Text style={styles.sectionTitle}>Chi tiêu hiện tại</Text>
            <View style={styles.budgetRow}>
              <Text style={styles.budgetLabel}>Tổng ngân sách:</Text>
              <Text style={styles.budgetValue}>{formatCurrency(currentBudget.totalAmount)}</Text>
            </View>
            <View style={styles.budgetRow}>
              <Text style={styles.budgetLabel}>Đã chi:</Text>
              <Text style={[styles.budgetValue, { color: '#ef4444' }]}>
                {formatCurrency(currentBudget.spent)}
              </Text>
            </View>
            <View style={styles.budgetRow}>
              <Text style={styles.budgetLabel}>Còn lại:</Text>
              <Text style={[styles.budgetValue, { color: '#22c55e' }]}>
                {formatCurrency(currentBudget.remaining)}
              </Text>
            </View>
          </View>
        )}

        {!currentBudget && (
          <View style={styles.noBudgetCard}>
            <Text style={styles.noBudgetText}>
              ⚠️ Bạn chưa thiết lập chi tiêu cho tháng này.
            </Text>
            <Text style={styles.noBudgetSubtext}>
              Vui lòng thiết lập chi tiêu trước khi thêm tiền.
            </Text>
          </View>
        )}

        {/* Add Money Form */}
        <View style={styles.form}>
          <Text style={styles.sectionTitle}>Thêm tiền vào chi tiêu</Text>
          <Text style={styles.description}>
            Nhập số tiền bạn muốn thêm vào chi tiêu tháng này. Tiền sẽ được trừ từ ví nguồn.
          </Text>

          {/* Source Wallet */}
          <Text style={styles.label}>Ví nguồn *</Text>
          <TouchableOpacity 
            style={styles.pickerButton}
            onPress={() => setShowWalletPicker(true)}
          >
            <Text style={styles.pickerButtonText}>{getSelectedWalletName()}</Text>
            <Text style={styles.pickerArrow}>▼</Text>
          </TouchableOpacity>
          <Text style={styles.balanceText}>
            Số dư: {formatCurrency(getSelectedWalletBalance())}
          </Text>

          {/* Amount */}
          <CurrencyInput
            label="Số tiền thêm vào *"
            value={amount}
            onChangeText={setAmount}
            style={styles.input}
            maxAmount={getSelectedWalletBalance()}
            onExceedMax={handleExceedMax}
          />

          {/* Note */}
          <TextInput
            style={styles.textArea}
            placeholder="Ghi chú (lý do thêm tiền)..."
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={3}
          />

          {/* Preview */}
          {currentBudget && amount && parseFloat(amount) > 0 && (
            <View style={styles.previewCard}>
              <Text style={styles.previewTitle}>📊 Sau khi thêm:</Text>
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>Tổng chi tiêu:</Text>
                <Text style={styles.previewValue}>
                  {formatCurrency(currentBudget.totalAmount + parseFloat(amount))}
                </Text>
              </View>
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>Còn lại:</Text>
                <Text style={[styles.previewValue, { color: '#22c55e', fontWeight: 'bold' }]}>
                  {formatCurrency(currentBudget.remaining + parseFloat(amount))}
                </Text>
              </View>
            </View>
          )}

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, (!currentBudget || loading) && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={!currentBudget || loading}
          >
            <Text style={styles.submitButtonText}>
              {loading ? 'Đang xử lý...' : '💰 Thêm tiền'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* History */}
        <View style={styles.historySection}>
          <Text style={styles.sectionTitle}>Lịch sử thêm tiền</Text>
          {currentBudget?.history?.length ? (
            currentBudget.history.map((h, idx) => (
              <View key={idx} style={styles.historyItem}>
                <View style={styles.historyRow}>
                  <Text style={styles.historyAmount}>{formatCurrency(h.amount)}</Text>
                  <Text style={styles.historyDate}>
                    {new Date(h.createdAt).toLocaleString('vi-VN')}
                  </Text>
                </View>
                <Text style={styles.historyMeta}>
                  Ví nguồn: {h.sourceWallet?.name || '—'}
                </Text>
                {h.note ? <Text style={styles.historyNote}>“{h.note}”</Text> : null}
              </View>
            ))
          ) : (
            <Text style={styles.emptyHistory}>Chưa có lịch sử</Text>
          )}
        </View>
      </ScrollView>

      {/* Wallet Picker Modal */}
      <Modal
        visible={showWalletPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowWalletPicker(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowWalletPicker(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Chọn ví nguồn</Text>
            <FlatList
              data={wallets}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.walletItem,
                    sourceWallet === item._id && styles.walletItemSelected
                  ]}
                  onPress={() => {
                    setSourceWallet(item._id);
                    setShowWalletPicker(false);
                  }}
                >
                  <View style={styles.walletItemLeft}>
                    <Text style={styles.walletIcon}>{item.icon}</Text>
                    <View>
                      <Text style={styles.walletName}>{item.name}</Text>
                      <Text style={styles.walletBalance}>{formatCurrency(item.balance)}</Text>
                    </View>
                  </View>
                  {sourceWallet === item._id && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowWalletPicker(false)}
            >
              <Text style={styles.modalCloseButtonText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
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
  currentBudgetCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  noBudgetCard: {
    backgroundColor: '#fff3cd',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ffc107',
  },
  noBudgetText: {
    fontSize: 16,
    color: '#856404',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  noBudgetSubtext: {
    fontSize: 14,
    color: '#856404',
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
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
  form: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  pickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  pickerButtonText: {
    fontSize: 16,
    color: '#333',
  },
  pickerArrow: {
    fontSize: 12,
    color: '#666',
  },
  balanceText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 20,
    marginLeft: 4,
  },
  input: {
    marginBottom: 20,
  },
  textArea: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  previewCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 10,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  previewLabel: {
    fontSize: 14,
    color: '#1e40af',
  },
  previewValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e40af',
  },
  submitButton: {
    backgroundColor: '#667eea',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  historySection: {
    marginTop: 10,
  },
  historyItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  historyAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  historyDate: {
    fontSize: 12,
    color: '#6b7280',
  },
  historyMeta: {
    fontSize: 12,
    color: '#374151',
    marginBottom: 4,
  },
  historyNote: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  emptyHistory: {
    fontSize: 13,
    color: '#6b7280',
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
    padding: 20,
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  walletItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    backgroundColor: '#f8f9fa',
    marginBottom: 10,
  },
  walletItemSelected: {
    backgroundColor: '#e0e7ff',
    borderWidth: 2,
    borderColor: '#667eea',
  },
  walletItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  walletIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  walletName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  walletBalance: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  checkmark: {
    fontSize: 20,
    color: '#667eea',
    fontWeight: 'bold',
  },
  modalCloseButton: {
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  modalCloseButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
});

export default AddSpendingBudgetScreen;

