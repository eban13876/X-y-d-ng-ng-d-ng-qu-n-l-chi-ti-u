import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { TextInput } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';

const VerifyOtpScreen = ({ route, navigation }) => {
  const { email } = route.params;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [isInitialized, setIsInitialized] = useState(false);
  const inputRefs = useRef([]);
  const timerRef = useRef(null);

  const { verifyOtp, forgotPassword } = useAuth();

  // Initialize component to prevent initial flicker
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialized(true);
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const handleOtpChange = useCallback((value, index) => {
    // Only allow single digit and numeric values
    if (!/^\d*$/.test(value)) return;
    if (value.length > 1) {
      value = value.slice(-1);
    }
    
    setOtp(prevOtp => {
      const newOtp = [...prevOtp];
      newOtp[index] = value;
      return newOtp;
    });

    // Auto focus next input with smoother transition
    if (value && index < 5) {
      setTimeout(() => {
        inputRefs.current[index + 1]?.focus();
      }, 10);
    }
  }, []);

  const handleKeyPress = useCallback((key, index) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      // Clear previous input and focus it
      setOtp(prevOtp => {
        const newOtp = [...prevOtp];
        newOtp[index - 1] = '';
        return newOtp;
      });
      
      setTimeout(() => {
        inputRefs.current[index - 1]?.focus();
      }, 10);
    }
  }, [otp]);

  const isOtpComplete = useMemo(() => {
    return otp.every(digit => digit !== '') && otp.length === 6;
  }, [otp]);

  const handleVerifyOtp = useCallback(async () => {
    const otpString = otp.join('');
    
    if (otpString.length !== 6) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ 6 chữ số');
      return;
    }

    setLoading(true);
    try {
      const result = await verifyOtp(email, otpString);
      
      if (result.success) {
        // Add small delay before navigation to prevent flicker
        setTimeout(() => {
          navigation.replace('ResetPassword', { email, otp: otpString });
        }, 100);
      } else {
        Alert.alert('Lỗi', result.message);
        setLoading(false);
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Có lỗi xảy ra, vui lòng thử lại');
      setLoading(false);
    }
  }, [otp, email, verifyOtp, navigation]);

  const handleResendOtp = useCallback(async () => {
    if (resendLoading || countdown > 0) return;

    setResendLoading(true);
    try {
      const result = await forgotPassword(email);
      
      if (result.success) {
        setCountdown(60);
        
        // Clear previous timer
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }
        
        timerRef.current = setInterval(() => {
          setCountdown((prev) => {
            if (prev <= 1) {
              clearInterval(timerRef.current);
              timerRef.current = null;
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
        
        Alert.alert('Thành công', 'Mã OTP mới đã được gửi');
      } else {
        Alert.alert('Lỗi', result.message);
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setResendLoading(false);
    }
  }, [email, forgotPassword, resendLoading, countdown]);

  // Stable theme object
  const textInputTheme = useMemo(() => ({
    colors: {
      primary: '#667eea',
      surface: 'white',
    },
  }), []);

  // Stable styles
  const verifyButtonStyle = useMemo(() => [
    styles.verifyButton,
    (loading || !isOtpComplete) && styles.verifyButtonDisabled
  ], [loading, isOtpComplete]);

  const resendLinkStyle = useMemo(() => [
    styles.resendLink,
    (resendLoading || countdown > 0) && styles.resendLinkDisabled
  ], [resendLoading, countdown]);

  // Don't render until initialized to prevent flicker
  if (!isInitialized) {
    return (
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.container}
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
    >
      <StatusBar barStyle="light-content" backgroundColor="#667eea" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={styles.formContainer}>
          <Text style={styles.title}>Xác thực OTP</Text>
          <Text style={styles.subtitle}>
            Chúng tôi đã gửi mã xác thực 6 chữ số đến
          </Text>
          <Text style={styles.email}>{email}</Text>

          <View style={styles.otpContainer}>
            {otp.map((digit, index) => (
              <TextInput
                key={`otp-${index}`}
                ref={(ref) => (inputRefs.current[index] = ref)}
                value={digit}
                onChangeText={(value) => handleOtpChange(value, index)}
                onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                mode="outlined"
                keyboardType="numeric"
                maxLength={1}
                style={styles.otpInput}
                contentStyle={styles.otpInputContent}
                outlineStyle={styles.otpInputOutline}
                theme={textInputTheme}
                selectTextOnFocus
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="next"
                blurOnSubmit={false}
              />
            ))}
          </View>

          <TouchableOpacity
            style={verifyButtonStyle}
            onPress={handleVerifyOtp}
            disabled={loading || !isOtpComplete}
            activeOpacity={0.8}
          >
            <Text style={styles.verifyButtonText}>
              {loading ? 'Đang xác thực...' : 'Xác thực OTP'}
            </Text>
          </TouchableOpacity>

          <View style={styles.resendContainer}>
            <Text style={styles.resendText}>Không nhận được mã? </Text>
            <TouchableOpacity
              onPress={handleResendOtp}
              disabled={resendLoading || countdown > 0}
              activeOpacity={0.7}
            >
              <Text style={resendLinkStyle}>
                {resendLoading ? 'Đang gửi...' : countdown > 0 ? `Gửi lại (${countdown}s)` : 'Gửi lại'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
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
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  otpInput: {
    width: 45,
    height: 55,
    backgroundColor: 'white',
  },
  otpInputContent: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  otpInputOutline: {
    borderRadius: 8,
  },
  verifyButton: {
    backgroundColor: '#667eea',
    paddingVertical: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  verifyButtonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.7,
  },
  verifyButtonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  resendText: {
    color: '#666',
    fontSize: 14,
  },
  resendLink: {
    color: '#667eea',
    fontSize: 14,
    fontWeight: 'bold',
  },
  resendLinkDisabled: {
    color: '#ccc',
  },
  backButton: {
    alignItems: 'center',
  },
  backButtonText: {
    color: '#667eea',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default VerifyOtpScreen;