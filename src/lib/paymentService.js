
import { supabase } from "./supabase";

// ==========================================
// 1. GET PAYMENTS
// ==========================================

export async function getPayments() {
  const { data, error } = await supabase
    .from("payments")
    .select(`
      *,
      orders (
        id,
        total_price,
        currency,
        clients (
          id,
          full_name,
          phone
        ),
        designs (
          id,
          name
        )
      )
    `)
    .order("payment_date", { ascending: false });

  if (error) throw error;
  return data;
}

// ==========================================
// 2. GET ORDERS FOR PAYMENT FORM
// ==========================================

export async function getPaymentOrders() {
  const { data, error } = await supabase
    .from("orders")
    .select(`
      id,
      total_price,
      currency,
      status,
      client_id,
      clients (
        id,
        full_name,
        phone
      ),
      designs (
        name
      )
    `)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

// ==========================================
// 3. ADD PAYMENT WITH OVERPAYMENT RPC
// ==========================================

export async function addPayment(paymentData) {
  const {
    order_id,
    amount,
    payment_method,
    payment_date,
    notes,
    overpayment_action,
    refund_method,
  } = paymentData;

  const { data, error } = await supabase.rpc(
    "record_payment_with_overpayment",
    {
      p_order_id: order_id,
      p_amount: Number(amount),
      p_payment_method: payment_method,
      p_payment_date: payment_date || new Date().toISOString(),
      p_notes: notes || null,
      p_overpayment_action: overpayment_action || null,
      p_refund_method: refund_method || payment_method,
    }
  );

  if (error) throw error;

  return data;
}

// ==========================================
// 4. CHECK PAYMENT ADJUSTMENTS
// ==========================================

async function checkPaymentAdjustments(paymentId) {
  const [refundResult, creditResult] = await Promise.all([
    supabase
      .from("refunds")
      .select("id")
      .eq("payment_id", paymentId)
      .limit(1),

    supabase
      .from("customer_credit_transactions")
      .select("id")
      .eq("payment_id", paymentId)
      .limit(1),
  ]);

  if (refundResult.error) throw refundResult.error;
  if (creditResult.error) throw creditResult.error;

  if (
    refundResult.data.length > 0 ||
    creditResult.data.length > 0
  ) {
    throw new Error(
      "This payment has a linked refund or customer credit. It cannot be edited or deleted."
    );
  }
}

// ==========================================
// 5. UPDATE PAYMENT
// ==========================================

export async function updatePayment(id, paymentData) {
  await checkPaymentAdjustments(id);

  const { data, error } = await supabase
    .from("payments")
    .update(paymentData)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ==========================================
// 6. DELETE PAYMENT
// ==========================================

export async function deletePayment(id) {
  await checkPaymentAdjustments(id);

  const { error } = await supabase
    .from("payments")
    .delete()
    .eq("id", id);

  if (error) throw error;
}

// ==========================================
// 7. GET CUSTOMER CREDIT TRANSACTIONS
// ==========================================

export async function getCustomerCreditTransactions(clientId) {
  const { data, error } = await supabase
    .from("customer_credit_transactions")
    .select(`
      *,
      clients (
        full_name,
        phone
      ),
      orders (
        id,
        total_price,
        currency
      )
    `)
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

// ==========================================
// 8. GET CUSTOMER CREDIT BALANCE
// ==========================================

export async function getCustomerCreditBalance(
  clientId,
  currency = "USD"
) {
  const { data, error } = await supabase
    .from("customer_credit_transactions")
    .select("transaction_type, amount, currency")
    .eq("client_id", clientId)
    .eq("currency", currency);

  if (error) throw error;

  const balance = (data || []).reduce((total, transaction) => {
    const amount = Number(transaction.amount);

    if (transaction.transaction_type === "credit") {
      return total + amount;
    }

    if (transaction.transaction_type === "debit") {
      return total - amount;
    }

    return total;
  }, 0);

  return Math.max(0, Number(balance.toFixed(2)));
}

// ==========================================
// 9. GET ALL CUSTOMER CREDITS
// ==========================================

export async function getAllCustomerCredits() {
  const { data, error } = await supabase
    .from("customer_credit_transactions")
    .select(`
      *,
      clients (
        id,
        full_name,
        phone
      ),
      orders (
        id,
        total_price,
        currency
      )
    `)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

// ==========================================
// 10. GET REFUNDS
// ==========================================

export async function getRefunds() {
  const { data, error } = await supabase
    .from("refunds")
    .select(`
      *,
      clients (
        id,
        full_name,
        phone
      ),
      orders (
        id,
        total_price,
        currency
      ),
      payments (
        id,
        amount,
        payment_method
      )
    `)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

// ==========================================
// 11. COMPLETE REFUND
// ==========================================

export async function completeRefund(refundId) {
  const { data, error } = await supabase
    .from("refunds")
    .update({
      status: "completed",
      refunded_at: new Date().toISOString(),
    })
    .eq("id", refundId)
    .eq("status", "pending")
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ==========================================
// 12. CANCEL PENDING REFUND
// ==========================================

export async function cancelRefund(refundId) {
  const { data, error } = await supabase
    .from("refunds")
    .update({
      status: "cancelled",
    })
    .eq("id", refundId)
    .eq("status", "pending")
    .select()
    .single();

  if (error) throw error;
  return data;
}
