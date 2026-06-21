"use client";

import { create } from "zustand";
import type { Cart, CartItem } from "@/types";
import { cartAPI } from "@/services/api";
import Cookies from "js-cookie";

interface CartState {
  cart: Cart | null;
  isLoading: boolean;
  itemCount: number;
  error: string | null;
  fetchCart: () => Promise<void>;
  addToCart: (productId: string, quantity?: number) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
}

export const useCartStore = create<CartState>((set, get) => ({
  cart: null,
  isLoading: false,
  itemCount: 0,
  error: null,

  fetchCart: async () => {
    // Only fetch if user is logged in
    const token = Cookies.get("accessToken");
    if (!token) {
      set({ cart: null, itemCount: 0 });
      return;
    }
    try {
      const res = await cartAPI.get();
      const cart = res.data.data;
      set({
        cart,
        itemCount: cart?.items?.reduce(
          (sum: number, item: CartItem) => sum + item.quantity,
          0
        ) ?? 0,
        error: null,
      });
    } catch {
      set({ cart: null, itemCount: 0 });
    }
  },

  addToCart: async (productId, quantity = 1) => {
    set({ isLoading: true, error: null });
    try {
      await cartAPI.add(productId, quantity);
      await get().fetchCart();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to add to cart";
      set({ error: message });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  updateQuantity: async (itemId, quantity) => {
    if (quantity < 1) return;
    set({ isLoading: true });
    try {
      await cartAPI.update(itemId, quantity);
      await get().fetchCart();
    } finally {
      set({ isLoading: false });
    }
  },

  removeItem: async (itemId) => {
    set({ isLoading: true });
    try {
      await cartAPI.remove(itemId);
      await get().fetchCart();
    } finally {
      set({ isLoading: false });
    }
  },

  clearCart: async () => {
    set({ isLoading: true });
    try {
      await cartAPI.clear();
      set({ cart: null, itemCount: 0 });
    } finally {
      set({ isLoading: false });
    }
  },

  applyCoupon: async (code) => {
    set({ isLoading: true, error: null });
    try {
      await cartAPI.applyCoupon(code);
      await get().fetchCart();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Invalid coupon code";
      set({ error: message });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  removeCoupon: async () => {
    set({ isLoading: true });
    try {
      await cartAPI.removeCoupon();
      await get().fetchCart();
    } finally {
      set({ isLoading: false });
    }
  },
}));
