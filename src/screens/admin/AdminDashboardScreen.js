import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import api from '../../config/api';

const { width } = Dimensions.get('window');

const AdminDashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/dashboard');
      if (response.data.success) {
        setStats(response.data.stats);
      }
    } catch (error) {
      console.log('Error fetching dashboard stats:', error);
      Alert.alert('Lỗi', 'Không thể tải thống kê dashboard');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardStats();
    setRefreshing(false);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat('vi-VN').format(num);
  };

  const renderStatCard = (title, value, icon, color = '#667eea') => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={styles.statHeader}>
        <Text style={styles.statIcon}>{icon}</Text>
        <Text style={styles.statValue}>{value}</Text>
      </View>
      <Text style={styles.statTitle}>{title}</Text>
    </View>
  );

  const renderQuickActions = () => (
    <View style={styles.actionsCard}>
      <Text style={styles.cardTitle}>Thao tác nhanh</Text>
      <View style={styles.actionsGrid}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('UserManagement')}
        >
          <Text style={styles.actionIcon}>👥</Text>
          <Text style={styles.actionText}>Quản lý người dùng</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('SystemConfig')}
        >
          <Text style={styles.actionIcon}>⚙️</Text>
          <Text style={styles.actionText}>Cấu hình hệ thống</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('TransactionManagement')}
        >
          <Text style={styles.actionIcon}>📝</Text>
          <Text style={styles.actionText}>Quản lý giao dịch</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('NotificationCenter')}
        >
          <Text style={styles.actionIcon}>🔔</Text>
          <Text style={styles.actionText}>Trung tâm thông báo</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Notebook')}
        >
          <Text style={styles.actionIcon}>📓</Text>
          <Text style={styles.actionText}>Sổ tay ghi chú</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderMonthlyStats = () => {
    if (!stats?.monthlyStats) return null;

    return (
      <View style={styles.chartCard}>
        <Text style={styles.cardTitle}>Thống kê tháng này</Text>
        <View style={styles.monthlyStatsContainer}>
          {stats.monthlyStats.map((item, index) => (
            <View key={index} style={styles.monthlyStatItem}>
              <Text style={styles.monthlyStatType}>
                {item._id === 'income' ? 'Tiền vào' : 'Chi tiêu'}
              </Text>
              <Text style={styles.monthlyStatValue}>
                {formatCurrency(item.total)}
              </Text>
              <Text style={styles.monthlyStatCount}>
                {formatNumber(item.count)} giao dịch
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderUserGrowth = () => {
    if (!stats?.userGrowth) return null;

    return (
      <View style={styles.chartCard}>
        <Text style={styles.cardTitle}>Tăng trưởng người dùng (6 tháng gần đây)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.growthContainer}>
            {stats.userGrowth.map((item, index) => (
              <View key={index} style={styles.growthItem}>
                <Text style={styles.growthMonth}>
                  {item._id.month}/{item._id.year}
                </Text>
                <View style={styles.growthBar}>
                  <View
                    style={[
                      styles.growthBarFill,
                      {
                        height: `${Math.max((item.count / Math.max(...stats.userGrowth.map(g => g.count))) * 100, 10)}%`,
                        backgroundColor: '#667eea'
                      }
                    ]}
                  />
                </View>
                <Text style={styles.growthCount}>{item.count}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  };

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
        <Text style={styles.title}>Admin Dashboard</Text>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={fetchDashboardStats}
        >
          <Text style={styles.refreshButtonText}>🔄</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#667eea']}
            tintColor="#667eea"
          />
        }
      >
        {/* Overview Stats */}
        {stats?.overview && (
          <View style={styles.statsContainer}>
            <Text style={styles.sectionTitle}>Tổng quan hệ thống</Text>
            <View style={styles.statsGrid}>
              {renderStatCard(
                'Tổng người dùng',
                formatNumber(stats.overview.totalUsers),
                '👥',
                '#4CAF50'
              )}
              {renderStatCard(
                'Người dùng hoạt động',
                formatNumber(stats.overview.activeUsers),
                '✅',
                '#2196F3'
              )}
              {renderStatCard(
                'Tổng giao dịch',
                formatNumber(stats.overview.totalTransactions),
                '📝',
                '#FF9800'
              )}
              {renderStatCard(
                'Tổng ví',
                formatNumber(stats.overview.totalWallets),
                '💳',
                '#9C27B0'
              )}
              {renderStatCard(
                'Tổng danh mục',
                formatNumber(stats.overview.totalCategories),
                '📁',
                '#607D8B'
              )}
              {renderStatCard(
                'Tổng danh mục ví',
                formatNumber(stats.overview.totalBudgets),
                '💰',
                '#795548'
              )}
            </View>
          </View>
        )}

        {renderMonthlyStats()}
        {renderUserGrowth()}
        {renderQuickActions()}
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
  refreshButton: {
    padding: 10,
  },
  refreshButtonText: {
    color: 'white',
    fontSize: 20,
  },
  content: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  statsContainer: {
    padding: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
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
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statIcon: {
    fontSize: 24,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  statTitle: {
    fontSize: 14,
    color: '#666',
  },
  chartCard: {
    backgroundColor: 'white',
    margin: 20,
    marginTop: 0,
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  monthlyStatsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  monthlyStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  monthlyStatType: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  monthlyStatValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  monthlyStatCount: {
    fontSize: 12,
    color: '#999',
  },
  growthContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingVertical: 10,
  },
  growthItem: {
    alignItems: 'center',
    marginRight: 15,
    minWidth: 60,
  },
  growthMonth: {
    fontSize: 10,
    color: '#666',
    marginBottom: 5,
  },
  growthBar: {
    width: 20,
    height: 100,
    backgroundColor: '#e0e0e0',
    borderRadius: 10,
    marginBottom: 5,
    justifyContent: 'flex-end',
  },
  growthBarFill: {
    width: '100%',
    borderRadius: 10,
  },
  growthCount: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
  },
  actionsCard: {
    backgroundColor: 'white',
    margin: 20,
    marginTop: 0,
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginBottom: 10,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
  },
});

export default AdminDashboardScreen;
