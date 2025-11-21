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

const CreateBudgetScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [grouped, setGrouped] = useState({ parents: [], byParentId: {} });
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    period: 'monthly',
    startDate: new Date().toISOString(),
    endDate: '',
    wallet: '',
    category: '',
    alertThreshold: '80',
    isAlertEnabled: true,
    description: ''
  });

  useEffect(() => {
    fetchWallets();
    fetchCategories();
    calculateEndDate();
  }, [formData.startDate, formData.period]);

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
      const response = await api.get('/categories?type=expense');
      if (response.data.success) {
        const list = response.data.categories;
        setCategories(list);
        // Build groups: parents are items with no parentCategory
        const parents = list.filter(c => !c.parentCategory);
        const byParentId = {};
        parents.forEach(p => {
          byParentId[p._id] = list.filter(c => c.parentCategory && c.parentCategory._id === p._id);
        });
        setGrouped({ parents, byParentId });
      }
    } catch (error) {
      console.log('Error fetching categories:', error);
    }
  };

  const calculateEndDate = () => {
    if (!formData.startDate) return;

    const startDate = new Date(formData.startDate);
    let endDate = new Date(startDate);

    switch (formData.period) {
      case 'daily':
        endDate.setDate(startDate.getDate() + 1);
        break;
      case 'weekly':
        endDate.setDate(startDate.getDate() + 7);
        break;
      case 'monthly':
        endDate.setMonth(startDate.getMonth() + 1);
        break;
      case 'yearly':
        endDate.setFullYear(startDate.getFullYear() + 1);
        break;
    }

    setFormData(prev => ({
      ...prev,
      endDate: endDate.toISOString()
    }));
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.amount || !formData.wallet) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin bắt buộc');
      return;
    }

    if (isNaN(parseFloat(formData.amount))) {
      Alert.alert('Lỗi', 'Số tiền phải là số hợp lệ');
      return;
    }

    const parsedAmount = parseFloat(formData.amount);
    if (parsedAmount <= 0) {
      Alert.alert('Lỗi', 'Số tiền phải lớn hơn 0');
      return;
    }

    // Check wallet balance
    const selectedWallet = wallets.find(w => w._id === formData.wallet);
    if (selectedWallet && parsedAmount > selectedWallet.balance) {
      Alert.alert(
        '⚠️ Vượt ngân sách',
        `Số tiền ngân sách (${formatCurrency(parsedAmount)}) vượt quá số dư ví (${formatCurrency(selectedWallet.balance)}).\n\nVui lòng kiểm tra lại số dư hoặc chọn ví khác.`,
        [{ text: 'Đã hiểu', style: 'default' }]
      );
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/budgets', {
        ...formData,
        amount: parseFloat(formData.amount),
        alertThreshold: parseInt(formData.alertThreshold)
      });

      if (response.data.success) {
        Alert.alert('Thành công', 'Tạo ngân sách thành công', [
          {
            text: 'OK',
            onPress: () => navigation.goBack()
          }
        ]);
      } else {
        Alert.alert('Lỗi', response.data.message);
      }
    } catch (error) {
      console.log('Error creating budget:', error);
      Alert.alert('Lỗi', error.response?.data?.message || 'Tạo ngân sách thất bại');
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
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
            <Text style={styles.title}>Tạo ngân sách</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Form */}
          <View style={styles.formContainer}>
            <TextInput
              label="Tên ngân sách *"
              value={formData.name}
              onChangeText={(text) => updateFormData('name', text)}
              mode="outlined"
              style={styles.input}
              theme={{
                colors: {
                  primary: '#667eea',
                  surface: 'white',
                },
              }}
            />

            <CurrencyInput
              label="Số tiền ngân sách *"
              value={formData.amount}
              onChangeText={(text) => updateFormData('amount', text)}
              style={styles.input}
              maxAmount={formData.wallet ? (wallets.find(w => w._id === formData.wallet)?.balance || 0) : undefined}
            />

            <Text style={styles.sectionTitle}>Chu kỳ</Text>
            <View style={styles.periodContainer}>
              {['daily', 'weekly', 'monthly', 'yearly'].map((period) => (
                <TouchableOpacity
                  key={period}
                  style={[
                    styles.periodOption,
                    formData.period === period && styles.periodOptionSelected
                  ]}
                  onPress={() => updateFormData('period', period)}
                >
                  <Text style={[
                    styles.periodText,
                    formData.period === period && styles.periodTextSelected
                  ]}>
                    {getPeriodName(period)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                📅 Thời gian: {new Date().toLocaleDateString('vi-VN')} - {new Date(formData.endDate).toLocaleDateString('vi-VN')}
              </Text>
            </View>

            <Text style={styles.sectionTitle}>Ví *</Text>
            <View style={styles.walletContainer}>
              {wallets.map((wallet) => (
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
                    <Text style={styles.walletType}>{wallet.type}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Danh mục ngân sách</Text>
            <View style={styles.categoryContainer}>
              <TouchableOpacity
                style={[
                  styles.categoryOption,
                  formData.category === '' && styles.categoryOptionSelected
                ]}
                onPress={() => updateFormData('category', '')}
              >
                <Text style={[
                  styles.categoryName,
                  formData.category === '' && styles.categoryNameSelected
                ]}>
                  Tổng chi tiêu trong tháng
                </Text>
              </TouchableOpacity>

              {/* Parent groups */}
              {grouped.parents.map(parent => (
                <View key={parent._id} style={{ width: '100%' }}>
                  <Text style={styles.parentHeader}>{parent.icon}  {parent.name}</Text>
                  {/* Option to choose whole parent group */}
                <TouchableOpacity
                  style={[
                    styles.categoryOption,
                      formData.category === parent._id && styles.categoryOptionSelected
                  ]}
                    onPress={() => updateFormData('category', parent._id)}
                >
                    <Text style={styles.categoryIcon}>📦</Text>
                  <Text style={[
                    styles.categoryName,
                      formData.category === parent._id && styles.categoryNameSelected
                    ]}>
                      Toàn bộ nhóm {parent.name}
                    </Text>
                  </TouchableOpacity>
                  {/* Children */}
                  <View style={styles.childrenWrap}>
                    {grouped.byParentId[parent._id].map(child => (
                      <TouchableOpacity
                        key={child._id}
                        style={[
                          styles.categoryChip,
                          formData.category === child._id && styles.categoryChipSelected
                        ]}
                        onPress={() => updateFormData('category', child._id)}
                      >
                        <Text style={styles.categoryIcon}>{child.icon}</Text>
                        <Text style={[
                          styles.categoryChipText,
                          formData.category === child._id && styles.categoryChipTextSelected
                        ]}>
                          {child.name}
                  </Text>
                </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))}
            </View>

            <TextInput
              label="Ngưỡng cảnh báo (%)"
              value={formData.alertThreshold}
              onChangeText={(text) => updateFormData('alertThreshold', text)}
              mode="outlined"
              keyboardType="numeric"
              style={styles.input}
              theme={{
                colors: {
                  primary: '#667eea',
                  surface: 'white',
                },
              }}
            />

            <View style={styles.switchContainer}>
              <Text style={styles.switchLabel}>Bật cảnh báo</Text>
              <TouchableOpacity
                style={[
                  styles.switch,
                  formData.isAlertEnabled && styles.switchActive
                ]}
                onPress={() => updateFormData('isAlertEnabled', !formData.isAlertEnabled)}
              >
                <View style={[
                  styles.switchThumb,
                  formData.isAlertEnabled && styles.switchThumbActive
                ]} />
              </TouchableOpacity>
            </View>

            <TextInput
              label="Mô tả"
              value={formData.description}
              onChangeText={(text) => updateFormData('description', text)}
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
              {loading ? 'Đang tạo...' : 'Tạo ngân sách'}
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
  periodContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  periodOption: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
    marginRight: 10,
    marginBottom: 10,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  periodOptionSelected: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  periodText: {
    fontSize: 12,
    color: '#333',
  },
  periodTextSelected: {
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
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  parentHeader: {
    width: '100%',
    fontSize: 14,
    fontWeight: 'bold',
    color: '#555',
    marginTop: 10,
    marginBottom: 6,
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
  childrenWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryChipSelected: {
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
  categoryChipText: {
    fontSize: 13,
    color: '#333',
  },
  categoryChipTextSelected: {
    color: '#667eea',
    fontWeight: 'bold',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  switchLabel: {
    fontSize: 16,
    color: '#333',
  },
  switch: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#ddd',
    justifyContent: 'center',
    padding: 2,
  },
  switchActive: {
    backgroundColor: '#667eea',
  },
  switchThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'white',
    alignSelf: 'flex-start',
  },
  switchThumbActive: {
    alignSelf: 'flex-end',
  },
  submitButton: {
    borderRadius: 10,
    marginTop: 20,
  },
  infoBox: {
    backgroundColor: '#f0f9ff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  infoText: {
    fontSize: 13,
    color: '#0369a1',
  },
});

export default CreateBudgetScreen;
