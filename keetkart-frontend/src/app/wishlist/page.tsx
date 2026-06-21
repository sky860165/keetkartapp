"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingCart, Trash2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";

const demoWishlist = [
  { _id: "w1", name: "Samsung Galaxy S25 Ultra 5G", slug: "samsung-galaxy-s25-ultra", images: ["https://images.unsplash.com/photo-1610945265078-3858a0b5d8f4?w=300&h=300&fit=crop"], price: 124999, comparePrice: 134999, rating: 4.5, reviewCount: 2847, stock: 50 },
  { _id: "w2", name: "MacBook Air M3 13-inch", slug: "macbook-air-m3", images: ["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=300&h=300&fit=crop"], price: 104900, comparePrice: 119900, rating: 4.8, reviewCount: 3456, stock: 20 },
  { _id: "w3", name: "Sony WH-1000XM5", slug: "sony-wh-1000xm5", images: ["https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=300&h=300&fit=crop"], price: 24990, comparePrice: 34990, rating: 4.7, reviewCount: 8934, stock: 100 },
];

export default function WishlistPage() {
  const [wishlist, setWishlist] = useState(demoWishlist);

  const removeItem = (id: string) => {
    setWishlist((prev) => prev.filter((item) => item._id !== id));
  };

  if (wishlist.length === 0) {
    return (
      <div className="min-h-screen bg-fleet-gray flex items-center justify-center">
        <div className="text-center">
          <Heart className="w-20 h-20 text-gray-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Your wishlist is empty</h2>
          <p className="text-gray-500 mb-6">Save items you love to your wishlist</p>
          <Link href="/">
            <Button variant="fleet" size="lg">Start Shopping</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-fleet-gray">
      <div className="container mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">My Wishlist ({wishlist.length} items)</h1>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {wishlist.map((item) => (
            <div key={item._id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden group">
              <div className="relative aspect-square bg-gray-50 p-4">
                <Image src={item.images[0]} alt={item.name} fill className="object-contain p-4 group-hover:scale-105 transition-transform" />
                <button
                  onClick={() => removeItem(item._id)}
                  className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full shadow-sm flex items-center justify-center text-red-500 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4">
                <Link href={`/product/${item.slug}`}>
                  <h3 className="text-sm font-medium text-gray-900 line-clamp-2 mb-2 group-hover:text-fleet-blue">{item.name}</h3>
                </Link>
                <div className="flex items-baseline gap-2 mb-3">
                  <span className="text-lg font-bold text-gray-900">{formatPrice(item.price)}</span>
                  <span className="text-sm text-gray-400 line-through">{formatPrice(item.comparePrice)}</span>
                </div>
                <Button variant="fleet" size="sm" className="w-full gap-1">
                  <ShoppingCart className="w-4 h-4" /> Add to Cart
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
