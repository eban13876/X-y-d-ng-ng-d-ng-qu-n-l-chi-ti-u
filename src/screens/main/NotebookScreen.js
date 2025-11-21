import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  FlatList,
  TextInput,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { formatCurrency, formatDateTime } from '../../utils/formatCurrency';
import CurrencyInput from '../../components/CurrencyInput';

const NotebookScreen = ({ navigation }) => {
  const [notes, setNotes] = useState([]);
  const [filteredNotes, setFilteredNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState('date'); // date, amount, category
  const [editingNote, setEditingNote] = useState(null);

  // Form states
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [feeling, setFeeling] = useState('');
  const [solution, setSolution] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, [])
  );

  const loadNotes = async () => {
    try {
      setLoading(true);
      const storedNotes = await SecureStore.getItemAsync('overspending_notes');
      if (storedNotes) {
        const parsed = JSON.parse(storedNotes);
        setNotes(parsed);
        setFilteredNotes(parsed);
      }
    } catch (error) {
      console.log('Error loading notes:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveNotes = async (updatedNotes) => {
    try {
      await SecureStore.setItemAsync('overspending_notes', JSON.stringify(updatedNotes));
      setNotes(updatedNotes);
      applyFiltersAndSort(updatedNotes, searchText, sortBy);
    } catch (error) {
      console.log('Error saving notes:', error);
      Alert.alert('Lỗi', 'Không thể lưu ghi chú');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotes();
    setRefreshing(false);
  };

  const openModal = (note = null) => {
    if (note) {
      setEditingNote(note);
      setDate(note.date);
      setCategory(note.category);
      setAmount(note.amount.toString());
      setReason(note.reason);
      setFeeling(note.feeling);
      setSolution(note.solution);
    } else {
      setEditingNote(null);
      setDate(new Date().toISOString().split('T')[0]);
      setCategory('');
      setAmount('');
      setReason('');
      setFeeling('');
      setSolution('');
    }
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingNote(null);
    setDate(new Date().toISOString().split('T')[0]);
    setCategory('');
    setAmount('');
    setReason('');
    setFeeling('');
    setSolution('');
  };

  const handleSaveNote = async () => {
    if (!date || !category.trim() || !amount || !reason.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ thông tin bắt buộc (Ngày, Danh mục, Số tiền, Nguyên nhân)');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      Alert.alert('Lỗi', 'Số tiền vượt không hợp lệ');
      return;
    }

    const newNote = {
      id: editingNote ? editingNote.id : Date.now().toString(),
      date,
      category: category.trim(),
      amount: amountNum,
      reason: reason.trim(),
      feeling: feeling.trim(),
      solution: solution.trim(),
      createdAt: editingNote ? editingNote.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    let updatedNotes;
    if (editingNote) {
      updatedNotes = notes.map(n => n.id === editingNote.id ? newNote : n);
    } else {
      updatedNotes = [newNote, ...notes];
    }

    await saveNotes(updatedNotes);
    closeModal();
    Alert.alert('Thành công', editingNote ? 'Đã cập nhật ghi chú' : 'Đã thêm ghi chú mới');
  };

  const handleDeleteNote = (noteId) => {
    Alert.alert(
      'Xác nhận xóa',
      'Bạn có chắc muốn xóa ghi chú này?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            const updatedNotes = notes.filter(n => n.id !== noteId);
            await saveNotes(updatedNotes);
            Alert.alert('Thành công', 'Đã xóa ghi chú');
          },
        },
      ]
    );
  };

  const applyFiltersAndSort = (notesData, search, sort) => {
    let filtered = [...notesData];

    // Search filter
    if (search.trim()) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(note =>
        note.category.toLowerCase().includes(searchLower) ||
        note.reason.toLowerCase().includes(searchLower) ||
        note.feeling.toLowerCase().includes(searchLower) ||
        note.solution.toLowerCase().includes(searchLower)
      );
    }

    // Sort
    if (sort === 'date') {
      filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (sort === 'amount') {
      filtered.sort((a, b) => b.amount - a.amount);
    } else if (sort === 'category') {
      filtered.sort((a, b) => a.category.localeCompare(b.category));
    }

    setFilteredNotes(filtered);
  };

  const handleSearch = (text) => {
    setSearchText(text);
    applyFiltersAndSort(notes, text, sortBy);
  };

  const handleSort = (newSortBy) => {
    setSortBy(newSortBy);
    applyFiltersAndSort(notes, searchText, newSortBy);
  };

  const handleExportToFile = async () => {
    try {
      if (notes.length === 0) {
        Alert.alert('Thông báo', 'Không có ghi chú để xuất');
        return;
      }

      // Create CSV content
      let csvContent = 'Ngày,Danh mục,Số tiền vượt,Nguyên nhân,Cảm nhận,Hướng khắc phục\n';
      
      notes.forEach(note => {
        const row = [
          note.date,
          note.category,
          note.amount,
          `"${note.reason.replace(/"/g, '""')}"`,
          `"${note.feeling.replace(/"/g, '""')}"`,
          `"${note.solution.replace(/"/g, '""')}"`,
        ].join(',');
        csvContent += row + '\n';
      });

      // Save file
      const fileName = `ghi_chu_vuot_chi_${new Date().getTime()}.csv`;
      const fileUri = FileSystem.documentDirectory + fileName;
      
      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      // Share file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri);
        Alert.alert('Thành công', 'Đã xuất file ghi chú');
      } else {
        Alert.alert('Thông báo', `File đã lưu tại: ${fileUri}`);
      }
    } catch (error) {
      console.log('Error exporting:', error);
      Alert.alert('Lỗi', 'Không thể xuất file');
    }
  };

  const getTotalOverspending = () => {
    return filteredNotes.reduce((sum, note) => sum + note.amount, 0);
  };

  const renderNote = ({ item }) => (
    <TouchableOpacity
      style={styles.noteCard}
      onPress={() => openModal(item)}
    >
      <View style={styles.noteHeader}>
        <View style={styles.noteHeaderLeft}>
          <Text style={styles.noteCategory}>📊 {item.category}</Text>
          <Text style={styles.noteDate}>📅 {item.date}</Text>
        </View>
        <Text style={styles.noteAmount}>-{formatCurrency(item.amount)}</Text>
      </View>

      <View style={styles.noteBody}>
        <View style={styles.noteRow}>
          <Text style={styles.noteLabel}>Nguyên nhân:</Text>
          <Text style={styles.noteText} numberOfLines={2}>{item.reason}</Text>
        </View>
        
        {item.feeling && (
          <View style={styles.noteRow}>
            <Text style={styles.noteLabel}>Cảm nhận:</Text>
            <Text style={styles.noteText} numberOfLines={2}>{item.feeling}</Text>
          </View>
        )}
        
        {item.solution && (
          <View style={styles.noteRow}>
            <Text style={styles.noteLabel}>Hướng khắc phục:</Text>
            <Text style={styles.noteText} numberOfLines={2}>{item.solution}</Text>
          </View>
        )}
      </View>

      <View style={styles.noteFooter}>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => openModal(item)}
        >
          <Text style={styles.editButtonText}>✏️ Sửa</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteNote(item.id)}
        >
          <Text style={styles.deleteButtonText}>🗑️ Xóa</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>✅</Text>
      <Text style={styles.emptyTitle}>Chưa có ghi chú vượt chi</Text>
      <Text style={styles.emptyDescription}>
        Nhấn nút "+" để thêm ghi chú khi có khoản chi vượt mức
      </Text>
    </View>
  );

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← Quay lại</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Sổ tay ghi chú</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => openModal()}
        >
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {/* Stats Card */}
        {filteredNotes.length > 0 && (
          <View style={styles.statsCard}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{filteredNotes.length}</Text>
              <Text style={styles.statLabel}>Ghi chú</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#ef4444' }]}>
                {formatCurrency(getTotalOverspending())}
              </Text>
              <Text style={styles.statLabel}>Tổng vượt chi</Text>
            </View>
          </View>
        )}

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="🔍 Tìm kiếm ghi chú..."
            placeholderTextColor="#999"
            value={searchText}
            onChangeText={handleSearch}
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

        {/* Sort Options */}
        <View style={styles.sortContainer}>
          <Text style={styles.sortLabel}>Sắp xếp:</Text>
          <TouchableOpacity
            style={[styles.sortButton, sortBy === 'date' && styles.sortButtonActive]}
            onPress={() => handleSort('date')}
          >
            <Text style={[styles.sortButtonText, sortBy === 'date' && styles.sortButtonTextActive]}>
              Ngày
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sortButton, sortBy === 'amount' && styles.sortButtonActive]}
            onPress={() => handleSort('amount')}
          >
            <Text style={[styles.sortButtonText, sortBy === 'amount' && styles.sortButtonTextActive]}>
              Số tiền
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sortButton, sortBy === 'category' && styles.sortButtonActive]}
            onPress={() => handleSort('category')}
          >
            <Text style={[styles.sortButtonText, sortBy === 'category' && styles.sortButtonTextActive]}>
              Danh mục
            </Text>
          </TouchableOpacity>
        </View>

        {/* Export Button */}
        {notes.length > 0 && (
          <TouchableOpacity
            style={styles.exportButton}
            onPress={handleExportToFile}
          >
            <Text style={styles.exportButtonText}>📥 Xuất file CSV</Text>
          </TouchableOpacity>
        )}

        {/* Notes List */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
        >
          {filteredNotes.length === 0 ? (
            renderEmptyState()
          ) : (
            <FlatList
              data={filteredNotes}
              renderItem={renderNote}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
            />
          )}
        </ScrollView>
      </View>

      {/* Add/Edit Note Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingNote ? 'Chỉnh sửa ghi chú' : 'Ghi chú vượt chi mới'}
                </Text>
                <TouchableOpacity onPress={closeModal}>
                  <Text style={styles.modalClose}>✕</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Ngày chi *</Text>
              <TextInput
                style={styles.input}
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#999"
              />

              <Text style={styles.inputLabel}>Danh mục chi tiêu *</Text>
              <TextInput
                style={styles.input}
                value={category}
                onChangeText={setCategory}
                placeholder="VD: Ăn uống, Mua sắm, Giải trí..."
                placeholderTextColor="#999"
              />

              <CurrencyInput
                label="Số tiền vượt (VNĐ) *"
                value={amount}
                onChangeText={setAmount}
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Nguyên nhân *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={reason}
                onChangeText={setReason}
                placeholder="Tại sao bạn chi vượt mức?"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                placeholderTextColor="#999"
              />

              <Text style={styles.inputLabel}>Cảm nhận (tùy chọn)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={feeling}
                onChangeText={setFeeling}
                placeholder="Bạn cảm thấy thế nào về khoản chi này?"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                placeholderTextColor="#999"
              />

              <Text style={styles.inputLabel}>Hướng khắc phục (tùy chọn)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={solution}
                onChangeText={setSolution}
                placeholder="Bạn sẽ làm gì để tránh tình trạng này?"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                placeholderTextColor="#999"
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={closeModal}
                >
                  <Text style={styles.cancelButtonText}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.saveButton]}
                  onPress={handleSaveNote}
                >
                  <Text style={styles.saveButtonText}>
                    {editingNote ? 'Cập nhật' : 'Lưu'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 15,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: 'white',
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: -2,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 16,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#666',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  clearButton: {
    padding: 8,
  },
  clearText: {
    fontSize: 18,
    color: '#999',
    fontWeight: 'bold',
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sortLabel: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginRight: 8,
  },
  sortButtonActive: {
    backgroundColor: 'white',
  },
  sortButtonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  sortButtonTextActive: {
    color: '#667eea',
  },
  exportButton: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  exportButtonText: {
    color: '#667eea',
    fontSize: 15,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  noteCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  noteHeaderLeft: {
    flex: 1,
  },
  noteCategory: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  noteDate: {
    fontSize: 13,
    color: '#999',
  },
  noteAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ef4444',
  },
  noteBody: {
    marginBottom: 12,
  },
  noteRow: {
    marginBottom: 8,
  },
  noteLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    marginBottom: 2,
  },
  noteText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  noteFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  editButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#667eea',
  },
  editButtonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  deleteButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#ef4444',
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '90%',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  modalClose: {
    fontSize: 24,
    color: '#999',
    fontWeight: 'bold',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
    backgroundColor: '#f9f9f9',
    color: '#333',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f1f1f1',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#667eea',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default NotebookScreen;
