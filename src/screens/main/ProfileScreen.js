import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  Modal,
  TextInput as RNTextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { TextInput, Button, RadioButton } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';

const ProfileScreen = ({ navigation }) => {
  const { user, updateUser, updateProfile, uploadAvatar } = useAuth();
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    gender: 'other',
    bio: '',
    dateOfBirth: '',
    avatar: ''
  });
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    // Sử dụng thông tin user từ context thay vì gọi API
    if (user) {
      console.log('User data from context:', user);
      const profileData = {
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        gender: user.gender || 'other',
        bio: user.bio || '',
        dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
        avatar: user.avatar || ''
      };
      console.log('Setting profile data:', profileData);
      setProfile(profileData);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      
      // Chuẩn bị data để gửi lên server
      const profileData = {
        name: profile.name,
        phone: profile.phone,
        avatar: profile.avatar,
        dateOfBirth: profile.dateOfBirth,
        address: profile.address,
        gender: profile.gender,
        bio: profile.bio
      };
      
      console.log('Sending profile data:', profileData);
      
      const result = await updateProfile(profileData);
      if (result.success) {
        setEditing(false);
        Alert.alert('Thành công', result.message);
        // Refresh profile data after successful update
        fetchProfile();
      } else {
        Alert.alert('Lỗi', result.message);
      }
    } catch (error) {
      console.log('Error updating profile:', error);
      Alert.alert('Lỗi', 'Cập nhật thông tin thất bại');
    } finally {
      setLoading(false);
    }
  };


  const handleChangePassword = () => {
    navigation.navigate('ChangePassword');
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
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
            <Text style={styles.title}>Hồ sơ cá nhân</Text>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => setEditing(!editing)}
            >
              <Text style={styles.editButtonText}>
                {editing ? 'Hủy' : 'Chỉnh sửa'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Profile Card */}
          <View style={styles.profileCard}>
            {/* Avatar Section */}
            <View style={styles.avatarSection}>
              <View style={styles.avatarContainer}>
                {profile.avatar ? (
                  <Image source={{ uri: profile.avatar }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarText}>
                      {profile.name ? profile.name.charAt(0).toUpperCase() : 'U'}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.userName}>{profile.name || 'Chưa có tên'}</Text>
              <Text style={styles.userEmail}>{profile.email}</Text>
            </View>

            {/* Profile Form */}
            <View style={styles.formSection}>
              <TextInput
                label="Họ và tên"
                value={profile.name}
                onChangeText={(text) => setProfile(prev => ({ ...prev, name: text }))}
                mode="outlined"
                style={styles.input}
                editable={editing}
                theme={{
                  colors: {
                    primary: '#667eea',
                    surface: 'white',
                  },
                }}
              />

              <TextInput
                label="Email"
                value={profile.email}
                mode="outlined"
                style={styles.input}
                editable={false}
                theme={{
                  colors: {
                    primary: '#667eea',
                    surface: '#f5f5f5',
                  },
                }}
              />

              <TextInput
                label="Số điện thoại"
                value={profile.phone}
                onChangeText={(text) => setProfile(prev => ({ ...prev, phone: text }))}
                mode="outlined"
                keyboardType="phone-pad"
                style={styles.input}
                editable={editing}
                theme={{
                  colors: {
                    primary: '#667eea',
                    surface: 'white',
                  },
                }}
              />

              <TextInput
                label="Ngày sinh"
                value={profile.dateOfBirth}
                onChangeText={(text) => setProfile(prev => ({ ...prev, dateOfBirth: text }))}
                mode="outlined"
                placeholder="YYYY-MM-DD"
                style={styles.input}
                editable={editing}
                theme={{
                  colors: {
                    primary: '#667eea',
                    surface: 'white',
                  },
                }}
              />

              <TextInput
                label="Địa chỉ"
                value={profile.address}
                onChangeText={(text) => setProfile(prev => ({ ...prev, address: text }))}
                mode="outlined"
                multiline
                numberOfLines={2}
                style={styles.input}
                editable={editing}
                theme={{
                  colors: {
                    primary: '#667eea',
                    surface: 'white',
                  },
                }}
              />

              {/* Gender Selection */}
              {editing && (
                <View style={styles.genderSection}>
                  <Text style={styles.genderLabel}>Giới tính:</Text>
                  <View style={styles.genderOptions}>
                    <TouchableOpacity
                      style={[
                        styles.genderOption,
                        profile.gender === 'male' && styles.genderOptionSelected
                      ]}
                      onPress={() => setProfile(prev => ({ ...prev, gender: 'male' }))}
                    >
                      <Text style={[
                        styles.genderText,
                        profile.gender === 'male' && styles.genderTextSelected
                      ]}>Nam</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.genderOption,
                        profile.gender === 'female' && styles.genderOptionSelected
                      ]}
                      onPress={() => setProfile(prev => ({ ...prev, gender: 'female' }))}
                    >
                      <Text style={[
                        styles.genderText,
                        profile.gender === 'female' && styles.genderTextSelected
                      ]}>Nữ</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.genderOption,
                        profile.gender === 'other' && styles.genderOptionSelected
                      ]}
                      onPress={() => setProfile(prev => ({ ...prev, gender: 'other' }))}
                    >
                      <Text style={[
                        styles.genderText,
                        profile.gender === 'other' && styles.genderTextSelected
                      ]}>Khác</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              <TextInput
                label="Giới thiệu bản thân"
                value={profile.bio}
                onChangeText={(text) => setProfile(prev => ({ ...prev, bio: text }))}
                mode="outlined"
                multiline
                numberOfLines={3}
                style={styles.input}
                editable={editing}
                theme={{
                  colors: {
                    primary: '#667eea',
                    surface: 'white',
                  },
                }}
              />
            </View>

            {/* Action Buttons */}
            {editing && (
              <View style={styles.actionButtons}>
                <Button
                  mode="contained"
                  onPress={handleSave}
                  loading={loading}
                  disabled={loading}
                  style={styles.saveButton}
                  buttonColor="#667eea"
                >
                  Lưu thay đổi
                </Button>
              </View>
            )}

            {/* Additional Options */}
            <View style={styles.optionsSection}>
              <TouchableOpacity
                style={styles.optionButton}
                onPress={handleChangePassword}
              >
                <Text style={styles.optionIcon}>🔒</Text>
                <Text style={styles.optionText}>Đổi mật khẩu</Text>
                <Text style={styles.optionArrow}>›</Text>
              </TouchableOpacity>
            </View>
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
  editButton: {
    padding: 10,
  },
  editButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  profileCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 15,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#667eea',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: 'white',
    fontSize: 36,
    fontWeight: 'bold',
  },
  avatarEditIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#667eea',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarEditText: {
    fontSize: 16,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 16,
    color: '#666',
  },
  formSection: {
    marginBottom: 20,
  },
  input: {
    marginBottom: 15,
    backgroundColor: 'white',
  },
  genderSection: {
    marginBottom: 15,
  },
  genderLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  genderOptions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  genderOption: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: 'white',
  },
  genderOptionSelected: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  genderText: {
    fontSize: 16,
    color: '#333',
  },
  genderTextSelected: {
    color: 'white',
    fontWeight: 'bold',
  },
  actionButtons: {
    marginBottom: 20,
  },
  saveButton: {
    borderRadius: 10,
  },
  optionsSection: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 20,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  optionIcon: {
    fontSize: 20,
    marginRight: 15,
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  optionArrow: {
    fontSize: 20,
    color: '#ccc',
  },
});

export default ProfileScreen;
