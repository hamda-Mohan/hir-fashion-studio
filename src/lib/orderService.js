
import { supabase } from "./supabase";

// Get all orders
export async function getOrders() {
  const { data, error } = await supabase
    .from("orders")
    .select(`
      *,
      clients (
        id,
        full_name,
        phone
      ),
      designs (
        id,
        name,
        price,
        image_url
      ),
      measurements (
        id,
        bust,
        waist,
        hips,
        recorded_at
      )
    `)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

// Get clients for order form
export async function getOrderClients() {
  const { data, error } = await supabase
    .from("clients")
    .select("id, full_name")
    .order("full_name", { ascending: true });

  if (error) throw error;
  return data;
}

// Get designs for order form
export async function getOrderDesigns() {
  const { data, error } = await supabase
    .from("designs")
    .select("id, name, price")
    .order("name", { ascending: true });

  if (error) throw error;
  return data;
}

// Get measurements for selected client
export async function getClientMeasurements(clientId) {
  const { data, error } = await supabase
    .from("measurements")
    .select("*")
    .eq("client_id", clientId)
    .order("recorded_at", { ascending: false });

  if (error) throw error;
  return data;
}

// Add order
export async function addOrder(orderData) {
  const { data, error } = await supabase
    .from("orders")
    .insert([orderData])
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Update order
export async function updateOrder(id, orderData) {
  const { data, error } = await supabase
    .from("orders")
    .update(orderData)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Delete order
export async function deleteOrder(id) {
  const { error } = await supabase
    .from("orders")
    .delete()
    .eq("id", id);

  if (error) throw error;
}
