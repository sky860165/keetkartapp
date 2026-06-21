"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Package, ShoppingBag, DollarSign, TrendingUp,
  Star, Plus, Truck, ChevronRight, Loader2, RefreshCw, AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";
import { sellerAPI } from "@/services/api";
import { useAuthStore } from "@/store/auth";
import { useRouter } from "next/navigation";

interface DashboardData {
  products: { total: number; active: number };
  orders: { total: number; pending: number };
  revenue: number;
  recentOrders: {
    _id: string;
    orderNumber?: string;
    status: string;
    total: number;
    createdAt: string;
    user?: { name: string };
  }[];
  topProducts: {
    _id: string;
    name: string;
    slug?: string;
    salesCount: number;
    ratings?: { average: number };
  }[];
}

const statusColors: Record<string, string> = {
  pending:   "bg-blue-100 text-blue-700",
  confirmed: "bg-purple-100 text-purple-700",
  shipped:   "bg-yellow-100 text-yellow-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function SellerDashboard() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!isAuthenticated) { router.push("/login"); return; }
    if (user?.role !== "seller" && user?.role !== "admin" && user?.role !== "superadmin") {
      router.push("/"); return;
    }
    fetchDashboard();
  }, [isAuthenticated, user]);

  const fetchDashboard = async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await sellerAPI.getDashboard();
      setData(res.data?.data ?? res.data);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || "Failed to load dashboard. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthenticated) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-fleet-gray flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-fleet-blue animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-fleet-gray flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={fetchDashboard} className="gap-2">
            <RefreshCw className="w-4 h-4" /> Try Again
          </Button>
        </div>
      </div>
    );
  }

  const stats = [
    {
      title: "Total Revenue",
      value: formatPrice(data?.revenue ?? 0),
      sub: `${data?.orders?.total ?? 0} total orders`,
      icon: DollarSign,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      title: "Total Orders",
      value: String(data?.orders?.total ?? 0),
      sub: `${data?.orders?.pending ?? 0} pending`,
      icon: ShoppingBag,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Products",
      value: String(data?.products?.total ?? 0),
      sub: `${data?.products?.active ?? 0} active`,
      icon: Package,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      title: "Top Product Sales",
      value: String(data?.topProducts?.[0]?.salesCount ?? 0),
      sub: data?.topProducts?.[0]?.name?.slice(0, 20) + "..." || "No products yet",
      icon: TrendingUp,
      color: "text-orange-600",
      bg: "bg-orange-50",
    },
  ];

  return (
    <div className="min-h-screen bg-fleet-gray">
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Seller Dashboard</h1>
            <p className="text-sm text-gray-500">Welcome back, {user?.name}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchDashboard} className="gap-1">
              <RefreshCw className="w-4 h-4" /> Refresh
            </Button>
            <Link href="/seller/products/add">
              <Button className="gap-1 bg-fleet-blue hover:bg-fleet-blue-dark text-white">
                <Plus className="w-4 h-4" /> Add Product
              </Button>
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {["overview", "orders", "products"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab
                  ? "bg-fleet-blue text-white"
                  : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.title}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center`}>
                      <Icon className={`w-5 h-5 ${stat.color}`} />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  <p className="text-sm text-gray-500">{stat.title}</p>
                  <p className="text-xs text-gray-400 mt-1">{stat.sub}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Recent Orders */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Recent Orders</CardTitle>
                <Link href="/seller/orders">
                  <Button variant="ghost" size="sm" className="gap-1">
                    View All <ChevronRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {!data?.recentOrders?.length ? (
                  <div className="text-center py-8 text-gray-400">
                    <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No orders yet</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-left text-xs font-medium text-gray-500 uppercase py-3">Order</th>
                          <th className="text-left text-xs font-medium text-gray-500 uppercase py-3">Customer</th>
                          <th className="text-left text-xs font-medium text-gray-500 uppercase py-3">Amount</th>
                          <th className="text-left text-xs font-medium text-gray-500 uppercase py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recentOrders.map((order) => (
                          <tr key={order._id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                            <td className="py-3 text-sm font-medium text-gray-900">
                              #{order.orderNumber || order._id.slice(-6).toUpperCase()}
                            </td>
                            <td className="py-3 text-sm text-gray-600">
                              {order.user?.name || "—"}
                            </td>
                            <td className="py-3 text-sm font-semibold">{formatPrice(order.total)}</td>
                            <td className="py-3">
                              <Badge className={statusColors[order.status] || "bg-gray-100 text-gray-700"}>
                                {order.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Top Products */}
          <div>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Top Products</CardTitle>
                <Link href="/seller/products">
                  <Button variant="ghost" size="sm" className="gap-1">
                    View All <ChevronRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {!data?.topProducts?.length ? (
                  <div className="text-center py-8 text-gray-400">
                    <Package className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No products yet</p>
                    <Link href="/seller/products/add" className="mt-2 block">
                      <Button size="sm" className="gap-1 mt-2 bg-fleet-blue text-white">
                        <Plus className="w-3 h-3" /> Add Product
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.topProducts.map((product, i) => (
                      <div key={product._id} className="flex items-center gap-3">
                        <span className="text-xs font-bold text-gray-400 w-4">{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{product.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-gray-500">{product.salesCount} sold</span>
                            {product.ratings?.average ? (
                              <span className="text-xs text-yellow-600 flex items-center gap-0.5">
                                <Star className="w-3 h-3 fill-yellow-400 stroke-yellow-400" />
                                {product.ratings.average.toFixed(1)}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <Truck className="w-4 h-4 text-gray-300 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
