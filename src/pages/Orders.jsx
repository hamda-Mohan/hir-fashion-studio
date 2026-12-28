
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  ShoppingBag,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  UserRound,
  Palette,
  Clock3,
  PackageCheck,
  AlertTriangle,
  Ruler,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";

import {
  getOrders,
  getOrderClients,
  getOrderDesigns,
  getClientMeasurements,
  addOrder,
  updateOrder,
  deleteOrder,
} from "../lib/orderService";

const initialForm = {
  client_id: "",
  design_id: "",
  measurement_id: "",
  order_date: new Date().toISOString().split("T")[0],
  delivery_date: "",
  quantity: 1,
  unit_price: 0,
  total_price: 0,
  currency: "USD",
  status: "pending",
  notes: "",
};

const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function Orders() {
  const [orders, setOrders] = useState([]);
  const [clients, setClients] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [measurements, setMeasurements] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [formData, setFormData] = useState(initialForm);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [ordersData, clientsData, designsData] =
        await Promise.all([
          getOrders(),
          getOrderClients(),
          getOrderDesigns(),
        ]);

      setOrders(ordersData || []);
      setClients(clientsData || []);
      setDesigns(designsData || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: value,
      };

      if (name === "quantity" || name === "unit_price") {
        updated.total_price =
          Number(updated.quantity) * Number(updated.unit_price);
      }

      return updated;
    });
  };

  const openAddModal = () => {
    setIsEditing(false);
    setSelectedOrder(null);
    setFormData({ ...initialForm });
    setMeasurements([]);
    setError("");
    setIsModalOpen(true);
  };

  const closeOrderModal = () => {
    if (saving) return;

    setIsModalOpen(false);
    setFormData({ ...initialForm });
    setSelectedOrder(null);
    setMeasurements([]);
    setError("");
  };

  const handleClientChange = async (e) => {
    const clientId = e.target.value;

    setFormData((prev) => ({
      ...prev,
      client_id: clientId,
      measurement_id: "",
    }));

    setMeasurements([]);
    setError("");

    if (!clientId) return;

    try {
      const data = await getClientMeasurements(clientId);
      setMeasurements(data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDesignChange = (e) => {
    const designId = e.target.value;

    const selectedDesign = designs.find(
      (design) => design.id === designId
    );

    const price = Number(selectedDesign?.price || 0);

    setFormData((prev) => ({
      ...prev,
      design_id: designId,
      unit_price: price,
      total_price: price * Number(prev.quantity),
    }));
  };

  const openEditModal = async (order) => {
    setIsEditing(true);
    setSelectedOrder(order);
    setError("");

    setFormData({
      client_id: order.client_id || "",
      design_id: order.design_id || "",
      measurement_id: order.measurement_id || "",
      order_date: order.order_date || "",
      delivery_date: order.delivery_date || "",
      quantity: order.quantity ?? 1,
      unit_price: order.unit_price ?? 0,
      total_price: order.total_price ?? 0,
      currency: order.currency || "USD",
      status: order.status || "pending",
      notes: order.notes || "",
    });

    setMeasurements([]);
    setIsModalOpen(true);

    if (order.client_id) {
      try {
        const data = await getClientMeasurements(order.client_id);
        setMeasurements(data || []);
      } catch (err) {
        setError(err.message);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.client_id || !formData.design_id) {
      setError("Please select a client and a design.");
      return;
    }

    if (Number(formData.quantity) < 1) {
      setError("Quantity must be at least 1.");
      return;
    }

    if (Number(formData.unit_price) < 0) {
      setError("Unit price cannot be negative.");
      return;
    }

    if (
      formData.delivery_date &&
      formData.delivery_date < formData.order_date
    ) {
      setError("Delivery date cannot be before order date.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const orderData = {
        client_id: formData.client_id,
        design_id: formData.design_id,
        measurement_id: formData.measurement_id || null,
        order_date: formData.order_date,
        delivery_date: formData.delivery_date || null,
        quantity: Number(formData.quantity),
        unit_price: Number(formData.unit_price),
        total_price:
          Number(formData.quantity) * Number(formData.unit_price),
        currency: formData.currency,
        status: formData.status,
        notes: formData.notes.trim() || null,
      };

      if (isEditing) {
        await updateOrder(selectedOrder.id, orderData);
      } else {
        await addOrder(orderData);
      }

      setIsModalOpen(false);
      setFormData({ ...initialForm });
      setSelectedOrder(null);
      setMeasurements([]);

      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openDeleteModal = (order) => {
    setOrderToDelete(order);
    setDeleteModalOpen(true);
    setDeleteError("");
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeleteModalOpen(false);
    setOrderToDelete(null);
    setDeleteError("");
  };

  const handleDelete = async () => {
    if (!orderToDelete) return;

    try {
      setDeleting(true);
      setDeleteError("");

      await deleteOrder(orderToDelete.id);

      setOrders((prev) =>
        prev.filter((order) => order.id !== orderToDelete.id)
      );

      closeDeleteModal();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const clientName = order.clients?.full_name || "";
    const designName = order.designs?.name || "";
    const status = order.status || "";

    const query = searchTerm.toLowerCase().trim();

    const matchesSearch =
      clientName.toLowerCase().includes(query) ||
      designName.toLowerCase().includes(query) ||
      status.toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === "all" || status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusStyle = (status) => {
    const styles = {
      pending: "bg-amber-50 text-amber-700 border-amber-100",
      in_progress: "bg-blue-50 text-blue-700 border-blue-100",
      completed: "bg-green-50 text-green-700 border-green-100",
      cancelled: "bg-red-50 text-red-700 border-red-100",
    };

    return styles[status] || "bg-gray-100 text-gray-600 border-gray-200";
  };

  const formatCurrency = (currency, amount) =>
    `${currency || "USD"} ${Number(amount || 0).toFixed(2)}`;

  const summaryItems = [
    {
      label: "Total Orders",
      value: orders.length,
      icon: ShoppingBag,
      style: "bg-[#F5F0E8] text-[#9A7950]",
    },
    {
      label: "Pending",
      value: orders.filter((o) => o.status === "pending").length,
      icon: Clock3,
      style: "bg-amber-50 text-amber-600",
    },
    {
      label: "In Progress",
      value: orders.filter((o) => o.status === "in_progress").length,
      icon: Ruler,
      style: "bg-blue-50 text-blue-600",
    },
    {
      label: "Completed",
      value: orders.filter((o) => o.status === "completed").length,
      icon: PackageCheck,
      style: "bg-green-50 text-green-600",
    },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-[1500px] space-y-6 sm:space-y-8">

        {/* Header */}
        <section className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#B89B72]">
              <ShoppingBag size={15} />
              Fashion Studio
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#1C1C1C] sm:text-3xl">
              Orders
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#77736D]">
              Manage customer orders, track production progress and
              organize delivery details.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1C1C1C] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#333333] active:scale-[0.98] sm:w-auto"
          >
            <Plus size={18} />
            New Order
          </button>
        </section>

        {/* Summary Cards */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {summaryItems.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-[#E5DED3] bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#77736D] sm:text-sm">
                    {item.label}
                  </p>

                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.style}`}
                  >
                    <Icon size={18} />
                  </div>
                </div>

                <p className="mt-3 text-2xl font-bold text-[#1C1C1C] sm:text-3xl">
                  {item.value}
                </p>
              </div>
            );
          })}
        </section>

        {/* Main Error */}
        {error && !isModalOpen && !deleteModalOpen && (
          <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Search and Filter */}
        <section className="rounded-2xl border border-[#E5DED3] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#999187]"
              />

              <input
                type="text"
                placeholder="Search client, design or status..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-[#E5DED3] bg-[#FDFCFA] py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-[#A49D93] focus:border-[#B89B72] focus:ring-2 focus:ring-[#B89B72]/10"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border border-[#E5DED3] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#B89B72] md:w-52"
            >
              <option value="all">All Statuses</option>
              {statusOptions.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#F0EBE4] pt-4">
            <p className="text-xs text-[#77736D]">
              Showing{" "}
              <span className="font-semibold text-[#1C1C1C]">
                {filteredOrders.length}
              </span>{" "}
              of {orders.length} orders
            </p>

            {(searchTerm || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                }}
                className="text-xs font-semibold text-[#9A7950] hover:text-[#1C1C1C]"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>

        {/* Orders Section */}
        <section className="overflow-hidden rounded-2xl border border-[#E5DED3] bg-white shadow-sm">
          <div className="border-b border-[#E5DED3] p-4 sm:p-6">
            <h2 className="text-lg font-bold text-[#1C1C1C]">
              Order Records
            </h2>
            <p className="mt-1 text-sm text-[#77736D]">
              Review orders and manage their current status.
            </p>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-[#77736D]">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E5DED3] border-t-[#B89B72]" />
              <p className="text-sm">Loading orders...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="px-4 py-14 text-center sm:py-16">
              <ShoppingBag
                size={38}
                className="mx-auto mb-3 text-[#B89B72]"
              />

              <h3 className="font-semibold text-[#1C1C1C]">
                No orders found
              </h3>

              <p className="mt-1 text-sm text-[#77736D]">
                {searchTerm || statusFilter !== "all"
                  ? "Try changing your search or filters."
                  : "Create your first order to get started."}
              </p>

              {!searchTerm && statusFilter === "all" && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1C1C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#333333]"
                >
                  <Plus size={17} />
                  Create Order
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile Order Cards */}
              <div className="grid grid-cols-1 gap-4 p-4 md:hidden">
                {filteredOrders.map((order) => (
                  <article
                    key={order.id}
                    className="overflow-hidden rounded-2xl border border-[#E5DED3] bg-[#FDFCFA]"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-[#E5DED3] p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1C1C1C] text-[#B89B72]">
                          <ShoppingBag size={19} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-[#1C1C1C]">
                            {order.clients?.full_name || "No client"}
                          </h3>

                          <p className="mt-1 truncate text-xs text-[#77736D]">
                            {order.designs?.name || "No design"}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-1.5 text-[10px] font-semibold capitalize ${getStatusStyle(order.status)}`}
                      >
                        {order.status?.replace("_", " ") || "Unknown"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 p-4">
                      <div className="rounded-xl bg-white p-3">
                        <p className="text-[11px] text-[#77736D]">
                          Quantity
                        </p>
                        <p className="mt-1 font-bold text-[#1C1C1C]">
                          {order.quantity ?? 1}
                        </p>
                      </div>

                      <div className="rounded-xl bg-white p-3">
                        <p className="text-[11px] text-[#77736D]">
                          Unit Price
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#1C1C1C]">
                          {formatCurrency(order.currency, order.unit_price)}
                        </p>
                      </div>

                      <div className="col-span-2 rounded-xl bg-[#F5F0E8] p-3">
                        <p className="text-[11px] font-medium text-[#77736D]">
                          Total Price
                        </p>
                        <p className="mt-1 text-lg font-bold text-[#1C1C1C]">
                          {formatCurrency(order.currency, order.total_price)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 px-4 pb-4">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 text-[#77736D]">
                          <CalendarDays size={14} className="text-[#B89B72]" />
                          Order Date
                        </span>
                        <span className="font-medium text-[#1C1C1C]">
                          {order.order_date || "-"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 text-[#77736D]">
                          <PackageCheck size={14} className="text-[#B89B72]" />
                          Delivery
                        </span>
                        <span className="font-medium text-[#1C1C1C]">
                          {order.delivery_date || "Not set"}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-t border-[#E5DED3] p-3">
                      <button
                        type="button"
                        onClick={() => openEditModal(order)}
                        className="flex items-center justify-center gap-2 rounded-lg bg-[#F5F0E8] px-3 py-2.5 text-xs font-semibold text-[#8C704C] transition hover:bg-[#EAE1D5]"
                      >
                        <Pencil size={14} />
                        Edit Order
                      </button>

                      <button
                        type="button"
                        onClick={() => openDeleteModal(order)}
                        className="flex items-center justify-center gap-2 rounded-lg border border-red-100 bg-white px-3 py-2.5 text-xs font-semibold text-red-500 transition hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* Tablet and Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1100px] text-left text-sm">
                  <thead className="bg-[#FDFCFA]">
                    <tr className="border-b border-[#E5DED3] text-xs uppercase tracking-wider text-[#77736D]">
                      <th className="px-6 py-4 font-semibold">Client</th>
                      <th className="px-5 py-4 font-semibold">Design</th>
                      <th className="px-5 py-4 font-semibold">Quantity</th>
                      <th className="px-5 py-4 font-semibold">Unit Price</th>
                      <th className="px-5 py-4 font-semibold">Total Price</th>
                      <th className="px-5 py-4 font-semibold">Order Date</th>
                      <th className="px-5 py-4 font-semibold">Delivery</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 font-semibold">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-b border-[#E5DED3] last:border-0 transition hover:bg-[#FDFCFA]"
                      >
                        <td className="px-6 py-4 font-semibold text-[#1C1C1C]">
                          {order.clients?.full_name || "No client"}
                        </td>

                        <td className="px-5 py-4 text-[#77736D]">
                          {order.designs?.name || "No design"}
                        </td>

                        <td className="px-5 py-4">
                          {order.quantity ?? 1}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-[#77736D]">
                          {formatCurrency(order.currency, order.unit_price)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-bold text-[#1C1C1C]">
                          {formatCurrency(order.currency, order.total_price)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-[#77736D]">
                          {order.order_date || "-"}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-[#77736D]">
                          {order.delivery_date || "Not set"}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(order.status)}`}
                          >
                            {order.status?.replace("_", " ") || "Unknown"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              title="Edit order"
                              onClick={() => openEditModal(order)}
                              className="rounded-lg border border-[#E5DED3] p-2 text-[#9A7950] transition hover:bg-[#F5F0E8]"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              title="Delete order"
                              onClick={() => openDeleteModal(order)}
                              className="rounded-lg border border-red-100 p-2 text-red-500 transition hover:bg-red-50"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Add / Edit Order Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/55 p-3 backdrop-blur-[2px] sm:items-center sm:p-6">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">

            <div className="flex items-start justify-between border-b border-[#E5DED3] bg-[#FDFCFA] p-5 sm:p-6">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#B89B72]">
                  Fashion Studio
                </p>

                <h2 className="text-xl font-bold text-[#1C1C1C]">
                  {isEditing ? "Edit Order" : "Create New Order"}
                </h2>

                <p className="mt-1 text-sm text-[#77736D]">
                  Enter order and delivery information.
                </p>
              </div>

              <button
                type="button"
                onClick={closeOrderModal}
                disabled={saving}
                className="rounded-xl p-2 text-[#77736D] transition hover:bg-[#F5F0E8] disabled:opacity-50"
                aria-label="Close order modal"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="max-h-[65vh] space-y-5 overflow-y-auto p-5 sm:p-6">

                {error && (
                  <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
                    {error}
                  </div>
                )}

                {/* Client and Design */}
                <div className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#1C1C1C]">
                      Client *
                    </label>

                    <select
                      name="client_id"
                      value={formData.client_id}
                      onChange={handleClientChange}
                      required
                      className="w-full rounded-xl border border-[#E5DED3] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#B89B72] focus:ring-2 focus:ring-[#B89B72]/10"
                    >
                      <option value="">Select client</option>

                      {clients.map((client) => (
                        <option key={client.id} value={client.id}>
                          {client.full_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#1C1C1C]">
                      Design *
                    </label>

                    <select
                      name="design_id"
                      value={formData.design_id}
                      onChange={handleDesignChange}
                      required
                      className="w-full rounded-xl border border-[#E5DED3] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#B89B72] focus:ring-2 focus:ring-[#B89B72]/10"
                    >
                      <option value="">Select design</option>

                      {designs.map((design) => (
                        <option key={design.id} value={design.id}>
                          {design.name} - {formData.currency}{" "}
                          {Number(design.price || 0).toFixed(2)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#1C1C1C]">
                      Measurement
                      <span className="ml-1 font-normal text-[#999187]">
                        (Optional)
                      </span>
                    </label>

                    <select
                      name="measurement_id"
                      value={formData.measurement_id}
                      onChange={handleChange}
                      disabled={!formData.client_id}
                      className="w-full rounded-xl border border-[#E5DED3] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#B89B72] disabled:cursor-not-allowed disabled:bg-gray-100"
                    >
                      <option value="">
                        {formData.client_id
                          ? "Select measurement"
                          : "Select a client first"}
                      </option>

                      {measurements.map((measurement) => (
                        <option key={measurement.id} value={measurement.id}>
                          {new Date(
                            measurement.recorded_at
                          ).toLocaleDateString()}{" "}
                          - {measurement.unit}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Dates */}
                <div>
                  <h3 className="mb-3 text-sm font-bold text-[#1C1C1C]">
                    Order Schedule
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                        Order Date *
                      </label>

                      <input
                        type="date"
                        name="order_date"
                        value={formData.order_date}
                        onChange={handleChange}
                        required
                        className="w-full rounded-xl border border-[#E5DED3] px-3 py-3 text-sm outline-none transition focus:border-[#B89B72]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                        Delivery Date
                      </label>

                      <input
                        type="date"
                        name="delivery_date"
                        value={formData.delivery_date}
                        onChange={handleChange}
                        min={formData.order_date}
                        className="w-full rounded-xl border border-[#E5DED3] px-3 py-3 text-sm outline-none transition focus:border-[#B89B72]"
                      />
                    </div>
                  </div>
                </div>

                {/* Pricing */}
                <div>
                  <h3 className="mb-3 text-sm font-bold text-[#1C1C1C]">
                    Order Pricing
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                        Quantity *
                      </label>

                      <input
                        type="number"
                        name="quantity"
                        min="1"
                        step="1"
                        value={formData.quantity}
                        onChange={handleChange}
                        required
                        className="w-full rounded-xl border border-[#E5DED3] px-4 py-3 text-sm outline-none transition focus:border-[#B89B72]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                        Unit Price *
                      </label>

                      <input
                        type="number"
                        name="unit_price"
                        min="0"
                        step="0.01"
                        value={formData.unit_price}
                        onChange={handleChange}
                        required
                        className="w-full rounded-xl border border-[#E5DED3] px-4 py-3 text-sm outline-none transition focus:border-[#B89B72]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                        Currency
                      </label>

                      <select
                        name="currency"
                        value={formData.currency}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-[#E5DED3] px-4 py-3 text-sm outline-none transition focus:border-[#B89B72]"
                      >
                        <option value="USD">USD</option>
                        <option value="SOS">SOS</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                        Total Price
                      </label>

                      <div className="flex min-h-[46px] items-center rounded-xl border border-[#E5DED3] bg-[#F5F0E8] px-4 py-3 text-sm font-bold text-[#1C1C1C]">
                        {formatCurrency(
                          formData.currency,
                          Number(formData.quantity) *
                            Number(formData.unit_price)
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1C1C1C]">
                    Order Status
                  </label>

                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#E5DED3] px-4 py-3 text-sm outline-none transition focus:border-[#B89B72]"
                  >
                    {statusOptions.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Notes */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1C1C1C]">
                    Additional Notes
                  </label>

                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Additional order details..."
                    className="w-full resize-y rounded-xl border border-[#E5DED3] px-4 py-3 text-sm outline-none transition placeholder:text-[#AAA298] focus:border-[#B89B72]"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex flex-col-reverse gap-3 border-t border-[#E5DED3] bg-[#FDFCFA] p-5 sm:flex-row sm:justify-end sm:p-6">
                <button
                  type="button"
                  onClick={closeOrderModal}
                  disabled={saving}
                  className="w-full rounded-xl border border-[#E5DED3] px-5 py-3 text-sm font-semibold text-[#77736D] transition hover:bg-[#F5F0E8] disabled:opacity-50 sm:w-auto"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-[#1C1C1C] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#333333] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {saving
                    ? "Saving..."
                    : isEditing
                      ? "Update Order"
                      : "Create Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-red-500">
                  Confirmation
                </p>

                <h2 className="mt-1 text-xl font-bold text-[#1C1C1C]">
                  Delete Order
                </h2>
              </div>

              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleting}
                className="rounded-xl p-2 text-[#77736D] transition hover:bg-[#F5F0E8] disabled:opacity-50"
                aria-label="Close delete modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-6 flex flex-col items-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
                <AlertTriangle size={30} className="text-red-500" />
              </div>

              <h3 className="mb-2 text-lg font-bold text-[#1C1C1C]">
                Are you sure?
              </h3>

              <p className="text-sm leading-6 text-[#77736D]">
                You are about to delete the order for{" "}
                <span className="font-bold text-[#1C1C1C]">
                  {orderToDelete?.clients?.full_name || "this client"}
                </span>
                . This action cannot be undone.
              </p>
            </div>

            {deleteError && (
              <p className="mb-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
                {deleteError}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleting}
                className="w-full rounded-xl border border-[#E5DED3] px-5 py-3 text-sm font-semibold text-[#77736D] transition hover:bg-[#F5F0E8] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                <Trash2 size={16} />
                {deleting ? "Deleting..." : "Delete Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default Orders;
