"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail, Lock, User, Phone, ArrowRight, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/auth";
import { toast } from "sonner";

export default function RegisterPage() {
  const router = useRouter();
  const { register, isLoading } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [accountType, setAccountType] = useState<"buyer" | "seller">("buyer");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    passwordConfirm: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.passwordConfirm) {
      toast.error("Passwords do not match");
      return;
    }
    try {
      await register({
        ...formData,
        role: accountType === "seller" ? "seller" : "buyer",
      });
      toast.success("Account created successfully!");
      router.push("/");
    } catch {
      toast.error("Registration failed");
    }
  };

  return (
    <div className="min-h-screen bg-fleet-gray flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-5xl bg-white rounded-2xl shadow-xl overflow-hidden flex">
        {/* Left Side */}
        <div className="hidden md:flex md:w-1/2 bg-gradient-to-br from-fleet-orange to-red-500 text-white flex-col justify-between p-10">
          <div>
            <div className="flex items-center gap-2 mb-8">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                <span className="text-fleet-orange font-bold text-xl">K</span>
              </div>
              <span className="text-2xl font-bold">Keetkart</span>
            </div>
            <h2 className="text-3xl font-bold mb-4">Create your account</h2>
            <p className="text-orange-100 text-lg">
              Join millions of shoppers and sellers on India&apos;s fastest growing marketplace.
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-3"><Store className="w-5 h-5" /><span className="text-sm">Sell your products to millions</span></div>
            <div className="flex items-center gap-3"><Store className="w-5 h-5" /><span className="text-sm">Zero commission for first 3 months</span></div>
            <div className="flex items-center gap-3"><Store className="w-5 h-5" /><span className="text-sm">Easy product management tools</span></div>
          </div>
        </div>

        {/* Right Side */}
        <div className="w-full md:w-1/2 p-8 md:p-12">
          <div className="max-w-sm mx-auto">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Create Account</h1>
            <p className="text-gray-500 mb-6">Get started with Keetkart today</p>

            {/* Account Type Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1 mb-6">
              <button
                onClick={() => setAccountType("buyer")}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${accountType === "buyer" ? "bg-white text-fleet-blue shadow-sm" : "text-gray-600"}`}
              >
                I want to Buy
              </button>
              <button
                onClick={() => setAccountType("seller")}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${accountType === "seller" ? "bg-white text-fleet-blue shadow-sm" : "text-gray-600"}`}
              >
                I want to Sell
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input type="text" placeholder="Enter your full name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="pl-10 h-11" required />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input type="email" placeholder="Enter your email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="pl-10 h-11" required />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input type="tel" placeholder="+91 98765 43210" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="pl-10 h-11" required />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input type={showPassword ? "text" : "password"} placeholder="Create a password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="pl-10 pr-10 h-11" required />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input type={showPassword ? "text" : "password"} placeholder="Confirm your password" value={formData.passwordConfirm} onChange={(e) => setFormData({ ...formData, passwordConfirm: e.target.value })} className="pl-10 h-11" required />
                </div>
              </div>

              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1 rounded border-gray-300" required />
                <p className="text-xs text-gray-600">
                  I agree to the <Link href="/terms" className="text-fleet-blue hover:underline">Terms of Service</Link> and <Link href="/privacy" className="text-fleet-blue hover:underline">Privacy Policy</Link>
                </p>
              </div>

              <Button type="submit" className="w-full h-11 text-base font-semibold" variant="fleet" disabled={isLoading}>
                {isLoading ? "Creating account..." : "Create Account"} <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                Already have an account? <Link href="/login" className="text-fleet-blue font-semibold hover:underline">Login here</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
