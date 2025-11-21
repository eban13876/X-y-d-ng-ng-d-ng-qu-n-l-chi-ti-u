import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { formatCurrency } from '../../utils/formatCurrency';

const WalletDetailScreen = ({ route, navigation }) => {
  const { wallet } = route.params || {};

  const getWalletTypeName = (type) => {
    const types = {
      cash: 'Tiền mặt',
      bank: 'Ngân hàng',
      credit_card: 'Thẻ tín dụng',
      digital_wallet: 'Ví điện tử',
      investment: 'Đầu tư',
      other: 'Khác'
    };
    return types[type] || 'Khác';
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>← Quay lại</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Chi tiết ví</Text>
        <View style={{ width: 80 }} />
      </View>

      <View style={styles.content}>
        {!wallet ? (
          <Text style={styles.empty}>Không tìm thấy ví</Text>
        ) : (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Tên ví</Text>
              <Text style={styles.value}>{wallet.name}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Loại</Text>
              <Text style={styles.value}>{getWalletTypeName(wallet.type)}</Text>
            </View>
            {wallet.type === 'bank' && (
              <>
                <View style={styles.row}>
                  <Text style={styles.label}>Ngân hàng</Text>
                  <Text style={styles.value}>{wallet.bankProvider || '—'}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Chủ tài khoản</Text>
                  <Text style={styles.value}>{wallet.accountHolderName || '—'}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.label}>Số tài khoản</Text>
                  <Text style={styles.value}>{wallet.accountNumber || 'Admin chưa cấp'}</Text>
                </View>
              </>
            )}
            <View style={styles.row}>
              <Text style={styles.label}>Số dư</Text>
              <Text style={[styles.value, styles.balance]}>
                {formatCurrency(wallet.balance)}
              </Text>
            </View>
            {!!wallet.description && (
              <View style={styles.row}>
                <Text style={styles.label}>Mô tả</Text>
                <Text style={styles.value}>{wallet.description}</Text>
              </View>
            )}
          </View>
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
    padding: 20,
  },
  empty: { textAlign: 'center', color: '#666' },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  label: { color: '#666' },
  value: { color: '#111', fontWeight: 'bold' },
  balance: { color: '#22c55e' },
});

export default WalletDetailScreen;


