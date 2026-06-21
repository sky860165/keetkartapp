"use client";

import Image from "next/image";
import Link from "next/link";
import { Star, Heart, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice, calculateDiscount, getStarRating, truncateText } from "@/lib/utils";
import { useCartStore } from "@/store/cart";
import { toast } from "sonner";

interface ProductCardProps {
  product: {
    _id: string;
    name: string;
    slug: string;
    images: string[];
    price: number;
    comparePrice?: number;
    rating: number;
    reviewCount: number;
    discount?: number;
    seller?: { businessName: string };
    stock: number;
  };
  variant?: "default" | "compact" | "horizontal";
  showWishlist?: boolean;
}

function StarRating({ rating }: { rating: number }) {
  const { full, half, empty } = getStarRating(rating);
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: full }).map((_, i) => (
        <Star key={`f${i}`} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
      ))}
      {half && <Star className="w-3 h-3 fill-yellow-400/50 text-yellow-400" />}
      {Array.from({ length: empty }).map((_, i) => (
        <Star key={`e${i}`} className="w-3 h-3 text-gray-300" />
      ))}
      <span className="text-xs text-gray-500 ml-1">({rating})</span>
    </div>
  );
}

export default function ProductCard({
  product,
  variant = "default",
  showWishlist = true,
}: ProductCardProps) {
  const { addToCart } = useCartStore();
  const discount = product.discount || calculateDiscount(product.price, product.comparePrice || 0);
  const imageUrl = product.images?.[0] || "https://via.placeholder.com/300";

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await addToCart(product._id, 1);
      toast.success("Added to cart!");
    } catch {
      toast.error("Failed to add to cart");
    }
  };

  if (variant === "compact") {
    return (
      <Link href={`/product/${product.slug}`} className="group block">
        <div className="bg-white rounded-lg border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
          <div className="relative aspect-square bg-gray-50 p-3">
            {discount > 0 && (
              <Badge className="absolute top-2 left-2 z-10 bg-fleet-green text-white text-xs">
                {discount}% OFF
              </Badge>
            )}
            <Image
              src={imageUrl}
              alt={product.name}
              fill
              className="object-contain p-2 group-hover:scale-105 transition-transform"
            />
          </div>
          <div className="p-3">
            <h3 className="text-sm font-medium text-gray-900 line-clamp-2 mb-1 group-hover:text-fleet-blue">
              {product.name}
            </h3>
            <StarRating rating={product.rating} />
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-base font-bold text-gray-900">{formatPrice(product.price)}</span>
              {product.comparePrice && product.comparePrice > product.price && (
                <span className="text-xs text-gray-400 line-through">{formatPrice(product.comparePrice)}</span>
              )}
            </div>
          </div>
        </div>
      </Link>
    );
  }

  if (variant === "horizontal") {
    return (
      <Link href={`/product/${product.slug}`} className="group block">
        <div className="flex gap-4 bg-white rounded-lg border border-gray-100 p-4 hover:shadow-md transition-shadow">
          <div className="relative w-32 h-32 shrink-0 bg-gray-50 rounded-lg overflow-hidden">
            {discount > 0 && (
              <Badge className="absolute top-2 left-2 z-10 bg-fleet-green text-white text-xs">
                {discount}% OFF
              </Badge>
            )}
            <Image
              src={imageUrl}
              alt={product.name}
              fill
              className="object-contain p-2 group-hover:scale-105 transition-transform"
            />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-medium text-gray-900 line-clamp-2 mb-1 group-hover:text-fleet-blue">
              {product.name}
            </h3>
            {product.seller && (
              <p className="text-xs text-gray-500 mb-2">Sold by {product.seller.businessName}</p>
            )}
            <StarRating rating={product.rating} />
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-xl font-bold text-gray-900">{formatPrice(product.price)}</span>
              {product.comparePrice && product.comparePrice > product.price && (
                <span className="text-sm text-gray-400 line-through">{formatPrice(product.comparePrice)}</span>
              )}
              {discount > 0 && (
                <span className="text-sm text-fleet-green font-medium">{discount}% off</span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-3">
              <Button
                size="sm"
                variant="fleet"
                className="gap-1"
                onClick={handleAddToCart}
              >
                <ShoppingCart className="w-4 h-4" /> Add to Cart
              </Button>
              {showWishlist && (
                <Button size="sm" variant="outline" className="px-2">
                  <Heart className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </Link>
    );
  }

  // Default variant
  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg transition-all hover:-translate-y-1">
        <div className="relative aspect-square bg-gray-50 p-4">
          {discount > 0 && (
            <Badge className="absolute top-3 left-3 z-10 bg-fleet-green text-white text-xs font-bold">
              {discount}% OFF
            </Badge>
          )}
          {showWishlist && (
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-3 right-3 z-10 w-8 h-8 bg-white/80 hover:bg-white rounded-full shadow-sm"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
            >
              <Heart className="w-4 h-4 text-gray-600" />
            </Button>
          )}
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            className="object-contain p-4 group-hover:scale-110 transition-transform duration-300"
          />
        </div>
        <div className="p-4">
          <h3 className="text-sm font-medium text-gray-900 line-clamp-2 mb-2 group-hover:text-fleet-blue transition-colors">
            {truncateText(product.name, 60)}
          </h3>
          <StarRating rating={product.rating} />
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-lg font-bold text-gray-900">{formatPrice(product.price)}</span>
            {product.comparePrice && product.comparePrice > product.price && (
              <span className="text-sm text-gray-400 line-through">{formatPrice(product.comparePrice)}</span>
            )}
          </div>
          {discount > 0 && (
            <p className="text-xs text-fleet-green font-medium mt-1">{discount}% off</p>
          )}
          <Button
            className="w-full mt-3 gap-1"
            variant="fleet"
            size="sm"
            onClick={handleAddToCart}
          >
            <ShoppingCart className="w-4 h-4" /> Add to Cart
          </Button>
        </div>
      </div>
    </Link>
  );
}
