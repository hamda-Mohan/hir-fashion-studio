
import { useEffect, useState } from "react";

import {
  Plus,
  Search,
  Palette,
  Pencil,
  Trash2,
  X,
  Upload,
  ImageIcon,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";

import {
  getDesigns,
  addDesign,
  updateDesign,
  deleteDesign,
  uploadDesignImage,
  deleteDesignImage,
} from "../lib/designService";

const emptyForm = {
  name: "",
  description: "",
  price: "",
};

function getImagePath(imageUrl) {
  if (!imageUrl) return null;

  const marker = "/storage/v1/object/public/design-images/";
  const imagePath = imageUrl.split(marker)[1];

  return imagePath ? decodeURIComponent(imagePath) : null;
}

function Designs() {
  const [designs, setDesigns] = useState([]);
  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDesign, setEditingDesign] = useState(null);

  const [formData, setFormData] = useState(emptyForm);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch designs
  async function fetchDesigns() {
    try {
      setIsLoading(true);
      setError("");

      const data = await getDesigns();
      setDesigns(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchDesigns();
  }, []);

  // Image preview
  useEffect(() => {
    if (!selectedImage) return;

    const previewUrl = URL.createObjectURL(selectedImage);
    setImagePreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImage]);

  // Search designs
  const filteredDesigns = designs.filter((design) =>
    (design.name || "").toLowerCase().includes(search.toLowerCase())
  );

  // Reset form
  function resetForm() {
    setFormData(emptyForm);
    setSelectedImage(null);
    setImagePreview("");
    setEditingDesign(null);
    setIsModalOpen(false);
    setError("");
  }

  // Open add modal
  function handleOpenAddModal() {
    resetForm();
    setIsModalOpen(true);
  }

  // Open edit modal
  function handleOpenEditModal(design) {
    setEditingDesign(design);

    setFormData({
      name: design.name || "",
      description: design.description || "",
      price: design.price ?? "",
    });

    setSelectedImage(null);
    setImagePreview(design.image_url || "");

    setError("");
    setIsModalOpen(true);
  }

  // Handle input changes
  function handleChange(e) {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Handle image selection
  function handleImageChange(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setSelectedImage(file);
  }

  // Add or update design
  async function handleSubmit(e) {
    e.preventDefault();

    if (!formData.name.trim()) {
      setError("Design name is required.");
      return;
    }

    if (
      formData.price === "" ||
      !Number.isFinite(Number(formData.price)) ||
      Number(formData.price) < 0
    ) {
      setError("Please enter a valid design price.");
      return;
    }

    let uploadedImagePath = null;

    try {
      setIsSaving(true);
      setError("");

      let imageUrl = editingDesign?.image_url || null;

      // Upload new image when selected
      if (selectedImage) {
        const uploadedImage = await uploadDesignImage(selectedImage);

        imageUrl = uploadedImage.image_url;
        uploadedImagePath = uploadedImage.image_path;
      }

      const designData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: Number(formData.price),
        image_url: imageUrl,
      };

      if (editingDesign) {
        const updated = await updateDesign(
          editingDesign.id,
          designData
        );

        setDesigns((previous) =>
          previous.map((item) =>
            item.id === editingDesign.id ? updated : item
          )
        );

        // Delete old image only after successful update
        if (selectedImage && editingDesign.image_url) {
          const oldImagePath = getImagePath(
            editingDesign.image_url
          );

          if (oldImagePath) {
            try {
              await deleteDesignImage(oldImagePath);
            } catch (imageError) {
              console.error(
                "Old image cleanup failed:",
                imageError.message
              );
            }
          }
        }
      } else {
        const created = await addDesign(designData);

        setDesigns((previous) => [
          created,
          ...previous,
        ]);
      }

      resetForm();
    } catch (err) {
      // Clean up newly uploaded image if database save failed
      if (uploadedImagePath) {
        try {
          await deleteDesignImage(uploadedImagePath);
        } catch (cleanupError) {
          console.error(
            "Image cleanup failed:",
            cleanupError.message
          );
        }
      }

      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  // Delete design
  async function handleDelete() {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      setError("");

      const imagePath = getImagePath(
        deleteTarget.image_url
      );

      if (imagePath) {
        await deleteDesignImage(imagePath);
      }

      await deleteDesign(deleteTarget.id);

      setDesigns((previous) =>
        previous.filter(
          (item) => item.id !== deleteTarget.id
        )
      );

      setDeleteTarget(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6">

        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[#1C1C1C] sm:text-2xl">
              Designs
            </h1>

            <p className="mt-1 text-sm text-[#77736D]">
              Manage your fashion design collection
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B89B72] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#a88a62] sm:w-auto"
          >
            <Plus size={18} />
            Add Design
          </button>

        </div>

        {/* Search and Total */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

          <div className="relative w-full sm:max-w-sm">

            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#77736D]"
            />

            <input
              type="text"
              placeholder="Search designs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-[#E5DED3] bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#B89B72] focus:ring-2 focus:ring-[#B89B72]/10"
            />

          </div>

          <p className="text-sm text-[#77736D]">
            Total Designs:{" "}
            <span className="font-semibold text-[#1C1C1C]">
              {designs.length}
            </span>
          </p>

        </div>

        {/* Main Error */}
        {error && !isModalOpen && !deleteTarget && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Designs Content */}
        {isLoading ? (

          <div className="py-16 text-center text-sm text-[#77736D]">
            Loading designs...
          </div>

        ) : filteredDesigns.length === 0 ? (

          <div className="rounded-xl border border-[#E5DED3] bg-white px-4 py-14 text-center sm:py-16">

            <Palette
              size={42}
              className="mx-auto mb-3 text-[#B89B72]"
            />

            <h3 className="font-semibold text-[#1C1C1C]">
              No designs found
            </h3>

            <p className="mt-1 text-sm text-[#77736D]">
              Add your first fashion design to get started.
            </p>

          </div>

        ) : (

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">

            {filteredDesigns.map((design) => (

              <div
                key={design.id}
                className="min-w-0 overflow-hidden rounded-xl border border-[#E5DED3] bg-white transition hover:shadow-md"
              >

                {/* Design Image */}
                <div className="h-56 bg-[#F5F0E8] sm:h-64">

                  {design.image_url ? (

                    <img
                      src={design.image_url}
                      alt={design.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />

                  ) : (

                    <div className="flex h-full flex-col items-center justify-center text-[#B89B72]">

                      <ImageIcon size={42} />

                      <span className="mt-2 text-sm">
                        No image available
                      </span>

                    </div>

                  )}

                </div>

                {/* Design Details */}
                <div className="p-4 sm:p-5">

                  <h3 className="break-words text-base font-semibold text-[#1C1C1C] sm:text-lg">
                    {design.name}
                  </h3>

                  <p className="mt-2 min-h-10 line-clamp-2 text-sm text-[#77736D]">
                    {design.description || "No description available"}
                  </p>

                  <div className="mt-5 flex flex-col gap-4 border-t border-[#E5DED3] pt-4 sm:flex-row sm:items-center sm:justify-between">

                    <span className="text-lg font-semibold text-[#B89B72]">
                      ${Number(design.price).toFixed(2)}
                    </span>

                    <div className="grid grid-cols-2 gap-2">

                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(design)}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-[#E5DED3] px-3 py-2.5 text-sm text-[#77736D] transition hover:bg-[#F5F0E8]"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setError("");
                          setDeleteTarget(design);
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-red-200 px-3 py-2.5 text-sm text-red-500 transition hover:bg-red-50"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>

                    </div>

                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (

        <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/50">

          <div className="flex min-h-full items-start justify-center p-0 sm:items-center sm:p-4">

            <div className="w-full rounded-none bg-white shadow-xl sm:max-w-lg sm:rounded-xl">

              {/* Modal Header */}
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5DED3] bg-white px-4 py-4 sm:px-6">

                <h2 className="text-lg font-semibold text-[#1C1C1C] sm:text-xl">
                  {editingDesign ? "Edit Design" : "Add New Design"}
                </h2>

                <button
                  type="button"
                  onClick={resetForm}
                  disabled={isSaving}
                  aria-label="Close modal"
                  className="rounded-lg p-2 text-[#77736D] transition hover:bg-[#F5F0E8] hover:text-black disabled:opacity-50"
                >
                  <X size={21} />
                </button>

              </div>

              <form
                onSubmit={handleSubmit}
                className="space-y-4 p-4 sm:p-6"
              >

                {/* Design Name */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                    Design Name *
                  </label>

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter design name"
                    required
                    className="w-full rounded-lg border border-[#E5DED3] px-4 py-3 text-sm outline-none transition focus:border-[#B89B72] focus:ring-2 focus:ring-[#B89B72]/10"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                    Description
                  </label>

                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe this design..."
                    rows="3"
                    className="w-full resize-none rounded-lg border border-[#E5DED3] px-4 py-3 text-sm outline-none transition focus:border-[#B89B72] focus:ring-2 focus:ring-[#B89B72]/10"
                  />
                </div>

                {/* Price */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                    Price ($) *
                  </label>

                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    required
                    className="w-full rounded-lg border border-[#E5DED3] px-4 py-3 text-sm outline-none transition focus:border-[#B89B72] focus:ring-2 focus:ring-[#B89B72]/10"
                  />
                </div>

                {/* Image Upload */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                    Design Image
                  </label>

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#E5DED3] p-4 transition hover:border-[#B89B72] sm:p-5">

                    {imagePreview ? (

                      <img
                        src={imagePreview}
                        alt="Design preview"
                        className="h-44 w-full rounded-lg object-cover sm:h-52"
                      />

                    ) : (

                      <>
                        <Upload
                          size={30}
                          className="mb-2 text-[#B89B72]"
                        />

                        <span className="text-center text-sm text-[#77736D]">
                          Click to upload design image
                        </span>

                        <span className="mt-1 text-center text-xs text-[#999]">
                          JPG, PNG or WEBP — Max 5 MB
                        </span>
                      </>

                    )}

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                      className="hidden"
                    />

                  </label>

                  {selectedImage && (
                    <p className="mt-2 break-all text-xs text-[#77736D]">
                      Selected: {selectedImage.name}
                    </p>
                  )}

                  {editingDesign?.image_url && !selectedImage && (
                    <p className="mt-2 text-xs text-[#77736D]">
                      Current image. Select another image to replace it.
                    </p>
                  )}

                </div>

                {/* Modal Error */}
                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    {error}
                  </div>
                )}

                {/* Form Buttons */}
                <div className="flex flex-col-reverse gap-3 border-t border-[#E5DED3] pt-4 sm:flex-row sm:justify-end">

                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={isSaving}
                    className="w-full rounded-lg border border-[#E5DED3] px-5 py-3 text-sm text-[#77736D] transition hover:bg-[#F5F0E8] disabled:opacity-50 sm:w-auto"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-full rounded-lg bg-[#B89B72] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#a88a62] disabled:opacity-60 sm:w-auto"
                  >
                    {isSaving
                      ? "Saving..."
                      : editingDesign
                        ? "Update Design"
                        : "Save Design"}
                  </button>

                </div>

              </form>

            </div>

          </div>

        </div>

      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (

        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">

          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl sm:p-6">

            <div className="mb-4 flex items-center justify-between">

              <h2 className="text-lg font-semibold text-[#1C1C1C]">
                Delete Design
              </h2>

              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(null);
                  setError("");
                }}
                disabled={isDeleting}
                aria-label="Close delete dialog"
                className="rounded-lg p-2 text-[#77736D] transition hover:bg-[#F5F0E8] disabled:opacity-50"
              >
                <X size={21} />
              </button>

            </div>

            <p className="text-sm leading-6 text-[#77736D]">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-[#1C1C1C]">
                {deleteTarget.name}
              </span>
              ? This will also delete its stored image.
            </p>

            {error && (
              <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(null);
                  setError("");
                }}
                disabled={isDeleting}
                className="w-full rounded-lg border border-[#E5DED3] px-5 py-3 text-sm text-[#77736D] transition hover:bg-[#F5F0E8] disabled:opacity-50 sm:w-auto"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="w-full rounded-lg bg-red-500 px-5 py-3 text-sm font-medium text-white transition hover:bg-red-600 disabled:opacity-60 sm:w-auto"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>

            </div>

          </div>

        </div>

      )}

    </DashboardLayout>
  );
}

export default Designs;
