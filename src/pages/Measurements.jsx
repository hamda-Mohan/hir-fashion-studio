
import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Ruler,
  X,
  Pencil,
  Trash2,
  AlertTriangle,
  History,
  CalendarDays,
  UserRound,
  Phone,
  ChevronRight,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";

import {
  getMeasurements,
  getMeasurementClients,
  addMeasurement,
  updateMeasurement,
  deleteMeasurement,
} from "../lib/measurementService";

const measurementFields = [
  { name: "Bust", key: "bust" },
  { name: "Chest", key: "chest" },
  { name: "Waist", key: "waist" },
  { name: "Hips", key: "hips" },
  { name: "Shoulder", key: "shoulder" },
  { name: "Sleeve Length", key: "sleeve_length" },
  { name: "Arm Length", key: "arm_length" },
  { name: "Dress Length", key: "dress_length" },
  { name: "Trouser Length", key: "trouser_length" },
  { name: "Neck", key: "neck" },
  { name: "Inseam", key: "inseam" },
];

const emptyForm = {
  client_id: "",
  unit: "cm",
  bust: "",
  chest: "",
  waist: "",
  hips: "",
  shoulder: "",
  sleeve_length: "",
  arm_length: "",
  dress_length: "",
  trouser_length: "",
  neck: "",
  inseam: "",
  notes: "",
};

