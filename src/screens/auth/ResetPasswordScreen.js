import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TextInput as RNTextInput,
  Pressable,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../context/AuthContext';

const ResetPasswordScreen = ({ route, navigation }) => {
  const { email, otp } = route.params;
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  const passwordRef = useRef(null);
  const confirmPasswordRef = useRef(null);
  const { resetPassword } = useAuth();

  // Initialize component to prevent initial flicker
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialized(true);
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  const validateForm = useCallback(() => {
    if (!password) {
      Alert.alert('Lỗi', 'Vui lòng nhập mật khẩu mới');
      return false;
    }

    if (password.length < 6) {
      Alert.alert('Lỗi', 'Mật khẩu phải có ít nhất 6 ký tự');
      return false;
    }

    if (password !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp');
      return false;
    }

    return true;
  }, [password, confirmPassword]);

  const handleResetPassword = useCallback(async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const result = await resetPassword(email, otp, password);
      
      if (result.success) {
        Alert.alert('Thành công', 'Mật khẩu đã được đặt lại thành công!', [
          { text: 'OK', onPress: () => navigation.navigate('Login') }
        ]);
      } else {
        Alert.alert('Lỗi', result.message);
        setLoading(false);
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Có lỗi xảy ra, vui lòng thử lại');
      setLoading(false);
    }
  }, [validateForm, email, otp, password, resetPassword, navigation]);

  // Memoized computed values
  const isFormValid = useMemo(() => {
    return password.length >= 6 && password === confirmPassword;
  }, [password, confirmPassword]);

  // Stable styles
  const passwordInputWrapperStyle = useMemo(() => [
    styles.inputWrapper,
    passwordFocused && styles.inputWrapperFocused
  ], [passwordFocused]);

  const confirmPasswordInputWrapperStyle = useMemo(() => [
    styles.inputWrapper,
    confirmPasswordFocused && styles.inputWrapperFocused
  ], [confirmPasswordFocused]);

  const passwordLabelStyle = useMemo(() => [
    styles.inputLabel,
    (passwordFocused || password) && styles.inputLabelFocused
  ], [passwordFocused, password]);

  const confirmPasswordLabelStyle = useMemo(() => [
    styles.inputLabel,
    (confirmPasswordFocused || confirmPassword) && styles.inputLabelFocused
  ], [confirmPasswordFocused, confirmPassword]);

  const resetButtonStyle = useMemo(() => [
    styles.resetButton,
    (!isFormValid || loading) && styles.resetButtonDisabled
  ], [isFormValid, loading]);

  // Stable callback handlers
  const handlePasswordFocus = useCallback(() => setPasswordFocused(true), []);
  const handlePasswordBlur = useCallback(() => setPasswordFocused(false), []);
  const handleConfirmPasswordFocus = useCallback(() => setConfirmPasswordFocused(true), []);
  const handleConfirmPasswordBlur = useCallback(() => setConfirmPasswordFocused(false), []);
  
  const toggleShowPassword = useCallback(() => setShowPassword(prev => !prev), []);
  const toggleShowConfirmPassword = useCallback(() => setShowConfirmPassword(prev => !prev), []);
  
  const handleGoBack = useCallback(() => navigation.goBack(), [navigation]);

  // Don't render until initialized to prevent flicker
  if (!isInitialized) {
    return (
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.container}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <StatusBar barStyle="light-content" backgroundColor="#667eea" />
        <View style={styles.loadingContainer} />
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <StatusBar barStyle="light-content" backgroundColor="#667eea" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={styles.formContainer}>
          <Text style={styles.title}>Đặt lại mật khẩu</Text>
          <Text style={styles.subtitle}>
            Nhập mật khẩu mới cho tài khoản
          </Text>
          <Text style={styles.email}>{email}</Text>

          <View style={styles.inputContainer}>
            {/* Custom Input Field for Password */}
            <View style={passwordInputWrapperStyle}>
              <Text style={passwordLabelStyle}>
                Mật khẩu mới
              </Text>
              <View style={styles.inputRow}>
                <RNTextInput
                  ref={passwordRef}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  style={styles.textInput}
                  placeholder=""
                  placeholderTextColor="#999"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onFocus={handlePasswordFocus}
                  onBlur={handlePasswordBlur}
                  returnKeyType="next"
                  onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                  blurOnSubmit={false}
                />
                <Pressable
                  onPress={toggleShowPassword}
                  style={styles.iconButton}
                  hitSlop={10}
                >
                  <Icon
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={22}
                    color="#666"
                  />
                </Pressable>
              </View>
            </View>

            {/* Custom Input Field for Confirm Password */}
            <View style={confirmPasswordInputWrapperStyle}>
              <Text style={confirmPasswordLabelStyle}>
                Xác nhận mật khẩu mới
              </Text>
              <View style={styles.inputRow}>
                <RNTextInput
                  ref={confirmPasswordRef}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  style={styles.textInput}
                  placeholder=""
                  placeholderTextColor="#999"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onFocus={handleConfirmPasswordFocus}
                  onBlur={handleConfirmPasswordBlur}
                  returnKeyType="done"
                  onSubmitEditing={handleResetPassword}
                />
                <Pressable
                  onPress={toggleShowConfirmPassword}
                  style={styles.iconButton}
                  hitSlop={10}
                >
                  <Icon
                    name={showConfirmPassword ? 'eye-off' : 'eye'}
                    size={22}
                    color="#666"
                  />
                </Pressable>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={resetButtonStyle}
            onPress={handleResetPassword}
            disabled={loading || !isFormValid}
            activeOpacity={0.8}
          >
            <Text style={styles.resetButtonText}>
              {loading ? 'Đang đặt lại...' : 'Đặt lại mật khẩu'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backButton}
            onPress={handleGoBack}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>← Quay lại</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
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
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#333',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    marginBottom: 5,
  },
  email: {
    fontSize: 16,
    textAlign: 'center',
    color: '#667eea',
    fontWeight: 'bold',
    marginBottom: 30,
  },
  inputContainer: {
    marginBottom: 30,
  },
  inputWrapper: {
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingTop: 18,
    paddingBottom: 8,
    position: 'relative',
  },
  inputWrapperFocused: {
    borderColor: '#667eea',
    borderWidth: 2,
  },
  inputLabel: {
    position: 'absolute',
    left: 12,
    top: 18,
    fontSize: 16,
    color: '#999',
    backgroundColor: 'white',
    paddingHorizontal: 4,
  },
  inputLabelFocused: {
    top: -10,
    fontSize: 12,
    color: '#667eea',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    paddingVertical: 8,
    paddingRight: 10,
  },
  iconButton: {
    padding: 8,
  },
  resetButton: {
    backgroundColor: '#667eea',
    paddingVertical: 15,
    borderRadius: 10,
    marginBottom: 20,
    height: 50,
    justifyContent: 'center',
  },
  resetButtonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.7,
  },
  resetButtonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  backButton: {
    alignItems: 'center',
    paddingVertical: 10,
    minHeight: 40,
    justifyContent: 'center',
  },
  backButtonText: {
    color: '#667eea',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ResetPasswordScreen;