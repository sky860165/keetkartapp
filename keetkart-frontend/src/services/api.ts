import axios from "axios";
import Cookies from "js-cookie";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v2";

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // send cookies on every request
  timeout: 30000,
});

// BUG FIX: Read 'accessToken' cookie (backend now sets this name)
api.interceptors.request.use(
  (config) => {
    const token = Cookies.get("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue: Array<{ resolve: (v: unknown) => void; reject: (e: unknown) => void }> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = Cookies.get("refreshToken");
        if (!refreshToken) throw new Error("No refresh token");

        // BUG FIX: endpoint now exists on backend — POST /auth/refresh
        const res = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = res.data.data;

        Cookies.set("accessToken", accessToken, { expires: 1 });
        if (newRefreshToken) Cookies.set("refreshToken", newRefreshToken, { expires: 7 });

        api.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`;
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        processQueue(null, accessToken);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        Cookies.remove("accessToken");
        Cookies.remove("refreshToken");
        if (typeof window !== "undefined") window.location.href = "/login";
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  register: (data: unknown) => api.post("/auth/register", data),
  login: (data: unknown) => api.post("/auth/login", data),
  logout: () => api.post("/auth/logout"),
  me: () => api.get("/auth/me"),
  refresh: (refreshToken: string) => api.post("/auth/refresh", { refreshToken }),
  forgotPassword: (email: string) => api.post("/auth/forgot-password", { email }),
  resetPassword: (token: string, password: string, passwordConfirm: string) =>
    api.patch(`/auth/reset-password/${token}`, { password, passwordConfirm }),
  verifyEmail: (token: string) => api.get(`/auth/verify-email/${token}`),
  setup2FA: () => api.post("/auth/setup-2fa"),
  verify2FA: (tempToken: string, code: string) =>
    api.post("/auth/verify-2fa", { tempToken, code }),
  updatePassword: (data: unknown) => api.patch("/auth/update-password", data),
  getSessions: () => api.get("/auth/sessions"),
  logoutAll: () => api.post("/auth/logout-all"),
};

// Product APIs
export const productAPI = {
  getAll: (params?: Record<string, string>) => api.get("/products", { params }),
  getBySlug: (slug: string) => api.get(`/products/slug/${slug}`),
  getById: (id: string) => api.get(`/products/${id}`),
  getFeatured: () => api.get("/products/featured"),
  getTrending: () => api.get("/products/trending"),
  getRelated: (id: string) => api.get(`/products/${id}/related`),
  getReviews: (id: string) => api.get(`/reviews/product/${id}`),
  addReview: (id: string, data: unknown) => api.post(`/reviews/product/${id}`, data),
};

// Category APIs
export const categoryAPI = {
  getAll: () => api.get("/categories"),
  getBySlug: (slug: string) => api.get(`/categories/${slug}`),
  getTree: () => api.get("/categories/tree"),
};

// Cart APIs
export const cartAPI = {
  get: () => api.get("/cart"),
  add: (productId: string, quantity: number) => api.post("/cart/items", { productId, quantity }),
  update: (itemId: string, quantity: number) => api.patch(`/cart/items/${itemId}`, { quantity }),
  remove: (itemId: string) => api.delete(`/cart/items/${itemId}`),
  clear: () => api.delete("/cart"),
  applyCoupon: (code: string) => api.post("/cart/apply-coupon", { code }),
  removeCoupon: () => api.delete("/cart/coupon"),
};

// Order APIs
export const orderAPI = {
  create: (data: unknown) => api.post("/orders", data),
  getAll: () => api.get("/orders/my-orders"),
  getById: (id: string) => api.get(`/orders/${id}`),
  cancel: (id: string, reason?: string) => api.patch(`/orders/${id}/cancel`, { reason }),
  track: (id: string) => api.get(`/orders/${id}/track`),
};

// Search APIs
export const searchAPI = {
  search: (q: string, params?: Record<string, string>) =>
    api.get("/search", { params: { q, ...params } }),
  autocomplete: (q: string) => api.get("/search/autocomplete", { params: { q } }),
  trending: () => api.get("/search/trending"),
  suggestions: () => api.get("/search/suggestions"),
};

// User APIs
export const userAPI = {
  getProfile: () => api.get("/users/profile"),
  updateProfile: (data: unknown) => api.patch("/users/profile", data),
  getAddresses: () => api.get("/users/addresses"),
  addAddress: (data: unknown) => api.post("/users/addresses", data),
  updateAddress: (id: string, data: unknown) => api.patch(`/users/addresses/${id}`, data),
  deleteAddress: (id: string) => api.delete(`/users/addresses/${id}`),
  getWishlist: () => api.get("/users/wishlist"),
  // BUG FIX #13: addToWishlist and toggleWishlist were identical (both POST),
  // while removeFromWishlist used DELETE. Consolidated to two clear methods:
  // toggleWishlist (POST — backend adds if absent, removes if present) and
  // removeFromWishlist (DELETE — explicit remove). Dropped the redundant alias.
  toggleWishlist: (productId: string) => api.post(`/users/wishlist/${productId}`, {}),
  removeFromWishlist: (productId: string) => api.delete(`/users/wishlist/${productId}`),
  getOrders: () => api.get("/orders/my-orders"),
};

// Seller APIs
export const sellerAPI = {
  register: (data: unknown) => api.post("/sellers/register", data),
  getProfile: () => api.get("/sellers/profile"),
  updateProfile: (data: unknown) => api.patch("/sellers/profile", data),
  getProducts: (params?: Record<string, string>) => api.get("/sellers/products", { params }),
  addProduct: (data: unknown) => api.post("/sellers/products", data),
  updateProduct: (id: string, data: unknown) => api.patch(`/sellers/products/${id}`, data),
  deleteProduct: (id: string) => api.delete(`/sellers/products/${id}`),
  getOrders: () => api.get("/sellers/orders"),
  getEarnings: () => api.get("/sellers/earnings"),
  getDashboard: () => api.get("/sellers/dashboard"),
};

// Admin APIs
export const adminAPI = {
  getDashboard: () => api.get("/admin/dashboard"),
  getUsers: (params?: Record<string, string>) => api.get("/admin/users", { params }),
  banUser: (id: string, reason?: string) => api.patch(`/admin/users/${id}/ban`, { reason }),
  unbanUser: (id: string) => api.patch(`/admin/users/${id}/unban`),
  getSellers: (params?: Record<string, string>) => api.get("/admin/sellers", { params }),
  verifySeller: (id: string, status: string) =>
    api.patch(`/admin/sellers/${id}/verify`, { status }),
  getProducts: (params?: Record<string, string>) => api.get("/admin/products", { params }),
  approveProduct: (id: string) => api.patch(`/admin/products/${id}/approve`),
  rejectProduct: (id: string, reason?: string) =>
    api.patch(`/admin/products/${id}/reject`, { reason }),
  getOrders: (params?: Record<string, string>) => api.get("/admin/orders", { params }),
  getSettings: () => api.get("/admin/settings"),
  updateSettings: (data: unknown) => api.patch("/admin/settings", data),
};

// Home / Featured APIs
export const homeAPI = {
  getBanners: () => api.get("/home/banners"),
  getFeatured: () => api.get("/home/featured"),
  getDeals: () => api.get("/home/deals"),
};

// Payment APIs
export const paymentAPI = {
  // OTP flow — for UPI, Card, Net Banking
  sendOTP: (orderId: string) => api.post("/payments/send-otp", { orderId }),
  verifyOTP: (orderId: string, otp: string) => api.post("/payments/verify-otp", { orderId, otp }),
  resendOTP: (orderId: string) => api.post("/payments/resend-otp", { orderId }),

  // COD — no OTP needed
  confirmCOD: (orderId: string) => api.post("/payments/confirm-cod", { orderId }),

  // Razorpay
  createRazorpayOrder: (orderId: string) => api.post("/payments/razorpay/order", { orderId }),
  verifyRazorpay: (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    orderId: string;
  }) => api.post("/payments/razorpay/verify", data),

  // Stripe
  createStripeIntent: (orderId: string) => api.post("/payments/stripe/intent", { orderId }),
  confirmStripe: (orderId: string, paymentIntentId: string) =>
    api.post("/payments/stripe/confirm", { orderId, paymentIntentId }),

  // Refund
  refund: (orderId: string, reason?: string) => api.post("/payments/refund", { orderId, reason }),
};
