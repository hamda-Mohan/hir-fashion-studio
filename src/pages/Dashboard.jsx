
import { useEffect, useState } from "react";

import {
  Users,
  ShoppingBag,
  Clock,
  Wallet,
  Loader2,
  AlertCircle,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";

import { getClients } from "../lib/clientService";
import { getOrders } from "../lib/orderService";
import { getPayments } from "../lib/paymentService";

// Format currency
function formatMoney(amount, currency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(amount || 0);
}

// Format date
function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Format order status
function getStatusLabel(status) {
  const labels = {
    pending: "Pending",
    in_progress: "In Progress",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  return labels[status] || status;
}

// Status colors
function getStatusStyle(status) {
  const styles = {
    completed: "bg-green-100 text-green-700",
    pending: "bg-yellow-100 text-yellow-700",
    in_progress: "bg-blue-100 text-blue-700",
    cancelled: "bg-red-100 text-red-700",
  };

  return styles[status] || "bg-gray-100 text-gray-600";
}

function Dashboard() {
  const [clients, setClients] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch dashboard data
  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [clientData, orderData, paymentData] =
          await Promise.all([
            getClients(),
            getOrders(),
            getPayments(),
          ]);

        setClients(clientData || []);
        setOrders(orderData || []);
        setPayments(paymentData || []);
      } catch (err) {
        console.error("Dashboard error:", err);
        setError(err.message || "Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  // Dashboard statistics
  const totalClients = clients.length;
  const totalOrders = orders.length;

  const activeOrders = orders.filter(
    (order) =>
      order.status === "pending" ||
      order.status === "in_progress"
  ).length;

  // Separate revenue by currency
  const revenueByCurrency = payments.reduce(
    (totals, payment) => {
      const currency =
        payment.orders?.currency?.trim() || "USD";

      totals[currency] =
        (totals[currency] || 0) +
        Number(payment.amount || 0);

      return totals;
    },
    {}
  );

  // Summary cards
  const summaryCards = [
    {
      title: "Total Clients",
      value: totalClients,
      description: "Registered clients",
      icon: Users,
    },
    {
      title: "Total Orders",
      value: totalOrders,
      description: "All orders",
      icon: ShoppingBag,
    },
    {
      title: "Active Orders",
      value: activeOrders,
      description: "Pending and in progress",
      icon: Clock,
    },
    {
      title: "Total Payments",
      value: payments.length,
      description: "Recorded transactions",
      icon: Wallet,
    },
  ];

  // Recent orders
  const recentOrders = [...orders]
    .sort(
      (a, b) =>
        new Date(b.created_at) - new Date(a.created_at)
    )
    .slice(0, 5);

  // Recent clients
  const recentClients = [...clients]
    .sort(
      (a, b) =>
        new Date(b.created_at) - new Date(a.created_at)
    )
    .slice(0, 5);

  return (
    <DashboardLayout>
      <div className="w-full min-w-0 space-y-6 sm:space-y-8">

        {/* Dashboard Header */}
        <div>
          <h1 className="text-xl font-bold text-[#1C1C1C] sm:text-2xl">
            Dashboard
          </h1>

          <p className="mt-2 text-sm text-[#77736D]">
            Welcome to your fashion studio management system.
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center rounded-xl border border-[#E5DED3] bg-white py-12">
            <Loader2
              size={28}
              className="animate-spin text-[#B89B72]"
            />

            <span className="ml-3 text-sm text-[#77736D]">
              Loading dashboard...
            </span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />
            <span className="break-words">{error}</span>
          </div>
        )}

        {!loading && !error && (
          <>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 sm:gap-6">
              {summaryCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    key={card.title}
                    className="min-w-0 rounded-xl border border-[#E5DED3] bg-white p-4 sm:p-6"
                  >
                    <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
                      <p className="text-sm text-[#77736D]">
                        {card.title}
                      </p>

                      <div className="shrink-0 rounded-lg bg-[#F5F0E8] p-2.5 sm:p-3">
                        <Icon
                          size={21}
                          className="text-[#B89B72]"
                        />
                      </div>
                    </div>

                    <h2 className="text-2xl font-bold text-[#1C1C1C] sm:text-3xl">
                      {card.value}
                    </h2>

                    <p className="mt-2 text-xs text-[#77736D]">
                      {card.description}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Revenue Summary */}
            <div className="min-w-0 rounded-xl border border-[#E5DED3] bg-white p-4 sm:p-6">

              <div className="mb-5 flex items-center gap-3">
                <div className="shrink-0 rounded-lg bg-[#F5F0E8] p-2.5 sm:p-3">
                  <Wallet
                    size={22}
                    className="text-[#B89B72]"
                  />
                </div>

                <div className="min-w-0">
                  <h2 className="font-semibold text-[#1C1C1C]">
                    Revenue Received
                  </h2>

                  <p className="text-xs text-[#77736D]">
                    Actual payments received, grouped by currency.
                  </p>
                </div>
              </div>

              {Object.keys(revenueByCurrency).length === 0 ? (
                <p className="text-sm text-[#77736D]">
                  No payments recorded yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-6 sm:gap-8">
                  {Object.entries(revenueByCurrency).map(
                    ([currency, amount]) => (
                      <div key={currency} className="min-w-0">
                        <p className="text-xs text-[#77736D]">
                          {currency}
                        </p>

                        <p className="mt-1 break-words text-xl font-bold text-[#1C1C1C] sm:text-2xl">
                          {formatMoney(amount, currency)}
                        </p>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Recent Activity */}
            <div className="grid min-w-0 grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3">

              {/* Recent Orders */}
              <div className="min-w-0 rounded-xl border border-[#E5DED3] bg-white p-4 sm:p-6 lg:col-span-2">

                <h2 className="mb-5 text-base font-semibold text-[#1C1C1C] sm:mb-6 sm:text-lg">
                  Recent Orders
                </h2>

                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">

                    <thead>
                      <tr className="border-b border-[#E5DED3] text-[#77736D]">
                        <th className="pb-4 font-medium">Order ID</th>
                        <th className="pb-4 font-medium">Client</th>
                        <th className="pb-4 font-medium">Design</th>
                        <th className="pb-4 font-medium">Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {recentOrders.length === 0 ? (
                        <tr>
                          <td
                            colSpan="4"
                            className="py-8 text-center text-[#77736D]"
                          >
                            No orders found.
                          </td>
                        </tr>
                      ) : (
                        recentOrders.map((order) => (
                          <tr
                            key={order.id}
                            className="border-b border-[#E5DED3] last:border-0"
                          >
                            <td className="py-4 font-medium text-[#1C1C1C]">
                              #{order.id.slice(0, 8)}
                            </td>

                            <td className="py-4">
                              {order.clients?.full_name || "Unknown"}
                            </td>

                            <td className="py-4">
                              {order.designs?.name || "No Design"}
                            </td>

                            <td className="py-4">
                              <span
                                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(order.status)}`}
                              >
                                {getStatusLabel(order.status)}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>

                  </table>
                </div>
              </div>

              {/* Recent Clients */}
              <div className="min-w-0 rounded-xl border border-[#E5DED3] bg-white p-4 sm:p-6">

                <h2 className="mb-5 text-base font-semibold text-[#1C1C1C] sm:mb-6 sm:text-lg">
                  Recent Clients
                </h2>

                <div className="space-y-5">
                  {recentClients.length === 0 ? (
                    <p className="text-sm text-[#77736D]">
                      No clients found.
                    </p>
                  ) : (
                    recentClients.map((client) => (
                      <div
                        key={client.id}
                        className="flex min-w-0 items-center gap-3"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F5F0E8] font-semibold text-[#B89B72]">
                          {client.full_name?.charAt(0).toUpperCase() || "C"}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1C1C1C]">
                            {client.full_name}
                          </p>

                          <p className="text-xs text-[#77736D]">
                            {formatDate(client.created_at)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </>
        )}

      </div>
    </DashboardLayout>
  );
}

export default Dashboard;
