import React, { useState, useEffect } from "react";
import {
  X,
  User,
  Mail,
  MapPin,
  Building2,
  Shield,
  Save,
  AlertCircle,
  Tag,
} from "lucide-react";
import Swal from "sweetalert2";
import { EP } from "../../Api/endpoints";

const USER_TYPES = [
  { value: "Owner", label: "Owner (Property Owner)" },
  { value: "Buyer", label: "Buyer (Property Seeker)" },
  { value: "Tenant", label: "Tenant (Rental Seeker)" },
  { value: "Builder", label: "Builder / Developer" },
  { value: "Agent", label: "Agent / Real Estate Broker" },
  { value: "Cp", label: "Channel Partner (CP)" },
];

const STATUS_OPTIONS = [
  { value: "Verified", label: "Verified / Active", color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
  { value: "Unverified", label: "Unverified / Pending", color: "text-amber-700 bg-amber-50 border-amber-200" },
  { value: "Block", label: "Block / Restricted", color: "text-rose-700 bg-rose-50 border-rose-200" },
];

const EditCustomerModal = ({
  isOpen,
  onClose,
  customer,
  onCustomerUpdated,
  availableCities = [],
}) => {
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    mobile_number: "",
    country_code: "+91",
    city: "",
    custom_city: "",
    company_name: "",
    user_type: "Buyer",
    status: "Verified",
    address: "",
  });

  const [isCustomCity, setIsCustomCity] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Populate form data whenever the modal opens or the customer changes
  useEffect(() => {
    if (isOpen && customer) {
      setFormError("");
      const initialCity = customer.city || "";
      const matchesExistingCity = availableCities.some(
        (c) => c.toLowerCase() === initialCity.toLowerCase()
      );

      setFormData({
        full_name: customer.full_name || customer.name || "",
        email: customer.email || "",
        mobile_number: customer.mobile_number || customer.contact || "",
        country_code: customer.country_code || "+91",
        city: matchesExistingCity ? initialCity : (initialCity ? "Other" : ""),
        custom_city: matchesExistingCity ? "" : initialCity,
        company_name: customer.company_name || "",
        user_type: customer.user_type || "Buyer",
        status: customer.status || "Verified",
        address: customer.address || customer.area || "",
      });

      setIsCustomCity(!matchesExistingCity && Boolean(initialCity));
    }
  }, [isOpen, customer, availableCities]);

  // Handle ESC key press to close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen && !saving) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen || !customer) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formError) setFormError("");
  };

  const handleCityChange = (e) => {
    const value = e.target.value;
    if (value === "Other") {
      setIsCustomCity(true);
      setFormData((prev) => ({ ...prev, city: "Other", custom_city: "" }));
    } else {
      setIsCustomCity(false);
      setFormData((prev) => ({ ...prev, city: value, custom_city: "" }));
    }
    if (formError) setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    // Basic Validation
    const nameTrimmed = formData.full_name.trim();
    if (!nameTrimmed) {
      setFormError("Full Name is required.");
      return;
    }

    const mobileTrimmed = formData.mobile_number.trim();
    if (!mobileTrimmed) {
      setFormError("Mobile Number is required.");
      return;
    }

    const cleanMobile = mobileTrimmed.replace(/\D/g, "");
    if (cleanMobile.length < 10) {
      setFormError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        setFormError("Please enter a valid email address.");
        return;
      }
    }

    const resolvedCity = isCustomCity
      ? formData.custom_city.trim()
      : (formData.city === "Other" ? "" : formData.city.trim());

    setSaving(true);

    try {
      const payload = {
        user_id: customer._id || customer.customer_id,
        full_name: nameTrimmed,
        email: formData.email.trim(),
        mobile_number: cleanMobile.slice(-10),
        country_code: formData.country_code.trim() || "+91",
        city: resolvedCity,
        company_name: formData.company_name.trim(),
        user_type: formData.user_type,
        status: formData.status,
        address: formData.address.trim(),
      };

      const response = await fetch(EP.API_UPDATE_USER_DETAILS, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok && data.status === 1) {
        Swal.fire({
          icon: "success",
          title: "User Updated!",
          text: data.msg || "Customer details updated successfully.",
          timer: 2000,
          showConfirmButton: false,
          toast: true,
          position: "top-end",
        });

        if (onCustomerUpdated && data.data) {
          onCustomerUpdated(data.data);
        }
        onClose();
      } else {
        setFormError(data.msg || "Failed to update user details. Please try again.");
      }
    } catch (err) {
      console.error("Error updating customer details:", err);
      setFormError("A network error occurred. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const customerId = customer.customer_id || `ZB-CU-${String(customer._id || "").slice(-6).toUpperCase()}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden my-auto">
        {/* Header */}
        <div
          className="px-6 py-4 text-white flex items-center justify-between"
          style={{ backgroundColor: "#7A0E2E" }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-sm border border-white/20">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide flex items-center gap-2">
                Edit Customer Details
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-white/20 text-white font-semibold">
                  {customerId}
                </span>
              </h2>
              <p className="text-xs text-white/80 mt-0.5">
                Update basic profile, contact, role and status
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors disabled:opacity-50"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Error Alert */}
        {formError && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1 font-medium">{formError}</div>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#7A0E2E]/20 focus:border-[#7A0E2E] transition-colors"
                  required
                />
              </div>
            </div>

            {/* Mobile Number */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-50 text-gray-600 text-xs font-semibold select-none">
                  +91
                </span>
                <input
                  type="tel"
                  name="mobile_number"
                  value={formData.mobile_number}
                  onChange={handleChange}
                  maxLength={10}
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2 text-xs rounded-r-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#7A0E2E]/20 focus:border-[#7A0E2E] transition-colors"
                  required
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="user@example.com"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#7A0E2E]/20 focus:border-[#7A0E2E] transition-colors"
                />
              </div>
            </div>

            {/* Company / Firm Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Company / Firm Name
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Building2 className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  name="company_name"
                  value={formData.company_name}
                  onChange={handleChange}
                  placeholder="Optional business name"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#7A0E2E]/20 focus:border-[#7A0E2E] transition-colors"
                />
              </div>
            </div>

            {/* User Type / Role */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                User Type / Role <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Tag className="w-4 h-4" />
                </span>
                <select
                  name="user_type"
                  value={formData.user_type}
                  onChange={handleChange}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#7A0E2E]/20 focus:border-[#7A0E2E] transition-colors bg-white"
                >
                  {USER_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Account Status */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Account Status <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Shield className="w-4 h-4" />
                </span>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#7A0E2E]/20 focus:border-[#7A0E2E] transition-colors bg-white font-medium"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* City Selection */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                City
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <MapPin className="w-4 h-4" />
                </span>
                <select
                  value={isCustomCity ? "Other" : formData.city}
                  onChange={handleCityChange}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#7A0E2E]/20 focus:border-[#7A0E2E] transition-colors bg-white"
                >
                  <option value="">Select City</option>
                  {availableCities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                  <option value="Other">+ Other City (Custom)</option>
                </select>
              </div>
              {isCustomCity && (
                <div className="mt-2">
                  <input
                    type="text"
                    name="custom_city"
                    value={formData.custom_city}
                    onChange={handleChange}
                    placeholder="Enter city name"
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#7A0E2E]/20 focus:border-[#7A0E2E] transition-colors"
                  />
                </div>
              )}
            </div>

            {/* Address / Area */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Address / Locality
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Area, Locality or Full Address"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#7A0E2E]/20 focus:border-[#7A0E2E] transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="pt-4 mt-2 border-t border-gray-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-xs font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-white text-xs font-bold shadow-sm hover:shadow transition-all flex items-center gap-1.5 disabled:opacity-50"
              style={{ backgroundColor: "#7A0E2E" }}
            >
              {saving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditCustomerModal;
