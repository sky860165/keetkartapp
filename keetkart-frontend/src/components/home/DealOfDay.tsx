"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPrice, calculateDiscount } from "@/lib/utils";

const deals = [
  { id: "1", name: "Samsung Galaxy S25 Ultra 5G 256GB Titanium", image: "https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&h=400&fit=crop", price: 109999, comparePrice: 134999, badge: "deal" },
  { id: "2", name: "Apple MacBook Air M3 13-inch 8GB 256GB SSD", image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=400&fit=crop", price: 104900, comparePrice: 114900, badge: "hot" },
  { id: "3", name: "Sony WH-1000XM5 Wireless Noise Cancelling Headphones", image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop", price: 22490, comparePrice: 34990, badge: "deal" },
  { id: "4", name: "Nike Air Max 270 React Running Shoes", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop", price: 8995, comparePrice: 15995, badge: "sale" },
  { id: "5", name: "Fossil Gen 6 Smartwatch 44mm Stainless Steel", image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop", price: 17995, comparePrice: 24995, badge: "new" },
];

const badgeStyles: Record<string, { bg: string; color: string; label: string }> = {
  deal: { bg: "#ff2d78", color: "#fff", label: "DEAL" },
  hot: { bg: "#ffb800", color: "#000", label: "HOT" },
  sale: { bg: "#00b894", color: "#fff", label: "SALE" },
  new: { bg: "#7c3aed", color: "#fff", label: "NEW" },
};

function Timer() {
  const [secs, setSecs] = useState(4 * 3600 + 32 * 60 + 17);
  useEffect(() => {
    const t = setInterval(() => setSecs((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);
  const h = String(Math.floor(secs / 3600)).padStart(2, "0");
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return (
    <div className="flex items-center gap-[5px]">
      {[{ n: h, l: "Hrs" }, { n: m, l: "Min" }, { n: s, l: "Sec" }].map((b, i) => (
        <span key={i} className="flex items-center gap-[5px]">
          {i > 0 && <span className="text-lg font-black text-[#0f0f1a]">:</span>}
          <span className="bg-[#0f0f1a] rounded-[8px] px-[9px] py-[5px] text-center min-w-[40px]">
            <div className="text-base font-black leading-none text-[#ff2d78]">{b.n}</div>
            <div className="text-[8px] text-white/50 uppercase tracking-[0.4px] mt-0.5">{b.l}</div>
          </span>
        </span>
      ))}
    </div>
  );
}

export default function DealOfDay() {
  return (
    <div>
      {/* Section header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-1 h-[22px] rounded-sm" style={{ background: "linear-gradient(180deg,#ff2d78 0%,#e0005e 100%)" }} />
          <h2 className="text-[18px] font-black text-[#0f0f1a]">Deal of the Day</h2>
          <span
            className="text-white text-[10px] font-bold px-2 py-0.5 rounded-full"
            style={{ background: "#ff2d78", animation: "pulse 1.8s infinite" }}
          >
            LIVE
          </span>
        </div>
        <div className="flex items-center gap-3.5">
          <Timer />
          <Link
            href="/deals"
            className="text-[12.5px] font-bold text-[#ff2d78] bg-[#fff0f5] border border-[#ffe0ec] px-4 py-1.5 rounded-full hover:bg-[#ffe0ec] transition-colors"
          >
            View All →
          </Link>
        </div>
      </div>

      {/* Product grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {deals.map((deal) => {
          const off = calculateDiscount(deal.price, deal.comparePrice);
          const badge = badgeStyles[deal.badge];
          return (
            <Link key={deal.id} href={`/product/${deal.id}`} className="group">
              <div className="bg-white rounded-[16px] border border-[#ede0ea] overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-[0_12px_40px_rgba(255,45,120,0.15)] hover:-translate-y-1 relative flex flex-col">
                {/* Thumb */}
                <div className="aspect-square overflow-hidden bg-[#fff0f5] relative">
                  <Image src={deal.image} alt={deal.name} fill className="object-cover transition-transform duration-300 group-hover:scale-[1.08]" />
                  <span
                    className="absolute top-2.5 left-2.5 text-[10px] font-black px-2 py-0.5 rounded-full"
                    style={{ background: badge.bg, color: badge.color }}
                  >
                    {off}% OFF
                  </span>
                  <button className="wish-reveal absolute top-2.5 right-2.5 w-[30px] h-[30px] bg-white/85 backdrop-blur-md border border-[#ede0ea] rounded-full flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 stroke-[#ff2d78]" fill="none" viewBox="0 0 24 24" strokeWidth="2">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                    </svg>
                  </button>
                </div>
                {/* Body */}
                <div className="p-3 flex-1 flex flex-col gap-1.5">
                  <div className="text-[12.5px] font-semibold text-[#0f0f1a] leading-[1.45] line-clamp-2">{deal.name}</div>
                  <div className="flex items-baseline gap-1.5 flex-wrap mt-auto">
                    <span className="text-[15.5px] font-black text-[#0f0f1a]">{formatPrice(deal.price)}</span>
                    <span className="text-[11px] text-[#a0a0bc] line-through">{formatPrice(deal.comparePrice)}</span>
                    <span className="text-[11px] font-bold text-[#00b894]">{off}% off</span>
                  </div>
                </div>
                {/* Add to cart - reveals on hover */}
                <div className="p-cart-reveal mx-3 mb-3">
                  <button
                    className="w-full text-white border-none rounded-full py-2 text-[12px] font-bold flex items-center justify-center gap-1.5"
                    style={{ background: "linear-gradient(135deg,#ff2d78 0%,#e0005e 100%)" }}
                    onClick={(e) => e.preventDefault()}
                  >
                    <svg className="w-3.5 h-3.5 stroke-white" fill="none" viewBox="0 0 24 24" strokeWidth="2.5">
                      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                      <line x1="3" y1="6" x2="21" y2="6"/>
                    </svg>
                    Add to Cart
                  </button>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
