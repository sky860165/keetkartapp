"use client";

import { useState, useEffect } from "react";
import {
  User,
  MapPin,
  Lock,
  Bell,
  ShoppingBag,
  Heart,
  LogOut,
  Camera,
  ChevronRight,
  Loader2,
  Plus,
  Trash2,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useAuthStore } from "@/store/auth";
import { userAPI, authAPI } from "@/services/api";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "profile", label: "Profile", icon: User },
  { id: "addresses", label: "Addresses", icon: MapPin },
  { id: "password", label: "Password", icon: Lock },
  { id: "notifications", label: "Notifications", icon: Bell },
];

export default function AccountPage() {
  const router = useRouter();
  const { user, isAuthenticated, logout, updateUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState("profile");
  const [isSaving, setIsSaving] = useState(false);

  // Profile form
  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
    phone: "",
  });

  // Password form
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    password: "",
    passwordConfirm: "",
  });

  // Addresses
  const [addresses, setAddresses] = useState<unknown[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    name: "",
    phone: "",
    addressLine1: "",
    city: "",
    state: "",
    pincode: "",
    type: "home",
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (user) {
      setProfileData({
        name: user.name ?? "",
        email: user.email ?? "",
        phone: (user as { phone?: string }).phone ?? "",
      });
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (activeTab === "addresses") loadAddresses();
  }, [activeTab]);

  const loadAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const res = await userAPI.getAddresses();
      setAddresses(res.data.data ?? []);
    } catch {
      // no addresses
    } finally {
      setLoadingAddresses(false);
    }
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      const res = await userAPI.updateProfile(profileData);
      updateUser(res.data.data);
      toast.success("Profile updated successfully!");
    } catch (err: unknown) {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Failed to update profile"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePassword = async () => {
    if (passwordData.password !== passwordData.passwordConfirm) {
      toast.error("Passwords do not match");
      return;
    }
    setIsSaving(true);
    try {
      await authAPI.updatePassword(passwordData);
      toast.success("Password updated successfully!");
      setPasswordData({ currentPassword: "", password: "", passwordConfirm: "" });
    } catch (err: unknown) {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Failed to update password"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAddress = async () => {
    try {
      const res = await userAPI.addAddress(newAddress);
      setAddresses((prev) => [...prev, res.data.data]);
      setShowAddressForm(false);
      setNewAddress({ name: "", phone: "", addressLine1: "", city: "", state: "", pincode: "", type: "home" });
      toast.success("Address added!");
    } catch {
      toast.error("Failed to add address");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await userAPI.deleteAddress(id);
      setAddresses((prev) => (prev as Array<{ _id: string }>).filter((a) => a._id !== id));
      toast.success("Address removed");
    } catch {
      toast.error("Failed to remove address");
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-fleet-gray">
      <div className="container mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">My Account</h1>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <div className="lg:w-64 shrink-0">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 text-center border-b border-gray-100">
                <div className="relative w-20 h-20 mx-auto mb-3">
                  <div className="w-full h-full bg-fleet-blue rounded-full flex items-center justify-center text-white text-2xl font-bold">
                    {(user?.name ?? "U").charAt(0).toUpperCase()}
                  </div>
                  <button className="absolute bottom-0 right-0 w-6 h-6 bg-gray-800 rounded-full flex items-center justify-center text-white hover:bg-gray-700 transition-colors">
                    <Camera className="w-3 h-3" />
                  </button>
                </div>
                <p className="font-bold text-gray-900">{user?.name}</p>
                <p className="text-sm text-gray-500">{user?.email}</p>
              </div>

              <nav className="p-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                      activeTab === tab.id
                        ? "bg-blue-50 text-fleet-blue"
                        : "text-gray-700 hover:bg-gray-50"
                    )}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                    <ChevronRight className="w-4 h-4 ml-auto opacity-50" />
                  </button>
                ))}

                <Separator className="my-2" />

                <button
                  onClick={() => router.push("/orders")}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" /> My Orders
                </button>
                <button
                  onClick={() => router.push("/wishlist")}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Heart className="w-4 h-4" /> Wishlist
                </button>

                <Separator className="my-2" />

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {/* Profile Tab */}
            {activeTab === "profile" && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-6">Personal Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
                    <Input
                      value={profileData.name}
                      onChange={(e) => setProfileData((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                    <Input
                      type="email"
                      value={profileData.email}
                      onChange={(e) => setProfileData((p) => ({ ...p, email: e.target.value }))}
                      placeholder="your@email.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone</label>
                    <Input
                      type="tel"
                      value={profileData.phone}
                      onChange={(e) => setProfileData((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+91 98765 43210"
                    />
                  </div>
                </div>
                <Button
                  className="mt-6 bg-fleet-blue hover:bg-fleet-blue-dark text-white"
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
                  Save Changes
                </Button>
              </div>
            )}

            {/* Addresses Tab */}
            {activeTab === "addresses" && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-gray-900">Saved Addresses</h2>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowAddressForm(!showAddressForm)}
                    className="gap-1"
                  >
                    <Plus className="w-4 h-4" /> Add Address
                  </Button>
                </div>

                {showAddressForm && (
                  <div className="border border-gray-200 rounded-lg p-4 mb-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <Input placeholder="Full Name" value={newAddress.name} onChange={(e) => setNewAddress(p => ({ ...p, name: e.target.value }))} />
                      <Input placeholder="Phone" value={newAddress.phone} onChange={(e) => setNewAddress(p => ({ ...p, phone: e.target.value }))} />
                    </div>
                    <Input placeholder="Address Line 1" value={newAddress.addressLine1} onChange={(e) => setNewAddress(p => ({ ...p, addressLine1: e.target.value }))} />
                    <div className="grid grid-cols-3 gap-3">
                      <Input placeholder="City" value={newAddress.city} onChange={(e) => setNewAddress(p => ({ ...p, city: e.target.value }))} />
                      <Input placeholder="State" value={newAddress.state} onChange={(e) => setNewAddress(p => ({ ...p, state: e.target.value }))} />
                      <Input placeholder="Pincode" value={newAddress.pincode} onChange={(e) => setNewAddress(p => ({ ...p, pincode: e.target.value }))} />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleSaveAddress}>Save</Button>
                      <Button size="sm" variant="outline" onClick={() => setShowAddressForm(false)}>Cancel</Button>
                    </div>
                  </div>
                )}

                {loadingAddresses ? (
                  <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 animate-spin text-fleet-blue" /></div>
                ) : addresses.length === 0 ? (
                  <p className="text-gray-500 text-sm text-center py-8">No addresses saved yet</p>
                ) : (
                  <div className="space-y-3">
                    {(addresses as Array<{ _id: string; name: string; phone: string; street: string; city: string; state: string; zipCode: string; label?: string; isDefault?: boolean }>).map((addr) => (
                      <div key={addr._id} className="border border-gray-200 rounded-lg p-4 flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">{addr.name}</span>
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded capitalize">{addr.label ?? "Home"}</span>
                            {addr.isDefault && <span className="text-xs bg-blue-100 text-fleet-blue px-2 py-0.5 rounded">Default</span>}
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{addr.street}, {addr.city}, {addr.state} - {addr.zipCode}</p>
                          <p className="text-xs text-gray-500 mt-0.5">📞 {addr.phone}</p>
                        </div>
                        <button onClick={() => handleDeleteAddress(addr._id)} className="text-red-400 hover:text-red-600 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Password Tab */}
            {activeTab === "password" && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-6">Change Password</h2>
                <div className="max-w-md space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Current Password</label>
                    <Input type="password" value={passwordData.currentPassword} onChange={(e) => setPasswordData(p => ({ ...p, currentPassword: e.target.value }))} placeholder="••••••••" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">New Password</label>
                    <Input type="password" value={passwordData.password} onChange={(e) => setPasswordData(p => ({ ...p, password: e.target.value }))} placeholder="••••••••" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm New Password</label>
                    <Input type="password" value={passwordData.passwordConfirm} onChange={(e) => setPasswordData(p => ({ ...p, passwordConfirm: e.target.value }))} placeholder="••••••••" />
                  </div>
                  <Button className="bg-fleet-blue hover:bg-fleet-blue-dark text-white" onClick={handleSavePassword} disabled={isSaving}>
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null} Update Password
                  </Button>
                </div>
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === "notifications" && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-6">Notification Preferences</h2>
                <div className="space-y-4">
                  {[
                    { label: "Order Updates", desc: "Get notified about your order status" },
                    { label: "Promotions & Deals", desc: "Exclusive offers and flash sales" },
                    { label: "Price Drop Alerts", desc: "When wishlist items go on sale" },
                    { label: "New Arrivals", desc: "Latest products in your favourite categories" },
                  ].map((n) => (
                    <div key={n.label} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                      <div>
                        <p className="font-medium text-sm text-gray-900">{n.label}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{n.desc}</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-gray-300 text-fleet-blue" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
