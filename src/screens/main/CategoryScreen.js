import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  RefreshControl,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import api from '../../config/api';

const CategoryScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [searchText, setSearchText] = useState('');

  useFocusEffect(
    useCallback(() => {
      fetchCategories();
    }, [selectedType])
  );

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const params = selectedType ? `?type=${selectedType}` : '';
      const response = await api.get(`/categories${params}`);
      if (response.data.success) {
        setAllCategories(response.data.categories);
        applySearch(response.data.categories, searchText);
      }
    } catch (error) {
      console.log('Error fetching categories:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách danh mục');
    } finally {
      setLoading(false);
    }
  };

  const applySearch = (data, text) => {
    if (!text.trim()) {
      setCategories(data);
    } else {
      const filtered = data.filter(c =>
        c.name.toLowerCase().includes(text.toLowerCase()) ||
        c.description?.toLowerCase().includes(text.toLowerCase())
      );
      setCategories(filtered);
    }
  };

  const handleSearch = (text) => {
    setSearchText(text);
    applySearch(allCategories, text);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchCategories();
    setRefreshing(false);
  };

  const handleDeleteCategory = async (categoryId) => {
    Alert.alert(
      'Xác nhận xóa',
      'Bạn có chắc chắn muốn xóa danh mục này?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await api.delete(`/categories/${categoryId}`);
              if (response.data.success) {
                Alert.alert('Thành công', 'Xóa danh mục thành công');
                fetchCategories();
              }
            } catch (error) {
              Alert.alert('Lỗi', 'Xóa danh mục thất bại');
            }
          }
        }
      ]
    );
  };

  const getTypeName = (type) => {
    const types = {
      income: 'Tiền vào',
      expense: 'Chi tiêu'
    };
    return types[type] || type;
  };

  const renderCategory = ({ item }) => (
    <TouchableOpacity
      style={styles.categoryCard}
      onPress={() => navigation.navigate('CategoryDetail', { category: item })}
    >
      <View style={styles.categoryHeader}>
        <View style={styles.categoryIconContainer}>
          <Text style={styles.categoryIcon}>{item.icon}</Text>
        </View>
        <View style={styles.categoryInfo}>
          <Text style={styles.categoryName}>{item.name}</Text>
          <Text style={styles.categoryType}>{getTypeName(item.type)}</Text>
          {item.description && (
            <Text style={styles.categoryDescription}>{item.description}</Text>
          )}
        </View>
        {user?.role === 'admin' && (
          <View style={styles.categoryActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => navigation.navigate('EditCategory', { category: item })}
            >
              <Text style={styles.actionText}>✏️</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleDeleteCategory(item._id)}
            >
              <Text style={styles.actionText}>🗑️</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>📁</Text>
      <Text style={styles.emptyTitle}>Chưa có danh mục nào</Text>
      <Text style={styles.emptyDescription}>
        Tạo danh mục để phân loại giao dịch của bạn
      </Text>
      {user?.role === 'admin' && (
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => navigation.navigate('CreateCategory')}
        >
          <Text style={styles.createButtonText}>Tạo danh mục</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderFilterBar = () => (
    <View style={styles.filterBar}>
      <TouchableOpacity
        style={[
          styles.filterButton,
          selectedType === '' && styles.filterButtonActive
        ]}
        onPress={() => {
          setSelectedType('');
          fetchCategories();
        }}
      >
        <Text style={[
          styles.filterButtonText,
          selectedType === '' && styles.filterButtonTextActive
        ]}>
          Tất cả
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.filterButton,
          selectedType === 'income' && styles.filterButtonActive
        ]}
        onPress={() => {
          setSelectedType('income');
          fetchCategories();
        }}
      >
        <Text style={[
          styles.filterButtonText,
          selectedType === 'income' && styles.filterButtonTextActive
        ]}>
          Tiền vào
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.filterButton,
          selectedType === 'expense' && styles.filterButtonActive
        ]}
        onPress={() => {
          setSelectedType('expense');
          fetchCategories();
        }}
      >
        <Text style={[
          styles.filterButtonText,
          selectedType === 'expense' && styles.filterButtonTextActive
        ]}>
          Chi tiêu
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderStats = () => {
    const incomeCategories = categories.filter(c => c.type === 'income').length;
    const expenseCategories = categories.filter(c => c.type === 'expense').length;

    return (
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{incomeCategories}</Text>
          <Text style={styles.statLabel}>Tiền vào</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{expenseCategories}</Text>
          <Text style={styles.statLabel}>Chi tiêu</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{categories.length}</Text>
          <Text style={styles.statLabel}>Tổng cộng</Text>
        </View>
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
        <Text style={styles.title}>Danh mục</Text>
        {user?.role === 'admin' && (
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('CreateCategory')}
          >
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.content}>
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="🔍 Tìm kiếm danh mục..."
            value={searchText}
            onChangeText={handleSearch}
            returnKeyType="search"
          />
          {searchText.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => handleSearch('')}
            >
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {renderFilterBar()}
        {categories.length > 0 && renderStats()}
        
        {categories.length === 0 ? (
          renderEmptyState()
        ) : (
          <FlatList
            data={categories}
            renderItem={renderCategory}
            keyExtractor={(item) => item._id}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#667eea']}
                tintColor="#667eea"
              />
            }
            contentContainerStyle={styles.categoryList}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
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
  addButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#f8f9fa',
  },
  filterButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
    marginRight: 10,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  filterButtonActive: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  filterButtonText: {
    fontSize: 12,
    color: '#333',
  },
  filterButtonTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  categoryList: {
    padding: 20,
  },
  categoryCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  categoryIcon: {
    fontSize: 24,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  categoryType: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  categoryDescription: {
    fontSize: 12,
    color: '#999',
  },
  categoryActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 10,
    marginLeft: 5,
  },
  actionText: {
    fontSize: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  createButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'white',
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
  },
  clearButton: {
    marginLeft: 8,
    padding: 8,
  },
  clearText: {
    fontSize: 18,
    color: '#999',
  },
});

export default CategoryScreen;
