"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users, Store, Package, ShoppingBag, DollarSign, AlertTriangle,
  CheckCircle, XCircle, ChevronRight, Shield, Settings, Palette,
  Type, Layout, Bell, Globe, Image, ToggleLeft, ToggleRight,
  Save, Eye, RefreshCw, Sliders, Star, Megaphone, Tag, Truck,
  Lock, Mail, Smartphone, Monitor, Moon, Sun, Zap, BarChart2,
  TrendingUp, Users2, MessageSquare, Award, Grid, List, Database, Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/store/auth";

/* ──────────────────────────────────────────────
   TYPES
────────────────────────────────────────────── */
type Tab =
  | "overview"
  | "theme"
  | "layout"
  | "content"
  | "notifications"
  | "seo"
  | "payments"
  | "shipping"
  | "security"
  | "advanced";

/* ──────────────────────────────────────────────
   STATIC DATA
────────────────────────────────────────────── */
const adminStats = [
  { title: "Total Users", value: "12,456", change: "+8%", icon: Users, color: "#7c3aed", bg: "rgba(124,58,237,0.1)" },
  { title: "Sellers", value: "234", change: "+12", icon: Store, color: "#0ea5e9", bg: "rgba(14,165,233,0.1)" },
  { title: "Products", value: "8,932", change: "+156", icon: Package, color: "#00b894", bg: "rgba(0,184,148,0.1)" },
  { title: "Orders", value: "45,678", change: "+23%", icon: ShoppingBag, color: "#ff2d78", bg: "rgba(255,45,120,0.1)" },
  { title: "Revenue", value: "₹2.4Cr", change: "+18%", icon: DollarSign, color: "#ffb800", bg: "rgba(255,184,0,0.1)" },
  { title: "Fraud Alerts", value: "12", change: "-5", icon: AlertTriangle, color: "#ef4444", bg: "rgba(239,68,68,0.1)" },
];

const pendingSellers = [
  { _id: "s1", businessName: "TechWorld Store", email: "tech@example.com", gstNumber: "29ABCDE1234F1Z5", submittedAt: "2026-06-14" },
  { _id: "s2", businessName: "Fashion Hub", email: "fashion@example.com", gstNumber: "29FGHIJ5678K1Z5", submittedAt: "2026-06-13" },
  { _id: "s3", businessName: "Home Decor Plus", email: "home@example.com", gstNumber: "29KLMNO9012P1Z5", submittedAt: "2026-06-12" },
];

const recentUsers = [
  { _id: "u1", name: "Rahul Sharma", email: "rahul@example.com", role: "user", status: "active", joinedAt: "2026-06-15" },
  { _id: "u2", name: "Priya Patel", email: "priya@example.com", role: "seller", status: "active", joinedAt: "2026-06-14" },
  { _id: "u3", name: "Amit Kumar", email: "amit@example.com", role: "user", status: "banned", joinedAt: "2026-06-10" },
];

const PRESET_THEMES = [
  { name: "Pink Power", primary: "#ff2d78", secondary: "#e0005e", accent: "#fff0f5", label: "Default V3" },
  { name: "Royal Blue", primary: "#2563eb", secondary: "#1d4ed8", accent: "#eff6ff", label: "Classic" },
  { name: "Emerald", primary: "#10b981", secondary: "#059669", accent: "#ecfdf5", label: "Fresh" },
  { name: "Sunset Orange", primary: "#f97316", secondary: "#ea580c", accent: "#fff7ed", label: "Vibrant" },
  { name: "Deep Purple", primary: "#7c3aed", secondary: "#6d28d9", accent: "#f5f3ff", label: "Premium" },
  { name: "Rose Gold", primary: "#e11d48", secondary: "#be123c", accent: "#fff1f2", label: "Elegant" },
];

const FONT_OPTIONS = [
  "Plus Jakarta Sans", "Inter", "Poppins", "Nunito", "Roboto", "Montserrat", "DM Sans", "Outfit"
];

const BANNER_MESSAGES = [
  "🎉 Grand Summer Sale — Use code KEET30 for extra 30%!",
  "🚀 Free Delivery on orders above ₹499",
  "⚡ Flash Sale Live Now! Upto 70% OFF",
  "🎁 Buy 2 Get 1 Free on selected items",
];

