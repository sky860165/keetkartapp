"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingCart,
  User,
  Menu,
  Heart,
  ChevronDown,
  LogOut,
  Package,
  Store,
  Shield,
} from "lucide-react";
import { useAuthStore } from "@/store/auth";
import { useCartStore } from "@/store/cart";
import { useUIStore } from "@/store/ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const categories = [
  { name: "Mobiles", slug: "electronics/mobiles", image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=80&h=80&fit=crop" },
  { name: "Electronics", slug: "electronics", image: "https://images.unsplash.com/photo-1498049860654-af1a5c5668ba?w=80&h=80&fit=crop" },
  { name: "Fashion", slug: "fashion", image: "https://images.unsplash.com/photo-1445205170230-053b83016050?w=80&h=80&fit=crop" },
  { name: "Beauty", slug: "beauty", image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=80&h=80&fit=crop" },
  { name: "Home & Living", slug: "home-kitchen", image: "https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=80&h=80&fit=crop" },
  { name: "Furniture", slug: "home-kitchen/furniture", image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=80&h=80&fit=crop" },
  { name: "Sports", slug: "sports", image: "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=80&h=80&fit=crop" },
  { name: "Grocery", slug: "grocery", image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=80&h=80&fit=crop" },
  { name: "Toys", slug: "books-toys", image: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=80&h=80&fit=crop" },
  { name: "Appliances", slug: "home-kitchen/appliances", image: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=80&h=80&fit=crop" },
  { name: "Books", slug: "books-toys/books", image: "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=80&h=80&fit=crop" },
  { name: "Accessories", slug: "accessories", image: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=80&h=80&fit=crop" },
];

export default function Navbar() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const { itemCount } = useCartStore();
  const { toggleSidebar } = useUIStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [activeCategory, setActiveCategory] = useState("Mobiles");
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
      setIsSearchFocused(false);
    }
  };

  return (
    <header className="sticky top-0 z-50">
      {/* ── ANNOUNCEMENT BAR ── */}
      <div
        className="text-white text-xs font-semibold text-center py-1.5 px-4 flex items-center justify-center gap-2"
        style={{ background: "linear-gradient(90deg,#e0005e 0%,#ff2d78 50%,#ff6fa8 100%)" }}
      >
        <span className="bg-white/20 border border-white/35 px-2.5 py-0.5 rounded-full text-[11px]">NEW</span>
        🎉 Grand Summer Sale — Use code{" "}
        <strong>KEET30</strong> for extra 30% off!
        <span className="opacity-80">Free delivery on orders above ₹499</span>
      </div>

      {/* ── MAIN NAVBAR ── */}
      <div className="bg-white border-b border-[#ede0ea] shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
        <div
          className="max-w-[1380px] mx-auto px-6 h-[68px] grid items-center gap-7"
          style={{ gridTemplateColumns: "auto 1fr auto" }}
        >
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <Image
              src="/keetkart-icon.png"
              alt="Keetkart"
              width={56}
              height={52}
              priority
              className="h-10 w-auto sm:h-12 object-contain"
            />
            <span className="hidden sm:inline-block text-[26px] font-extrabold tracking-tight leading-none whitespace-nowrap">
              <span style={{ color: "#16306b" }}>Keet</span>
              <span style={{ color: "#ff2d78" }}>kart</span>
            </span>
          </Link>

          {/* Search */}
          <form onSubmit={handleSearch} className="relative">
            <div
              className={cn(
                "flex items-center bg-[#f4f0f4] rounded-full border-[1.5px] overflow-hidden transition-all duration-200",
                isSearchFocused
                  ? "border-[#ff2d78] shadow-[0_0_0_3px_rgba(255,45,120,0.18)] bg-white"
                  : "border-[#ede0ea]"
              )}
            >
              {/* Category selector - desktop */}
              <button
                type="button"
                className="hidden md:flex items-center gap-1 bg-transparent border-r border-[#ede0ea] px-3.5 h-[46px] text-[12.5px] font-semibold text-[#52526b] whitespace-nowrap shrink-0"
              >
                All Categories
                <svg className="w-2.5 h-2.5 fill-[#a0a0bc]" viewBox="0 0 10 6"><polyline points="1 1 5 5 9 1" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>
              </button>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                placeholder="Search products, brands, categories…"
                className="flex-1 border-none bg-transparent px-4 h-[46px] text-sm font-[inherit] text-[#0f0f1a] outline-none placeholder:text-[#a0a0bc] min-w-0"
              />
              <button
                type="submit"
                className="shrink-0 w-[46px] h-[46px] flex items-center justify-center transition-opacity hover:opacity-88"
                style={{ background: "linear-gradient(135deg,#ff2d78 0%,#e0005e 100%)" }}
              >
                <svg className="w-[18px] h-[18px] stroke-white" viewBox="0 0 24 24" fill="none" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              </button>
            </div>

            {/* Search suggestions */}
            {isSearchFocused && (
              <div className="absolute top-full left-0 right-0 bg-white rounded-b-xl shadow-xl border border-[#ede0ea] mt-1 py-2 z-50">
                <div className="px-4 py-2 text-xs text-[#a0a0bc] font-semibold">Trending Searches</div>
                {["iPhone 16 Pro", "Samsung S25 Ultra", "Sony WH-1000XM5", "Nike Air Max", "MacBook Air M3"].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => { setSearchQuery(item); router.push(`/search?q=${encodeURIComponent(item)}`); }}
                    className="w-full text-left px-4 py-2 text-sm text-[#52526b] hover:bg-[#fff0f5] hover:text-[#ff2d78] flex items-center gap-2 transition-colors"
                  >
                    <svg className="w-4 h-4 stroke-[#a0a0bc]" viewBox="0 0 24 24" fill="none" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    {item}
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* Nav Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Login / User */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl text-[#52526b] hover:bg-[#fff0f5] hover:text-[#ff2d78] transition-colors"
                >
                  <User className="w-[22px] h-[22px]" strokeWidth={1.8} />
                  <span className="text-[10px] font-semibold">{user?.name?.split(" ")[0]}</span>
                </button>
                {showUserMenu && (
                  <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-xl shadow-xl border border-[#ede0ea] py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#ede0ea]">
                      <p className="text-sm font-semibold text-[#0f0f1a]">Hello, {user?.name}</p>
                      <p className="text-xs text-[#a0a0bc]">{user?.email}</p>
                    </div>
                    <Link href="/account" className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#52526b] hover:bg-[#fff0f5] hover:text-[#ff2d78]">
                      <User className="w-4 h-4" /> My Profile
                    </Link>
                    <Link href="/orders" className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#52526b] hover:bg-[#fff0f5] hover:text-[#ff2d78]">
                      <Package className="w-4 h-4" /> My Orders
                    </Link>
                    <Link href="/wishlist" className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#52526b] hover:bg-[#fff0f5] hover:text-[#ff2d78]">
                      <Heart className="w-4 h-4" /> Wishlist
                    </Link>
                    {user?.role === "seller" && (
                      <Link href="/seller/dashboard" className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#52526b] hover:bg-[#fff0f5] hover:text-[#ff2d78]">
                        <Store className="w-4 h-4" /> Seller Dashboard
                      </Link>
                    )}
                    {user?.role === "admin" && (
                      <Link href="/admin" className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#52526b] hover:bg-[#fff0f5] hover:text-[#ff2d78]">
                        <Shield className="w-4 h-4" /> Admin Panel
                      </Link>
                    )}
                    <div className="border-t border-[#ede0ea] mt-1">
                      <button
                        onClick={() => { logout(); setShowUserMenu(false); }}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 w-full"
                      >
                        <LogOut className="w-4 h-4" /> Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/login">
                <button
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-full text-white text-[13px] font-bold shadow-[0_4px_14px_rgba(255,45,120,0.35)] transition-all hover:-translate-y-px"
                  style={{ background: "linear-gradient(135deg,#ff2d78 0%,#e0005e 100%)" }}
                >
                  <User className="w-4 h-4" strokeWidth={2} />
                  Login / Sign Up
                </button>
              </Link>
            )}

            <div className="w-px h-7 bg-[#ede0ea] mx-1" />

            {/* Wishlist */}
            <Link href="/wishlist">
              <button className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl text-[#52526b] hover:bg-[#fff0f5] hover:text-[#ff2d78] transition-colors">
                <Heart className="w-[22px] h-[22px]" strokeWidth={1.8} />
                <span className="text-[10px] font-semibold">Wishlist</span>
              </button>
            </Link>

            {/* Cart */}
            <Link href="/cart">
              <button className="relative flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl text-[#52526b] hover:bg-[#fff0f5] hover:text-[#ff2d78] transition-colors">
                <ShoppingCart className="w-[22px] h-[22px]" strokeWidth={1.8} />
                <span className="text-[10px] font-semibold">Cart</span>
                {itemCount > 0 && (
                  <span className="absolute top-1.5 right-2 bg-[#ff2d78] text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border-[1.5px] border-white">
                    {itemCount > 9 ? "9+" : itemCount}
                  </span>
                )}
              </button>
            </Link>

            {/* Mobile menu */}
            <button
              className="md:hidden flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl text-[#52526b] hover:bg-[#fff0f5] hover:text-[#ff2d78] transition-colors"
              onClick={toggleSidebar}
            >
              <Menu className="w-[22px] h-[22px]" strokeWidth={1.8} />
              <span className="text-[10px] font-semibold">Menu</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── CATEGORY STRIP ── */}
      <nav className="bg-white border-b border-[#ede0ea] hidden md:block">
        <div className="max-w-[1380px] mx-auto px-6 flex items-stretch overflow-x-auto hide-scrollbar">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              onClick={() => setActiveCategory(cat.name)}
              className={cn(
                "flex flex-col items-center gap-1.5 px-[18px] py-2.5 whitespace-nowrap shrink-0 border-b-[2.5px] transition-all duration-150",
                activeCategory === cat.name
                  ? "border-[#ff2d78]"
                  : "border-transparent hover:border-[#ff2d78]"
              )}
            >
              <img
                src={cat.image}
                alt={cat.name}
                className={cn(
                  "w-[38px] h-[38px] rounded-full object-cover border-2 transition-all duration-150",
                  activeCategory === cat.name
                    ? "border-[#ff2d78] scale-[1.08]"
                    : "border-[#ede0ea] hover:border-[#ff2d78]"
                )}
              />
              <span
                className={cn(
                  "text-[11.5px] font-semibold transition-colors duration-150",
                  activeCategory === cat.name ? "text-[#ff2d78]" : "text-[#52526b] hover:text-[#ff2d78]"
                )}
              >
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
