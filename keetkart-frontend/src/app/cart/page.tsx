"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, Package, MapPin, Tag, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { formatPrice, getImageUrl } from "@/lib/utils";
import { useCartStore } from "@/store/cart";
import { useAuthStore } from "@/store/auth";
import { toast } from "sonner";

export default function CartPage() {
  const { isAuthenticated } = useAuthStore();
  const { cart, isLoading, itemCount, fetchCart, updateQuantity, removeItem, applyCoupon, error } =
    useCartStore();
  const [couponCode, setCouponCode] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  useEffect(() => {
    if (isAuthenticated) fetchCart();
  }, [isAuthenticated, fetchCart]);

  const handleUpdateQty = async (itemId: string, newQty: number) => {
    try {
      await updateQuantity(itemId, newQty);
    } catch {
      toast.error("Failed to update quantity");
    }
  };

  const handleRemove = async (itemId: string) => {
    try {
      await removeItem(itemId);
      toast.success("Item removed from cart");
    } catch {
      toast.error("Failed to remove item");
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    try {
      await applyCoupon(couponCode.trim());
      toast.success("Coupon applied!");
      setCouponCode("");
    } catch {
      toast.error(error || "Invalid coupon code");
    } finally {
      setApplyingCoupon(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-fleet-gray flex items-center justify-center">
        <div className="text-center">
          <ShoppingCart className="w-20 h-20 text-gray-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Please log in</h2>
          <p className="text-gray-500 mb-6">Log in to view your cart</p>
          <Link href="/login">
            <Button size="lg" className="bg-fleet-blue hover:bg-fleet-blue-dark text-white">Login</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading && !cart) {
    return (
      <div className="min-h-screen bg-fleet-gray flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-fleet-blue animate-spin" />
      </div>
    );
  }

  const items = cart?.items ?? [];
  const subtotal = items.reduce((sum, item) => sum + (item.product?.price ?? 0) * item.quantity, 0);
  const savings = items.reduce(
    (sum, item) =>
      sum + ((item.product?.comparePrice ?? item.product?.price ?? 0) - (item.product?.price ?? 0)) * item.quantity,
    0
  );
  const discount = cart?.coupon?.discount ?? 0;
  const shipping = subtotal > 499 ? 0 : 40;
  const total = subtotal - discount + shipping;

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-fleet-gray flex items-center justify-center">
        <div className="text-center">
          <ShoppingCart className="w-20 h-20 text-gray-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
          <p className="text-gray-500 mb-6">Looks like you haven&apos;t added anything yet</p>
          <Link href="/">
            <Button size="lg" className="bg-fleet-blue hover:bg-fleet-blue-dark text-white">
              Start Shopping
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-fleet-gray">
      <div className="container mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Shopping Cart ({itemCount} item{itemCount !== 1 ? "s" : ""})
        </h1>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Cart Items */}
          <div className="flex-1 space-y-4">
            {items.map((item) => (
              <div
                key={item._id}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex gap-4 transition-opacity duration-200"
              >
                <div className="relative w-24 h-24 shrink-0 bg-gray-50 rounded-lg overflow-hidden">
                  <Image
                    src={getImageUrl(item.product?.images?.[0])}
                    alt={item.product?.name ?? "Product"}
                    fill
                    className="object-contain p-2"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/product/${item.product?.slug ?? item.product?._id}`}
                    className="text-sm font-medium text-gray-900 hover:text-fleet-blue line-clamp-2 transition-colors"
                  >
                    {item.product?.name}
                  </Link>
                  <p className="text-xs text-gray-500 mt-1">
                    Sold by {item.seller?.businessName ?? "Keetkart"}
                  </p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-lg font-bold text-gray-900">
                      {formatPrice(item.product?.price ?? 0)}
                    </span>
                    {item.product?.comparePrice && (
                      <span className="text-sm text-gray-400 line-through">
                        {formatPrice(item.product.comparePrice)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-3 flex-wrap gap-2">
                    <div className="flex items-center border border-gray-200 rounded-lg">
                      <button
                        onClick={() => handleUpdateQty(item._id, item.quantity - 1)}
                        disabled={item.quantity <= 1 || isLoading}
                        className="px-3 py-1.5 hover:bg-gray-50 disabled:opacity-40 transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-4 py-1.5 font-medium min-w-[3rem] text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => handleUpdateQty(item._id, item.quantity + 1)}
                        disabled={isLoading}
                        className="px-3 py-1.5 hover:bg-gray-50 disabled:opacity-40 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      onClick={() => handleRemove(item._id)}
                      disabled={isLoading}
                      className="text-red-500 hover:text-red-700 flex items-center gap-1 text-sm transition-colors disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:w-96 shrink-0">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-20">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Order Summary</h2>

              {/* Coupon */}
              <div className="flex gap-2 mb-4">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Enter coupon code"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
                    className="pl-9"
                  />
                </div>
                <Button
                  variant="outline"
                  onClick={handleApplyCoupon}
                  disabled={applyingCoupon || !couponCode.trim()}
                >
                  {applyingCoupon ? <Loader2 className="w-4 h-4 animate-spin" /> : "Apply"}
                </Button>
              </div>

              <Separator className="my-4" />

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal ({itemCount} items)</span>
                  <span className="font-medium">{formatPrice(subtotal)}</span>
                </div>
                {savings > 0 && (
                  <div className="flex justify-between text-fleet-green">
                    <span>Product Savings</span>
                    <span>-{formatPrice(savings)}</span>
                  </div>
                )}
                {discount > 0 && (
                  <div className="flex justify-between text-fleet-green">
                    <span>Coupon Discount</span>
                    <span>-{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Shipping</span>
                  <span className={shipping === 0 ? "text-fleet-green font-medium" : ""}>
                    {shipping === 0 ? "FREE" : formatPrice(shipping)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
                {savings + discount > 0 && (
                  <p className="text-xs text-fleet-green font-medium">
                    You will save {formatPrice(savings + discount)} on this order
                  </p>
                )}
              </div>

              <Link href="/checkout">
                <Button className="w-full mt-6 h-12 text-base font-semibold bg-fleet-orange hover:bg-orange-600 text-white transition-all hover:scale-[1.01]">
                  Proceed to Checkout <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>

              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Package className="w-4 h-4 shrink-0" /> Free delivery on orders above ₹499
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <MapPin className="w-4 h-4 shrink-0" /> Delivery to your saved address
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
