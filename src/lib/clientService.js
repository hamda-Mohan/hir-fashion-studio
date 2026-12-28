
// Import Supabase client
import { supabase } from "./supabase";

// Get all clients from the database
export async function getClients() {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data;
}

// Add a new client
export async function addClient(clientData) {
  const { data, error } = await supabase
    .from("clients")
    .insert([clientData])
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Update an existing client
export async function updateClient(id, clientData) {
  const { data, error } = await supabase
    .from("clients")
    .update(clientData)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Delete a client
export async function deleteClient(id) {
  const { error } = await supabase
    .from("clients")
    .delete()
    .eq("id", id);

  if (error) throw error;
}
