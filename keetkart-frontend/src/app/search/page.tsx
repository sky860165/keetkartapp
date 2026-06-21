"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SlidersHorizontal, Grid3X3, LayoutList, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/product/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";

const demoProducts = [
  { _id: "s1", name: "Samsung Galaxy S25 Ultra 5G (256GB)", slug: "samsung-galaxy-s25-ultra", images: ["https://images.unsplash.com/photo-1610945265078-3858a0b5d8f4?w=300&h=300&fit=crop"], price: 124999, comparePrice: 134999, rating: 4.5, reviewCount: 2847, stock: 50, seller: { businessName: "Samsung Store" } },
  { _id: "s2", name: "iPhone 16 Pro Max 256GB", slug: "iphone-16-pro-max", images: ["https://images.unsplash.com/photo-1696446701796-da61225697cc?w=300&h=300&fit=crop"], price: 149900, comparePrice: 169900, rating: 4.8, reviewCount: 5234, stock: 30, seller: { businessName: "Apple Authorized" } },
  { _id: "s3", name: "OnePlus 13 5G (256GB)", slug: "oneplus-13", images: ["https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=300&h=300&fit=crop"], price: 69999, comparePrice: 79999, rating: 4.3, reviewCount: 1234, stock: 100, seller: { businessName: "OnePlus Store" } },
  { _id: "s4", name: "Google Pixel 9 Pro", slug: "google-pixel-9-pro", images: ["https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=300&h=300&fit=crop"], price: 99999, comparePrice: 109999, rating: 4.6, reviewCount: 876, stock: 25, seller: { businessName: "Google Store" } },
  { _id: "s5", name: "Xiaomi 15 Ultra", slug: "xiaomi-15-ultra", images: ["https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=300&h=300&fit=crop"], price: 79999, comparePrice: 89999, rating: 4.2, reviewCount: 2341, stock: 75, seller: { businessName: "Mi Store" } },
  { _id: "s6", name: "Realme GT 6 Pro", slug: "realme-gt-6-pro", images: ["https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=300&h=300&fit=crop"], price: 44999, comparePrice: 49999, rating: 4.1, reviewCount: 1567, stock: 60, seller: { businessName: "Realme Store" } },
];

const sortOptions = ["Relevance", "Price: Low to High", "Price: High to Low", "Newest First", "Top Rated", "Best Selling"];
const filters = {
  priceRanges: ["Under ₹10,000", "₹10,000 - ₹25,000", "₹25,000 - ₹50,000", "₹50,000 - ₹1,00,000", "Above ₹1,00,000"],
  brands: ["Samsung", "Apple", "OnePlus", "Google", "Xiaomi", "Realme", "Vivo", "OPPO"],
  ratings: ["4★ & above", "3★ & above", "2★ & above"],
  discounts: ["50% or more", "40% or more", "30% or more", "20% or more", "10% or more"],
};

function SearchContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState("Relevance");
  const [showFilters, setShowFilters] = useState(false);
  const [products, setProducts] = useState(demoProducts);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
    }, 500);
  }, [query, sortBy]);

  return (
    <div className="min-h-screen bg-fleet-gray">
      <div className="container mx-auto px-4 py-6">
        {/* Breadcrumb & Title */}
        <div className="mb-4">
          <p className="text-sm text-gray-500">Home {query && `> Search results for "${query}"`}</p>
          <h1 className="text-xl font-bold text-gray-900 mt-1">
            {query ? `Search results for "${query}"` : "All Products"}
          </h1>
          <p className="text-sm text-gray-500">{products.length} products found</p>
        </div>

        <div className="flex gap-6">
          {/* Filters Sidebar */}
          <aside className={`${showFilters ? "block" : "hidden"} md:block w-64 shrink-0 bg-white rounded-xl shadow-sm border border-gray-100 p-4 h-fit sticky top-20`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Filters</h3>
              <button className="text-sm text-fleet-blue hover:underline">Clear All</button>
            </div>

            {/* Price Range */}
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-900 mb-2">Price Range</h4>
              {filters.priceRanges.map((range) => (
                <label key={range} className="flex items-center gap-2 py-1.5 text-sm text-gray-600 cursor-pointer hover:text-fleet-blue">
                  <input type="checkbox" className="rounded border-gray-300" />
                  {range}
                </label>
              ))}
            </div>

            {/* Brands */}
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-900 mb-2">Brand</h4>
              {filters.brands.map((brand) => (
                <label key={brand} className="flex items-center gap-2 py-1.5 text-sm text-gray-600 cursor-pointer hover:text-fleet-blue">
                  <input type="checkbox" className="rounded border-gray-300" />
                  {brand}
                </label>
              ))}
            </div>

            {/* Rating */}
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-900 mb-2">Customer Rating</h4>
              {filters.ratings.map((rating) => (
                <label key={rating} className="flex items-center gap-2 py-1.5 text-sm text-gray-600 cursor-pointer hover:text-fleet-blue">
                  <input type="checkbox" className="rounded border-gray-300" />
                  {rating}
                </label>
              ))}
            </div>

            {/* Discount */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-2">Discount</h4>
              {filters.discounts.map((discount) => (
                <label key={discount} className="flex items-center gap-2 py-1.5 text-sm text-gray-600 cursor-pointer hover:text-fleet-blue">
                  <input type="checkbox" className="rounded border-gray-300" />
                  {discount}
                </label>
              ))}
            </div>
          </aside>

          {/* Products */}
          <div className="flex-1">
            {/* Toolbar */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 mb-4 flex items-center justify-between">
              <Button variant="outline" size="sm" className="md:hidden gap-2" onClick={() => setShowFilters(!showFilters)}>
                <SlidersHorizontal className="w-4 h-4" /> Filters
              </Button>

              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-500 hidden sm:block">Sort by:</span>
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="appearance-none bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 pr-8 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-fleet-blue"
                  >
                    {sortOptions.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div className="flex items-center gap-1 border border-gray-200 rounded-lg p-0.5">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-1.5 rounded ${viewMode === "grid" ? "bg-fleet-blue text-white" : "text-gray-400 hover:text-gray-600"}`}
                >
                  <Grid3X3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-1.5 rounded ${viewMode === "list" ? "bg-fleet-blue text-white" : "text-gray-400 hover:text-gray-600"}`}
                >
                  <LayoutList className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Products Grid */}
            {isLoading ? (
              <div className={`grid gap-4 ${viewMode === "grid" ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4" : "grid-cols-1"}`}>
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-xl p-4">
                    <Skeleton className="aspect-square rounded-lg mb-3" />
                    <Skeleton className="h-4 w-3/4 mb-2" />
                    <Skeleton className="h-3 w-1/2 mb-2" />
                    <Skeleton className="h-5 w-1/3" />
                  </div>
                ))}
              </div>
            ) : (
              <div className={`grid gap-4 ${viewMode === "grid" ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4" : "grid-cols-1"}`}>
                {products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    variant={viewMode === "list" ? "horizontal" : "compact"}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-fleet-blue border-t-transparent rounded-full" /></div>}>
      <SearchContent />
    </Suspense>
  );
}