/* ──────────────────────────────────────────────
   REUSABLE UI PIECES
────────────────────────────────────────────── */
function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={`relative w-12 h-6 rounded-full transition-colors ${value ? "bg-[#ff2d78]" : "bg-[#d1d5db]"}`}
    >
      <span
        className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${value ? "left-7" : "left-1"}`}
      />
    </button>
  );
}

function SectionTitle({ icon: Icon, title, subtitle }: { icon: any; title: string; subtitle?: string }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <div className="w-10 h-10 rounded-xl bg-[#fff0f5] flex items-center justify-center">
        <Icon className="w-5 h-5 text-[#ff2d78]" />
      </div>
      <div>
        <h3 className="text-base font-bold text-[#0f0f1a]">{title}</h3>
        {subtitle && <p className="text-xs text-[#a0a0bc]">{subtitle}</p>}
      </div>
    </div>
  );
}

function SaveBar({ onSave }: { onSave: () => void }) {
  return (
    <div className="sticky bottom-0 bg-white border-t border-[#ede0ea] px-6 py-3 flex items-center justify-between z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
      <span className="text-sm text-[#a0a0bc]">Changes will reflect immediately after saving.</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="text-[#52526b] border-[#ede0ea]">
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Reset
        </Button>
        <button
          onClick={onSave}
          className="px-5 py-2 rounded-full text-white text-sm font-bold shadow-[0_4px_14px_rgba(255,45,120,0.35)] transition-all hover:-translate-y-px"
          style={{ background: "linear-gradient(135deg,#ff2d78 0%,#e0005e 100%)" }}
        >
          <Save className="w-3.5 h-3.5 inline mr-1.5" />Save Changes
        </button>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────
   TAB PANELS
────────────────────────────────────────────── */
function OverviewTab() {
  return (
    <div className="p-6 space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {adminStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className="bg-white rounded-2xl p-4 border border-[#ede0ea] shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: stat.bg }}>
                <Icon className="w-5 h-5" style={{ color: stat.color }} />
              </div>
              <p className="text-2xl font-black text-[#0f0f1a]">{stat.value}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <p className="text-xs text-[#a0a0bc]">{stat.title}</p>
                <span className={`text-[11px] font-bold ${stat.change.startsWith("+") ? "text-[#00b894]" : "text-[#ef4444]"}`}>
                  {stat.change}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-sm font-bold text-[#52526b] uppercase tracking-wider mb-3">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Add Banner", icon: Megaphone, href: "#" },
            { label: "Manage Coupons", icon: Tag, href: "#" },
            { label: "View Reports", icon: BarChart2, href: "#" },
            { label: "Send Notification", icon: Bell, href: "#" },
          ].map((a) => (
            <Link key={a.label} href={a.href}>
              <div className="bg-white border border-[#ede0ea] rounded-2xl p-4 flex items-center gap-3 hover:border-[#ff2d78] hover:shadow-[0_4px_20px_rgba(255,45,120,0.12)] transition-all cursor-pointer group">
                <div className="w-9 h-9 rounded-xl bg-[#fff0f5] flex items-center justify-center group-hover:bg-[#ff2d78] transition-colors">
                  <a.icon className="w-4 h-4 text-[#ff2d78] group-hover:text-white transition-colors" />
                </div>
                <span className="text-sm font-semibold text-[#52526b] group-hover:text-[#ff2d78] transition-colors">{a.label}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Pending Sellers */}
        <div className="bg-white rounded-2xl border border-[#ede0ea] shadow-[0_1px_4px_rgba(0,0,0,0.04)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#ede0ea]">
            <h3 className="font-bold text-[#0f0f1a]">Pending Seller Verifications</h3>
            <span className="text-[11px] font-bold bg-[#ffb800]/10 text-[#ffb800] px-2.5 py-1 rounded-full">{pendingSellers.length} Pending</span>
          </div>
          <div className="divide-y divide-[#f4f0f4]">
            {pendingSellers.map((seller) => (
              <div key={seller._id} className="flex items-center justify-between px-5 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#0f0f1a]">{seller.businessName}</p>
                  <p className="text-xs text-[#a0a0bc]">{seller.email} · GST: {seller.gstNumber}</p>
                </div>
                <div className="flex gap-2">
                  <button className="w-8 h-8 rounded-lg bg-[#00b894]/10 flex items-center justify-center hover:bg-[#00b894] group transition-colors">
                    <CheckCircle className="w-4 h-4 text-[#00b894] group-hover:text-white transition-colors" />
                  </button>
                  <button className="w-8 h-8 rounded-lg bg-[#ef4444]/10 flex items-center justify-center hover:bg-[#ef4444] group transition-colors">
                    <XCircle className="w-4 h-4 text-[#ef4444] group-hover:text-white transition-colors" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Users */}
        <div className="bg-white rounded-2xl border border-[#ede0ea] shadow-[0_1px_4px_rgba(0,0,0,0.04)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#ede0ea]">
            <h3 className="font-bold text-[#0f0f1a]">Recent Users</h3>
            <button className="text-xs font-semibold text-[#ff2d78] flex items-center gap-1">View All <ChevronRight className="w-3 h-3" /></button>
          </div>
          <div className="divide-y divide-[#f4f0f4]">
            {recentUsers.map((user) => (
              <div key={user._id} className="flex items-center justify-between px-5 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#0f0f1a]">{user.name}</p>
                  <p className="text-xs text-[#a0a0bc]">{user.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    user.role === "admin" ? "bg-[#7c3aed]/10 text-[#7c3aed]" :
                    user.role === "seller" ? "bg-[#0ea5e9]/10 text-[#0ea5e9]" : "bg-[#f4f0f4] text-[#52526b]"
                  }`}>{user.role}</span>
                  <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    user.status === "active" ? "bg-[#00b894]/10 text-[#00b894]" : "bg-[#ef4444]/10 text-[#ef4444]"
                  }`}>{user.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ThemeTab() {
  const [primaryColor, setPrimaryColor] = useState("#ff2d78");
  const [secondaryColor, setSecondaryColor] = useState("#e0005e");
  const [accentColor, setAccentColor] = useState("#fff0f5");
  const [selectedFont, setSelectedFont] = useState("Plus Jakarta Sans");
  const [darkMode, setDarkMode] = useState(false);
  const [borderRadius, setBorderRadius] = useState("12");
  const [saved, setSaved] = useState(false);

  const handleSave = () => { setSaved(true); setTimeout(() => setSaved(false), 2000); };

  const applyPreset = (p: typeof PRESET_THEMES[0]) => {
    setPrimaryColor(p.primary);
    setSecondaryColor(p.secondary);
    setAccentColor(p.accent);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-6 space-y-7">

        {/* Color Presets */}
        <div>
          <SectionTitle icon={Palette} title="Theme Presets" subtitle="One-click brand palette switcher" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {PRESET_THEMES.map((p) => (
              <button
                key={p.name}
                onClick={() => applyPreset(p)}
                className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all text-left ${
                  primaryColor === p.primary ? "border-[#ff2d78] bg-[#fff0f5]" : "border-[#ede0ea] hover:border-[#ff2d78] bg-white"
                }`}
              >
                <div className="flex gap-1 shrink-0">
                  <div className="w-5 h-5 rounded-full" style={{ background: p.primary }} />
                  <div className="w-5 h-5 rounded-full" style={{ background: p.secondary }} />
                  <div className="w-5 h-5 rounded-full border border-[#ede0ea]" style={{ background: p.accent }} />
                </div>
                <div>
                  <p className="text-[12.5px] font-bold text-[#0f0f1a]">{p.name}</p>
                  <p className="text-[10px] text-[#a0a0bc]">{p.label}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Colors */}
        <div>
          <SectionTitle icon={Sliders} title="Custom Colors" subtitle="Fine-tune your brand colors" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: "Primary Color", value: primaryColor, onChange: setPrimaryColor, hint: "Buttons, links, active states" },
              { label: "Secondary Color", value: secondaryColor, onChange: setSecondaryColor, hint: "Hover states, gradients" },
              { label: "Accent / Soft BG", value: accentColor, onChange: setAccentColor, hint: "Soft backgrounds, highlights" },
            ].map((c) => (
              <div key={c.label} className="bg-white rounded-2xl border border-[#ede0ea] p-4">
                <label className="text-xs font-bold text-[#52526b] block mb-1">{c.label}</label>
                <p className="text-[10px] text-[#a0a0bc] mb-3">{c.hint}</p>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={c.value}
                    onChange={(e) => c.onChange(e.target.value)}
                    className="w-10 h-10 rounded-xl border-none cursor-pointer"
                  />
                  <div>
                    <p className="text-sm font-mono font-bold text-[#0f0f1a]">{c.value.toUpperCase()}</p>
                    <div className="w-24 h-3 rounded-full mt-1" style={{ background: c.value }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Typography */}
        <div>
          <SectionTitle icon={Type} title="Typography" subtitle="Choose your brand font" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {FONT_OPTIONS.map((f) => (
                <button
                  key={f}
                  onClick={() => setSelectedFont(f)}
                  className={`py-2.5 px-3 rounded-xl border text-sm transition-all ${
                    selectedFont === f
                      ? "border-[#ff2d78] bg-[#fff0f5] text-[#ff2d78] font-bold"
                      : "border-[#ede0ea] text-[#52526b] hover:border-[#ff2d78]"
                  }`}
                  style={{ fontFamily: f }}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="mt-4 p-4 bg-[#f8f4f8] rounded-xl">
              <p className="text-xs text-[#a0a0bc] mb-1">Preview:</p>
              <p className="text-xl font-bold text-[#0f0f1a]" style={{ fontFamily: selectedFont }}>
                Keetkart – India's Best Store
              </p>
              <p className="text-sm text-[#52526b] mt-1" style={{ fontFamily: selectedFont }}>
                Quality products, fast delivery, unbeatable prices.
              </p>
            </div>
          </div>
        </div>

        {/* Radius & Appearance */}
        <div>
          <SectionTitle icon={Monitor} title="Appearance" subtitle="Shape, mode & spacing" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-[#ede0ea] p-5">
              <label className="text-xs font-bold text-[#52526b] block mb-1">Border Radius</label>
              <p className="text-[10px] text-[#a0a0bc] mb-3">Controls roundness of cards, buttons, inputs</p>
              <div className="flex gap-2 flex-wrap">
                {["4", "8", "12", "16", "20", "50"].map((r) => (
                  <button
                    key={r}
                    onClick={() => setBorderRadius(r)}
                    className={`w-12 h-12 flex items-center justify-center border text-xs font-bold transition-all ${
                      borderRadius === r
                        ? "border-[#ff2d78] bg-[#ff2d78] text-white"
                        : "border-[#ede0ea] text-[#52526b] hover:border-[#ff2d78]"
                    }`}
                    style={{ borderRadius: `${r}px` }}
                  >
                    {r}px
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#0f0f1a]">Dark Mode</p>
                  <p className="text-[10px] text-[#a0a0bc]">Enable dark theme for the store</p>
                </div>
                <Toggle value={darkMode} onChange={setDarkMode} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#0f0f1a]">Animations</p>
                  <p className="text-[10px] text-[#a0a0bc]">Hover effects, transitions, shimmer</p>
                </div>
                <Toggle value={true} onChange={() => {}} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#0f0f1a]">Compact Mode</p>
                  <p className="text-[10px] text-[#a0a0bc]">Reduce padding for denser layouts</p>
                </div>
                <Toggle value={false} onChange={() => {}} />
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div>
          <SectionTitle icon={Eye} title="Live Preview" subtitle="See your changes in real time" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 overflow-hidden">
            {/* Mini Navbar preview */}
            <div className="rounded-xl overflow-hidden border border-[#ede0ea]">
              <div className="h-7 flex items-center justify-center text-white text-[11px] font-bold"
                style={{ background: `linear-gradient(90deg,${secondaryColor} 0%,${primaryColor} 100%)` }}>
                🎉 Grand Summer Sale — Use code KEET30!
              </div>
              <div className="bg-white px-4 py-3 flex items-center gap-4 border-b border-[#ede0ea]">
                <div className="font-black text-[18px]" style={{ fontFamily: selectedFont }}>
                  Keet<em className="not-italic" style={{ color: primaryColor }}>kart</em>
                </div>
                <div className="flex-1 h-9 rounded-full border border-[#ede0ea] bg-[#f4f0f4]" />
                <button className="px-4 py-1.5 rounded-full text-white text-xs font-bold"
                  style={{ background: `linear-gradient(135deg,${primaryColor} 0%,${secondaryColor} 100%)`, borderRadius: `${borderRadius}px` }}>
                  Login
                </button>
              </div>
              <div className="px-4 py-3 grid grid-cols-3 gap-3">
                {["Electronics", "Fashion", "Beauty"].map((cat) => (
                  <div key={cat} className="rounded-xl p-3 text-center text-xs font-semibold text-white"
                    style={{ background: `linear-gradient(135deg,${primaryColor} 0%,${secondaryColor} 100%)`, borderRadius: `${borderRadius}px` }}>
                    {cat}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <SaveBar onSave={handleSave} />
    </div>
  );
}

function LayoutTab() {
  const [bannerText, setBannerText] = useState("🎉 Grand Summer Sale — Use code KEET30 for extra 30%!");
  const [bannerEnabled, setBannerEnabled] = useState(true);
  const [categoryStripEnabled, setCategoryStripEnabled] = useState(true);
  const [footerEnabled, setFooterEnabled] = useState(true);
  const [stickyNav, setStickyNav] = useState(true);
  const [heroLayout, setHeroLayout] = useState("asymmetric");
  const [productCols, setProductCols] = useState("4");
  const [showTrustBar, setShowTrustBar] = useState(true);

  const handleSave = () => alert("Layout settings saved! ✅");

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-6 space-y-7">

        {/* Announcement Banner */}
        <div>
          <SectionTitle icon={Megaphone} title="Announcement Banner" subtitle="Top bar message across all pages" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-[#0f0f1a]">Show Banner</p>
                <p className="text-[10px] text-[#a0a0bc]">Display announcement bar at the top</p>
              </div>
              <Toggle value={bannerEnabled} onChange={setBannerEnabled} />
            </div>
            {bannerEnabled && (
              <>
                <div>
                  <label className="text-xs font-bold text-[#52526b] block mb-1.5">Banner Message</label>
                  <input
                    value={bannerText}
                    onChange={(e) => setBannerText(e.target.value)}
                    className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm text-[#0f0f1a] outline-none focus:border-[#ff2d78]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#52526b] block mb-2">Quick Presets</label>
                  <div className="flex flex-wrap gap-2">
                    {BANNER_MESSAGES.map((m) => (
                      <button key={m} onClick={() => setBannerText(m)}
                        className="text-[11px] px-3 py-1.5 rounded-full border border-[#ede0ea] text-[#52526b] hover:border-[#ff2d78] hover:text-[#ff2d78] transition-colors">
                        {m.slice(0, 40)}…
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl overflow-hidden">
                  <div className="h-8 flex items-center justify-center text-white text-xs font-bold"
                    style={{ background: "linear-gradient(90deg,#e0005e 0%,#ff2d78 50%,#ff6fa8 100%)" }}>
                    Preview: {bannerText}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Navigation Options */}
        <div>
          <SectionTitle icon={Layout} title="Navigation & Structure" subtitle="Control header, footer, and key layout elements" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
            {[
              { label: "Sticky Navbar", sub: "Keep navbar visible while scrolling", value: stickyNav, onChange: setStickyNav },
              { label: "Category Strip", sub: "Show horizontal category icons below navbar", value: categoryStripEnabled, onChange: setCategoryStripEnabled },
              { label: "Footer", sub: "Display footer with links and trust bar", value: footerEnabled, onChange: setFooterEnabled },
              { label: "Trust Bar in Footer", sub: "Show free delivery, returns, secure payment badges", value: showTrustBar, onChange: setShowTrustBar },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between py-2 border-b border-[#f4f0f4] last:border-0">
                <div>
                  <p className="text-sm font-semibold text-[#0f0f1a]">{item.label}</p>
                  <p className="text-[10px] text-[#a0a0bc]">{item.sub}</p>
                </div>
                <Toggle value={item.value} onChange={item.onChange} />
              </div>
            ))}
          </div>
        </div>

        {/* Hero Section Layout */}
        <div>
          <SectionTitle icon={Grid} title="Hero Banner Layout" subtitle="Homepage hero section style" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5">
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: "asymmetric", label: "Asymmetric (2:1)", desc: "Large left + tall right" },
                { key: "full", label: "Full Width", desc: "Single wide banner" },
                { key: "carousel", label: "Carousel", desc: "Auto-sliding banners" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setHeroLayout(opt.key)}
                  className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                    heroLayout === opt.key ? "border-[#ff2d78] bg-[#fff0f5]" : "border-[#ede0ea] hover:border-[#ff2d78]"
                  }`}
                >
                  <p className="text-sm font-bold text-[#0f0f1a]">{opt.label}</p>
                  <p className="text-[10px] text-[#a0a0bc] mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div>
          <SectionTitle icon={List} title="Product Grid" subtitle="Control how many columns products display in" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5">
            <div className="flex gap-3">
              {["3", "4", "5", "6"].map((cols) => (
                <button
                  key={cols}
                  onClick={() => setProductCols(cols)}
                  className={`flex-1 py-3 rounded-xl border-2 text-sm font-bold transition-all ${
                    productCols === cols ? "border-[#ff2d78] bg-[#fff0f5] text-[#ff2d78]" : "border-[#ede0ea] text-[#52526b]"
                  }`}
                >
                  {cols} Cols
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <SaveBar onSave={handleSave} />
    </div>
  );
}

function ContentTab() {
  const [storeName, setStoreName] = useState("Keetkart");
  const [tagline, setTagline] = useState("India's Most Trusted Online Marketplace");
  const [supportEmail, setSupportEmail] = useState("keetkart0@gmail.com");
  const [supportPhone, setSupportPhone] = useState("1800-123-4567");
  const [freeDeliveryMin, setFreeDeliveryMin] = useState("499");
  const [couponCode, setCouponCode] = useState("KEET30");
  const [couponDiscount, setCouponDiscount] = useState("30");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [guestCheckout, setGuestCheckout] = useState(true);
  const [reviewsEnabled, setReviewsEnabled] = useState(true);
  const [wishlistEnabled, setWishlistEnabled] = useState(true);

  const handleSave = () => alert("Content settings saved! ✅");

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-6 space-y-7">

        {/* Store Identity */}
        <div>
          <SectionTitle icon={Globe} title="Store Identity" subtitle="Brand name, tagline, and contact" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              {[
                { label: "Store Name", value: storeName, onChange: setStoreName },
                { label: "Tagline", value: tagline, onChange: setTagline },
                { label: "Support Email", value: supportEmail, onChange: setSupportEmail },
                { label: "Support Phone", value: supportPhone, onChange: setSupportPhone },
              ].map((f) => (
                <div key={f.label}>
                  <label className="text-xs font-bold text-[#52526b] block mb-1.5">{f.label}</label>
                  <input
                    value={f.value}
                    onChange={(e) => f.onChange(e.target.value)}
                    className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm text-[#0f0f1a] outline-none focus:border-[#ff2d78] transition-colors"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Promotions */}
        <div>
          <SectionTitle icon={Tag} title="Promotions & Offers" subtitle="Configure deals, discounts & free delivery" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-[#52526b] block mb-1.5">Free Delivery Minimum (₹)</label>
                <input
                  type="number"
                  value={freeDeliveryMin}
                  onChange={(e) => setFreeDeliveryMin(e.target.value)}
                  className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm text-[#0f0f1a] outline-none focus:border-[#ff2d78]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#52526b] block mb-1.5">Active Coupon Code</label>
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm font-mono text-[#0f0f1a] outline-none focus:border-[#ff2d78]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#52526b] block mb-1.5">Coupon Discount (%)</label>
                <input
                  type="number"
                  value={couponDiscount}
                  onChange={(e) => setCouponDiscount(e.target.value)}
                  max={100}
                  className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm text-[#0f0f1a] outline-none focus:border-[#ff2d78]"
                />
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-[#ff2d78]/20 bg-[#fff0f5]">
              <p className="text-xs text-[#ff2d78] font-semibold">
                🎉 Banner will show: "Use code <strong>{couponCode}</strong> for {couponDiscount}% off! Free delivery above ₹{freeDeliveryMin}"
              </p>
            </div>
          </div>
        </div>

        {/* Feature Toggles */}
        <div>
          <SectionTitle icon={Zap} title="Feature Toggles" subtitle="Enable or disable store features" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
            {[
              { label: "Maintenance Mode", sub: "Show a 'coming soon' page to visitors", value: maintenanceMode, onChange: setMaintenanceMode, warn: true },
              { label: "Guest Checkout", sub: "Allow purchases without account registration", value: guestCheckout, onChange: setGuestCheckout },
              { label: "Product Reviews", sub: "Let customers leave star ratings & reviews", value: reviewsEnabled, onChange: setReviewsEnabled },
              { label: "Wishlist", sub: "Allow customers to save products to wishlist", value: wishlistEnabled, onChange: setWishlistEnabled },
            ].map((item) => (
              <div key={item.label} className={`flex items-center justify-between py-3 border-b border-[#f4f0f4] last:border-0 rounded-xl px-2 ${item.warn && item.value ? "bg-[#fff7ed]" : ""}`}>
                <div>
                  <p className="text-sm font-semibold text-[#0f0f1a] flex items-center gap-2">
                    {item.label}
                    {item.warn && item.value && <span className="text-[10px] bg-[#f97316] text-white px-2 py-0.5 rounded-full">ACTIVE</span>}
                  </p>
                  <p className="text-[10px] text-[#a0a0bc]">{item.sub}</p>
                </div>
                <Toggle value={item.value} onChange={item.onChange} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <SaveBar onSave={handleSave} />
    </div>
  );
}

function NotificationsTab() {
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [orderUpdates, setOrderUpdates] = useState(true);
  const [promotionalEmails, setPromotionalEmails] = useState(true);
  const [sellerAlerts, setSellerAlerts] = useState(true);
  const [adminEmail, setAdminEmail] = useState("keetkart0@gmail.com");
  const [smtpHost, setSmtpHost] = useState("smtp.gmail.com");
  const [smtpPort, setSmtpPort] = useState("587");

  const handleSave = () => alert("Notification settings saved! ✅");

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-6 space-y-7">
        <div>
          <SectionTitle icon={Bell} title="Notification Channels" subtitle="Choose how users & admins get notified" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
            {[
              { label: "Email Notifications", sub: "Send order updates, promos via email", icon: Mail, value: emailEnabled, onChange: setEmailEnabled },
              { label: "SMS Notifications", sub: "OTP, delivery alerts via SMS", icon: Smartphone, value: smsEnabled, onChange: setSmsEnabled },
              { label: "Push Notifications", sub: "Browser & app push notifications", icon: Bell, value: pushEnabled, onChange: setPushEnabled },
            ].map((ch) => (
              <div key={ch.label} className="flex items-center justify-between py-2 border-b border-[#f4f0f4] last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#fff0f5] flex items-center justify-center">
                    <ch.icon className="w-4 h-4 text-[#ff2d78]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#0f0f1a]">{ch.label}</p>
                    <p className="text-[10px] text-[#a0a0bc]">{ch.sub}</p>
                  </div>
                </div>
                <Toggle value={ch.value} onChange={ch.onChange} />
              </div>
            ))}
          </div>
        </div>

        <div>
          <SectionTitle icon={Mail} title="SMTP Configuration" subtitle="Configure email delivery settings" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              {[
                { label: "Admin Email", value: adminEmail, onChange: setAdminEmail },
                { label: "SMTP Host", value: smtpHost, onChange: setSmtpHost },
                { label: "SMTP Port", value: smtpPort, onChange: setSmtpPort },
                { label: "SMTP Password", value: "••••••••", onChange: () => {} },
              ].map((f) => (
                <div key={f.label}>
                  <label className="text-xs font-bold text-[#52526b] block mb-1.5">{f.label}</label>
                  <input
                    value={f.value}
                    type={f.label.includes("Password") ? "password" : "text"}
                    onChange={(e) => f.onChange(e.target.value)}
                    className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm text-[#0f0f1a] outline-none focus:border-[#ff2d78]"
                  />
                </div>
              ))}
            </div>
            <button className="text-sm font-semibold text-[#ff2d78] border border-[#ff2d78]/30 rounded-xl px-4 py-2 hover:bg-[#fff0f5] transition-colors">
              Send Test Email
            </button>
          </div>
        </div>

        <div>
          <SectionTitle icon={MessageSquare} title="Notification Events" subtitle="Which events trigger notifications" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
            {[
              { label: "Order Confirmation", value: orderUpdates, onChange: setOrderUpdates },
              { label: "Promotional Emails", value: promotionalEmails, onChange: setPromotionalEmails },
              { label: "Seller Approval Alerts", value: sellerAlerts, onChange: setSellerAlerts },
            ].map((ev) => (
              <div key={ev.label} className="flex items-center justify-between py-2 border-b border-[#f4f0f4] last:border-0">
                <p className="text-sm font-semibold text-[#0f0f1a]">{ev.label}</p>
                <Toggle value={ev.value} onChange={ev.onChange} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <SaveBar onSave={handleSave} />
    </div>
  );
}

function SEOTab() {
  const [siteTitle, setSiteTitle] = useState("Keetkart - India's Most Trusted Online Marketplace");
  const [metaDesc, setMetaDesc] = useState("Shop electronics, fashion, home essentials & more at Keetkart. Best prices, fast delivery, secure payments.");
  const [keywords, setKeywords] = useState("ecommerce, online shopping, keetkart, india, electronics, fashion");
  const [ogImage, setOgImage] = useState("/keetkart-logo.png");
  const [analyticsId, setAnalyticsId] = useState("G-XXXXXXXXXX");
  const [robotsEnabled, setRobotsEnabled] = useState(true);
  const [sitemapEnabled, setSitemapEnabled] = useState(true);

  const handleSave = () => alert("SEO settings saved! ✅");

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-6 space-y-7">
        <div>
          <SectionTitle icon={Globe} title="Meta & SEO Tags" subtitle="Control how your store appears in search engines" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
            <div>
              <label className="text-xs font-bold text-[#52526b] block mb-1.5">Site Title <span className="text-[#a0a0bc] font-normal">({siteTitle.length}/70 chars)</span></label>
              <input value={siteTitle} onChange={(e) => setSiteTitle(e.target.value)} maxLength={70}
                className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm text-[#0f0f1a] outline-none focus:border-[#ff2d78]" />
            </div>
            <div>
              <label className="text-xs font-bold text-[#52526b] block mb-1.5">Meta Description <span className="text-[#a0a0bc] font-normal">({metaDesc.length}/160 chars)</span></label>
              <textarea value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} maxLength={160} rows={3}
                className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm text-[#0f0f1a] outline-none focus:border-[#ff2d78] resize-none" />
            </div>
            <div>
              <label className="text-xs font-bold text-[#52526b] block mb-1.5">Keywords (comma separated)</label>
              <input value={keywords} onChange={(e) => setKeywords(e.target.value)}
                className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm text-[#0f0f1a] outline-none focus:border-[#ff2d78]" />
            </div>
            <div>
              <label className="text-xs font-bold text-[#52526b] block mb-1.5">OG Image URL</label>
              <input value={ogImage} onChange={(e) => setOgImage(e.target.value)}
                className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm text-[#0f0f1a] outline-none focus:border-[#ff2d78]" />
            </div>
          </div>
        </div>

        <div>
          <SectionTitle icon={BarChart2} title="Analytics & Tracking" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
            <div>
              <label className="text-xs font-bold text-[#52526b] block mb-1.5">Google Analytics ID</label>
              <input value={analyticsId} onChange={(e) => setAnalyticsId(e.target.value)}
                className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm font-mono text-[#0f0f1a] outline-none focus:border-[#ff2d78]" />
            </div>
            {[
              { label: "Robots.txt", sub: "Allow search engines to index your store", value: robotsEnabled, onChange: setRobotsEnabled },
              { label: "XML Sitemap", sub: "Auto-generate sitemap for SEO crawlers", value: sitemapEnabled, onChange: setSitemapEnabled },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between py-2 border-t border-[#f4f0f4]">
                <div>
                  <p className="text-sm font-semibold text-[#0f0f1a]">{item.label}</p>
                  <p className="text-[10px] text-[#a0a0bc]">{item.sub}</p>
                </div>
                <Toggle value={item.value} onChange={item.onChange} />
              </div>
            ))}
          </div>
        </div>

        {/* SERP Preview */}
        <div>
          <SectionTitle icon={Eye} title="SERP Preview" subtitle="How your site looks in Google results" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5">
            <div className="border border-[#ede0ea] rounded-xl p-4 max-w-xl">
              <p className="text-[18px] text-[#1a0dab] font-normal truncate">{siteTitle}</p>
              <p className="text-xs text-[#006621] mb-0.5">https://keetkart.com</p>
              <p className="text-sm text-[#545454] leading-relaxed">{metaDesc}</p>
            </div>
          </div>
        </div>
      </div>
      <SaveBar onSave={handleSave} />
    </div>
  );
}

function SecurityTab() {
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [loginRateLimit, setLoginRateLimit] = useState(true);
  const [ipBlocking, setIpBlocking] = useState(false);
  const [auditLogs, setAuditLogs] = useState(true);
  const [sessionTimeout, setSessionTimeout] = useState("60");
  const [blockedIPs, setBlockedIPs] = useState("192.168.1.1\n10.0.0.5");

  const handleSave = () => alert("Security settings saved! ✅");

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-6 space-y-7">
        <div>
          <SectionTitle icon={Lock} title="Authentication Security" subtitle="Control admin and user login security" />
          <div className="bg-white rounded-2xl border border-[#ede0ea] p-5 space-y-4">
            {[
              { label: "Two-Factor Authentication", sub: "Require OTP for admin login", value: twoFAEnabled, onChange: setTwoFAEnabled },
              { label: "Login Rate Limiting", sub: "Block IP after 5 failed attempts", value: loginRateLimit, onChange: setLoginRateLimit },
              { label: "IP Blocking", sub: "Block specific IP addresses", value: ipBlocking, onChange: setIpBlocking },
              { label: "Audit Logs", sub: "Track all admin actions with timestamps", value: auditLogs, onChange: setAuditLogs },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between py-2 border-b border-[#f4f0f4] last:border-0">
                <div>
                  <p className="text-sm font-semibold text-[#0f0f1a]">{item.label}</p>
                  <p className="text-[10px] text-[#a0a0bc]">{item.sub}</p>
                </div>
                <Toggle value={item.value} onChange={item.onChange} />
              </div>
            ))}
            <div>
              <label className="text-xs font-bold text-[#52526b] block mb-1.5">Session Timeout (minutes)</label>
              <input type="number" value={sessionTimeout} onChange={(e) => setSessionTimeout(e.target.value)}
                className="w-32 border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm text-[#0f0f1a] outline-none focus:border-[#ff2d78]" />
            </div>
          </div>
        </div>

        {ipBlocking && (
          <div>
            <SectionTitle icon={Shield} title="Blocked IPs" subtitle="One IP per line" />
            <div className="bg-white rounded-2xl border border-[#ede0ea] p-5">
              <textarea
                value={blockedIPs}
                onChange={(e) => setBlockedIPs(e.target.value)}
                rows={5}
                className="w-full border border-[#ede0ea] rounded-xl px-3 py-2.5 text-sm font-mono text-[#0f0f1a] outline-none focus:border-[#ff2d78] resize-none"
              />
            </div>
          </div>
        )}
      </div>
      <SaveBar onSave={handleSave} />
    </div>
  );
}

function GenericTab({ title, icon: Icon }: { title: string; icon: any }) {
  return (
    <div className="p-6">
      <SectionTitle icon={Icon} title={title} subtitle="Coming soon — stay tuned!" />
      <div className="bg-white rounded-2xl border border-[#ede0ea] p-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#fff0f5] flex items-center justify-center mx-auto mb-4">
          <Icon className="w-8 h-8 text-[#ff2d78]" />
        </div>
        <p className="text-[#52526b] text-sm">This section is under development. Check back soon!</p>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────
   SIDEBAR TABS CONFIG
────────────────────────────────────────────── */
const TABS: { key: Tab; label: string; icon: any }[] = [
  { key: "overview", label: "Overview", icon: BarChart2 },
  { key: "theme", label: "Theme & Colors", icon: Palette },
  { key: "layout", label: "Layout", icon: Layout },
  { key: "content", label: "Content & Features", icon: Globe },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "seo", label: "SEO & Analytics", icon: TrendingUp },
  { key: "payments", label: "Payments", icon: DollarSign },
  { key: "shipping", label: "Shipping", icon: Truck },
  { key: "security", label: "Security", icon: Lock },
  { key: "advanced", label: "Advanced", icon: Database },
];

/* ──────────────────────────────────────────────
   MAIN DASHBOARD
────────────────────────────────────────────── */
export default function AdminDashboard() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  useEffect(() => {
    if (!isAuthenticated) { router.push("/login"); return; }
    if (user?.role !== "admin" && user?.role !== "superadmin") { router.push("/"); return; }
  }, [isAuthenticated, user, router]);

  if (!isAuthenticated || (user?.role !== "admin" && user?.role !== "superadmin")) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#ff2d78] animate-spin" />
      </div>
    );
  }

  const renderTab = () => {
    switch (activeTab) {
      case "overview": return <OverviewTab />;
      case "theme": return <ThemeTab />;
      case "layout": return <LayoutTab />;
      case "content": return <ContentTab />;
      case "notifications": return <NotificationsTab />;
      case "seo": return <SEOTab />;
      case "security": return <SecurityTab />;
      case "payments": return <GenericTab title="Payment Settings" icon={DollarSign} />;
      case "shipping": return <GenericTab title="Shipping Settings" icon={Truck} />;
      case "advanced": return <GenericTab title="Advanced Settings" icon={Database} />;
      default: return <OverviewTab />;
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f4f8] flex">

      {/* ── SIDEBAR ── */}
      <aside className="w-60 shrink-0 bg-white border-r border-[#ede0ea] flex flex-col sticky top-0 h-screen overflow-y-auto">
        {/* Admin header */}
        <div className="px-5 py-5 border-b border-[#ede0ea]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "linear-gradient(135deg,#ff2d78 0%,#e0005e 100%)" }}>
              <Shield className="w-4.5 h-4.5 text-white w-[18px] h-[18px]" />
            </div>
            <div>
              <p className="text-sm font-black text-[#0f0f1a]">Admin Panel</p>
              <p className="text-[10px] text-[#a0a0bc]">Super Admin</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-0.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all text-sm font-semibold ${
                  isActive
                    ? "bg-[#fff0f5] text-[#ff2d78]"
                    : "text-[#52526b] hover:bg-[#f8f4f8] hover:text-[#0f0f1a]"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#ff2d78]" : "text-[#a0a0bc]"}`} />
                {tab.label}
                {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#ff2d78]" />}
              </button>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="p-4 border-t border-[#ede0ea]">
          <Link href="/" target="_blank">
            <div className="flex items-center gap-2 text-xs text-[#a0a0bc] hover:text-[#ff2d78] transition-colors cursor-pointer">
              <Eye className="w-3.5 h-3.5" />
              View Live Store
            </div>
          </Link>
        </div>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <div className="bg-white border-b border-[#ede0ea] px-6 py-3.5 flex items-center justify-between sticky top-0 z-10 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <div>
            <h1 className="text-lg font-black text-[#0f0f1a]">
              {TABS.find((t) => t.key === activeTab)?.label}
            </h1>
            <p className="text-xs text-[#a0a0bc]">Keetkart Admin · keetkart.com</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="w-9 h-9 rounded-xl border border-[#ede0ea] flex items-center justify-center text-[#52526b] hover:border-[#ff2d78] hover:text-[#ff2d78] transition-colors">
              <Bell className="w-4 h-4" />
            </button>
            <button className="w-9 h-9 rounded-xl border border-[#ede0ea] flex items-center justify-center text-[#52526b] hover:border-[#ff2d78] hover:text-[#ff2d78] transition-colors">
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto">
          {renderTab()}
        </div>
      </div>
    </div>
  );
}
