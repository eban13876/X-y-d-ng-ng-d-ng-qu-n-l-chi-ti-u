import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { formatCurrency, formatDateTime } from '../../utils/formatCurrency';

const TransactionDetailScreen = ({ route, navigation }) => {
  const { transaction } = route.params || {};

  const formatDateFull = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTypeName = (type) => {
    switch (type) {
      case 'income': return 'Tiền vào';
      case 'expense': return 'Chi tiêu';
      case 'transfer': return 'Chuyển khoản';
      default: return type;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'income': return '#22c55e';
      case 'expense': return '#ef4444';
      case 'transfer': return '#3b82f6';
      default: return '#666';
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'income': return '💰';
      case 'expense': return '💸';
      case 'transfer': return '🔄';
      default: return '📝';
    }
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>← Quay lại</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Chi tiết giao dịch</Text>
        <View style={{ width: 80 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {!transaction ? (
          <Text style={styles.empty}>Không tìm thấy giao dịch</Text>
        ) : (
          <>
            {/* Amount Card */}
            <View style={styles.amountCard}>
              <Text style={styles.typeIcon}>{getTypeIcon(transaction.type)}</Text>
              <Text style={[styles.typeLabel, { color: getTypeColor(transaction.type) }]}>
                {getTypeName(transaction.type)}
              </Text>
              <Text style={[styles.amount, { color: getTypeColor(transaction.type) }]}>
                {transaction.type === 'income' ? '+' : '-'}
                {formatCurrency(transaction.amount)}
              </Text>
              {transaction.description && (
                <Text style={styles.description}>{transaction.description}</Text>
              )}
            </View>

            {/* Details Card */}
            <View style={styles.detailsCard}>
              <Text style={styles.sectionTitle}>Thông tin chi tiết</Text>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Ví</Text>
                <Text style={[styles.detailValue, styles.walletName]}>
                  {transaction.wallet?.icon} {transaction.wallet?.name || 'N/A'}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Danh mục</Text>
                <Text style={styles.detailValue}>
                  {transaction.category?.icon} {transaction.category?.name || 'N/A'}
                </Text>
              </View>

              {transaction.transferToWallet && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Chuyển đến</Text>
                  <Text style={styles.detailValue}>
                    {transaction.transferToWallet.icon} {transaction.transferToWallet.name}
                  </Text>
                </View>
              )}

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Ngày giờ</Text>
                <Text style={styles.detailValue}>{formatDateFull(transaction.date)}</Text>
              </View>

              {transaction.note && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Ghi chú</Text>
                  <Text style={styles.detailValue}>{transaction.note}</Text>
                </View>
              )}

              {transaction.isRecurring && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Giao dịch định kỳ</Text>
                  <Text style={styles.detailValue}>✅ Có</Text>
                </View>
              )}

              {transaction.tags && transaction.tags.length > 0 && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Tags</Text>
                  <View style={styles.tagsContainer}>
                    {transaction.tags.map((tag, index) => (
                      <View key={index} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {transaction.location?.name && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Địa điểm</Text>
                  <Text style={styles.detailValue}>📍 {transaction.location.name}</Text>
                </View>
              )}
            </View>

            {/* Metadata */}
            <View style={styles.metadataCard}>
              <Text style={styles.metadataTitle}>Thông tin hệ thống</Text>
              <Text style={styles.metadataText}>
                Tạo lúc: {new Date(transaction.createdAt).toLocaleString('vi-VN')}
              </Text>
              {transaction.updatedAt !== transaction.createdAt && (
                <Text style={styles.metadataText}>
                  Cập nhật: {new Date(transaction.updatedAt).toLocaleString('vi-VN')}
                </Text>
              )}
            </View>
          </>
        )}
      </ScrollView>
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
  empty: { textAlign: 'center', color: '#666', marginTop: 20 },
  amountCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 30,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  typeIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  typeLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  amount: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  detailsCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    flex: 2,
    textAlign: 'right',
  },
  walletName: {
    color: '#667eea',
    fontWeight: 'bold',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 2,
    justifyContent: 'flex-end',
  },
  tag: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 4,
    marginBottom: 4,
  },
  tagText: {
    fontSize: 12,
    color: '#667eea',
  },
  metadataCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  metadataTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 8,
  },
  metadataText: {
    fontSize: 11,
    color: '#999',
    marginBottom: 4,
  },
});

export default TransactionDetailScreen;

