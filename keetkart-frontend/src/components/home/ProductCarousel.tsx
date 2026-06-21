"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice, calculateDiscount, getStarRating } from "@/lib/utils";

interface ProductCarouselProps {
  title: string;
  subtitle?: string;
  category: string;
}

const demoProducts = [
  {
    id: "1",
    name: "Samsung Galaxy S25 Ultra 5G (256GB)",
    image: "https://images.unsplash.com/photo-1610945265078-3858a0b5d8f4?w=300&h=300&fit=crop",
    price: 124999,
    comparePrice: 134999,
    rating: 4.5,
    reviewCount: 2847,
    discount: 7,
  },
  {
    id: "2",
    name: "Apple MacBook Pro 14-inch M3 Pro",
    image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=300&h=300&fit=crop",
    price: 189900,
    comparePrice: 199900,
    rating: 4.8,
    reviewCount: 1523,
    discount: 5,
  },
  {
    id: "3",
    name: "Sony PlayStation 5 Console",
    image: "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=300&h=300&fit=crop",
    price: 49990,
    comparePrice: 54990,
    rating: 4.7,
    reviewCount: 8934,
    discount: 9,
  },
  {
    id: "4",
    name: "Canon EOS R6 Mark II Camera",
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=300&h=300&fit=crop",
    price: 215990,
    comparePrice: 249990,
    rating: 4.6,
    reviewCount: 567,
    discount: 14,
  },
  {
    id: "5",
    name: "Bose QuietComfort Ultra Headphones",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&h=300&fit=crop",
    price: 29900,
    comparePrice: 34900,
    rating: 4.4,
    reviewCount: 2134,
    discount: 14,
  },
  {
    id: "6",
    name: "iPad Air M2 11-inch WiFi 128GB",
    image: "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=300&h=300&fit=crop",
    price: 59900,
    comparePrice: 64900,
    rating: 4.7,
    reviewCount: 3456,
    discount: 8,
  },
];

function StarRating({ rating }: { rating: number }) {
  const { full, half, empty } = getStarRating(rating);
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: full }).map((_, i) => (
        <Star key={`f${i}`} className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
      ))}
      {half && <Star className="w-3.5 h-3.5 fill-yellow-400/50 text-yellow-400" />}
      {Array.from({ length: empty }).map((_, i) => (
        <Star key={`e${i}`} className="w-3.5 h-3.5 text-gray-300" />
      ))}
      <span className="text-xs text-gray-500 ml-1">({rating})</span>
    </div>
  );
}

export default function ProductCarousel({ title, subtitle, category }: ProductCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 280;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <div>
      {/* V3 Section Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-1 h-[22px] rounded-sm" style={{ background: "linear-gradient(180deg,#ff2d78 0%,#e0005e 100%)" }} />
          <h2 className="text-[18px] font-black text-[#0f0f1a]">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="w-8 h-8 rounded-full border border-[#ede0ea] bg-white flex items-center justify-center hover:border-[#ff2d78] hover:text-[#ff2d78] transition-colors"
            onClick={() => scroll("left")}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            className="w-8 h-8 rounded-full border border-[#ede0ea] bg-white flex items-center justify-center hover:border-[#ff2d78] hover:text-[#ff2d78] transition-colors"
            onClick={() => scroll("right")}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Products */}
      <div
        ref={scrollRef}
        className="flex gap-3.5 overflow-x-auto hide-scrollbar scroll-smooth"
      >
        {demoProducts.map((product) => (
          <Link
            key={product.id}
            href={`/product/${product.id}`}
            className="flex-shrink-0 w-52 group"
          >
            <div className="bg-white rounded-[16px] border border-[#ede0ea] overflow-hidden transition-all duration-200 hover:shadow-[0_12px_40px_rgba(255,45,120,0.15)] hover:-translate-y-1 flex flex-col relative">
              <div className="aspect-square overflow-hidden bg-[#fff0f5] relative">
                <Image src={product.image} alt={product.name} fill className="object-cover transition-transform duration-300 group-hover:scale-[1.08]" />
                <span className="absolute top-2.5 left-2.5 text-[10px] font-black px-2 py-0.5 rounded-full bg-[#ff2d78] text-white">
                  {product.discount}% OFF
                </span>
                <button className="wish-reveal absolute top-2.5 right-2.5 w-[30px] h-[30px] bg-white/85 backdrop-blur-md border border-[#ede0ea] rounded-full flex items-center justify-center">
                  <svg className="w-3.5 h-3.5 stroke-[#ff2d78]" fill="none" viewBox="0 0 24 24" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                </button>
              </div>
              <div className="p-3 flex-1 flex flex-col gap-1.5">
                <div className="text-[12.5px] font-semibold text-[#0f0f1a] leading-[1.45] line-clamp-2">{product.name}</div>
                <StarRating rating={product.rating} />
                <div className="flex items-baseline gap-1.5 flex-wrap mt-auto">
                  <span className="text-[15px] font-black text-[#0f0f1a]">{formatPrice(product.price)}</span>
                  <span className="text-[11px] text-[#a0a0bc] line-through">{formatPrice(product.comparePrice)}</span>
                  <span className="text-[11px] font-bold text-[#00b894]">{product.discount}% off</span>
                </div>
              </div>
              <div className="p-cart-reveal mx-3 mb-3">
                <button className="w-full text-white border-none rounded-full py-2 text-[12px] font-bold flex items-center justify-center gap-1.5" style={{ background: "linear-gradient(135deg,#ff2d78 0%,#e0005e 100%)" }} onClick={(e) => e.preventDefault()}>
                  Add to Cart
                </button>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
