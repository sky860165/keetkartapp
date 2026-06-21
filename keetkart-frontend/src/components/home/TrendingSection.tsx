"use client";

import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";

const trendingProducts = [
  { id: "t1", name: "Nothing Phone (3) 5G", image: "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=300&h=300&fit=crop", price: 39999, comparePrice: 46999, badge: "new" },
  { id: "t2", name: "JBL Tune 760NC Wireless Headphones", image: "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=300&h=300&fit=crop", price: 6999, comparePrice: 12999, badge: "hot" },
  { id: "t3", name: "Fossil Gen 6 Smartwatch 44mm Stainless", image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&h=300&fit=crop", price: 17995, comparePrice: 24995, badge: "deal" },
  { id: "t4", name: "Nike Air Max 270 React Running Shoes", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&h=300&fit=crop", price: 8995, comparePrice: 15995, badge: "sale" },
];

const badgeStyles: Record<string, { bg: string; color: string }> = {
  deal: { bg: "#ff2d78", color: "#fff" },
  hot: { bg: "#ffb800", color: "#000" },
  sale: { bg: "#00b894", color: "#fff" },
  new: { bg: "#7c3aed", color: "#fff" },
};

export default function TrendingSection() {
  return (
    <div>
      {/* Section head */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-1 h-[22px] rounded-sm" style={{ background: "linear-gradient(180deg,#ff2d78 0%,#e0005e 100%)" }} />
          <h2 className="text-[18px] font-black text-[#0f0f1a]">Trending Now</h2>
        </div>
        <Link
          href="/trending"
          className="text-[12.5px] font-bold text-[#ff2d78] bg-[#fff0f5] border border-[#ffe0ec] px-4 py-1.5 rounded-full hover:bg-[#ffe0ec] transition-colors"
        >
          View All →
        </Link>
      </div>

      {/* Two promo banners + 4 grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <Link href="/category/fashion/women" className="rounded-[20px] overflow-hidden relative cursor-pointer shadow-[0_4px_20px_rgba(255,45,120,0.12)] transition-all duration-200 hover:-translate-y-[3px] hover:shadow-[0_12px_40px_rgba(255,45,120,0.18)] group" style={{ aspectRatio: "16/7" }}>
          <img src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&h=350&fit=crop" alt="Women fashion" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.05]" />
          <div className="absolute inset-0 flex flex-col justify-center px-7" style={{ background: "linear-gradient(to right,rgba(233,30,120,.82),rgba(124,58,237,.5),transparent)" }}>
            <div className="text-[11px] font-bold text-white/80 uppercase tracking-[0.5px] mb-1.5">Women's Fashion</div>
            <div className="text-[clamp(18px,2.2vw,32px)] font-black text-white leading-[1.1] mb-1.5">New Season<br/>Arrivals</div>
            <div className="text-[12.5px] text-white/80 mb-4">Trendy styles up to 60% off</div>
            <button className="inline-flex items-center gap-1.5 w-fit bg-white/95 text-[#ff2d78] text-[13px] font-bold px-5 py-2.5 rounded-full border-none hover:bg-white transition-colors">Shop Women →</button>
          </div>
        </Link>
        <Link href="/category/fashion/men" className="rounded-[20px] overflow-hidden relative cursor-pointer shadow-[0_4px_20px_rgba(255,45,120,0.12)] transition-all duration-200 hover:-translate-y-[3px] hover:shadow-[0_12px_40px_rgba(255,45,120,0.18)] group" style={{ aspectRatio: "16/7" }}>
          <img src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&h=350&fit=crop" alt="Men fashion" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.05]" />
          <div className="absolute inset-0 flex flex-col justify-center px-7" style={{ background: "linear-gradient(to right,rgba(15,15,26,.85),rgba(124,58,237,.4),transparent)" }}>
            <div className="text-[11px] font-bold text-white/80 uppercase tracking-[0.5px] mb-1.5">Men's Collection</div>
            <div className="text-[clamp(18px,2.2vw,32px)] font-black text-white leading-[1.1] mb-1.5">Street Style<br/>Essentials</div>
            <div className="text-[12.5px] text-white/80 mb-4">Shoes, tees & more — flat 40% off</div>
            <button className="inline-flex items-center gap-1.5 w-fit bg-white/95 text-[#ff2d78] text-[13px] font-bold px-5 py-2.5 rounded-full border-none hover:bg-white transition-colors">Shop Men →</button>
          </div>
        </Link>
      </div>

      {/* 4-col product grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {trendingProducts.map((p) => {
          const off = Math.round(((p.comparePrice - p.price) / p.comparePrice) * 100);
          const badge = badgeStyles[p.badge];
          return (
            <Link key={p.id} href={`/product/${p.id}`} className="group">
              <div className="bg-white rounded-[16px] border border-[#ede0ea] overflow-hidden transition-all duration-200 hover:shadow-[0_12px_40px_rgba(255,45,120,0.15)] hover:-translate-y-1 flex flex-col relative">
                <div className="aspect-square overflow-hidden bg-[#fff0f5] relative">
                  <Image src={p.image} alt={p.name} fill className="object-cover transition-transform duration-300 group-hover:scale-[1.08]" />
                  <span className="absolute top-2.5 left-2.5 text-[10px] font-black px-2 py-0.5 rounded-full" style={{ background: badge.bg, color: badge.color }}>{off}% OFF</span>
                  <button className="wish-reveal absolute top-2.5 right-2.5 w-[30px] h-[30px] bg-white/85 backdrop-blur-md border border-[#ede0ea] rounded-full flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 stroke-[#ff2d78]" fill="none" viewBox="0 0 24 24" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                  </button>
                </div>
                <div className="p-3 flex-1 flex flex-col gap-1.5">
                  <div className="text-[12.5px] font-semibold text-[#0f0f1a] leading-[1.45] line-clamp-2">{p.name}</div>
                  <div className="flex items-baseline gap-1.5 flex-wrap mt-auto">
                    <span className="text-[15.5px] font-black text-[#0f0f1a]">{formatPrice(p.price)}</span>
                    <span className="text-[11px] text-[#a0a0bc] line-through">{formatPrice(p.comparePrice)}</span>
                    <span className="text-[11px] font-bold text-[#00b894]">{off}% off</span>
                  </div>
                </div>
                <div className="p-cart-reveal mx-3 mb-3">
                  <button className="w-full text-white border-none rounded-full py-2 text-[12px] font-bold flex items-center justify-center gap-1.5" style={{ background: "linear-gradient(135deg,#ff2d78 0%,#e0005e 100%)" }} onClick={(e) => e.preventDefault()}>
                    <svg className="w-3.5 h-3.5 stroke-white" fill="none" viewBox="0 0 24 24" strokeWidth="2.5"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>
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
