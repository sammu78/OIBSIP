const API_BASE = '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('pizzacraft_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.message || 'Request failed');
    err.status = response.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  verifyEmail: (token) => request(`/auth/verify-email/${token}`),
  resendVerification: (email) =>
    request('/auth/resend-verification', { method: 'POST', body: JSON.stringify({ email }) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  adminLogin: (payload) =>
    request('/auth/admin/login', { method: 'POST', body: JSON.stringify(payload) }),
  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token, password) =>
    request(`/auth/reset-password/${token}`, { method: 'POST', body: JSON.stringify({ password }) }),
  getMe: () => request('/auth/me'),

  getPizzasAndOptions: () => request('/pizzas'),

  createRazorpayOrder: (items) =>
    request('/orders/create-razorpay-order', { method: 'POST', body: JSON.stringify({ items }) }),
  verifyPayment: (payload) =>
    request('/orders/verify-payment', { method: 'POST', body: JSON.stringify(payload) }),
  getMyOrders: () => request('/orders/my'),

  getAllOrders: () => request('/orders'),
  updateOrderStatus: (orderId, status) =>
    request(`/orders/${orderId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  getInventory: () => request('/inventory'),
  updateInventoryItem: (itemId, payload) =>
    request(`/inventory/${itemId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  triggerAlertCheck: () => request('/inventory/check-alerts', { method: 'POST' }),
};
