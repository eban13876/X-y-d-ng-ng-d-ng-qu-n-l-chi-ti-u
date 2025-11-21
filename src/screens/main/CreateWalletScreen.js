import React, { useState } from 'react';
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

const CreateWalletScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: 'cash',
    balance: '',
    currency: 'VND',
    description: '',
    color: '#667eea',
    icon: '💰'
  });

  const walletTypes = [
    { key: 'cash', label: 'Tiền mặt', icon: '💵' },
    { key: 'bank', label: 'Ngân hàng', icon: '🏦' },
    { key: 'credit_card', label: 'Thẻ tín dụng', icon: '💳' },
    { key: 'digital_wallet', label: 'Ví điện tử', icon: '📱' },
    { key: 'investment', label: 'Đầu tư', icon: '📈' },
    { key: 'other', label: 'Khác', icon: '💼' }
  ];

  const currencies = [
    { key: 'VND', label: 'VND - Đồng Việt Nam' },
    { key: 'USD', label: 'USD - Đô la Mỹ' },
    { key: 'EUR', label: 'EUR - Euro' },
    { key: 'JPY', label: 'JPY - Yên Nhật' },
    { key: 'CNY', label: 'CNY - Nhân dân tệ' }
  ];

  const colors = [
    '#667eea', '#764ba2', '#f093fb', '#f5576c',
    '#4facfe', '#00f2fe', '#43e97b', '#38f9d7',
    '#ffecd2', '#fcb69f', '#a8edea', '#fed6e3'
  ];

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên ví');
      return;
    }

    if (formData.balance && isNaN(parseFloat(formData.balance))) {
      Alert.alert('Lỗi', 'Số dư phải là số hợp lệ');
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/wallets', {
        ...formData,
        balance: formData.balance ? parseFloat(formData.balance) : 0
      });

      if (response.data.success) {
        Alert.alert('Thành công', 'Tạo ví thành công', [
          {
            text: 'OK',
            onPress: () => navigation.goBack()
          }
        ]);
      } else {
        Alert.alert('Lỗi', response.data.message);
      }
    } catch (error) {
      console.log('Error creating wallet:', error);
      Alert.alert('Lỗi', error.response?.data?.message || 'Tạo ví thất bại');
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const selectType = (type) => {
    const selectedType = walletTypes.find(t => t.key === type);
    updateFormData('type', type);
    updateFormData('icon', selectedType.icon);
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
            <Text style={styles.title}>Tạo ví mới</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Form */}
          <View style={styles.formContainer}>
            <TextInput
              label="Tên ví *"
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

            <Text style={styles.sectionTitle}>Loại ví</Text>
            <View style={styles.typeGrid}>
              {walletTypes.map((type) => (
                <TouchableOpacity
                  key={type.key}
                  style={[
                    styles.typeOption,
                    formData.type === type.key && styles.typeOptionSelected
                  ]}
                  onPress={() => selectType(type.key)}
                >
                  <Text style={styles.typeIcon}>{type.icon}</Text>
                  <Text style={[
                    styles.typeLabel,
                    formData.type === type.key && styles.typeLabelSelected
                  ]}>
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <CurrencyInput
              label="Số dư ban đầu"
              value={formData.balance}
              onChangeText={(text) => updateFormData('balance', text)}
              style={styles.input}
            />

            <Text style={styles.sectionTitle}>Tiền tệ</Text>
            <View style={styles.currencyContainer}>
              {currencies.map((currency) => (
                <TouchableOpacity
                  key={currency.key}
                  style={[
                    styles.currencyOption,
                    formData.currency === currency.key && styles.currencyOptionSelected
                  ]}
                  onPress={() => updateFormData('currency', currency.key)}
                >
                  <Text style={[
                    styles.currencyText,
                    formData.currency === currency.key && styles.currencyTextSelected
                  ]}>
                    {currency.key}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Màu sắc</Text>
            <View style={styles.colorGrid}>
              {colors.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    formData.color === color && styles.colorOptionSelected
                  ]}
                  onPress={() => updateFormData('color', color)}
                >
                  {formData.color === color && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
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
              {loading ? 'Đang tạo...' : 'Tạo ví'}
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
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  typeOption: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  typeOptionSelected: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  typeIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  typeLabel: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
  },
  typeLabelSelected: {
    color: 'white',
    fontWeight: 'bold',
  },
  currencyContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  currencyOption: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
    marginRight: 10,
    marginBottom: 10,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  currencyOptionSelected: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  currencyText: {
    fontSize: 14,
    color: '#333',
  },
  currencyTextSelected: {
    color: 'white',
    fontWeight: 'bold',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
    marginBottom: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorOptionSelected: {
    borderColor: '#333',
  },
  checkmark: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  submitButton: {
    borderRadius: 10,
    marginTop: 20,
  },
});

export default CreateWalletScreen;
