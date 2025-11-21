import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../config/api';
import { formatCurrency, formatDateTime } from '../../utils/formatCurrency';

const CategoryDetailScreen = ({ route, navigation }) => {
  const { category } = route.params || {};
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (category?._id) {
      fetchStats();
    }
  }, [category]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/categories/${category._id}/stats`);
      if (response.data.success) {
        setStats(response.data.stats);
      }
    } catch (error) {
      console.log('Error fetching category stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTypeName = (type) => {
    return type === 'income' ? 'Tiền vào' : 'Chi tiêu';
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>← Quay lại</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Chi tiết danh mục</Text>
        <View style={{ width: 80 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {!category ? (
          <Text style={styles.empty}>Không tìm thấy danh mục</Text>
        ) : (
          <>
            {/* Category Info Card */}
            <View style={styles.infoCard}>
              <View style={styles.iconContainer}>
                <Text style={styles.categoryIcon}>{category.icon}</Text>
              </View>
              <Text style={styles.categoryName}>{category.name}</Text>
              <Text style={styles.categoryType}>{getTypeName(category.type)}</Text>
              {category.description && (
                <Text style={styles.categoryDescription}>{category.description}</Text>
              )}
              {category.parentCategory && (
                <View style={styles.parentBadge}>
                  <Text style={styles.parentBadgeText}>
                    Thuộc nhóm: {category.parentCategory.name}
                  </Text>
                </View>
              )}
            </View>

            {/* Stats Card */}
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#667eea" />
              </View>
            ) : stats ? (
              <>
                <View style={styles.statsCard}>
                  <Text style={styles.sectionTitle}>Thống kê tháng này</Text>
                  
                  <View style={styles.statRow}>
                    <Text style={styles.statLabel}>Tổng giao dịch</Text>
                    <Text style={styles.statValue}>
                      {stats.totalTransactions || 0} giao dịch
                    </Text>
                  </View>

                  <View style={styles.statRow}>
                    <Text style={styles.statLabel}>Tổng số tiền</Text>
                    <Text style={[styles.statValue, styles.amountValue]}>
                      {formatCurrency(stats.monthlyTotal || 0)}
                    </Text>
                  </View>
                </View>

                {/* Recent Transactions */}
                {stats.recentTransactions && stats.recentTransactions.length > 0 && (
                  <View style={styles.transactionsCard}>
                    <Text style={styles.sectionTitle}>Giao dịch gần đây</Text>
                    {stats.recentTransactions.map((transaction, index) => (
                      <View key={index} style={styles.transactionRow}>
                        <View style={styles.transactionLeft}>
                          <Text style={styles.transactionAmount}>
                            {category.type === 'income' ? '+' : '-'}
                            {formatCurrency(transaction.amount)}
                          </Text>
                          {transaction.description && (
                            <Text style={styles.transactionDesc}>
                              {transaction.description}
                            </Text>
                          )}
                          {transaction.wallet && (
                            <Text style={styles.transactionWallet}>
                              {transaction.wallet.name}
                            </Text>
                          )}
                        </View>
                        <Text style={styles.transactionDate}>
                          {formatDateTime(transaction.date)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </>
            ) : null}

            {/* Details Card */}
            <View style={styles.detailsCard}>
              <Text style={styles.sectionTitle}>Thông tin chi tiết</Text>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Loại</Text>
                <Text style={styles.detailValue}>{getTypeName(category.type)}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Icon</Text>
                <Text style={styles.detailValue}>{category.icon}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Màu sắc</Text>
                <View style={styles.colorPreview}>
                  <View 
                    style={[styles.colorBox, { backgroundColor: category.color }]} 
                  />
                  <Text style={styles.detailValue}>{category.color}</Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Trạng thái</Text>
                <Text style={styles.detailValue}>
                  {category.isActive ? '✅ Đang hoạt động' : '❌ Đã tắt'}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Danh mục mặc định</Text>
                <Text style={styles.detailValue}>
                  {category.isDefault ? '✅ Có' : '❌ Không'}
                </Text>
              </View>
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
  infoCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  categoryIcon: {
    fontSize: 40,
  },
  categoryName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  categoryType: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  categoryDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  parentBadge: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 12,
  },
  parentBadgeText: {
    fontSize: 12,
    color: '#667eea',
    fontWeight: '600',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  statsCard: {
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
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  amountValue: {
    color: '#667eea',
  },
  transactionsCard: {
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
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  transactionLeft: {
    flex: 1,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  transactionDesc: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  transactionWallet: {
    fontSize: 12,
    color: '#999',
  },
  transactionDate: {
    fontSize: 12,
    color: '#999',
    marginLeft: 12,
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
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  colorPreview: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorBox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
});

export default CategoryDetailScreen;

