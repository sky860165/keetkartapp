"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Package, Truck, CheckCircle, Clock, ChevronRight, Star, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";
import { orderAPI } from "@/services/api";
import { useAuthStore } from "@/store/auth";
import { useRouter } from "next/navigation";

interface OrderItem {
  product: { name: string; images: string[]; slug?: string };
  quantity: number;
  price: number;
}

interface Order {
  _id: string;
  orderNumber?: string;
  items: OrderItem[];
  status: string;
  paymentStatus: string;
  total: number;
  finalAmount?: number;
  createdAt: string;
  trackingNumber?: string | null;
}

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  pending:          { label: "Order Placed",  color: "bg-blue-100 text-blue-700",   icon: Clock },
  confirmed:        { label: "Confirmed",     color: "bg-purple-100 text-purple-700", icon: CheckCircle },
  processing:       { label: "Processing",    color: "bg-yellow-100 text-yellow-700", icon: Clock },
  shipped:          { label: "Shipped",       color: "bg-orange-100 text-orange-700", icon: Truck },
  delivered:        { label: "Delivered",     color: "bg-green-100 text-green-700",  icon: CheckCircle },
  cancelled:        { label: "Cancelled",     color: "bg-red-100 text-red-700",      icon: Clock },
  return_requested: { label: "Return Req.",   color: "bg-pink-100 text-pink-700",    icon: RefreshCw },
};

export default function OrdersPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    if (!isAuthenticated) { router.push("/login"); return; }
    fetchOrders();
  }, [isAuthenticated]);

  const fetchOrders = async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await orderAPI.getAll();
      const data = res.data?.data ?? res.data ?? [];
      setOrders(Array.isArray(data) ? data : data.orders ?? []);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || "Failed to load orders. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const tabs = ["all", "pending", "shipped", "delivered", "cancelled"];
  const filtered = activeTab === "all" ? orders : orders.filter((o) => o.status === activeTab);

  if (!isAuthenticated) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-fleet-gray flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-fleet-blue animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-fleet-gray">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
          <Button variant="outline" size="sm" onClick={fetchOrders} className="gap-2">
            <RefreshCw className="w-4 h-4" /> Refresh
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {tabs.map((tab) => (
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

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 text-red-600 text-sm">
            {error}
            <button onClick={fetchOrders} className="ml-2 underline font-medium">Retry</button>
          </div>
        )}

        {filtered.length === 0 && !error ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <Package className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">No orders found</h2>
            <p className="text-gray-500 mb-6 text-sm">
              {activeTab === "all" ? "You haven't placed any orders yet." : `No ${activeTab} orders.`}
            </p>
            <Link href="/">
              <Button className="bg-fleet-blue hover:bg-fleet-blue-dark text-white">Start Shopping</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((order) => {
              const statusKey = order.status in statusConfig ? order.status : "pending";
              const status = statusConfig[statusKey];
              const StatusIcon = status.icon;
              const amount = order.finalAmount ?? order.total ?? 0;

              return (
                <div key={order._id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                    <div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <p className="text-sm font-semibold text-gray-900">
                          Order #{order.orderNumber || order._id}
                        </p>
                        <Badge className={status.color}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {status.label}
                        </Badge>
                        {order.paymentStatus === "pending" && (
                          <Badge className="bg-yellow-100 text-yellow-700">Payment Pending</Badge>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Placed on {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric", month: "short", year: "numeric",
                        })}
                      </p>
                    </div>
                    <p className="text-lg font-bold text-gray-900">{formatPrice(amount)}</p>
                  </div>

                  <div className="flex flex-wrap gap-4 py-4 border-t border-gray-100">
                    {order.items?.map((item, idx) => (
                      <div key={idx} className="flex gap-3">
                        <div className="relative w-16 h-16 bg-gray-50 rounded-lg overflow-hidden shrink-0">
                          <Image
                            src={
                              typeof item.product?.images?.[0] === "string"
                                ? item.product.images[0]
                                : (item.product?.images?.[0] as unknown as { url: string })?.url || "/placeholder.png"
                            }
                            alt={item.product?.name || "Product"}
                            fill
                            className="object-contain p-1"
                          />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 line-clamp-2">{item.product?.name}</p>
                          <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                          <p className="text-xs font-medium text-gray-700">{formatPrice(item.price)}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-100">
                    <Link href={`/orders/${order._id}`}>
                      <Button variant="outline" size="sm">
                        View Details <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </Link>
                    {order.status === "delivered" && (
                      <Button variant="outline" size="sm">
                        <Star className="w-4 h-4 mr-1" /> Write Review
                      </Button>
                    )}
                    {order.trackingNumber && (
                      <Button variant="outline" size="sm">
                        <Truck className="w-4 h-4 mr-1" /> Track Order
                      </Button>
                    )}
                    {["pending", "confirmed"].includes(order.status) && (
                      <Link href={`/orders/${order._id}?action=cancel`}>
                        <Button variant="outline" size="sm" className="text-red-500 hover:text-red-700 hover:border-red-300">
                          Cancel Order
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
