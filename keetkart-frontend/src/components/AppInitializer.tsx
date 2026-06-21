"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/store/auth";
import { useCartStore } from "@/store/cart";
import Cookies from "js-cookie";

/**
 * AppInitializer — client component that runs once on mount.
 * Restores auth state from cookies and loads the cart.
 * Rendered in the root layout so it runs on every page.
 */
export default function AppInitializer() {
  const fetchUser = useAuthStore((s) => s.fetchUser);
  const fetchCart = useCartStore((s) => s.fetchCart);

  useEffect(() => {
    const token = Cookies.get("accessToken");
    if (token) {
      fetchUser().then(() => fetchCart());
    }
  }, [fetchUser, fetchCart]);

  return null;
}
