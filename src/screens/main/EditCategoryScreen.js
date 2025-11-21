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

const EditCategoryScreen = ({ navigation, route }) => {
  const { user } = useAuth();
  const { category } = route.params;
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: category.name || '',
    type: category.type || 'expense',
    icon: category.icon || '📁',
    color: category.color || '#667eea',
    description: category.description || ''
  });

  const categoryIcons = [
    '📁', '💰', '💸', '🍽️', '🛍️', '🚗', '🏥', '📚', '🎬', '📄',
    '✈️', '🏠', '⚡', '💧', '📱', '💻', '🎮', '🏋️', '🎵', '📺',
    '☕', '🍕', '🍔', '🥗', '🍰', '🍺', '🍷', '🚌', '🚕', '🚲',
    '🎯', '🎪', '🎨', '📷', '🎭', '🎪', '🎨', '📷', '🎭', '🎪'
  ];

  const categoryColors = [
    '#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe', '#00f2fe',
    '#43e97b', '#38f9d7', '#ffecd2', '#fcb69f', '#a8edea', '#fed6e3',
    '#ff9a9e', '#fecfef', '#fecfef', '#ffecd2', '#fcb69f', '#a8edea',
    '#fed6e3', '#ff9a9e', '#fecfef', '#fecfef', '#ffecd2', '#fcb69f'
  ];

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên danh mục');
      return;
    }

    try {
      setLoading(true);
      const response = await api.put(`/categories/${category._id}`, formData);

      if (response.data.success) {
        Alert.alert('Thành công', 'Cập nhật danh mục thành công', [
          {
            text: 'OK',
            onPress: () => navigation.goBack()
          }
        ]);
      } else {
        Alert.alert('Lỗi', response.data.message);
      }
    } catch (error) {
      console.log('Error updating category:', error);
      Alert.alert('Lỗi', error.response?.data?.message || 'Cập nhật danh mục thất bại');
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getTypeName = (type) => {
    const types = {
      income: 'Tiền vào',
      expense: 'Chi tiêu'
    };
    return types[type] || type;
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
            <Text style={styles.title}>Chỉnh sửa danh mục</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Form */}
          <View style={styles.formContainer}>
            <TextInput
              label="Tên danh mục *"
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

            <Text style={styles.sectionTitle}>Loại danh mục</Text>
            <View style={styles.typeContainer}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  formData.type === 'income' && styles.typeButtonSelected
                ]}
                onPress={() => updateFormData('type', 'income')}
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
                onPress={() => updateFormData('type', 'expense')}
              >
                <Text style={styles.typeIcon}>💸</Text>
                <Text style={[
                  styles.typeText,
                  formData.type === 'expense' && styles.typeTextSelected
                ]}>
                  Chi tiêu
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Icon</Text>
            <View style={styles.iconGrid}>
              {categoryIcons.map((icon, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.iconOption,
                    formData.icon === icon && styles.iconOptionSelected
                  ]}
                  onPress={() => updateFormData('icon', icon)}
                >
                  <Text style={styles.iconText}>{icon}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Màu sắc</Text>
            <View style={styles.colorGrid}>
              {categoryColors.map((color, index) => (
                <TouchableOpacity
                  key={index}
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
              {loading ? 'Đang cập nhật...' : 'Cập nhật danh mục'}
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
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  iconOption: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  iconOptionSelected: {
    backgroundColor: '#e3f2fd',
    borderColor: '#667eea',
  },
  iconText: {
    fontSize: 20,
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

export default EditCategoryScreen;
