"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Store, Upload, ArrowRight, CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { sellerAPI } from "@/services/api";
import { useAuthStore } from "@/store/auth";

export default function SellerRegisterPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    businessName: "",
    email: "",
    phone: "",
    gstNumber: "",
    panNumber: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  useEffect(() => {
    if (!isAuthenticated) router.push("/login");
  }, [isAuthenticated, router]);

  // BUG FIX: this previously never called the backend at all — it just
  // showed a fake success toast and redirected, so no Seller document was
  // ever created and the new "seller" had no working dashboard/products.
  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await sellerAPI.register({
        businessName: formData.businessName,
        businessEmail: formData.email,
        businessPhone: formData.phone,
        businessType: "individual", // TODO: let the user pick this in the form
        gstNumber: formData.gstNumber || undefined,
        panNumber: formData.panNumber || undefined,
        businessAddress: {
          street: formData.address,
          city: formData.city,
          state: formData.state,
          zipCode: formData.pincode,
          country: "India",
        },
      });
      toast.success("Seller registration submitted! We will review and get back to you.");
      router.push("/seller/dashboard");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        || "Failed to submit registration. Please check your details and try again.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-fleet-gray flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-fleet-blue rounded-full flex items-center justify-center mx-auto mb-4">
            <Store className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Become a Seller</h1>
          <p className="text-gray-500">Start selling on Keetkart and reach millions of customers</p>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-4 mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
              step >= s ? "bg-fleet-blue text-white" : "bg-gray-200 text-gray-500"
            }`}>
              {step > s ? <CheckCircle className="w-5 h-5" /> : s}
            </div>
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Business Information</h2>
            <Input placeholder="Business Name" value={formData.businessName} onChange={(e) => setFormData({ ...formData, businessName: e.target.value })} />
            <Input type="email" placeholder="Business Email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
            <Input placeholder="Phone Number" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
            <Button className="w-full" variant="fleet" onClick={() => setStep(2)}>Next <ArrowRight className="w-4 h-4 ml-2" /></Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Documents</h2>
            <Input placeholder="GST Number (Optional)" value={formData.gstNumber} onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })} />
            <Input placeholder="PAN Number" value={formData.panNumber} onChange={(e) => setFormData({ ...formData, panNumber: e.target.value })} />
            <div className="border-2 border-dashed border-gray-200 rounded-lg p-8 text-center hover:border-fleet-blue transition-colors cursor-pointer">
              <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600">Upload GST Certificate / PAN Card</p>
              <p className="text-xs text-gray-400">PDF, JPG, PNG up to 5MB</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
              <Button className="flex-1" variant="fleet" onClick={() => setStep(3)}>Next <ArrowRight className="w-4 h-4 ml-2" /></Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Business Address</h2>
            <Input placeholder="Address Line" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
            <div className="grid grid-cols-2 gap-4">
              <Input placeholder="City" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} />
              <Input placeholder="State" value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })} />
            </div>
            <Input placeholder="Pincode" value={formData.pincode} onChange={(e) => setFormData({ ...formData, pincode: e.target.value })} />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(2)} disabled={isSubmitting}>Back</Button>
              <Button className="flex-1" variant="fleet" onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting...</> : "Submit Application"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
