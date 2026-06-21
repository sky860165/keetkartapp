"use client";

import Link from "next/link";
import { X, User, ShoppingBag, Heart, Package, Settings, LogOut, Store, Shield, ChevronRight } from "lucide-react";
import { useAuthStore } from "@/store/auth";
import { useUIStore } from "@/store/ui";
import { Button } from "@/components/ui/button";

const categories = [
  { name: "Electronics", slug: "electronics" },
  { name: "Fashion", slug: "fashion" },
  { name: "Home & Kitchen", slug: "home-kitchen" },
  { name: "Beauty & Personal Care", slug: "beauty" },
  { name: "Sports & Fitness", slug: "sports" },
  { name: "Books & Toys", slug: "books-toys" },
];

export default function MobileSidebar() {
  const { isSidebarOpen, toggleSidebar } = useUIStore();
  const { user, isAuthenticated, logout } = useAuthStore();

  if (!isSidebarOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-50"
        onClick={toggleSidebar}
      />

      {/* Sidebar */}
      <div className="fixed top-0 left-0 h-full w-80 bg-white z-50 shadow-2xl overflow-y-auto">
        {/* Header */}
        <div className="bg-fleet-blue text-white p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-fleet-blue" />
              </div>
              <div>
                <p className="font-semibold">
                  {isAuthenticated ? user?.name : "Welcome Guest"}
                </p>
                <p className="text-xs text-blue-200">
                  {isAuthenticated ? user?.email : "Login to access your account"}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" onClick={toggleSidebar}>
              <X className="w-6 h-6" />
            </Button>
          </div>
        </div>

        {/* Menu Items */}
        <div className="py-2">
          {isAuthenticated && (
            <>
              <Link href="/orders" onClick={toggleSidebar} className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50">
                <Package className="w-5 h-5 text-fleet-blue" /> My Orders <ChevronRight className="w-4 h-4 ml-auto" />
              </Link>
              <Link href="/wishlist" onClick={toggleSidebar} className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50">
                <Heart className="w-5 h-5 text-fleet-blue" /> My Wishlist <ChevronRight className="w-4 h-4 ml-auto" />
              </Link>
              <Link href="/cart" onClick={toggleSidebar} className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50">
                <ShoppingBag className="w-5 h-5 text-fleet-blue" /> My Cart <ChevronRight className="w-4 h-4 ml-auto" />
              </Link>
              <div className="border-t border-gray-100 my-2" />
            </>
          )}

          {/* Categories */}
          <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Categories
          </div>
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              onClick={toggleSidebar}
              className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50"
            >
              {cat.name} <ChevronRight className="w-4 h-4 ml-auto" />
            </Link>
          ))}

          <div className="border-t border-gray-100 my-2" />

          {/* Seller */}
          <Link href="/seller/register" onClick={toggleSidebar} className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50">
            <Store className="w-5 h-5 text-fleet-orange" /> Become a Seller <ChevronRight className="w-4 h-4 ml-auto" />
          </Link>

          <div className="border-t border-gray-100 my-2" />

          {/* Auth */}
          {isAuthenticated ? (
            <>
              <Link href="/account" onClick={toggleSidebar} className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50">
                <Settings className="w-5 h-5 text-gray-500" /> Account Settings <ChevronRight className="w-4 h-4 ml-auto" />
              </Link>
              {user?.role === "admin" && (
                <Link href="/admin" onClick={toggleSidebar} className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50">
                  <Shield className="w-5 h-5 text-fleet-blue" /> Admin Panel <ChevronRight className="w-4 h-4 ml-auto" />
                </Link>
              )}
              <button
                onClick={() => { logout(); toggleSidebar(); }}
                className="flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 w-full"
              >
                <LogOut className="w-5 h-5" /> Logout
              </button>
            </>
          ) : (
            <Link href="/login" onClick={toggleSidebar} className="flex items-center gap-3 px-4 py-3 text-sm text-fleet-blue hover:bg-blue-50">
              <User className="w-5 h-5" /> Login / Register
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
