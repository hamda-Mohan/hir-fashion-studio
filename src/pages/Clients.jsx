
import { useEffect, useState } from "react";

import {
  Search,
  Plus,
  Users,
  X,
  Pencil,
  Trash2,
  AlertTriangle,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";

import {
  getClients,
  addClient,
  updateClient,
  deleteClient,
} from "../lib/clientService";

function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  // Add/Edit modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    email: "",
    address: "",
    notes: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Delete modal
  const [clientToDelete, setClientToDelete] = useState(null);
  const [deletingClientId, setDeletingClientId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  // Reset form
  const resetForm = () => {
    setFormData({
      full_name: "",
      phone: "",
      email: "",
      address: "",
      notes: "",
    });

    setEditingClient(null);
    setFormError("");
  };

  // Fetch clients
  useEffect(() => {
    async function fetchClients() {
      try {
        const data = await getClients();
        setClients(data || []);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchClients();
  }, []);

  // Open Add Modal
  const handleOpenAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleEditClient = (client) => {
    setEditingClient(client);

    setFormData({
      full_name: client.full_name || "",
      phone: client.phone || "",
      email: client.email || "",
      address: client.address || "",
      notes: client.notes || "",
    });

    setFormError("");
    setIsModalOpen(true);
  };

  // Add Client
  const handleAddClient = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);
    setFormError("");

    try {
      const newClient = await addClient({
        full_name: formData.full_name.trim(),
        phone: formData.phone.trim() || null,
        email: formData.email.trim() || null,
        address: formData.address.trim() || null,
        notes: formData.notes.trim() || null,
      });

      setClients((previous) => [newClient, ...previous]);

      resetForm();
      setIsModalOpen(false);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update Client
  const handleUpdateClient = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);
    setFormError("");

    try {
      const updatedClient = await updateClient(
        editingClient.id,
        {
          full_name: formData.full_name.trim(),
          phone: formData.phone.trim() || null,
          email: formData.email.trim() || null,
          address: formData.address.trim() || null,
          notes: formData.notes.trim() || null,
        }
      );

      setClients((previous) =>
        previous.map((client) =>
          client.id === updatedClient.id
            ? updatedClient
            : client
        )
      );

      resetForm();
      setIsModalOpen(false);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Delete Modal
  const handleOpenDeleteModal = (client) => {
    setClientToDelete(client);
    setDeleteError("");
  };

  // Close Delete Modal
  const handleCloseDeleteModal = () => {
    if (deletingClientId) return;

    setClientToDelete(null);
    setDeleteError("");
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!clientToDelete) return;

    setDeletingClientId(clientToDelete.id);
    setDeleteError("");

    try {
      await deleteClient(clientToDelete.id);

      setClients((previous) =>
        previous.filter(
          (client) => client.id !== clientToDelete.id
        )
      );

      setClientToDelete(null);
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setDeletingClientId(null);
    }
  };

  // Search clients
  const filteredClients = clients.filter((client) =>
    `${client.full_name || ""} ${client.phone || ""} ${client.email || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="w-full min-w-0 space-y-6">

        {/* Page Heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div>
            <h1 className="text-xl font-bold text-[#1C1C1C] sm:text-2xl">
              Clients
            </h1>

            <p className="mt-2 text-sm text-[#77736D]">
              Manage your fashion studio clients.
            </p>
          </div>

          {/* Add Client Button */}
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1C1C1C] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#333333] sm:w-auto"
          >
            <Plus size={18} />
            Add New Client
          </button>
        </div>

        {/* Clients List Card */}
        <div className="min-w-0 rounded-xl border border-[#E5DED3] bg-white p-4 sm:p-6">

          {/* Search and Total Clients */}
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#77736D]"
              />

              <input
                type="text"
                placeholder="Search clients..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-[#E5DED3] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#B89B72]"
              />
            </div>

            <p className="text-sm text-[#77736D]">
              Total Clients: {clients.length}
            </p>
          </div>

          {/* Loading */}
          {loading && (
            <p className="py-8 text-center text-[#77736D]">
              Loading clients...
            </p>
          )}

          {/* Error */}
          {error && (
            <p className="break-words py-8 text-center text-red-600">
              {error}
            </p>
          )}

          {/* Clients Table */}
          {!loading && !error && (
            <div className="w-full overflow-x-auto">

              <table className="w-full min-w-[760px] text-left text-sm">

                <thead>
                  <tr className="border-b border-[#E5DED3] text-[#77736D]">
                    <th className="px-3 pb-4">Client Name</th>
                    <th className="px-3 pb-4">Phone</th>
                    <th className="px-3 pb-4">Email</th>
                    <th className="px-3 pb-4">Address</th>
                    <th className="px-3 pb-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredClients.map((client) => (
                    <tr
                      key={client.id}
                      className="border-b border-[#E5DED3] last:border-0"
                    >
                      <td className="px-3 py-4 font-medium text-[#1C1C1C]">
                        {client.full_name}
                      </td>

                      <td className="px-3 py-4">
                        {client.phone || "-"}
                      </td>

                      <td className="px-3 py-4">
                        {client.email || "-"}
                      </td>

                      <td className="px-3 py-4">
                        {client.address || "-"}
                      </td>

                      {/* Actions */}
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-2">

                          <button
                            type="button"
                            onClick={() => handleEditClient(client)}
                            className="flex items-center gap-1.5 rounded-lg border border-[#E5DED3] px-3 py-2 text-xs font-medium text-[#B89B72] transition hover:bg-[#F5F0E8]"
                          >
                            <Pencil size={14} />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenDeleteModal(client)}
                            className="flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-medium text-red-500 transition hover:bg-red-50"
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>

                        </div>
                      </td>
                    </tr>
                  ))}

                  {/* Empty State */}
                  {filteredClients.length === 0 && (
                    <tr>
                      <td
                        colSpan="5"
                        className="py-10 text-center text-[#77736D]"
                      >
                        <Users
                          className="mx-auto mb-2"
                          size={28}
                        />
                        No clients found.
                      </td>
                    </tr>
                  )}
                </tbody>

              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Client Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-3 py-5 sm:items-center sm:p-4">

          <div className="my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:p-6">

            {/* Modal Header */}
            <div className="mb-6 flex items-start justify-between gap-3">

              <div>
                <h2 className="text-lg font-bold text-[#1C1C1C] sm:text-xl">
                  {editingClient
                    ? "Edit Client"
                    : "Add New Client"}
                </h2>

                <p className="mt-1 text-sm text-[#77736D]">
                  {editingClient
                    ? "Update client information below."
                    : "Enter client information below."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (isSubmitting) return;
                  setIsModalOpen(false);
                  resetForm();
                }}
                className="shrink-0 rounded-lg p-2 text-[#77736D] hover:bg-[#F5F0E8]"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            {/* Client Form */}
            <form
              onSubmit={
                editingClient
                  ? handleUpdateClient
                  : handleAddClient
              }
              className="space-y-4"
            >

              {/* Full Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                  Full Name *
                </label>

                <input
                  type="text"
                  required
                  placeholder="Enter client name"
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      full_name: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-[#E5DED3] px-4 py-3 text-sm outline-none focus:border-[#B89B72]"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                  Phone
                </label>

                <input
                  type="tel"
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      phone: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-[#E5DED3] px-4 py-3 text-sm outline-none focus:border-[#B89B72]"
                />
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                  Email
                </label>

                <input
                  type="email"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      email: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-[#E5DED3] px-4 py-3 text-sm outline-none focus:border-[#B89B72]"
                />
              </div>

              {/* Address */}
              <div>
                <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                  Address
                </label>

                <input
                  type="text"
                  placeholder="Enter address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      address: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-[#E5DED3] px-4 py-3 text-sm outline-none focus:border-[#B89B72]"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                  Notes
                </label>

                <textarea
                  rows="3"
                  placeholder="Additional information..."
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      notes: e.target.value,
                    })
                  }
                  className="w-full resize-y rounded-lg border border-[#E5DED3] px-4 py-3 text-sm outline-none focus:border-[#B89B72]"
                />
              </div>

              {/* Form Error */}
              {formError && (
                <p className="break-words rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {formError}
                </p>
              )}

              {/* Form Buttons */}
              <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setIsModalOpen(false);
                    resetForm();
                  }}
                  className="w-full rounded-lg border border-[#E5DED3] px-5 py-3 text-sm font-medium text-[#77736D] hover:bg-[#F5F0E8] disabled:opacity-50 sm:w-auto"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-lg bg-[#1C1C1C] px-5 py-3 text-sm font-medium text-white hover:bg-[#333333] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {isSubmitting
                    ? "Please wait..."
                    : editingClient
                      ? "Update Client"
                      : "Save Client"}
                </button>

              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {clientToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4">

          <div className="my-auto w-full max-w-md rounded-xl bg-white p-4 shadow-xl sm:p-6">

            {/* Delete Modal Header */}
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#1C1C1C] sm:text-xl">
                Delete Client
              </h2>

              <button
                type="button"
                onClick={handleCloseDeleteModal}
                disabled={deletingClientId === clientToDelete.id}
                className="shrink-0 rounded-lg p-2 text-[#77736D] hover:bg-[#F5F0E8] disabled:opacity-50"
                aria-label="Close delete confirmation"
              >
                <X size={20} />
              </button>
            </div>

            {/* Delete Warning */}
            <div className="mb-6 flex flex-col items-center text-center">

              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
                <AlertTriangle
                  size={28}
                  className="text-red-500"
                />
              </div>

              <h3 className="mb-2 text-lg font-semibold text-[#1C1C1C]">
                Are you sure?
              </h3>

              <p className="break-words text-sm leading-6 text-[#77736D]">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-[#1C1C1C]">
                  {clientToDelete.full_name}
                </span>
                ? This action cannot be undone.
              </p>
            </div>

            {/* Delete Error */}
            {deleteError && (
              <p className="mb-4 break-words rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {deleteError}
              </p>
            )}

            {/* Delete Modal Buttons */}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

              <button
                type="button"
                onClick={handleCloseDeleteModal}
                disabled={deletingClientId === clientToDelete.id}
                className="w-full rounded-lg border border-[#E5DED3] px-5 py-3 text-sm font-medium text-[#77736D] hover:bg-[#F5F0E8] disabled:opacity-50 sm:w-auto"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingClientId === clientToDelete.id}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                <Trash2 size={16} />

                {deletingClientId === clientToDelete.id
                  ? "Deleting..."
                  : "Delete"}
              </button>

            </div>
          </div>
        </div>
      )}

    </DashboardLayout>
  );
}

export default Clients;
