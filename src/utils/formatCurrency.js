// Format currency with proper Vietnamese formatting (dot as thousand separator)
export const formatCurrency = (amount, currency = 'VND') => {
  if (amount === null || amount === undefined) return '0đ';
  
  const number = Number(amount);
  if (isNaN(number)) return '0đ';
  
  // Format with dot as thousand separator
  const formatted = number.toLocaleString('vi-VN');
  
  // Add currency symbol
  if (currency === 'VND') {
    return `${formatted}đ`;
  } else {
    return `${formatted} ${currency}`;
  }
};

// Format date with time
export const formatDateTime = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Format date only
export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

