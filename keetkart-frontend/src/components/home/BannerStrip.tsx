"use client";

import Link from "next/link";

// V3: Quick Links Row — 6 icon pills
const quickLinks = [
  {
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" stroke="#ff2d78" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
    ),
    bg: "#fff0f5",
    label: "Top Offers",
    sub: "Best deals today",
    href: "/deals",
  },
  {
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" stroke="#f59e0b" strokeWidth="1.8" viewBox="0 0 24 24">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
      </svg>
    ),
    bg: "#fffbe0",
    label: "Top Rated",
    sub: "4.5★ & above",
    href: "/search?rating=4.5",
  },
  {
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" stroke="#16a34a" strokeWidth="1.8" viewBox="0 0 24 24">
        <rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
        <circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
      </svg>
    ),
    bg: "#f0fdf4",
    label: "Free Delivery",
    sub: "Above ₹499",
    href: "/search?free_delivery=true",
  },
  {
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" stroke="#3b82f6" strokeWidth="1.8" viewBox="0 0 24 24">
        <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.51"/>
      </svg>
    ),
    bg: "#eff6ff",
    label: "Easy Returns",
    sub: "7-day policy",
    href: "/returns",
  },
  {
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" stroke="#9333ea" strokeWidth="1.8" viewBox="0 0 24 24">
        <rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>
      </svg>
    ),
    bg: "#fdf4ff",
    label: "Pay Later",
    sub: "0% interest EMI",
    href: "/pay-later",
  },
  {
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" stroke="#ea580c" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
      </svg>
    ),
    bg: "#fff7ed",
    label: "Wishlist",
    sub: "Saved items",
    href: "/wishlist",
  },
];

export default function BannerStrip() {
  return (
    <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
      {quickLinks.map((q) => (
        <Link
          key={q.label}
          href={q.href}
          className="bg-white border border-[#ede0ea] rounded-[16px] px-2.5 py-3.5 flex flex-col items-center gap-2 cursor-pointer transition-all duration-200 hover:border-[#ff2d78] hover:bg-[#fff0f5] hover:-translate-y-0.5 hover:shadow-[0_4px_20px_rgba(255,45,120,0.12)]"
        >
          <div className="w-11 h-11 rounded-[12px] flex items-center justify-center" style={{ background: q.bg }}>
            {q.icon}
          </div>
          <div className="text-center">
            <div className="text-[12px] font-bold text-[#0f0f1a]">{q.label}</div>
            <div className="text-[10px] text-[#a0a0bc] mt-[-2px]">{q.sub}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}
