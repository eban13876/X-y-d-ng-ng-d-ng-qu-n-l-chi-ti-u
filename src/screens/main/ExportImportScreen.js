import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Share,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { useAuth } from '../../context/AuthContext';
import api from '../../config/api';

const ExportImportScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleExportData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/export-import/export', {
        responseType: 'blob'
      });

      // Convert blob to JSON
      const data = await response.data;
      
      // Create file content
      const fileName = `expense_data_${new Date().toISOString().split('T')[0]}.json`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(data, null, 2));

      // Share the file
      await Share.share({
        url: fileUri,
        title: 'Xuất dữ liệu chi tiêu',
        message: 'Dữ liệu chi tiêu cá nhân'
      });

      Alert.alert('Thành công', 'Xuất dữ liệu thành công');
    } catch (error) {
      console.log('Error exporting data:', error);
      Alert.alert('Lỗi', 'Xuất dữ liệu thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleImportData = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true
      });

      if (result.type === 'success') {
        const fileContent = await FileSystem.readAsStringAsync(result.uri);
        const data = JSON.parse(fileContent);

        Alert.alert(
          'Xác nhận import',
          'Bạn có chắc chắn muốn import dữ liệu này? Dữ liệu cũ sẽ không bị ghi đè.',
          [
            { text: 'Hủy', style: 'cancel' },
            {
              text: 'Import',
              onPress: async () => {
                try {
                  setLoading(true);
                  const response = await api.post('/export-import/import', { data });
                  
                  if (response.data.success) {
                    const results = response.data.results;
                    let message = 'Import thành công:\n';
                    message += `- Ví: ${results.wallets.created} tạo mới\n`;
                    message += `- Danh mục: ${results.categories.created} tạo mới\n`;
                    message += `- Giao dịch: ${results.transactions.created} tạo mới\n`;
                    message += `- Danh mục ví: ${results.budgets.created} tạo mới\n`;
                    message += `- Giao dịch định kỳ: ${results.recurringTransactions.created} tạo mới`;

                    Alert.alert('Thành công', message);
                  }
                } catch (error) {
                  Alert.alert('Lỗi', 'Import dữ liệu thất bại');
                } finally {
                  setLoading(false);
                }
              }
            }
          ]
        );
      }
    } catch (error) {
      console.log('Error importing data:', error);
      Alert.alert('Lỗi', 'Chọn file thất bại');
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      setLoading(true);
      const response = await api.get('/export-import/template');
      
      const fileName = 'import_template.json';
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(response.data, null, 2));

      await Share.share({
        url: fileUri,
        title: 'Template import dữ liệu',
        message: 'Template để import dữ liệu chi tiêu'
      });

      Alert.alert('Thành công', 'Tải template thành công');
    } catch (error) {
      console.log('Error downloading template:', error);
      Alert.alert('Lỗi', 'Tải template thất bại');
    } finally {
      setLoading(false);
    }
  };

  const renderActionCard = (title, description, icon, onPress, color = '#667eea') => (
    <TouchableOpacity
      style={[styles.actionCard, { borderLeftColor: color }]}
      onPress={onPress}
      disabled={loading}
    >
      <View style={styles.actionHeader}>
        <Text style={styles.actionIcon}>{icon}</Text>
        <View style={styles.actionInfo}>
          <Text style={styles.actionTitle}>{title}</Text>
          <Text style={styles.actionDescription}>{description}</Text>
        </View>
      </View>
    </TouchableOpacity>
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
        <Text style={styles.title}>Xuất/Nhập dữ liệu</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Thông tin</Text>
          <Text style={styles.infoText}>
            • Xuất dữ liệu: Tải xuống tất cả dữ liệu chi tiêu của bạn
          </Text>
          <Text style={styles.infoText}>
            • Nhập dữ liệu: Import dữ liệu từ file JSON
          </Text>
          <Text style={styles.infoText}>
            • Template: Tải mẫu file để chuẩn bị dữ liệu import
          </Text>
        </View>

        <View style={styles.actionsContainer}>
          {renderActionCard(
            'Xuất dữ liệu',
            'Tải xuống tất cả dữ liệu chi tiêu của bạn',
            '📤',
            handleExportData,
            '#4CAF50'
          )}

          {renderActionCard(
            'Nhập dữ liệu',
            'Import dữ liệu từ file JSON',
            '📥',
            handleImportData,
            '#2196F3'
          )}

          {renderActionCard(
            'Tải template',
            'Tải mẫu file để chuẩn bị dữ liệu import',
            '📋',
            handleDownloadTemplate,
            '#FF9800'
          )}
        </View>

        {loading && (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Đang xử lý...</Text>
          </View>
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
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
    lineHeight: 20,
  },
  actionsContainer: {
    flex: 1,
  },
  actionCard: {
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
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 30,
    marginRight: 15,
  },
  actionInfo: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  actionDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ExportImportScreen;
