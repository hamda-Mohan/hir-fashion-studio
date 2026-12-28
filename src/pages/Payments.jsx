
import { useEffect, useMemo, useState } from "react";
import {
    Plus,
    Search,
    CreditCard,
    Wallet,
    Pencil,
    Trash2,
    X,
    Loader2,
    CalendarDays,
    Banknote,
    RotateCcw,
    CheckCircle,
    AlertCircle,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";

import {
    getPayments,
    getPaymentOrders,
    addPayment,
    updatePayment,
    deletePayment,
    getRefunds,
    getAllCustomerCredits,
    completeRefund,
    cancelRefund,
} from "../lib/paymentService";

const paymentMethods = [
    { value: "cash", label: "Cash" },
    { value: "evc_plus", label: "EVC Plus" },
    { value: "merchant", label: "Merchant" },
    { value: "edahab", label: "Edahab" },
];

const createEmptyForm = () => ({
    order_id: "",
    amount: "",
    payment_method: "cash",
    payment_date: new Date().toISOString().slice(0, 10),
    notes: "",
    overpayment_action: "",
    refund_method: "cash",
});

function formatMoney(amount, currency = "USD") {
    const safeCurrency = currency?.trim() || "USD";

    try {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: safeCurrency,
        }).format(Number(amount || 0));
    } catch {
        return `${Number(amount || 0).toFixed(2)} ${safeCurrency}`;
    }
}

function formatCurrencyTotals(items, amountKey) {
    const totals = items.reduce((result, item) => {
        const currency = item.currency?.trim() || "USD";

        result[currency] =
            (result[currency] || 0) + Number(item[amountKey] || 0);

        return result;
    }, {});

    const entries = Object.entries(totals);

    if (entries.length === 0) return formatMoney(0, "USD");

    return entries
        .map(([currency, amount]) => formatMoney(amount, currency))
        .join(" + ");
}

function getPaymentStatus(totalPaid, totalPrice) {
    const epsilon = 0.000001;

    if (totalPaid <= epsilon) return "Unpaid";
    if (totalPaid < totalPrice - epsilon) return "Partially Paid";
    if (totalPaid <= totalPrice + epsilon) return "Paid";

    return "Overpaid";
}

function statusStyle(status) {
    const styles = {
        Unpaid: "bg-gray-100 text-gray-600",
        "Partially Paid": "bg-amber-100 text-amber-700",
        Paid: "bg-green-100 text-green-700",
        Overpaid: "bg-blue-100 text-blue-700",
        pending: "bg-amber-100 text-amber-700",
        completed: "bg-green-100 text-green-700",
        cancelled: "bg-gray-100 text-gray-600",
    };

    return styles[status] || "bg-gray-100 text-gray-600";
}

function getOrderName(order) {
    return `${order?.clients?.full_name || "Unknown Client"} - ${
        order?.designs?.name || "No Design"
    }`;
}

function getMethodName(value) {
    return (
        paymentMethods.find((method) => method.value === value)?.label ||
        value ||
        "Unknown"
    );
}