function Measurements() {
  const [measurements, setMeasurements] = useState([]);
  const [clients, setClients] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMeasurement, setEditingMeasurement] = useState(null);

  const [formData, setFormData] = useState(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [measurementToDelete, setMeasurementToDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const [historyClient, setHistoryClient] = useState(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [measurementData, clientData] = await Promise.all([
          getMeasurements(),
          getMeasurementClients(),
        ]);

        setMeasurements(measurementData);
        setClients(clientData);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const resetForm = () => {
    setFormData({ ...emptyForm });
    setEditingMeasurement(null);
    setFormError("");
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleEditMeasurement = (measurement) => {
    setEditingMeasurement(measurement);

    const updatedForm = {
      client_id: measurement.client_id || "",
      unit: measurement.unit || "cm",
      notes: measurement.notes || "",
    };

    measurementFields.forEach((field) => {
      updatedForm[field.key] = measurement[field.key] ?? "";
    });

    setFormData(updatedForm);
    setFormError("");
    setIsModalOpen(true);
  };

  const handleCloseForm = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    resetForm();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);
    setFormError("");

    const measurementData = {
      client_id: formData.client_id,
      unit: formData.unit,
      notes: formData.notes.trim() || null,
    };

    measurementFields.forEach((field) => {
      const value = formData[field.key];

      measurementData[field.key] =
        value === "" ? null : Number(value);
    });

    try {
      if (editingMeasurement) {
        const updated = await updateMeasurement(
          editingMeasurement.id,
          measurementData
        );

        const client = clients.find(
          (item) => item.id === updated.client_id
        );

        setMeasurements((previous) =>
          previous.map((item) =>
            item.id === updated.id
              ? { ...updated, clients: client }
              : item
          )
        );
      } else {
        const created = await addMeasurement(measurementData);

        const client = clients.find(
          (item) => item.id === created.client_id
        );

        setMeasurements((previous) => [
          { ...created, clients: client },
          ...previous,
        ]);
      }

      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!measurementToDelete) return;

    setDeletingId(measurementToDelete.id);
    setDeleteError("");

    try {
      await deleteMeasurement(measurementToDelete.id);

      setMeasurements((previous) =>
        previous.filter(
          (item) => item.id !== measurementToDelete.id
        )
      );

      setMeasurementToDelete(null);
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenHistory = (client) => {
    if (client) setHistoryClient(client);
  };

  const handleCloseHistory = () => {
    setHistoryClient(null);
  };

  const filteredMeasurements = measurements.filter((item) =>
    (item.clients?.full_name || "")
      .toLowerCase()
      .includes(search.toLowerCase().trim())
  );

  const historyRecords = historyClient
    ? measurements
        .filter((item) => item.client_id === historyClient.id)
        .sort(
          (a, b) =>
            new Date(b.recorded_at) - new Date(a.recorded_at)
        )
    : [];

  const formatDate = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString();
  };

  const getMeasurementValue = (value, unit) => {
    if (value == null) return "—";
    return `${value} ${unit || "cm"}`;
  };

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-[1500px] space-y-6 sm:space-y-8">

        {/* Page Heading */}
        <section className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#B89B72]">
              <Ruler size={15} />
              Fashion Studio
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#1C1C1C] sm:text-3xl">
              Measurements
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#77736D]">
              Manage client body measurements, keep accurate records
              and track measurement history.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1C1C1C] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#333333] active:scale-[0.98] sm:w-auto"
          >
            <Plus size={18} />
            Add Measurement
          </button>
        </section>

        {/* Summary */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-4 rounded-2xl border border-[#E5DED3] bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F5F0E8] text-[#B89B72]">
              <Ruler size={23} />
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#77736D]">
                Total Records
              </p>
              <p className="mt-1 text-2xl font-bold text-[#1C1C1C]">
                {measurements.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-[#E5DED3] bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F5F0E8] text-[#B89B72]">
              <UserRound size={23} />
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#77736D]">
                Registered Clients
              </p>
              <p className="mt-1 text-2xl font-bold text-[#1C1C1C]">
                {clients.length}
              </p>
            </div>
          </div>
        </section>

        {/* Records Section */}
        <section className="overflow-hidden rounded-2xl border border-[#E5DED3] bg-white shadow-sm">

          {/* Section Header */}
          <div className="border-b border-[#E5DED3] p-4 sm:p-6">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-[#1C1C1C]">
                Measurement Records
              </h2>
              <p className="mt-1 text-sm text-[#77736D]">
                View and manage saved client measurements.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-md">
                <Search
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#999187]"
                />

                <input
                  type="text"
                  placeholder="Search client name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-[#E5DED3] bg-[#FDFCFA] py-3 pl-11 pr-4 text-sm text-[#1C1C1C] outline-none transition placeholder:text-[#A49D93] focus:border-[#B89B72] focus:ring-2 focus:ring-[#B89B72]/10"
                />
              </div>

              <p className="text-sm text-[#77736D]">
                Showing{" "}
                <span className="font-semibold text-[#1C1C1C]">
                  {filteredMeasurements.length}
                </span>{" "}
                of {measurements.length} records
              </p>
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-[#77736D]">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E5DED3] border-t-[#B89B72]" />
              <p className="text-sm">Loading measurements...</p>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="m-4 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600 sm:m-6">
              {error}
            </div>
          )}

          {!loading && !error && (
            <>
              {/* Mobile Cards */}
              <div className="grid grid-cols-1 gap-4 p-4 md:hidden">
                {filteredMeasurements.map((item) => (
                  <article
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-[#E5DED3] bg-[#FDFCFA] transition hover:border-[#B89B72]/60"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-[#E5DED3] p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1C1C1C] text-[#B89B72]">
                          <UserRound size={19} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-[#1C1C1C]">
                            {item.clients?.full_name || "Unknown Client"}
                          </h3>

                          <div className="mt-1 flex items-center gap-1.5 text-xs text-[#77736D]">
                            <Phone size={12} />
                            <span>
                              {item.clients?.phone || "No phone"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span className="shrink-0 rounded-lg bg-[#F5F0E8] px-2.5 py-1.5 text-xs font-semibold text-[#8C704C]">
                        {item.unit || "cm"}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 p-4">
                      {[
                        { label: "Bust", value: item.bust },
                        { label: "Waist", value: item.waist },
                        { label: "Hips", value: item.hips },
                      ].map((measurement) => (
                        <div
                          key={measurement.label}
                          className="rounded-xl bg-white p-3 text-center"
                        >
                          <p className="text-[11px] font-medium text-[#77736D]">
                            {measurement.label}
                          </p>
                          <p className="mt-1 text-sm font-bold text-[#1C1C1C]">
                            {measurement.value ?? "—"}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 px-4 pb-4 text-xs text-[#77736D]">
                      <CalendarDays size={14} className="text-[#B89B72]" />
                      {formatDate(item.recorded_at)}
                    </div>

                    <div className="grid grid-cols-3 gap-2 border-t border-[#E5DED3] p-3">
                      <button
                        type="button"
                        onClick={() => handleOpenHistory(item.clients)}
                        disabled={!item.clients}
                        className="flex items-center justify-center gap-1.5 rounded-lg bg-[#F5F0E8] px-2 py-2.5 text-xs font-semibold text-[#1C1C1C] transition hover:bg-[#EAE1D5] disabled:opacity-50"
                      >
                        <History size={14} />
                        History
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEditMeasurement(item)}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-[#E5DED3] bg-white px-2 py-2.5 text-xs font-semibold text-[#9A7950] transition hover:bg-[#F5F0E8]"
                      >
                        <Pencil size={14} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMeasurementToDelete(item);
                          setDeleteError("");
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-red-100 bg-white px-2 py-2.5 text-xs font-semibold text-red-500 transition hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </article>
                ))}

                {filteredMeasurements.length === 0 && (
                  <div className="rounded-xl border border-dashed border-[#E5DED3] px-4 py-12 text-center">
                    <Ruler size={32} className="mx-auto mb-3 text-[#B89B72]" />
                    <p className="font-semibold text-[#1C1C1C]">
                      No measurements found
                    </p>
                    <p className="mt-1 text-sm text-[#77736D]">
                      Try another search or add a new record.
                    </p>
                  </div>
                )}
              </div>

              {/* Tablet and Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-[#FDFCFA]">
                    <tr className="border-b border-[#E5DED3] text-xs uppercase tracking-wider text-[#77736D]">
                      <th className="px-6 py-4 font-semibold">Client</th>
                      <th className="px-5 py-4 font-semibold">Phone</th>
                      <th className="px-5 py-4 font-semibold">Bust</th>
                      <th className="px-5 py-4 font-semibold">Waist</th>
                      <th className="px-5 py-4 font-semibold">Hips</th>
                      <th className="px-5 py-4 font-semibold">Date</th>
                      <th className="px-5 py-4 font-semibold">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredMeasurements.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-[#E5DED3] last:border-0 transition hover:bg-[#FDFCFA]"
                      >
                        <td className="px-6 py-4 font-semibold text-[#1C1C1C]">
                          {item.clients?.full_name || "Unknown"}
                        </td>

                        <td className="px-5 py-4 text-[#77736D]">
                          {item.clients?.phone || "-"}
                        </td>

                        <td className="px-5 py-4 text-[#1C1C1C]">
                          {getMeasurementValue(item.bust, item.unit)}
                        </td>

                        <td className="px-5 py-4 text-[#1C1C1C]">
                          {getMeasurementValue(item.waist, item.unit)}
                        </td>

                        <td className="px-5 py-4 text-[#1C1C1C]">
                          {getMeasurementValue(item.hips, item.unit)}
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap text-[#77736D]">
                          {formatDate(item.recorded_at)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              title="View history"
                              onClick={() => handleOpenHistory(item.clients)}
                              disabled={!item.clients}
                              className="rounded-lg border border-[#E5DED3] p-2 text-[#77736D] transition hover:border-[#B89B72] hover:bg-[#F5F0E8] hover:text-[#1C1C1C] disabled:opacity-50"
                            >
                              <History size={16} />
                            </button>

                            <button
                              type="button"
                              title="Edit measurement"
                              onClick={() => handleEditMeasurement(item)}
                              className="rounded-lg border border-[#E5DED3] p-2 text-[#9A7950] transition hover:bg-[#F5F0E8]"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              title="Delete measurement"
                              onClick={() => {
                                setMeasurementToDelete(item);
                                setDeleteError("");
                              }}
                              className="rounded-lg border border-red-100 p-2 text-red-500 transition hover:bg-red-50"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {filteredMeasurements.length === 0 && (
                      <tr>
                        <td colSpan="7" className="px-6 py-16 text-center">
                          <Ruler
                            size={32}
                            className="mx-auto mb-3 text-[#B89B72]"
                          />
                          <p className="font-semibold text-[#1C1C1C]">
                            No measurements found
                          </p>
                          <p className="mt-1 text-sm text-[#77736D]">
                            Try another search or add a new record.
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/55 p-3 backdrop-blur-[2px] sm:items-center sm:p-6">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E5DED3] bg-[#FDFCFA] p-5 sm:p-6">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#B89B72]">
                  Client Measurements
                </p>

                <h2 className="text-xl font-bold text-[#1C1C1C]">
                  {editingMeasurement
                    ? "Edit Measurement"
                    : "New Measurement"}
                </h2>

                <p className="mt-1 text-sm text-[#77736D]">
                  Enter the client's body measurements.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCloseForm}
                disabled={isSubmitting}
                className="rounded-xl p-2 text-[#77736D] transition hover:bg-[#F5F0E8] disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="max-h-[65vh] space-y-5 overflow-y-auto p-5 sm:max-h-[65vh] sm:p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#1C1C1C]">
                      Select Client *
                    </label>

                    <select
                      required
                      value={formData.client_id}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          client_id: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#E5DED3] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#B89B72] focus:ring-2 focus:ring-[#B89B72]/10"
                    >
                      <option value="">Choose a client</option>
                      {clients.map((client) => (
                        <option key={client.id} value={client.id}>
                          {client.full_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#1C1C1C]">
                      Measurement Unit
                    </label>

                    <select
                      value={formData.unit}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          unit: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#E5DED3] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#B89B72] focus:ring-2 focus:ring-[#B89B72]/10"
                    >
                      <option value="cm">Centimeters (cm)</option>
                      <option value="in">Inches (in)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-[#1C1C1C]">
                        Body Measurements
                      </h3>
                      <p className="mt-1 text-xs text-[#77736D]">
                        Fill in the available measurements.
                      </p>
                    </div>

                    <span className="rounded-lg bg-[#F5F0E8] px-3 py-1.5 text-xs font-semibold text-[#8C704C]">
                      {formData.unit}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {measurementFields.map((field) => (
                      <div key={field.key}>
                        <label className="mb-2 block text-sm font-medium text-[#1C1C1C]">
                          {field.name}
                        </label>

                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          placeholder={`Enter ${field.name.toLowerCase()}`}
                          value={formData[field.key]}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              [field.key]: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-[#E5DED3] bg-[#FDFCFA] px-4 py-3 text-sm outline-none transition placeholder:text-[#AAA298] focus:border-[#B89B72] focus:bg-white focus:ring-2 focus:ring-[#B89B72]/10"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1C1C1C]">
                    Additional Notes
                  </label>

                  <textarea
                    rows="3"
                    placeholder="Add any important measurement notes..."
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        notes: e.target.value,
                      })
                    }
                    className="w-full resize-y rounded-xl border border-[#E5DED3] bg-[#FDFCFA] px-4 py-3 text-sm outline-none transition placeholder:text-[#AAA298] focus:border-[#B89B72] focus:bg-white focus:ring-2 focus:ring-[#B89B72]/10"
                  />
                </div>

                {formError && (
                  <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
                    {formError}
                  </p>
                )}
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#E5DED3] bg-[#FDFCFA] p-5 sm:flex-row sm:justify-end sm:p-6">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleCloseForm}
                  className="w-full rounded-xl border border-[#E5DED3] px-5 py-3 text-sm font-semibold text-[#77736D] transition hover:bg-[#F5F0E8] disabled:opacity-50 sm:w-auto"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1C1C1C] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#333333] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {isSubmitting
                    ? "Please wait..."
                    : editingMeasurement
                      ? "Update Measurement"
                      : "Save Measurement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Measurement History Modal */}
      {historyClient && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/55 p-3 backdrop-blur-[2px] sm:items-center sm:p-6">
          <div className="my-auto w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E5DED3] bg-[#FDFCFA] p-5 sm:p-6">
              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#B89B72]">
                  <History size={16} />
                  Measurement History
                </div>

                <h2 className="truncate text-xl font-bold text-[#1C1C1C]">
                  {historyClient.full_name}
                </h2>

                <p className="mt-1 text-sm text-[#77736D]">
                  {historyRecords.length} saved record(s)
                </p>
              </div>

              <button
                type="button"
                onClick={handleCloseHistory}
                className="rounded-xl p-2 text-[#77736D] transition hover:bg-[#F5F0E8]"
                aria-label="Close history"
              >
                <X size={21} />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-5 overflow-y-auto p-4 sm:p-6">
              {historyRecords.length === 0 ? (
                <div className="py-12 text-center">
                  <History
                    size={34}
                    className="mx-auto mb-3 text-[#B89B72]"
                  />
                  <p className="font-semibold text-[#1C1C1C]">
                    No measurement history found
                  </p>
                </div>
              ) : (
                historyRecords.map((record, index) => (
                  <article
                    key={record.id}
                    className="overflow-hidden rounded-2xl border border-[#E5DED3]"
                  >
                    <div className="flex flex-col gap-3 bg-[#FDFCFA] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                      <div>
                        <div className="flex items-center gap-2">
                          <CalendarDays
                            size={17}
                            className="text-[#B89B72]"
                          />
                          <h3 className="font-bold text-[#1C1C1C]">
                            Record {index + 1}
                          </h3>
                        </div>

                        <p className="mt-1 pl-6 text-xs text-[#77736D]">
                          {formatDate(record.recorded_at)}
                        </p>
                      </div>

                      <span className="w-fit rounded-lg bg-[#F5F0E8] px-3 py-2 text-xs font-bold text-[#8C704C]">
                        {record.unit || "cm"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-5 lg:grid-cols-4">
                      {measurementFields.map((field) => (
                        <div
                          key={field.key}
                          className="rounded-xl bg-[#F5F0E8]/60 p-3"
                        >
                          <p className="text-xs text-[#77736D]">
                            {field.name}
                          </p>

                          <p className="mt-1 break-words text-sm font-bold text-[#1C1C1C]">
                            {getMeasurementValue(
                              record[field.key],
                              record.unit
                            )}
                          </p>
                        </div>
                      ))}
                    </div>

                    {record.notes && (
                      <div className="mx-4 mb-4 rounded-xl border border-[#E5DED3] bg-[#FDFCFA] p-4 sm:mx-5 sm:mb-5">
                        <p className="mb-1 text-xs font-bold uppercase tracking-wider text-[#77736D]">
                          Notes
                        </p>
                        <p className="whitespace-pre-wrap text-sm leading-6 text-[#1C1C1C]">
                          {record.notes}
                        </p>
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>

            <div className="flex justify-end border-t border-[#E5DED3] bg-[#FDFCFA] p-4 sm:p-5">
              <button
                type="button"
                onClick={handleCloseHistory}
                className="w-full rounded-xl bg-[#1C1C1C] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#333333] sm:w-auto"
              >
                Close History
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {measurementToDelete && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-red-500">
                  Confirmation
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#1C1C1C]">
                  Delete Measurement
                </h2>
              </div>

              <button
                type="button"
                disabled={!!deletingId}
                onClick={() => {
                  setMeasurementToDelete(null);
                  setDeleteError("");
                }}
                className="rounded-xl p-2 text-[#77736D] transition hover:bg-[#F5F0E8] disabled:opacity-50"
                aria-label="Close delete confirmation"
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
                You are about to delete the measurement record for{" "}
                <span className="font-bold text-[#1C1C1C]">
                  {measurementToDelete.clients?.full_name || "this client"}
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
                disabled={!!deletingId}
                onClick={() => {
                  setMeasurementToDelete(null);
                  setDeleteError("");
                }}
                className="w-full rounded-xl border border-[#E5DED3] px-5 py-3 text-sm font-semibold text-[#77736D] transition hover:bg-[#F5F0E8] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={!!deletingId}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                <Trash2 size={16} />
                {deletingId ? "Deleting..." : "Delete Record"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default Measurements;
