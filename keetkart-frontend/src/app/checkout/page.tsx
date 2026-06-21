"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  CreditCard, Truck, MapPin, ShieldCheck, ChevronRight,
  Check, Loader2, Plus, KeyRound, RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { formatPrice, getImageUrl } from "@/lib/utils";
import { toast } from "sonner";
import { useCartStore } from "@/store/cart";
import { useAuthStore } from "@/store/auth";
import { orderAPI, userAPI, paymentAPI } from "@/services/api";
import { cn } from "@/lib/utils";

const paymentMethods = [
  { id: "cod",        name: "Cash on Delivery",     icon: "💵", description: "Pay when your order arrives" },
  { id: "upi",        name: "UPI",                   icon: "📱", description: "Google Pay, PhonePe, Paytm" },
  { id: "card",       name: "Credit / Debit Card",   icon: "💳", description: "Visa, Mastercard, RuPay" },
  { id: "netbanking", name: "Net Banking",            icon: "🏦", description: "All major banks" },
];

const steps = [
  { id: 1, label: "Address" },
  { id: 2, label: "Payment" },
  { id: 3, label: "Review" },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const { cart, fetchCart, clearCart } = useCartStore();

  const [step, setStep] = useState(1);
  const [addresses, setAddresses] = useState<unknown[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showAddressForm, setShowAddressForm] = useState(false);

  // BUG FIX: state keys were 'street', 'zipCode', 'label' but handleSaveAddress
  // reads 'addressLine1', 'pincode', 'type' from this object — so every
  // API call sent undefined for those three fields, failing backend validation.
  const [newAddress, setNewAddress] = useState({
    name: "", phone: "", addressLine1: "", city: "", state: "", pincode: "", type: "home",
  });

  // BUG FIX: the previous checkout flow created the order and immediately
  // treated it as "placed successfully" without ever calling the OTP /
  // COD confirmation endpoints — meaning online payments (UPI/Card/Net
  // Banking) never actually got confirmed (paymentStatus stayed "pending"
  // forever) even though the user saw a success toast. These extra states
  // drive a proper post-order confirmation step.
  const [placedOrder, setPlacedOrder] = useState<{ _id: string } | null>(null);
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) { router.push("/login"); return; }
    fetchCart();
    loadAddresses();
  }, [isAuthenticated]);

  const loadAddresses = async () => {
    try {
      const res = await userAPI.getAddresses();
      const addrs = res.data.data ?? [];
      setAddresses(addrs);
      const def = addrs.find((a: { isDefault?: boolean }) => a.isDefault);
      if (def) setSelectedAddress((def as { _id: string })._id);
      else if (addrs.length > 0) setSelectedAddress((addrs[0] as { _id: string })._id);
    } catch { /* no addresses yet */ }
    finally { setLoadingAddresses(false); }
  };

  const handleSaveAddress = async () => {
    try {
      // BUG FIX: backend's addAddress expects addressLine1/pincode/type
      // in the request body (it maps them internally to street/zipCode/
      // label for storage) — sending the raw street/zipCode/label keys
      // left addressLine1 and pincode undefined, so this always failed
      // the backend's required-field validation.
      const res = await userAPI.addAddress({
        name: newAddress.name,
        phone: newAddress.phone,
        addressLine1: newAddress.addressLine1,
        city: newAddress.city,
        state: newAddress.state,
        pincode: newAddress.pincode,
        type: newAddress.type,
      });
      const addr = res.data.data;
      setAddresses((prev) => [...prev, addr]);
      setSelectedAddress(addr._id);
      setShowAddressForm(false);
      toast.success("Address saved!");
    } catch { toast.error("Failed to save address"); }
  };

  // Step 3 → Place the order, then actually confirm payment:
  // COD orders are confirmed directly; online payments (UPI/Card/Net
  // Banking) require OTP verification before the order is confirmed.
  const handlePlaceOrder = async () => {
    if (!selectedAddress) { toast.error("Please select a delivery address"); return; }
    setIsPlacingOrder(true);
    try {
      const res = await orderAPI.create({ addressId: selectedAddress, paymentMethod });
      const order = res.data.data;
      setPlacedOrder(order);

      if (paymentMethod === "cod") {
        await paymentAPI.confirmCOD(order._id);
        await clearCart();
        toast.success("Order placed successfully! 🎉");
        router.push(`/orders?success=${order._id}`);
      } else {
        await paymentAPI.sendOTP(order._id);
        toast.success("OTP sent to your email");
        setAwaitingOtp(true);
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || "Failed to place order";
      toast.error(msg);
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!placedOrder) return;
    if (otp.trim().length !== 6) { setOtpError("Enter the 6-digit OTP sent to your email"); return; }
    setVerifyingOtp(true);
    setOtpError("");
    try {
      await paymentAPI.verifyOTP(placedOrder._id, otp.trim());
      await clearCart();
      toast.success("Payment verified! Order confirmed 🎉");
      router.push(`/orders?success=${placedOrder._id}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || "Invalid or expired OTP";
      setOtpError(msg);
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (!placedOrder) return;
    setResendingOtp(true);
    try {
      await paymentAPI.resendOTP(placedOrder._id);
      toast.success("OTP resent to your email");
    } catch {
      toast.error("Failed to resend OTP");
    } finally {
      setResendingOtp(false);
    }
  };

  const items = cart?.items ?? [];
  const subtotal = items.reduce((s, i) => s + (i.product?.price ?? 0) * i.quantity, 0);
  const discount = cart?.coupon?.discount ?? 0;
  const shipping = subtotal > 499 ? 0 : 40;
  // BUG FIX #7: Backend applies 18% GST on order creation so the stored total
  // is subtotal + tax. The frontend was showing subtotal - discount + shipping
  // (no tax), causing a mismatch between what users see and what is charged.
  const tax = Math.round(subtotal * 0.18 * 100) / 100;
  const total = subtotal - discount + shipping + tax;

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-fleet-gray">
      <div className="container mx-auto px-4 py-6">

        {/* Step Indicator */}
        <div className="flex items-center justify-center mb-8 gap-0">
          {steps.map((s, idx) => (
            <div key={s.id} className="flex items-center">
              <div className={cn(
                "flex items-center justify-center w-9 h-9 rounded-full font-bold text-sm transition-colors",
                step > s.id ? "bg-fleet-green text-white" : step === s.id ? "bg-fleet-blue text-white" : "bg-gray-200 text-gray-500"
              )}>
                {step > s.id ? <Check className="w-5 h-5" /> : s.id}
              </div>
              <span className={cn("ml-2 text-sm font-medium", step >= s.id ? "text-gray-900" : "text-gray-400")}>
                {s.label}
              </span>
              {idx < steps.length - 1 && <ChevronRight className="w-5 h-5 text-gray-300 mx-3" />}
            </div>
          ))}
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Panel */}
          <div className="flex-1 space-y-4">

            {/* ── STEP 1: Address ── */}
            {step === 1 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <MapPin className="w-5 h-5 text-fleet-blue" />
                  <h2 className="text-lg font-bold">Select Delivery Address</h2>
                </div>
                {loadingAddresses ? (
                  <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 animate-spin text-fleet-blue" /></div>
                ) : (
                  <>
                    <div className="space-y-3 mb-4">
                      {(addresses as Array<{ _id: string; name: string; phone: string; addressLine1?: string; street?: string; city: string; state: string; pincode?: string; zipCode?: string; type?: string; label?: string; isDefault?: boolean; }>).map((addr) => (
                        <label key={addr._id} className={cn(
                          "flex gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all",
                          selectedAddress === addr._id ? "border-fleet-blue bg-blue-50" : "border-gray-200 hover:border-gray-300"
                        )}>
                          <input type="radio" name="address" value={addr._id} checked={selectedAddress === addr._id} onChange={() => setSelectedAddress(addr._id)} className="mt-1" />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm">{addr.name}</span>
                              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded capitalize">{addr.label ?? addr.type ?? "home"}</span>
                              {addr.isDefault && <span className="text-xs bg-blue-100 text-fleet-blue px-2 py-0.5 rounded">Default</span>}
                            </div>
                            <p className="text-sm text-gray-600 mt-1">{addr.addressLine1 ?? addr.street}, {addr.city}, {addr.state} - {addr.pincode ?? addr.zipCode}</p>
                            <p className="text-xs text-gray-500 mt-0.5">📞 {addr.phone}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                    {!showAddressForm ? (
                      <button onClick={() => setShowAddressForm(true)} className="flex items-center gap-2 text-fleet-blue text-sm font-medium hover:underline">
                        <Plus className="w-4 h-4" /> Add New Address
                      </button>
                    ) : (
                      <div className="border border-gray-200 rounded-lg p-4 space-y-3 mt-2">
                        <h3 className="font-semibold text-sm text-gray-900">New Address</h3>
                        <div className="grid grid-cols-2 gap-3">
                          <Input placeholder="Full Name" value={newAddress.name} onChange={(e) => setNewAddress((p) => ({ ...p, name: e.target.value }))} />
                          <Input placeholder="Phone Number" value={newAddress.phone} onChange={(e) => setNewAddress((p) => ({ ...p, phone: e.target.value }))} />
                        </div>
                        <Input placeholder="Address Line 1" value={newAddress.addressLine1} onChange={(e) => setNewAddress((p) => ({ ...p, addressLine1: e.target.value }))} />
                        <div className="grid grid-cols-3 gap-3">
                          <Input placeholder="City" value={newAddress.city} onChange={(e) => setNewAddress((p) => ({ ...p, city: e.target.value }))} />
                          <Input placeholder="State" value={newAddress.state} onChange={(e) => setNewAddress((p) => ({ ...p, state: e.target.value }))} />
                          <Input placeholder="Pincode" value={newAddress.pincode} onChange={(e) => setNewAddress((p) => ({ ...p, pincode: e.target.value }))} />
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={handleSaveAddress}>Save Address</Button>
                          <Button size="sm" variant="outline" onClick={() => setShowAddressForm(false)}>Cancel</Button>
                        </div>
                      </div>
                    )}
                    <Button className="w-full mt-6 bg-fleet-blue hover:bg-fleet-blue-dark text-white" onClick={() => setStep(2)} disabled={!selectedAddress}>
                      Continue to Payment <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </>
                )}
              </div>
            )}

            {/* ── STEP 2: Payment Method ── */}
            {step === 2 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <CreditCard className="w-5 h-5 text-fleet-blue" />
                  <h2 className="text-lg font-bold">Payment Method</h2>
                </div>
                <div className="space-y-3">
                  {paymentMethods.map((pm) => (
                    <label key={pm.id} className={cn(
                      "flex items-center gap-4 p-4 border-2 rounded-lg cursor-pointer transition-all",
                      paymentMethod === pm.id ? "border-fleet-blue bg-blue-50" : "border-gray-200 hover:border-gray-300"
                    )}>
                      <input type="radio" name="payment" value={pm.id} checked={paymentMethod === pm.id} onChange={() => setPaymentMethod(pm.id)} />
                      <span className="text-2xl">{pm.icon}</span>
                      <div className="flex-1">
                        <p className="font-semibold text-sm">{pm.name}</p>
                        <p className="text-xs text-gray-500">{pm.description}</p>
                      </div>
                      {false && null}
                    </label>
                  ))}
                </div>

                {/* Security note */}
                <div className="mt-4 flex items-start gap-2 bg-blue-50 rounded-lg p-3">
                  <ShieldCheck className="w-4 h-4 text-fleet-blue shrink-0 mt-0.5" />
                  <p className="text-xs text-gray-600">
                    Your payment is secure. Complete your order and we&apos;ll confirm it right away.
                  </p>
                </div>

                <div className="flex gap-3 mt-6">
                  <Button variant="outline" onClick={() => setStep(1)} className="flex-1">Back</Button>
                  <Button className="flex-1 bg-fleet-blue hover:bg-fleet-blue-dark text-white" onClick={() => setStep(3)}>
                    Review Order <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── STEP 3: Review & Place Order ── */}
            {step === 3 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                {!awaitingOtp ? (
                  <>
                    <div className="flex items-center gap-2 mb-4">
                      <ShieldCheck className="w-5 h-5 text-fleet-blue" />
                      <h2 className="text-lg font-bold">Review Your Order</h2>
                    </div>
                    <div className="space-y-3 mb-6">
                      {items.map((item) => (
                        <div key={String(item._id)} className="flex gap-3 items-center">
                          <div className="relative w-14 h-14 bg-gray-50 rounded-lg overflow-hidden shrink-0">
                            <Image src={getImageUrl(item.product?.images?.[0])} alt={item.product?.name ?? ""} fill className="object-contain p-1" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 line-clamp-1">{item.product?.name}</p>
                            <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                          </div>
                          <span className="text-sm font-bold shrink-0">{formatPrice((item.product?.price ?? 0) * item.quantity)}</span>
                        </div>
                      ))}
                    </div>

                    {/* Payment summary badge */}
                    <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-3 mb-4">
                      <span className="text-lg">{paymentMethods.find(m => m.id === paymentMethod)?.icon}</span>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{paymentMethods.find(m => m.id === paymentMethod)?.name}</p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <Button variant="outline" onClick={() => setStep(2)} className="flex-1">Back</Button>
                      <Button
                        className="flex-1 bg-fleet-orange hover:bg-orange-600 text-white font-semibold text-base h-12"
                        onClick={handlePlaceOrder}
                        disabled={isPlacingOrder}
                      >
                        {isPlacingOrder ? (
                          <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Placing Order...</>
                        ) : (
                          <>Place Order · {formatPrice(total)}</>
                        )}
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 mb-4">
                      <KeyRound className="w-5 h-5 text-fleet-blue" />
                      <h2 className="text-lg font-bold">Verify Payment</h2>
                    </div>
                    <p className="text-sm text-gray-600 mb-1">
                      We sent a 6-digit OTP to <span className="font-medium text-gray-900">{user?.email}</span> to confirm your {paymentMethods.find(m => m.id === paymentMethod)?.name} payment of {formatPrice(total)}.
                    </p>
                    <p className="text-xs text-gray-400 mb-5">The OTP expires in 10 minutes.</p>

                    <Input
                      placeholder="Enter 6-digit OTP"
                      value={otp}
                      maxLength={6}
                      inputMode="numeric"
                      onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "")); setOtpError(""); }}
                      onKeyDown={(e) => e.key === "Enter" && handleVerifyOtp()}
                      className="text-center text-lg tracking-widest mb-2"
                    />
                    {otpError && <p className="text-sm text-red-500 mb-3">{otpError}</p>}

                    <Button
                      className="w-full h-12 bg-fleet-orange hover:bg-orange-600 text-white font-semibold text-base mt-2"
                      onClick={handleVerifyOtp}
                      disabled={verifyingOtp || otp.length !== 6}
                    >
                      {verifyingOtp ? (
                        <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Verifying...</>
                      ) : (
                        "Verify & Confirm Order"
                      )}
                    </Button>

                    <button
                      onClick={handleResendOtp}
                      disabled={resendingOtp}
                      className="w-full text-center text-sm text-fleet-blue hover:underline mt-4 flex items-center justify-center gap-1 disabled:opacity-50"
                    >
                      <RefreshCw className={cn("w-3.5 h-3.5", resendingOtp && "animate-spin")} />
                      {resendingOtp ? "Resending..." : "Resend OTP"}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* ── Order Summary Sidebar ── */}
          <div className="lg:w-96 shrink-0">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-20">
              <h2 className="text-lg font-bold text-gray-900 mb-4">
                Order Summary ({items.length} item{items.length !== 1 ? "s" : ""})
              </h2>
              <div className="space-y-3 mb-4 max-h-60 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={String(item._id)} className="flex justify-between text-sm gap-2">
                    <span className="text-gray-600 line-clamp-1 flex-1">{item.product?.name} × {item.quantity}</span>
                    <span className="font-medium shrink-0">{formatPrice((item.product?.price ?? 0) * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <Separator className="my-3" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-fleet-green">
                    <span>Discount</span>
                    <span>-{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-500">Shipping</span>
                  <span className={shipping === 0 ? "text-fleet-green" : ""}>{shipping === 0 ? "FREE" : formatPrice(shipping)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">GST (18%)</span>
                  <span>{formatPrice(tax)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-base font-bold">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-gray-500 bg-green-50 rounded-lg p-3">
                <Truck className="w-4 h-4 text-fleet-green shrink-0" />
                <span>Estimated delivery: 2–5 business days</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