function Payments() {
    const [payments, setPayments] = useState([]);
    const [orders, setOrders] = useState([]);
    const [refunds, setRefunds] = useState([]);
    const [credits, setCredits] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [editingPayment, setEditingPayment] = useState(null);
    const [deletingPayment, setDeletingPayment] = useState(null);
    const [refundAction, setRefundAction] = useState(null);

    const [form, setForm] = useState(createEmptyForm);

    // ==========================================
    // LOAD DATA
    // ==========================================

    async function loadData() {
        try {
            setLoading(true);
            setError("");

            const [
                paymentData,
                orderData,
                refundData,
                creditData,
            ] = await Promise.all([
                getPayments(),
                getPaymentOrders(),
                getRefunds(),
                getAllCustomerCredits(),
            ]);

            setPayments(paymentData || []);
            setOrders(orderData || []);
            setRefunds(refundData || []);
            setCredits(creditData || []);
        } catch (err) {
            console.error("Payments loading error:", err);
            setError(err.message || "Failed to load payment data.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadData();
    }, []);

    // ==========================================
    // ORDER PAYMENT SUMMARIES
    // ==========================================

    const orderSummaries = useMemo(() => {
        return orders.map((order) => {
            const relatedPayments = payments.filter(
                (payment) => payment.order_id === order.id
            );

            const grossPayments = relatedPayments.reduce(
                (sum, payment) => sum + Number(payment.amount || 0),
                0
            );

            const orderCredits = credits
                .filter(
                    (item) =>
                        item.order_id === order.id &&
                        item.transaction_type === "credit"
                )
                .reduce(
                    (sum, item) => sum + Number(item.amount || 0),
                    0
                );

            const orderDebits = credits
                .filter(
                    (item) =>
                        item.order_id === order.id &&
                        item.transaction_type === "debit"
                )
                .reduce(
                    (sum, item) => sum + Number(item.amount || 0),
                    0
                );

            const orderRefunds = refunds
                .filter(
                    (item) =>
                        item.order_id === order.id &&
                        ["pending", "completed"].includes(item.status)
                )
                .reduce(
                    (sum, item) => sum + Number(item.amount || 0),
                    0
                );

            const totalPaid =
                grossPayments - orderCredits + orderDebits - orderRefunds;

            const totalPrice = Number(order.total_price || 0);
            const balance = totalPrice - totalPaid;

            return {
                ...order,
                grossPayments,
                totalPaid,
                balance,
                paymentStatus: getPaymentStatus(totalPaid, totalPrice),
            };
        });
    }, [orders, payments, credits, refunds]);

    // ==========================================
    // REVENUE CALCULATION
    // ==========================================

    const revenueItems = useMemo(() => {
        return payments.map((payment) => {
            const completedRefunds = refunds
                .filter(
                    (refund) =>
                        refund.payment_id === payment.id &&
                        refund.status === "completed"
                )
                .reduce(
                    (sum, refund) => sum + Number(refund.amount || 0),
                    0
                );

            return {
                amount: Math.max(
                    Number(payment.amount || 0) - completedRefunds,
                    0
                ),
                currency: payment.orders?.currency || "USD",
            };
        });
    }, [payments, refunds]);

    const outstandingItems = useMemo(() => {
        return orderSummaries
            .filter((order) => order.status !== "cancelled")
            .map((order) => ({
                amount: Math.max(order.balance, 0),
                currency: order.currency || "USD",
            }));
    }, [orderSummaries]);

    const totalTransactions = payments.length;

    const paidOrders = orderSummaries.filter(
        (order) =>
            order.status !== "cancelled" &&
            order.paymentStatus === "Paid"
    ).length;

    const pendingRefunds = refunds.filter(
        (refund) => refund.status === "pending"
    ).length;

    // ==========================================
    // SEARCH
    // ==========================================

    const filteredPayments = payments.filter((payment) => {
        const searchValue = search.toLowerCase();

        const clientName =
            payment.orders?.clients?.full_name?.toLowerCase() || "";

        const designName =
            payment.orders?.designs?.name?.toLowerCase() || "";

        const method = getMethodName(
            payment.payment_method
        ).toLowerCase();

        return (
            clientName.includes(searchValue) ||
            designName.includes(searchValue) ||
            method.includes(searchValue)
        );
    });

    // ==========================================
    // FORM HELPERS
    // ==========================================

    function resetForm() {
        setForm(createEmptyForm());
        setEditingPayment(null);
        setShowModal(false);
        setError("");
    }

    function openAddModal() {
        setEditingPayment(null);
        setForm(createEmptyForm());
        setError("");
        setShowModal(true);
    }

    function openEditModal(payment) {
        setEditingPayment(payment);

        setForm({
            order_id: payment.order_id || "",
            amount: String(payment.amount || ""),
            payment_method: payment.payment_method || "cash",
            payment_date: payment.payment_date
                ? payment.payment_date.slice(0, 10)
                : "",
            notes: payment.notes || "",
            overpayment_action: "",
            refund_method: "cash",
        });

        setError("");
        setShowModal(true);
    }

    function handleChange(event) {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    const selectedOrder = orderSummaries.find(
        (order) => order.id === form.order_id
    );

    const selectedOrderBalance = selectedOrder
        ? selectedOrder.balance +
          (editingPayment &&
          editingPayment.order_id === selectedOrder.id
              ? Number(editingPayment.amount || 0)
              : 0)
        : 0;

    const enteredAmount = Number(form.amount || 0);

    const overpaymentAmount = Math.max(
        enteredAmount - selectedOrderBalance,
        0
    );

    const hasOverpayment =
        !editingPayment &&
        selectedOrder &&
        enteredAmount > selectedOrderBalance + 0.000001;

    // ==========================================
    // SAVE PAYMENT
    // ==========================================

    async function handleSubmit(event) {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");

            const amount = Number(form.amount);

            if (!form.order_id) {
                throw new Error("Please select an order.");
            }

            if (!Number.isFinite(amount) || amount <= 0) {
                throw new Error(
                    "Payment amount must be greater than zero."
                );
            }

            if (!form.payment_date) {
                throw new Error("Please select payment date.");
            }

            if (!selectedOrder) {
                throw new Error("Selected order was not found.");
            }

            if (selectedOrder.status === "cancelled") {
                throw new Error(
                    "Cannot add payment to a cancelled order."
                );
            }

            if (
                editingPayment &&
                amount > selectedOrderBalance + 0.000001
            ) {
                throw new Error(
                    "Edited payment cannot exceed the remaining order balance."
                );
            }

            if (
                hasOverpayment &&
                !["credit", "refund"].includes(form.overpayment_action)
            ) {
                throw new Error(
                    "Please choose Customer Credit or Refund for the extra amount."
                );
            }

            const paymentData = {
                order_id: form.order_id,
                amount,
                payment_method: form.payment_method,
                payment_date: new Date(
                    `${form.payment_date}T12:00:00`
                ).toISOString(),
                notes: form.notes.trim() || null,
            };

            if (editingPayment) {
                await updatePayment(editingPayment.id, paymentData);
            } else {
                await addPayment({
                    ...paymentData,
                    overpayment_action: hasOverpayment
                        ? form.overpayment_action
                        : null,
                    refund_method:
                        form.overpayment_action === "refund"
                            ? form.refund_method
                            : form.payment_method,
                });
            }

            resetForm();
            await loadData();
        } catch (err) {
            console.error("Payment save error:", err);
            setError(err.message || "Failed to save payment.");
        } finally {
            setSaving(false);
        }
    }

    // ==========================================
    // DELETE PAYMENT
    // ==========================================

    async function handleDelete() {
        if (!deletingPayment) return;

        try {
            setSaving(true);
            setError("");

            await deletePayment(deletingPayment.id);

            setDeletingPayment(null);
            await loadData();
        } catch (err) {
            console.error("Payment delete error:", err);
            setError(err.message || "Failed to delete payment.");
        } finally {
            setSaving(false);
        }
    }

    // ==========================================
    // REFUND MANAGEMENT
    // ==========================================

    async function handleRefundAction() {
        if (!refundAction) return;

        try {
            setSaving(true);
            setError("");

            if (refundAction.type === "complete") {
                await completeRefund(refundAction.refund.id);
            } else {
                await cancelRefund(refundAction.refund.id);
            }

            setRefundAction(null);
            await loadData();
        } catch (err) {
            console.error("Refund action error:", err);
            setError(err.message || "Failed to update refund.");
        } finally {
            setSaving(false);
        }
    }

    // ==========================================
    // UI
    // ==========================================

    return (
        <DashboardLayout>
            <div className="min-w-0 space-y-5 sm:space-y-6">

                {/* PAGE HEADER */}

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-xl font-semibold text-[#1C1C1C] sm:text-2xl">
                            Payments
                        </h1>

                        <p className="mt-1 text-sm text-[#77736D]">
                            Manage customer payments, credits, refunds and balances.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openAddModal}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1C1C1C] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#333333] sm:w-auto"
                    >
                        <Plus size={18} />
                        Add Payment
                    </button>
                </div>

                {/* PAGE ERROR */}

                {error && !showModal && !deletingPayment && !refundAction && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {/* SUMMARY CARDS */}

                <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">

                    <div className="min-w-0 rounded-xl border border-[#E5DED3] bg-white p-3 sm:p-5">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-[#77736D] sm:text-sm">
                                Total Revenue
                            </p>
                            <Wallet className="shrink-0 text-[#B89B72]" size={20} />
                        </div>

                        <h2 className="mt-3 break-words text-base font-semibold leading-snug text-[#1C1C1C] sm:text-xl">
                            {formatCurrencyTotals(revenueItems, "amount")}
                        </h2>

                        <p className="mt-2 text-[11px] text-[#77736D] sm:text-xs">
                            Payments received less completed refunds
                        </p>
                    </div>

                    <div className="min-w-0 rounded-xl border border-[#E5DED3] bg-white p-3 sm:p-5">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-[#77736D] sm:text-sm">
                                Transactions
                            </p>
                            <CreditCard className="shrink-0 text-[#B89B72]" size={20} />
                        </div>

                        <h2 className="mt-3 text-xl font-semibold text-[#1C1C1C] sm:text-2xl">
                            {totalTransactions}
                        </h2>

                        <p className="mt-2 text-[11px] text-[#77736D] sm:text-xs">
                            Total payment records
                        </p>
                    </div>

                    <div className="min-w-0 rounded-xl border border-[#E5DED3] bg-white p-3 sm:p-5">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-[#77736D] sm:text-sm">
                                Outstanding
                            </p>
                            <Banknote className="shrink-0 text-[#B89B72]" size={20} />
                        </div>

                        <h2 className="mt-3 break-words text-base font-semibold leading-snug text-[#1C1C1C] sm:text-xl">
                            {formatCurrencyTotals(outstandingItems, "amount")}
                        </h2>

                        <p className="mt-2 text-[11px] text-[#77736D] sm:text-xs">
                            Remaining amount to collect
                        </p>
                    </div>

                    <div className="min-w-0 rounded-xl border border-[#E5DED3] bg-white p-3 sm:p-5">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-[#77736D] sm:text-sm">
                                Paid Orders
                            </p>
                            <CreditCard className="shrink-0 text-[#B89B72]" size={20} />
                        </div>

                        <h2 className="mt-3 text-xl font-semibold text-[#1C1C1C] sm:text-2xl">
                            {paidOrders}
                        </h2>

                        <p className="mt-2 text-[11px] text-[#77736D] sm:text-xs">
                            Fully paid orders
                        </p>
                    </div>

                </div>

                {/* ORDER PAYMENT SUMMARY */}

                <section className="overflow-hidden rounded-xl border border-[#E5DED3] bg-white">
                    <div className="border-b border-[#E5DED3] p-4 sm:p-5">
                        <h2 className="font-semibold text-[#1C1C1C]">
                            Order Payment Summary
                        </h2>

                        <p className="mt-1 text-sm text-[#77736D]">
                            Balances include customer credits applied and refunds.
                        </p>
                    </div>

                    {loading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="animate-spin text-[#B89B72]" size={28} />
                        </div>
                    ) : (
                        <>
                            <div className="divide-y divide-[#E5DED3] lg:hidden">
                                {orderSummaries.length === 0 ? (
                                    <div className="px-5 py-10 text-center text-sm text-[#77736D]">
                                        No orders found. Create an order first.
                                    </div>
                                ) : (
                                    orderSummaries.map((order) => (
                                        <div key={order.id} className="space-y-3 p-4">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="break-words text-sm font-semibold text-[#1C1C1C]">
                                                        {getOrderName(order)}
                                                    </p>

                                                    <p className="mt-1 text-xs text-[#77736D]">
                                                        Order #{order.id.slice(0, 8)}
                                                    </p>
                                                </div>

                                                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${statusStyle(order.paymentStatus)}`}>
                                                    {order.paymentStatus}
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-3 gap-2">
                                                <div className="min-w-0 rounded-lg bg-[#F5F0E8] p-2.5">
                                                    <p className="text-[10px] text-[#77736D] sm:text-xs">
                                                        Order Total
                                                    </p>
                                                    <p className="mt-1 break-words text-xs font-semibold text-[#1C1C1C]">
                                                        {formatMoney(order.total_price, order.currency)}
                                                    </p>
                                                </div>

                                                <div className="min-w-0 rounded-lg bg-[#F5F0E8] p-2.5">
                                                    <p className="text-[10px] text-[#77736D] sm:text-xs">
                                                        Applied
                                                    </p>
                                                    <p className="mt-1 break-words text-xs font-semibold text-green-700">
                                                        {formatMoney(order.totalPaid, order.currency)}
                                                    </p>
                                                </div>

                                                <div className="min-w-0 rounded-lg bg-[#F5F0E8] p-2.5">
                                                    <p className="text-[10px] text-[#77736D] sm:text-xs">
                                                        Balance
                                                    </p>
                                                    <p className="mt-1 break-words text-xs font-semibold text-[#1C1C1C]">
                                                        {formatMoney(order.balance, order.currency)}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="hidden overflow-x-auto lg:block">
                                <table className="w-full min-w-[850px] text-left text-sm">
                                    <thead className="bg-[#F5F0E8] text-[#77736D]">
                                        <tr>
                                            <th className="px-5 py-4 font-medium">Order / Client</th>
                                            <th className="px-5 py-4 font-medium">Total Price</th>
                                            <th className="px-5 py-4 font-medium">Applied</th>
                                            <th className="px-5 py-4 font-medium">Balance</th>
                                            <th className="px-5 py-4 font-medium">Payment Status</th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-[#E5DED3]">
                                        {orderSummaries.length === 0 ? (
                                            <tr>
                                                <td colSpan="5" className="px-5 py-10 text-center text-[#77736D]">
                                                    No orders found. Create an order first.
                                                </td>
                                            </tr>
                                        ) : (
                                            orderSummaries.map((order) => (
                                                <tr key={order.id} className="hover:bg-[#FAF8F5]">
                                                    <td className="px-5 py-4">
                                                        <p className="font-medium text-[#1C1C1C]">
                                                            {getOrderName(order)}
                                                        </p>
                                                        <p className="mt-1 text-xs text-[#77736D]">
                                                            {order.id.slice(0, 8)}
                                                        </p>
                                                    </td>

                                                    <td className="px-5 py-4 font-medium text-[#1C1C1C]">
                                                        {formatMoney(order.total_price, order.currency)}
                                                    </td>

                                                    <td className="px-5 py-4 text-green-700">
                                                        {formatMoney(order.totalPaid, order.currency)}
                                                    </td>

                                                    <td className="px-5 py-4 font-medium text-[#1C1C1C]">
                                                        {formatMoney(order.balance, order.currency)}
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle(order.paymentStatus)}`}>
                                                            {order.paymentStatus}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </section>

                {/* PAYMENT TRANSACTIONS */}

                <section className="overflow-hidden rounded-xl border border-[#E5DED3] bg-white">
                    <div className="flex flex-col gap-4 border-b border-[#E5DED3] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="font-semibold text-[#1C1C1C]">
                                Payment Transactions
                            </h2>

                            <p className="mt-1 text-sm text-[#77736D]">
                                View and manage individual payments.
                            </p>
                        </div>

                        <div className="relative w-full lg:max-w-xs">
                            <Search
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#77736D]"
                                size={17}
                            />

                            <input
                                type="text"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search client, design or method..."
                                className="w-full rounded-lg border border-[#E5DED3] py-3 pl-10 pr-3 text-sm outline-none transition focus:border-[#B89B72]"
                            />
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="animate-spin text-[#B89B72]" size={28} />
                        </div>
                    ) : (
                        <>
                            <div className="divide-y divide-[#E5DED3] lg:hidden">
                                {filteredPayments.length === 0 ? (
                                    <div className="px-5 py-10 text-center text-sm text-[#77736D]">
                                        No payment transactions found.
                                    </div>
                                ) : (
                                    filteredPayments.map((payment) => (
                                        <div key={payment.id} className="space-y-3 p-4">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="break-words text-sm font-semibold text-[#1C1C1C]">
                                                        {payment.orders?.clients?.full_name || "Unknown Client"}
                                                    </p>

                                                    <p className="mt-1 break-words text-xs text-[#77736D]">
                                                        {payment.orders?.designs?.name || "No Design"}
                                                    </p>
                                                </div>

                                                <p className="shrink-0 text-sm font-semibold text-[#1C1C1C]">
                                                    {formatMoney(payment.amount, payment.orders?.currency)}
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                                <span className="rounded-full bg-[#F5F0E8] px-3 py-1.5 font-medium text-[#1C1C1C]">
                                                    {getMethodName(payment.payment_method)}
                                                </span>

                                                <span className="flex items-center gap-1 text-[#77736D]">
                                                    <CalendarDays size={13} />
                                                    {new Date(payment.payment_date).toLocaleDateString()}
                                                </span>
                                            </div>

                                            {payment.notes && (
                                                <p className="break-words text-xs text-[#77736D]">
                                                    Notes: {payment.notes}
                                                </p>
                                            )}

                                            <div className="flex items-center gap-4 border-t border-[#E5DED3] pt-3">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(payment)}
                                                    className="flex items-center gap-1.5 text-sm font-medium text-[#B89B72] hover:text-[#1C1C1C]"
                                                >
                                                    <Pencil size={15} />
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setError("");
                                                        setDeletingPayment(payment);
                                                    }}
                                                    className="flex items-center gap-1.5 text-sm font-medium text-red-500 hover:text-red-700"
                                                >
                                                    <Trash2 size={15} />
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="hidden overflow-x-auto lg:block">
                                <table className="w-full min-w-[950px] text-left text-sm">
                                    <thead className="bg-[#F5F0E8] text-[#77736D]">
                                        <tr>
                                            <th className="px-5 py-4 font-medium">Client / Design</th>
                                            <th className="px-5 py-4 font-medium">Amount</th>
                                            <th className="px-5 py-4 font-medium">Method</th>
                                            <th className="px-5 py-4 font-medium">Date</th>
                                            <th className="px-5 py-4 font-medium">Notes</th>
                                            <th className="px-5 py-4 font-medium">Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-[#E5DED3]">
                                        {filteredPayments.length === 0 ? (
                                            <tr>
                                                <td colSpan="6" className="px-5 py-10 text-center text-[#77736D]">
                                                    No payment transactions found.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredPayments.map((payment) => (
                                                <tr key={payment.id} className="hover:bg-[#FAF8F5]">
                                                    <td className="px-5 py-4">
                                                        <p className="font-medium text-[#1C1C1C]">
                                                            {payment.orders?.clients?.full_name || "Unknown Client"}
                                                        </p>

                                                        <p className="mt-1 text-xs text-[#77736D]">
                                                            {payment.orders?.designs?.name || "No Design"}
                                                        </p>
                                                    </td>

                                                    <td className="px-5 py-4 font-semibold text-[#1C1C1C]">
                                                        {formatMoney(payment.amount, payment.orders?.currency)}
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        {getMethodName(payment.payment_method)}
                                                    </td>

                                                    <td className="px-5 py-4 text-[#77736D]">
                                                        {new Date(payment.payment_date).toLocaleDateString()}
                                                    </td>

                                                    <td className="max-w-45 truncate px-5 py-4 text-[#77736D]">
                                                        {payment.notes || "—"}
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditModal(payment)}
                                                                className="flex items-center gap-1 text-[#B89B72] hover:text-[#1C1C1C]"
                                                            >
                                                                <Pencil size={15} />
                                                                Edit
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setError("");
                                                                    setDeletingPayment(payment);
                                                                }}
                                                                className="flex items-center gap-1 text-red-500 hover:text-red-700"
                                                            >
                                                                <Trash2 size={15} />
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </section>

                {/* REFUND MANAGEMENT */}

                <section className="overflow-hidden rounded-xl border border-[#E5DED3] bg-white">
                    <div className="flex flex-col gap-3 border-b border-[#E5DED3] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                        <div>
                            <div className="flex items-center gap-2">
                                <RotateCcw size={19} className="text-[#B89B72]" />
                                <h2 className="font-semibold text-[#1C1C1C]">
                                    Refund Management
                                </h2>
                            </div>

                            <p className="mt-1 text-sm text-[#77736D]">
                                Track and manage customer refunds.
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-700">
                                {pendingRefunds} Pending
                            </span>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="animate-spin text-[#B89B72]" size={28} />
                        </div>
                    ) : refunds.length === 0 ? (
                        <div className="px-5 py-12 text-center">
                            <RotateCcw className="mx-auto text-[#B89B72]" size={30} />
                            <p className="mt-3 text-sm font-medium text-[#1C1C1C]">
                                No refunds found
                            </p>
                            <p className="mt-1 text-xs text-[#77736D]">
                                Refund records will appear here when they are created.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* MOBILE REFUND CARDS */}

                            <div className="divide-y divide-[#E5DED3] lg:hidden">
                                {refunds.map((refund) => (
                                    <div key={refund.id} className="space-y-3 p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="break-words text-sm font-semibold text-[#1C1C1C]">
                                                    {refund.clients?.full_name || "Unknown Client"}
                                                </p>

                                                <p className="mt-1 text-xs text-[#77736D]">
                                                    Order #{refund.order_id?.slice(0, 8)}
                                                </p>
                                            </div>

                                            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${statusStyle(refund.status)}`}>
                                                {refund.status}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="rounded-lg bg-[#F5F0E8] p-3">
                                                <p className="text-xs text-[#77736D]">
                                                    Refund Amount
                                                </p>
                                                <p className="mt-1 font-semibold text-[#1C1C1C]">
                                                    {formatMoney(refund.amount, refund.currency)}
                                                </p>
                                            </div>

                                            <div className="rounded-lg bg-[#F5F0E8] p-3">
                                                <p className="text-xs text-[#77736D]">
                                                    Refund Method
                                                </p>
                                                <p className="mt-1 text-sm font-medium text-[#1C1C1C]">
                                                    {getMethodName(refund.refund_method)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#77736D]">
                                            <CalendarDays size={13} />
                                            Created: {new Date(refund.created_at).toLocaleDateString()}
                                        </div>

                                        {refund.notes && (
                                            <p className="break-words text-xs text-[#77736D]">
                                                Notes: {refund.notes}
                                            </p>
                                        )}

                                        {refund.status === "pending" && (
                                            <div className="flex flex-col gap-2 border-t border-[#E5DED3] pt-3 sm:flex-row">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setError("");
                                                        setRefundAction({
                                                            type: "complete",
                                                            refund,
                                                        });
                                                    }}
                                                    className="flex items-center justify-center gap-2 rounded-lg bg-green-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-800"
                                                >
                                                    <CheckCircle size={16} />
                                                    Mark Completed
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setError("");
                                                        setRefundAction({
                                                            type: "cancel",
                                                            refund,
                                                        });
                                                    }}
                                                    className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                                                >
                                                    Cancel Refund
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* DESKTOP REFUND TABLE */}

                            <div className="hidden overflow-x-auto lg:block">
                                <table className="w-full min-w-[950px] text-left text-sm">
                                    <thead className="bg-[#F5F0E8] text-[#77736D]">
                                        <tr>
                                            <th className="px-5 py-4 font-medium">Client</th>
                                            <th className="px-5 py-4 font-medium">Order</th>
                                            <th className="px-5 py-4 font-medium">Amount</th>
                                            <th className="px-5 py-4 font-medium">Method</th>
                                            <th className="px-5 py-4 font-medium">Date</th>
                                            <th className="px-5 py-4 font-medium">Status</th>
                                            <th className="px-5 py-4 font-medium">Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-[#E5DED3]">
                                        {refunds.map((refund) => (
                                            <tr key={refund.id} className="hover:bg-[#FAF8F5]">
                                                <td className="px-5 py-4 font-medium text-[#1C1C1C]">
                                                    {refund.clients?.full_name || "Unknown Client"}
                                                </td>

                                                <td className="px-5 py-4 text-[#77736D]">
                                                    #{refund.order_id?.slice(0, 8)}
                                                </td>

                                                <td className="px-5 py-4 font-semibold text-[#1C1C1C]">
                                                    {formatMoney(refund.amount, refund.currency)}
                                                </td>

                                                <td className="px-5 py-4">
                                                    {getMethodName(refund.refund_method)}
                                                </td>

                                                <td className="px-5 py-4 text-[#77736D]">
                                                    {new Date(refund.created_at).toLocaleDateString()}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle(refund.status)}`}>
                                                        {refund.status}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4">
                                                    {refund.status === "pending" ? (
                                                        <div className="flex items-center gap-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setError("");
                                                                    setRefundAction({
                                                                        type: "complete",
                                                                        refund,
                                                                    });
                                                                }}
                                                                className="flex items-center gap-1 text-green-700 hover:text-green-900"
                                                            >
                                                                <CheckCircle size={15} />
                                                                Complete
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setError("");
                                                                    setRefundAction({
                                                                        type: "cancel",
                                                                        refund,
                                                                    });
                                                                }}
                                                                className="text-red-600 hover:text-red-800"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-[#77736D]">
                                                            No actions
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </section>

                {/* ADD / EDIT PAYMENT MODAL */}

                {showModal && (
                    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/50 p-3 sm:items-center sm:p-5">
                        <div className="my-2 flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:my-5 sm:max-h-[calc(100dvh-2.5rem)]">

                            <div className="flex shrink-0 items-center justify-between border-b border-[#E5DED3] p-4 sm:p-5">
                                <div>
                                    <h2 className="text-lg font-semibold text-[#1C1C1C]">
                                        {editingPayment ? "Edit Payment" : "Add Payment"}
                                    </h2>

                                    <p className="mt-1 text-sm text-[#77736D]">
                                        Record a customer payment.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={resetForm}
                                    disabled={saving}
                                    aria-label="Close payment form"
                                    className="rounded-lg p-2 text-[#77736D] hover:bg-[#F5F0E8]"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <form
                                onSubmit={handleSubmit}
                                className="min-h-0 space-y-4 overflow-y-auto p-4 sm:p-5"
                            >
                                {error && (
                                    <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                                        {error}
                                    </div>
                                )}

                                {/* SELECT ORDER */}

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                                        Select Order *
                                    </label>

                                    <select
                                        name="order_id"
                                        value={form.order_id}
                                        onChange={handleChange}
                                        required
                                        className="w-full rounded-lg border border-[#E5DED3] bg-white px-3 py-3 text-sm outline-none transition focus:border-[#B89B72]"
                                    >
                                        <option value="">Choose an order</option>

                                        {orders
                                            .filter((order) => {
                                                const summary = orderSummaries.find(
                                                    (item) => item.id === order.id
                                                );

                                                const isCurrentOrder =
                                                    editingPayment?.order_id === order.id;

                                                if (isCurrentOrder) return true;

                                                return (
                                                    order.status !== "cancelled" &&
                                                    summary &&
                                                    summary.balance > 0.000001
                                                );
                                            })
                                            .map((order) => {
                                                const summary = orderSummaries.find(
                                                    (item) => item.id === order.id
                                                );

                                                return (
                                                    <option key={order.id} value={order.id}>
                                                        {getOrderName(order)} — Balance:{" "}
                                                        {formatMoney(summary?.balance, order.currency)}
                                                    </option>
                                                );
                                            })}
                                    </select>
                                </div>

                                {/* ORDER INFORMATION */}

                                {selectedOrder && (
                                    <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#F5F0E8] p-3 sm:p-4">
                                        <div className="min-w-0">
                                            <p className="text-xs text-[#77736D]">Order Total</p>

                                            <p className="mt-1 break-words text-sm font-semibold text-[#1C1C1C]">
                                                {formatMoney(selectedOrder.total_price, selectedOrder.currency)}
                                            </p>
                                        </div>

                                        <div className="min-w-0">
                                            <p className="text-xs text-[#77736D]">
                                                Remaining Balance
                                            </p>

                                            <p className="mt-1 break-words text-sm font-semibold text-[#B89B72]">
                                                {formatMoney(selectedOrderBalance, selectedOrder.currency)}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* PAYMENT AMOUNT */}

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                                        Payment Amount *
                                    </label>

                                    <input
                                        type="number"
                                        name="amount"
                                        value={form.amount}
                                        onChange={handleChange}
                                        min="0.01"
                                        step="0.01"
                                        required
                                        placeholder="Enter payment amount"
                                        className="w-full rounded-lg border border-[#E5DED3] px-3 py-3 text-sm outline-none transition focus:border-[#B89B72]"
                                    />
                                </div>

                                {/* OVERPAYMENT CHOICE */}

                                {hasOverpayment && (
                                    <div className="space-y-3 rounded-lg border border-[#B89B72]/50 bg-[#F5F0E8] p-4">
                                        <div>
                                            <p className="text-sm font-semibold text-[#1C1C1C]">
                                                Overpayment Detected
                                            </p>

                                            <p className="mt-1 text-sm text-[#77736D]">
                                                Extra amount:{" "}
                                                <strong className="text-[#1C1C1C]">
                                                    {formatMoney(overpaymentAmount, selectedOrder.currency)}
                                                </strong>
                                            </p>

                                            <p className="mt-1 text-xs text-[#77736D]">
                                                Choose how you want to handle the extra money.
                                            </p>
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                                                Overpayment Policy *
                                            </label>

                                            <select
                                                name="overpayment_action"
                                                value={form.overpayment_action}
                                                onChange={handleChange}
                                                required
                                                className="w-full rounded-lg border border-[#E5DED3] bg-white px-3 py-3 text-sm outline-none focus:border-[#B89B72]"
                                            >
                                                <option value="">Choose an option</option>
                                                <option value="credit">Customer Credit</option>
                                                <option value="refund">Refund</option>
                                            </select>
                                        </div>

                                        {form.overpayment_action === "credit" && (
                                            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
                                                The extra amount will be saved as customer credit and can be used for another order.
                                            </div>
                                        )}

                                        {form.overpayment_action === "refund" && (
                                            <div className="space-y-2">
                                                <p className="text-sm font-medium text-[#1C1C1C]">
                                                    Refund Method *
                                                </p>

                                                <select
                                                    name="refund_method"
                                                    value={form.refund_method}
                                                    onChange={handleChange}
                                                    required
                                                    className="w-full rounded-lg border border-[#E5DED3] bg-white px-3 py-3 text-sm outline-none focus:border-[#B89B72]"
                                                >
                                                    {paymentMethods.map((method) => (
                                                        <option key={method.value} value={method.value}>
                                                            {method.label}
                                                        </option>
                                                    ))}
                                                </select>

                                                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                                                    A pending refund will be recorded. Mark it completed after the money has actually been returned.
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* PAYMENT METHOD */}

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                                        Payment Method *
                                    </label>

                                    <select
                                        name="payment_method"
                                        value={form.payment_method}
                                        onChange={handleChange}
                                        required
                                        className="w-full rounded-lg border border-[#E5DED3] bg-white px-3 py-3 text-sm outline-none transition focus:border-[#B89B72]"
                                    >
                                        {paymentMethods.map((method) => (
                                            <option key={method.value} value={method.value}>
                                                {method.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* PAYMENT DATE */}

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                                        Payment Date *
                                    </label>

                                    <div className="relative">
                                        <CalendarDays
                                            size={17}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#77736D]"
                                        />

                                        <input
                                            type="date"
                                            name="payment_date"
                                            value={form.payment_date}
                                            onChange={handleChange}
                                            required
                                            className="w-full rounded-lg border border-[#E5DED3] py-3 pl-10 pr-3 text-sm outline-none transition focus:border-[#B89B72]"
                                        />
                                    </div>
                                </div>

                                {/* NOTES */}

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                                        Notes
                                    </label>

                                    <textarea
                                        name="notes"
                                        value={form.notes}
                                        onChange={handleChange}
                                        rows="3"
                                        placeholder="Additional payment details..."
                                        className="w-full resize-none rounded-lg border border-[#E5DED3] px-3 py-3 text-sm outline-none transition focus:border-[#B89B72]"
                                    />
                                </div>

                                {/* FORM ACTIONS */}

                                <div className="flex flex-col-reverse gap-3 border-t border-[#E5DED3] pt-4 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        disabled={saving}
                                        className="w-full rounded-lg border border-[#E5DED3] px-5 py-3 text-sm font-medium text-[#1C1C1C] hover:bg-[#F5F0E8] disabled:opacity-60 sm:w-auto"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1C1C1C] px-5 py-3 text-sm font-medium text-white hover:bg-[#333333] disabled:opacity-60 sm:w-auto"
                                    >
                                        {saving && (
                                            <Loader2 size={16} className="animate-spin" />
                                        )}

                                        {editingPayment ? "Update Payment" : "Save Payment"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* REFUND CONFIRMATION MODAL */}

                {refundAction && (
                    <div className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
                        <div className="my-auto w-full max-w-md rounded-xl bg-white p-5 shadow-xl sm:p-6">
                            <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full ${
                                refundAction.type === "complete"
                                    ? "bg-green-50 text-green-700"
                                    : "bg-red-50 text-red-600"
                            }`}>
                                {refundAction.type === "complete"
                                    ? <CheckCircle size={23} />
                                    : <AlertCircle size={23} />
                                }
                            </div>

                            <h2 className="text-lg font-semibold text-[#1C1C1C]">
                                {refundAction.type === "complete"
                                    ? "Complete Refund?"
                                    : "Cancel Refund?"
                                }
                            </h2>

                            <p className="mt-2 text-sm leading-relaxed text-[#77736D]">
                                {refundAction.type === "complete"
                                    ? "Only confirm this action after the money has actually been returned to the customer."
                                    : "Are you sure you want to cancel this pending refund?"
                                }
                            </p>

                            <p className="mt-3 font-semibold text-[#1C1C1C]">
                                {formatMoney(
                                    refundAction.refund.amount,
                                    refundAction.refund.currency
                                )}
                            </p>

                            {error && (
                                <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                                    {error}
                                </div>
                            )}

                            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => {
                                        setRefundAction(null);
                                        setError("");
                                    }}
                                    className="w-full rounded-lg border border-[#E5DED3] px-4 py-3 text-sm font-medium text-[#1C1C1C] hover:bg-[#F5F0E8] disabled:opacity-60 sm:w-auto"
                                >
                                    Go Back
                                </button>

                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={handleRefundAction}
                                    className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-medium text-white disabled:opacity-60 sm:w-auto ${
                                        refundAction.type === "complete"
                                            ? "bg-green-700 hover:bg-green-800"
                                            : "bg-red-600 hover:bg-red-700"
                                    }`}
                                >
                                    {saving && (
                                        <Loader2 size={16} className="animate-spin" />
                                    )}
                                    Confirm
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* DELETE CONFIRMATION MODAL */}

                {deletingPayment && (
                    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
                        <div className="my-auto w-full max-w-md rounded-xl bg-white p-5 shadow-xl sm:p-6">
                            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
                                <Trash2 size={22} />
                            </div>

                            <h2 className="text-lg font-semibold text-[#1C1C1C]">
                                Delete Payment?
                            </h2>

                            <p className="mt-2 text-sm leading-relaxed text-[#77736D]">
                                Are you sure you want to delete this payment of{" "}
                                <strong>
                                    {formatMoney(
                                        deletingPayment.amount,
                                        deletingPayment.orders?.currency
                                    )}
                                </strong>
                                ?
                            </p>

                            {error && (
                                <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                                    {error}
                                </div>
                            )}

                            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDeletingPayment(null);
                                        setError("");
                                    }}
                                    disabled={saving}
                                    className="w-full rounded-lg border border-[#E5DED3] px-4 py-3 text-sm font-medium text-[#1C1C1C] hover:bg-[#F5F0E8] disabled:opacity-60 sm:w-auto"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    onClick={handleDelete}
                                    disabled={saving}
                                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 sm:w-auto"
                                >
                                    {saving && (
                                        <Loader2 size={16} className="animate-spin" />
                                    )}
                                    Delete Payment
                                </button>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </DashboardLayout>
    );
}

export default Payments;
