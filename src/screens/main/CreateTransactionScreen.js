import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { TextInput, Button } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import api from '../../config/api';
import CurrencyInput from '../../components/CurrencyInput';
import { formatCurrency } from '../../utils/formatCurrency';

const CreateTransactionScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    amount: '',
    type: 'income',
    description: '',
    note: '',
    wallet: '',
    category: '',
    transferToWallet: '',
    date: new Date().toISOString(), // Send full ISO string with timezone
    tags: []
  });

  useEffect(() => {
    fetchWallets();
    fetchCategories();
  }, []);

  // Auto-select default bank wallet and suitable category
  useEffect(() => {
    if (wallets.length > 0 && !formData.wallet) {
      const defaultBank = wallets.find(w => w.type === 'bank' && w.isDefaultBank);
      const pick = defaultBank || wallets[0];
      if (pick) setFormData(prev => ({ ...prev, wallet: pick._id }));
    }
  }, [wallets]);

  const fetchWallets = async () => {
    try {
      const response = await api.get('/wallets');
      if (response.data.success) {
        setWallets(response.data.wallets);
      }
    } catch (error) {
      console.log('Error fetching wallets:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get('/categories');
      if (response.data.success) {
        setCategories(response.data.categories);
      }
    } catch (error) {
      console.log('Error fetching categories:', error);
    }
  };

  const handleSubmit = async () => {
    // Basic validation
    if (!formData.amount || !formData.wallet) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin bắt buộc');
      return;
    }

    // Category is required for income/expense, but not for transfer
    if (formData.type !== 'transfer' && !formData.category) {
      Alert.alert('Lỗi', 'Vui lòng chọn danh mục ví');
      return;
    }

    const parsedAmount = parseFloat(formData.amount);
    if (isNaN(parsedAmount)) {
      Alert.alert('Lỗi', 'Số tiền phải là số hợp lệ');
      return;
    }
    if (parsedAmount <= 0) {
      Alert.alert('Lỗi', 'Số tiền phải lớn hơn 0');
      return;
    }

    // Check wallet balance for expense and transfer
    if (formData.type === 'expense' || formData.type === 'transfer') {
      const selectedWallet = wallets.find(w => w._id === formData.wallet);
      if (selectedWallet && parsedAmount > selectedWallet.balance) {
        Alert.alert(
          '⚠️ Vượt ngân sách',
          `Số tiền bạn muốn ${formData.type === 'expense' ? 'chi' : 'chuyển'} (${formatCurrency(parsedAmount)}) vượt quá số dư ví (${formatCurrency(selectedWallet.balance)}).\n\nVui lòng kiểm tra lại số dư hoặc chọn ví khác.`,
          [{ text: 'Đã hiểu', style: 'default' }]
        );
        return;
      }
    }

    if (formData.type === 'transfer' && !formData.transferToWallet) {
      Alert.alert('Lỗi', 'Vui lòng chọn ví chuyển đến');
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/transactions', {
        ...formData,
        amount: parsedAmount,
        date: new Date().toISOString() // Always use current time
      });

      if (response.data.success) {
        Alert.alert('Thành công', 'Tạo giao dịch thành công', [
          {
            text: 'OK',
            onPress: () => navigation.goBack()
          }
        ]);
      } else {
        Alert.alert('Lỗi', response.data.message);
      }
    } catch (error) {
      console.log('Error creating transaction:', error.response?.data || error);
      const serverMessage = error.response?.data?.message;
      const validation = error.response?.data?.errors?.[0];
      const detail = validation ? `${validation.param}: ${validation.msg}` : '';
      Alert.alert('Lỗi', serverMessage ? `${serverMessage}${detail ? `\n${detail}` : ''}` : 'Tạo giao dịch thất bại');
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getFilteredCategories = () => {
    return categories.filter(cat => cat.type === formData.type);
  };

  const getFilteredWallets = () => {
    if (formData.type === 'transfer') {
      return wallets.filter(wallet => wallet._id !== formData.wallet);
    }
    return wallets;
  };

  const getBudgetWallets = () => {
    return wallets.filter(w => w.type === 'budget_wallet');
  };

  const getRegularWallets = () => {
    return wallets.filter(w => w.type !== 'budget_wallet');
  };

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.container}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.backButtonText}>← Quay lại</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Tạo giao dịch</Text>
            <View style={styles.placeholder} />
          </View>

          <View style={styles.formContainer}>
            <Text style={styles.sectionTitle}>Loại giao dịch</Text>
            <View style={styles.typeContainer}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  formData.type === 'income' && styles.typeButtonSelected
                ]}
                onPress={() => {
                  updateFormData('type', 'income');
                  updateFormData('category', '');
                }}
              >
                <Text style={styles.typeIcon}>💰</Text>
                <Text style={[
                  styles.typeText,
                  formData.type === 'income' && styles.typeTextSelected
                ]}>
                  Tiền vào
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  formData.type === 'expense' && styles.typeButtonSelected
                ]}
                onPress={() => {
                  updateFormData('type', 'expense');
                  updateFormData('category', '');
                }}
              >
                <Text style={styles.typeIcon}>💸</Text>
                <Text style={[
                  styles.typeText,
                  formData.type === 'expense' && styles.typeTextSelected
                ]}>
                  Chi tiêu
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  formData.type === 'transfer' && styles.typeButtonSelected
                ]}
                onPress={() => {
                  updateFormData('type', 'transfer');
                  updateFormData('category', '');
                }}
              >
                <Text style={styles.typeIcon}>🔄</Text>
                <Text style={[
                  styles.typeText,
                  formData.type === 'transfer' && styles.typeTextSelected
                ]}>
                  Chuyển khoản
                </Text>
              </TouchableOpacity>
            </View>

            <CurrencyInput
              label="Số tiền *"
              value={formData.amount}
              onChangeText={(text) => updateFormData('amount', text)}
              style={styles.input}
              maxAmount={formData.wallet ? (wallets.find(w => w._id === formData.wallet)?.balance || 0) : undefined}
            />

            <TextInput
              label="Mô tả"
              value={formData.description}
              onChangeText={(text) => updateFormData('description', text)}
              mode="outlined"
              style={styles.input}
              theme={{
                colors: {
                  primary: '#667eea',
                  surface: 'white',
                },
              }}
            />

            <Text style={styles.sectionTitle}>Ví *</Text>

            {/* Budget Wallets */}
            {getBudgetWallets().length > 0 && (
              <>
                <Text style={styles.subSectionTitle}>💰 Ví chi tiêu</Text>
                <View style={styles.walletContainer}>
                  {getBudgetWallets().map((wallet) => (
                    <TouchableOpacity
                      key={wallet._id}
                      style={[
                        styles.walletOption,
                        formData.wallet === wallet._id && styles.walletOptionSelected
                      ]}
                      onPress={() => updateFormData('wallet', wallet._id)}
                    >
                      <Text style={styles.walletIcon}>{wallet.icon}</Text>
                      <View style={styles.walletInfo}>
                        <Text style={[
                          styles.walletName,
                          formData.wallet === wallet._id && styles.walletNameSelected
                        ]}>
                          {wallet.name}
                        </Text>
                        <Text style={styles.walletBalance}>{formatCurrency(wallet.balance)}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Regular Wallets */}
            {getRegularWallets().length > 0 && (
              <>
                <Text style={styles.subSectionTitle}>🏦 Ví thường</Text>
            <View style={styles.walletContainer}>
                  {getRegularWallets().map((wallet) => (
                <TouchableOpacity
                  key={wallet._id}
                  style={[
                    styles.walletOption,
                    formData.wallet === wallet._id && styles.walletOptionSelected
                  ]}
                  onPress={() => updateFormData('wallet', wallet._id)}
                >
                  <Text style={styles.walletIcon}>{wallet.icon}</Text>
                  <View style={styles.walletInfo}>
                    <Text style={[
                      styles.walletName,
                      formData.wallet === wallet._id && styles.walletNameSelected
                    ]}>
                      {wallet.name}
                    </Text>
                        <Text style={styles.walletBalance}>{formatCurrency(wallet.balance)}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
              </>
            )}

            {formData.type !== 'transfer' && (
              <>
                <Text style={styles.sectionTitle}>Danh mục ví *</Text>
            <View style={styles.categoryContainer}>
              {getFilteredCategories().map((category) => (
                <TouchableOpacity
                  key={category._id}
                  style={[
                    styles.categoryOption,
                    formData.category === category._id && styles.categoryOptionSelected
                  ]}
                  onPress={() => {
                    if (formData.category === category._id) {
                      updateFormData('category', '');
                    } else {
                      updateFormData('category', category._id);
                    }
                  }}
                >
                  <Text style={styles.categoryIcon}>{category.icon}</Text>
                  <Text style={[
                    styles.categoryName,
                    formData.category === category._id && styles.categoryNameSelected
                  ]}>
                    {category.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
              </>
            )}

            {formData.type === 'transfer' && (
              <>
                <Text style={styles.sectionTitle}>Chuyển đến ví *</Text>
                
                {/* Budget Wallets for Transfer */}
                {getFilteredWallets().filter(w => w.type === 'budget_wallet').length > 0 && (
                  <>
                    <Text style={styles.subSectionTitle}>💰 Ví chi tiêu</Text>
                <View style={styles.walletContainer}>
                      {getFilteredWallets().filter(w => w.type === 'budget_wallet').map((wallet) => (
                    <TouchableOpacity
                      key={wallet._id}
                      style={[
                        styles.walletOption,
                        formData.transferToWallet === wallet._id && styles.walletOptionSelected
                      ]}
                      onPress={() => updateFormData('transferToWallet', wallet._id)}
                    >
                      <Text style={styles.walletIcon}>{wallet.icon}</Text>
                      <View style={styles.walletInfo}>
                        <Text style={[
                          styles.walletName,
                          formData.transferToWallet === wallet._id && styles.walletNameSelected
                        ]}>
                          {wallet.name}
                        </Text>
                            <Text style={styles.walletBalance}>{formatCurrency(wallet.balance)}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

                {/* Regular Wallets for Transfer */}
                {getFilteredWallets().filter(w => w.type !== 'budget_wallet').length > 0 && (
                  <>
                    <Text style={styles.subSectionTitle}>🏦 Ví thường</Text>
                    <View style={styles.walletContainer}>
                      {getFilteredWallets().filter(w => w.type !== 'budget_wallet').map((wallet) => (
                        <TouchableOpacity
                          key={wallet._id}
                          style={[
                            styles.walletOption,
                            formData.transferToWallet === wallet._id && styles.walletOptionSelected
                          ]}
                          onPress={() => updateFormData('transferToWallet', wallet._id)}
                        >
                          <Text style={styles.walletIcon}>{wallet.icon}</Text>
                          <View style={styles.walletInfo}>
                            <Text style={[
                              styles.walletName,
                              formData.transferToWallet === wallet._id && styles.walletNameSelected
                            ]}>
                              {wallet.name}
                            </Text>
                            <Text style={styles.walletBalance}>{formatCurrency(wallet.balance)}</Text>
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}
              </>
            )}

            <TextInput
              label="Ghi chú"
              value={formData.note}
              onChangeText={(text) => updateFormData('note', text)}
              mode="outlined"
              multiline
              numberOfLines={3}
              style={styles.input}
              theme={{
                colors: {
                  primary: '#667eea',
                  surface: 'white',
                },
              }}
            />

            <Button
              mode="contained"
              onPress={handleSubmit}
              loading={loading}
              disabled={loading}
              style={styles.submitButton}
              buttonColor="#667eea"
            >
              {loading ? 'Đang tạo...' : 'Tạo giao dịch'}
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 50,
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
  formContainer: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 30,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  input: {
    marginBottom: 20,
    backgroundColor: 'white',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    marginTop: 10,
  },
  subSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#667eea',
    marginBottom: 10,
    marginTop: 5,
  },
  typeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginHorizontal: 5,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  typeButtonSelected: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  typeIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  typeText: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
  },
  typeTextSelected: {
    color: 'white',
    fontWeight: 'bold',
  },
  walletContainer: {
    marginBottom: 20,
  },
  walletOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  walletOptionSelected: {
    backgroundColor: '#e3f2fd',
    borderColor: '#667eea',
  },
  walletIcon: {
    fontSize: 24,
    marginRight: 15,
  },
  walletInfo: {
    flex: 1,
  },
  walletName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  walletNameSelected: {
    color: '#667eea',
  },
  walletType: {
    fontSize: 14,
    color: '#666',
  },
  walletBalance: {
    fontSize: 13,
    color: '#22c55e',
    fontWeight: '600',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryOptionSelected: {
    backgroundColor: '#e3f2fd',
    borderColor: '#667eea',
  },
  categoryIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  categoryName: {
    fontSize: 14,
    color: '#333',
  },
  categoryNameSelected: {
    color: '#667eea',
    fontWeight: 'bold',
  },
  submitButton: {
    borderRadius: 10,
    marginTop: 20,
  },
});

export default CreateTransactionScreen;
