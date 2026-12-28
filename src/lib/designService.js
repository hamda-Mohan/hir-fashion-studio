
import { supabase } from "./supabase";

const BUCKET_NAME = "design-images";

// Get all designs
export async function getDesigns() {
  const { data, error } = await supabase
    .from("designs")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

// Upload design image
export async function uploadDesignImage(file) {
  const fileExt = file.name.split(".").pop();
  const fileName = `${crypto.randomUUID()}.${fileExt}`;
  const filePath = fileName;

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) throw error;

  const { data } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return {
    image_url: data.publicUrl,
    image_path: filePath,
  };
}

// Add new design
export async function addDesign(designData) {
  const { data, error } = await supabase
    .from("designs")
    .insert([designData])
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Update design
export async function updateDesign(id, designData) {
  const { data, error } = await supabase
    .from("designs")
    .update(designData)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Delete design image
export async function deleteDesignImage(imagePath) {
  if (!imagePath) return;

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([imagePath]);

  if (error) throw error;
}

// Delete design
export async function deleteDesign(id) {
  const { error } = await supabase
    .from("designs")
    .delete()
    .eq("id", id);

  if (error) throw error;
}
