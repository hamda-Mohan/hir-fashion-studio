
import { supabase } from "./supabase";

// Get all measurements with client information
export async function getMeasurements() {
    const { data, error } = await supabase
        .from("measurements")
        .select(`
            *,
            clients (
                id,
                full_name,
                phone
            )
        `)
        .order("recorded_at", { ascending: false });

    if (error) throw error;

    return data;
}

// Get all clients for the client dropdown
export async function getMeasurementClients() {
    const { data, error } = await supabase
        .from("clients")
        .select("id, full_name")
        .order("full_name", { ascending: true });

    if (error) throw error;

    return data;
}

// Add a new measurement
export async function addMeasurement(measurementData) {
    const { data, error } = await supabase
        .from("measurements")
        .insert([measurementData])
        .select()
        .single();

    if (error) throw error;

    return data;
}

// Update an existing measurement
export async function updateMeasurement(id, measurementData) {
    const { data, error } = await supabase
        .from("measurements")
        .update(measurementData)
        .eq("id", id)
        .select()
        .single();

    if (error) throw error;

    return data;
}

// Delete a measurement
export async function deleteMeasurement(id) {
    const { error } = await supabase
        .from("measurements")
        .delete()
        .eq("id", id);

    if (error) throw error;
}
            