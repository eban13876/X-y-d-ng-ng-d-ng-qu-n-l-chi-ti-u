import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TextInput } from 'react-native-paper';
import { numberToWords } from '../utils/numberToWords';

const CurrencyInput = ({ value, onChangeText, label, showWords = true, maxAmount, onExceedMax, ...props }) => {
  const [displayValue, setDisplayValue] = useState('');

  // Format number with dots as thousand separators
  const formatNumber = (num) => {
    if (!num) return '';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  // Remove all non-digit characters
  const cleanNumber = (str) => {
    return str.replace(/\D/g, '');
  };

  const handleChange = (text) => {
    // Remove all dots and non-digits
    const cleaned = cleanNumber(text);
    
    // Check if exceeds max amount
    if (maxAmount && cleaned && parseFloat(cleaned) > maxAmount) {
      if (onExceedMax) {
        onExceedMax(parseFloat(cleaned), maxAmount);
      }
    }
    
    // Update the actual value (without formatting)
    onChangeText(cleaned);
    
    // Update display value (with formatting)
    setDisplayValue(formatNumber(cleaned));
  };

  // Sync display value when external value changes
  React.useEffect(() => {
    if (value !== cleanNumber(displayValue)) {
      setDisplayValue(formatNumber(value));
    }
  }, [value]);

  const numericValue = value ? parseFloat(value) : 0;
  let words = null;
  if (numericValue > 0) {
    try {
      const wordsResult = numberToWords(numericValue);
      if (wordsResult && typeof wordsResult === 'string' && wordsResult.length > 0) {
        words = wordsResult;
      }
    } catch (error) {
      console.log('Error converting number to words:', error);
    }
  }
  const exceedsMax = maxAmount && numericValue > maxAmount;

  return (
    <View>
      <TextInput
        {...props}
        label={label}
        value={displayValue}
        onChangeText={handleChange}
        keyboardType="numeric"
        mode="outlined"
        error={exceedsMax}
        theme={{
          colors: {
            primary: exceedsMax ? '#ef4444' : '#667eea',
            surface: 'white',
            error: '#ef4444',
          },
        }}
      />
      {showWords && words ? (
        <Text style={[styles.wordsText, exceedsMax && styles.wordsTextError]}>
          {words}
        </Text>
      ) : null}
      {exceedsMax && maxAmount ? (
        <Text style={styles.errorText}>
          ⚠️ Số tiền vượt quá giới hạn cho phép ({formatNumber(maxAmount.toString())}đ)
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wordsText: {
    marginTop: 4,
    marginLeft: 12,
    fontSize: 13,
    color: '#666',
    fontStyle: 'italic',
  },
  wordsTextError: {
    color: '#ef4444',
  },
  errorText: {
    marginTop: 4,
    marginLeft: 12,
    fontSize: 12,
    color: '#ef4444',
  },
});

export default CurrencyInput;

