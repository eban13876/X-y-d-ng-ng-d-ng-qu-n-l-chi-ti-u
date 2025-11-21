import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  RefreshControl,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import api from '../../config/api';

const SystemConfigScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');

  useEffect(() => {
    fetchConfigs();
  }, [selectedCategory]);

  const fetchConfigs = async () => {
    try {
      setLoading(true);
      const params = selectedCategory ? `?category=${selectedCategory}` : '';
      const response = await api.get(`/system-configs${params}`);
      if (response.data.success) {
        setConfigs(response.data.configs);
      }
    } catch (error) {
      console.log('Error fetching configs:', error);
      Alert.alert('Lỗi', 'Không thể tải cấu hình hệ thống');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchConfigs();
    setRefreshing(false);
  };

  const handleUpdateConfig = async (configKey, newValue) => {
    try {
      const response = await api.put(`/system-configs/${configKey}`, {
        value: newValue
      });

      if (response.data.success) {
        Alert.alert('Thành công', 'Cập nhật cấu hình thành công');
        fetchConfigs();
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Cập nhật cấu hình thất bại');
    }
  };

  const getCategoryName = (category) => {
    const categories = {
      general: 'Tổng quan',
      security: 'Bảo mật',
      notification: 'Thông báo',
      payment: 'Thanh toán',
      ui: 'Giao diện',
      feature: 'Tính năng'
    };
    return categories[category] || category;
  };

  const getTypeName = (type) => {
    const types = {
      string: 'Chuỗi',
      number: 'Số',
      boolean: 'Boolean',
      object: 'Đối tượng',
      array: 'Mảng'
    };
    return types[type] || type;
  };

  const renderConfigValue = (config) => {
    switch (config.type) {
      case 'boolean':
        return (
          <TouchableOpacity
            style={[
              styles.switch,
              config.value && styles.switchActive
            ]}
            onPress={() => handleUpdateConfig(config.key, !config.value)}
          >
            <View style={[
              styles.switchThumb,
              config.value && styles.switchThumbActive
            ]} />
          </TouchableOpacity>
        );
      case 'number':
        return (
          <TouchableOpacity
            style={styles.valueButton}
            onPress={() => {
              Alert.prompt(
                'Cập nhật giá trị',
                `Nhập giá trị mới cho ${config.description}:`,
                [
                  { text: 'Hủy', style: 'cancel' },
                  {
                    text: 'Cập nhật',
                    onPress: (text) => {
                      const numValue = parseFloat(text);
                      if (!isNaN(numValue)) {
                        handleUpdateConfig(config.key, numValue);
                      } else {
                        Alert.alert('Lỗi', 'Giá trị phải là số');
                      }
                    }
                  }
                ],
                'plain-text',
                config.value.toString()
              );
            }}
          >
            <Text style={styles.valueText}>{config.value}</Text>
          </TouchableOpacity>
        );
      default:
        return (
          <TouchableOpacity
            style={styles.valueButton}
            onPress={() => {
              Alert.prompt(
                'Cập nhật giá trị',
                `Nhập giá trị mới cho ${config.description}:`,
                [
                  { text: 'Hủy', style: 'cancel' },
                  {
                    text: 'Cập nhật',
                    onPress: (text) => {
                      if (text !== null) {
                        handleUpdateConfig(config.key, text);
                      }
                    }
                  }
                ],
                'plain-text',
                config.value.toString()
              );
            }}
          >
            <Text style={styles.valueText} numberOfLines={1}>
              {config.value.toString()}
            </Text>
          </TouchableOpacity>
        );
    }
  };

  const renderConfig = ({ item }) => (
    <View style={styles.configCard}>
      <View style={styles.configHeader}>
        <View style={styles.configInfo}>
          <Text style={styles.configKey}>{item.key}</Text>
          <Text style={styles.configDescription}>{item.description}</Text>
          <View style={styles.configMeta}>
            <Text style={styles.configType}>{getTypeName(item.type)}</Text>
            {item.isPublic && (
              <Text style={styles.publicBadge}>Công khai</Text>
            )}
            {!item.isEditable && (
              <Text style={styles.readonlyBadge}>Chỉ đọc</Text>
            )}
          </View>
        </View>
        <View style={styles.configValue}>
          {renderConfigValue(item)}
        </View>
      </View>
    </View>
  );

  const renderFilterBar = () => (
    <View style={styles.filterBar}>
      <TouchableOpacity
        style={[
          styles.filterButton,
          selectedCategory === '' && styles.filterButtonActive
        ]}
        onPress={() => setSelectedCategory('')}
      >
        <Text style={[
          styles.filterButtonText,
          selectedCategory === '' && styles.filterButtonTextActive
        ]}>
          Tất cả
        </Text>
      </TouchableOpacity>
      {['general', 'security', 'notification', 'payment', 'ui', 'feature'].map((category) => (
        <TouchableOpacity
          key={category}
          style={[
            styles.filterButton,
            selectedCategory === category && styles.filterButtonActive
          ]}
          onPress={() => setSelectedCategory(category)}
        >
          <Text style={[
            styles.filterButtonText,
            selectedCategory === category && styles.filterButtonTextActive
          ]}>
            {getCategoryName(category)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>⚙️</Text>
      <Text style={styles.emptyTitle}>Không có cấu hình nào</Text>
      <Text style={styles.emptyDescription}>
        Không tìm thấy cấu hình phù hợp với bộ lọc
      </Text>
    </View>
  );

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
        <Text style={styles.title}>Cấu hình hệ thống</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        {renderFilterBar()}
        
        {configs.length === 0 ? (
          renderEmptyState()
        ) : (
          <FlatList
            data={configs}
            renderItem={renderConfig}
            keyExtractor={(item) => item.key}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#667eea']}
                tintColor="#667eea"
              />
            }
            contentContainerStyle={styles.configList}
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
  placeholder: {
    width: 80,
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
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 8,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  filterButtonActive: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  filterButtonText: {
    fontSize: 10,
    color: '#333',
  },
  filterButtonTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  configList: {
    padding: 20,
  },
  configCard: {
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
  configHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  configInfo: {
    flex: 1,
    marginRight: 15,
  },
  configKey: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  configDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  configMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  configType: {
    fontSize: 12,
    color: '#999',
    marginRight: 10,
  },
  publicBadge: {
    fontSize: 10,
    color: '#4CAF50',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginRight: 5,
  },
  readonlyBadge: {
    fontSize: 10,
    color: '#FF9800',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  configValue: {
    alignItems: 'center',
  },
  valueButton: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  valueText: {
    fontSize: 14,
    color: '#333',
    fontWeight: 'bold',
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
    lineHeight: 24,
  },
});

export default SystemConfigScreen;
