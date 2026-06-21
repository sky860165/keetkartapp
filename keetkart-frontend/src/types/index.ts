export interface User {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  role: "user" | "seller" | "admin";
  phone?: string;
  addresses?: Address[];
  wishlist?: string[];
  createdAt: string;
}

export interface Address {
  _id: string;
  name: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
  type: "home" | "work" | "other";
}

export interface Seller {
  _id: string;
  businessName: string;
  email: string;
  phone: string;
  gstNumber?: string;
  panNumber?: string;
  documents?: { type: string; url: string }[];
  verificationStatus: "pending" | "verified" | "rejected";
  rating: number;
  totalSales: number;
  createdAt: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parent?: string;
  children?: Category[];
  isActive: boolean;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  comparePrice?: number;
  images: string[];
  category: Category;
  seller: Seller;
  stock: number;
  sku: string;
  attributes?: Record<string, string>;
  rating: number;
  reviewCount: number;
  tags: string[];
  isActive: boolean;
  isFeatured: boolean;
  discount?: number;
  createdAt: string;
}

export interface ProductImage {
  url: string;
  alt?: string;
  isPrimary?: boolean;
}

export interface CartItem {
  _id: string;
  product: Omit<Product, "images"> & { images: (string | ProductImage)[] };
  seller?: { _id: string; businessName: string };
  quantity: number;
  price: number;
  variant?: { name: string; value: string; sku?: string } | null;
  isSavedForLater?: boolean;
  selected?: boolean;
}

export interface Cart {
  _id: string;
  user: string;
  items: CartItem[];
  coupon?: {
    code: string;
    discount: number;
    discountType: "percentage" | "flat" | "fixed" | "free_shipping";
    discountValue: number;
  };
  createdAt: string;
}

export interface OrderItem {
  product: Product;
  quantity: number;
  price: number;
  total: number;
}

export interface Order {
  _id: string;
  user: string;
  items: OrderItem[];
  shippingAddress: Address;
  billingAddress: Address;
  paymentMethod: string;
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  orderStatus: "placed" | "confirmed" | "shipped" | "delivered" | "cancelled" | "returned";
  totalAmount: number;
  shippingCharge: number;
  discount: number;
  finalAmount: number;
  trackingNumber?: string;
  estimatedDelivery?: string;
  createdAt: string;
}

export interface Review {
  _id: string;
  user: User;
  product: string;
  rating: number;
  title: string;
  comment: string;
  images?: string[];
  helpful: number;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface SearchSuggestion {
  type: "product" | "category" | "brand" | "trending";
  text: string;
  url?: string;
  image?: string;
}

export interface Banner {
  _id: string;
  title: string;
  subtitle?: string;
  image: string;
  link: string;
  position: "hero" | "top" | "middle" | "bottom";
  isActive: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}
