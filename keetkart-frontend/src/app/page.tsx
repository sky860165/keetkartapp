"use client";

import HeroBanner from "@/components/home/HeroBanner";
import DealOfDay from "@/components/home/DealOfDay";
import ProductCarousel from "@/components/home/ProductCarousel";
import TrendingSection from "@/components/home/TrendingSection";
import BannerStrip from "@/components/home/BannerStrip";

export default function HomePage() {
  return (
    <div style={{ background: "#f8f4f8" }}>
      {/* V3 layout: max-width container, flex column, 24px gap */}
      <div className="max-w-[1380px] mx-auto px-6 py-5 flex flex-col gap-6">

        {/* Hero grid (asymmetric 2fr 1fr) */}
        <HeroBanner />

        {/* Quick links row */}
        <BannerStrip />

        {/* Deal of the Day */}
        <DealOfDay />

        {/* Best of Electronics */}
        <ProductCarousel
          title="Best of Electronics"
          subtitle="Top rated gadgets"
          category="electronics"
        />

        {/* Trending Now (includes promo duo + 4-col grid) */}
        <TrendingSection />

        {/* Fashion Deals */}
        <ProductCarousel
          title="Fashion Top Deals"
          subtitle="Trending styles"
          category="fashion"
        />

        {/* Home & Kitchen */}
        <ProductCarousel
          title="Home & Kitchen Essentials"
          subtitle="Upgrade your space"
          category="home-kitchen"
        />

        {/* Beauty */}
        <ProductCarousel
          title="Beauty & Personal Care"
          subtitle="Look your best"
          category="beauty"
        />

      </div>
    </div>
  );
}
