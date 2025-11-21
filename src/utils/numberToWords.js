// Convert number to Vietnamese words
export const numberToWords = (num) => {
  if (num === 0) return 'không';
  if (num < 0) return 'âm ' + numberToWords(-num);

  const ones = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const tens = ['', '', 'hai mươi', 'ba mươi', 'bốn mươi', 'năm mươi', 'sáu mươi', 'bảy mươi', 'tám mươi', 'chín mươi'];
  const hundreds = ['', 'một trăm', 'hai trăm', 'ba trăm', 'bốn trăm', 'năm trăm', 'sáu trăm', 'bảy trăm', 'tám trăm', 'chín trăm'];

  const convertThreeDigits = (n) => {
    if (n === 0) return '';
    
    let result = '';
    const hundred = Math.floor(n / 100);
    const remainder = n % 100;
    const ten = Math.floor(remainder / 10);
    const one = remainder % 10;

    if (hundred > 0) {
      result += hundreds[hundred] + ' ';
    }

    if (ten === 0) {
      if (one > 0) {
        if (hundred > 0) {
          result += 'lẻ ';
        }
        result += ones[one];
      }
    } else if (ten === 1) {
      result += 'mười ';
      if (one > 0) {
        if (one === 5) {
          result += 'lăm';
        } else {
          result += ones[one];
        }
      }
    } else {
      result += tens[ten] + ' ';
      if (one > 0) {
        if (one === 1) {
          result += 'mốt';
        } else if (one === 5) {
          result += 'lăm';
        } else {
          result += ones[one];
        }
      }
    }

    return result.trim();
  };

  // Handle decimal part (đồng)
  const integerPart = Math.floor(num);
  const decimalPart = Math.round((num - integerPart) * 100);

  if (integerPart === 0) {
    return 'không đồng';
  }

  let result = '';
  let remaining = integerPart;

  // Triệu (millions)
  if (remaining >= 1000000) {
    const millions = Math.floor(remaining / 1000000);
    result += convertThreeDigits(millions) + ' triệu ';
    remaining = remaining % 1000000;
  }

  // Nghìn (thousands)
  if (remaining >= 1000) {
    const thousands = Math.floor(remaining / 1000);
    if (thousands < 10 && integerPart >= 1000000) {
      result += 'không trăm ';
    }
    result += convertThreeDigits(thousands) + ' nghìn ';
    remaining = remaining % 1000;
  }

  // Units
  if (remaining > 0) {
    if (integerPart >= 1000 && remaining < 100) {
      result += 'không trăm ';
    }
    result += convertThreeDigits(remaining);
  }

  // Add "đồng" at the end
  result = result.trim() + ' đồng';

  // Capitalize first letter
  return result.charAt(0).toUpperCase() + result.slice(1);
};

