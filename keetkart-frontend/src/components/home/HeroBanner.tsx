"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

const banners = [
  {
    id: 1,
    eyebrow: "⚡ Limited Time Deal",
    title: "Summer Sale\nUp to 80% Off",
    subtitle: "Biggest deals on phones, laptops & gadgets",
    image: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1200&h=600&fit=crop",
    link: "/search?q=electronics",
    ctaLabel: "Shop Now →",
    ctaStyle: { background: "#ffb800", color: "#000" },
  },
  {
    id: 2,
    eyebrow: "👗 Fashion Week",
    title: "Style Your\nWorld",
    subtitle: "Trending looks — upto 70% off",
    image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&h=600&fit=crop",
    link: "/category/fashion",
    ctaLabel: "Explore →",
    ctaStyle: { background: "#fff", color: "#ff2d78" },
    scrim: "linear-gradient(to top,rgba(124,58,237,.75) 0%,rgba(0,0,0,.15) 60%,transparent 100%)",
  },
  {
    id: 3,
    eyebrow: "🏠 Home Makeover",
    title: "Dream Home\nDeals",
    subtitle: "Furniture, decor & essentials — min 40% off",
    image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=1200&h=600&fit=crop",
    link: "/category/home-kitchen",
    ctaLabel: "Shop Now →",
    ctaStyle: { background: "#ff2d78", color: "#fff" },
  },
];

export default function HeroBanner() {
  const [current, setCurrent] = useState(0);
  const [auto, setAuto] = useState(true);

  const goTo = useCallback((n: number) => {
    setCurrent((n + banners.length) % banners.length);
  }, []);

  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => goTo(current + 1), 4800);
    return () => clearInterval(t);
  }, [auto, current, goTo]);

  return (
    <div
      className="grid gap-4"
      style={{ gridTemplateColumns: "2fr 1fr", gridTemplateRows: "auto auto" }}
      onMouseEnter={() => setAuto(false)}
      onMouseLeave={() => setAuto(true)}
    >
      {/* ── Main carousel ── */}
      <div
        className="row-span-2 rounded-[20px] overflow-hidden relative shadow-[0_12px_40px_rgba(255,45,120,0.18)]"
        style={{ aspectRatio: "16/7" }}
      >
        {banners.map((b, i) => (
          <div
            key={b.id}
            className={cn(
              "absolute inset-0 transition-opacity duration-[600ms] ease-in-out z-[1]",
              i === current ? "opacity-100 z-[2]" : "opacity-0"
            )}
          >
            <Image src={b.image} alt={b.title} fill className="object-cover" priority={i === 0} />
            <div
              className="absolute inset-0"
              style={{ background: b.scrim || "linear-gradient(to top,rgba(0,0,0,.72) 0%,rgba(0,0,0,.2) 55%,transparent 100%)" }}
            />
            <div className="absolute inset-0 z-[5] flex flex-col justify-end p-7 md:p-8">
              <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-md border border-white/25 text-white text-[11px] font-bold uppercase tracking-[0.6px] px-3 py-1 rounded-full mb-2.5 w-fit">
                {b.eyebrow}
              </div>
              <h1 className="text-[clamp(22px,3vw,44px)] font-black text-white leading-[1.08] mb-2 whitespace-pre-line">
                {b.title}
              </h1>
              <p className="text-[13.5px] text-white/80 font-medium mb-4">{b.subtitle}</p>
              <Link
                href={b.link}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,0,0,0.3)] w-fit"
                style={b.ctaStyle}
              >
                {b.ctaLabel}
              </Link>
            </div>
          </div>
        ))}

        {/* Arrows */}
        <button
          onClick={() => goTo(current - 1)}
          className="absolute bottom-7 right-16 z-10 w-[34px] h-[34px] bg-white/20 backdrop-blur-md border border-white/30 rounded-full flex items-center justify-center hover:bg-white/35 transition-colors"
        >
          <svg className="w-3.5 h-3.5 stroke-white" fill="none" viewBox="0 0 24 24" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <button
          onClick={() => goTo(current + 1)}
          className="absolute bottom-7 right-6 z-10 w-[34px] h-[34px] bg-white/20 backdrop-blur-md border border-white/30 rounded-full flex items-center justify-center hover:bg-white/35 transition-colors"
        >
          <svg className="w-3.5 h-3.5 stroke-white" fill="none" viewBox="0 0 24 24" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>
        </button>

        {/* Dots */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 flex gap-[5px]">
          {banners.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={cn(
                "h-[6px] rounded-full border-none cursor-pointer transition-all duration-300",
                i === current ? "w-[22px] bg-white" : "w-[6px] bg-white/40"
              )}
            />
          ))}
        </div>
      </div>

      {/* ── Right promo card 1 ── */}
      <div className="rounded-[16px] overflow-hidden relative cursor-pointer shadow-[0_4px_20px_rgba(255,45,120,0.12)] transition-all duration-200 hover:-translate-y-[3px] hover:shadow-[0_12px_40px_rgba(255,45,120,0.18)] group" style={{ aspectRatio: "16/9" }}>
        <img src="https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&h=360&fit=crop" alt="Latest Phones" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.06]" />
        <div className="absolute inset-0 flex flex-col justify-end p-3.5" style={{ background: "linear-gradient(to top,rgba(255,45,120,.75),transparent)" }}>
          <span className="inline-block bg-white/18 backdrop-blur-md border border-white/30 text-white text-[9.5px] font-bold uppercase tracking-[0.5px] px-2 py-0.5 rounded-full mb-1.5 w-fit">Hot Picks</span>
          <div className="text-base font-black text-white leading-[1.2]">Latest Phones</div>
          <div className="text-[11px] text-white/82 mt-0.5">From ₹9,999 onwards</div>
        </div>
      </div>

      {/* ── Right promo card 2 ── */}
      <div className="rounded-[16px] overflow-hidden relative cursor-pointer shadow-[0_4px_20px_rgba(255,45,120,0.12)] transition-all duration-200 hover:-translate-y-[3px] hover:shadow-[0_12px_40px_rgba(255,45,120,0.18)] group" style={{ aspectRatio: "16/9" }}>
        <img src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&h=360&fit=crop" alt="Fitness Gear" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.06]" />
        <div className="absolute inset-0 flex flex-col justify-end p-3.5" style={{ background: "linear-gradient(to top,rgba(124,58,237,.75),transparent)" }}>
          <span className="inline-block bg-white/18 backdrop-blur-md border border-white/30 text-white text-[9.5px] font-bold uppercase tracking-[0.5px] px-2 py-0.5 rounded-full mb-1.5 w-fit">Fitness</span>
          <div className="text-base font-black text-white leading-[1.2]">Fitness Gear</div>
          <div className="text-[11px] text-white/82 mt-0.5">Up to 55% off on equipment</div>
        </div>
      </div>
    </div>
  );
}
