import { EP, API_BASE_URL } from '../../Api/endpoints';
import React, { useEffect, useState, useContext, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCity,
  faUsers,
  faUndo,
  faEye,
  faSearch,
  faCopy,
  faCheck,
  faTimes,
  faCalendarAlt,
  faFilter,
  faFilePdf,
  faFileExcel,
  faTrash,
  faEdit,
} from "@fortawesome/free-solid-svg-icons";

import Swal from "sweetalert2";
import * as XLSX from "xlsx";
import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";
import { MyContext } from "../../App";
import UserTrackingModal from "./UserTrackingModal";
import EditCustomerModal from "./EditCustomerModal";
import { Users, User, Building2, UserCheck, KeyRound } from "lucide-react";
import HorizontalScrollContainer from "../Common/HorizontalScrollContainer";
import StickyTableWrapper from "../Common/StickyTableWrapper";

// Initialize pdfMake fonts
if (pdfFonts && pdfFonts.pdfMake) {
  pdfMake.vfs = pdfFonts.pdfMake.vfs;
} else if (pdfFonts) {
  pdfMake.vfs = pdfFonts;
}

// Groups shown in the admin. Buyer and Tenant are shown separately.
const USER_TYPE_GROUPS = {
  Builder: "Builder / Developer",
  Owner: "Owner",
  Agent: "Tenant",
  Cp: "Buyer",
  Buyer: "Buyer",
  Tenant: "Tenant",
};

const userTypeGroup = (value) => {
  if (!value) return "Not set";
  const raw = String(value).trim();
  if (USER_TYPE_GROUPS[raw]) return USER_TYPE_GROUPS[raw];
  const lower = raw.toLowerCase();
  if (lower.includes("builder") || lower.includes("developer")) return "Builder / Developer";
  if (lower.includes("owner")) return "Owner";
  if (lower.includes("tenant")) return "Tenant";
  if (lower.includes("buyer")) return "Buyer";
  return raw;
};

// API timestamps (created_at) are stored in UTC without a zone suffix.
const parseApiDate = (value) => {
  if (!value) return null;
  const text = String(value);
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(text);
  const date = new Date(hasZone ? text : `${text}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
};

// Returns date string in IST formatted as "YYYY-MM-DD" for calendar comparisons
const getIstDateString = (dateObj) => {
  if (!dateObj || Number.isNaN(dateObj.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(dateObj);
};

const formatSignupDate = (value) => {
  const date = parseApiDate(value);
  if (!date) return { main: "Not recorded", sub: "" };
  const main = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
  const time = new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
  return { main, sub: `${time} IST` };
};

const timeAgo = (value) => {
  const date = parseApiDate(value);
  if (!date) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  const days = Math.floor(seconds / 86400);
  if (days < 30) return days === 1 ? "1 day ago" : `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
};

const getCustomerId = (customer) => {
  if (customer?.customer_id && String(customer.customer_id).trim()) {
    return String(customer.customer_id).trim().toUpperCase();
  }
  const rawId = String(customer?._id || customer?.id || "");
  if (rawId.toUpperCase().startsWith("ZB-CU-")) {
    return rawId.toUpperCase();
  }
  const suffix = rawId.slice(-6).toUpperCase() || "000000";
  return `ZB-CU-${suffix}`;
};

const formatRegDate = (dateStr) => {
  const d = parseApiDate(dateStr);
  if (!d) return { main: "—", sub: "" };
  const main = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(d);
  const time = new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(d);
  return { main, sub: `${time} IST` };
};

const CustomerList = () => {
  const { can } = useContext(MyContext) || { can: () => true };
  const location = useLocation();
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState("");
  const [success, setSuccess] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  // 7 Filter States as requested
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUserType, setSelectedUserType] = useState("All");
  const [selectedCity, setSelectedCity] = useState("All");
  const [selectedVerification, setSelectedVerification] = useState("All");
  const [selectedAccountStatus, setSelectedAccountStatus] = useState("All");
  const [selectedDateRange, setSelectedDateRange] = useState("All");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [sortBy, setSortBy] = useState("latest");
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  // User 360° Tracking Dossier Modal State
  const [selectedUserForTracking, setSelectedUserForTracking] = useState(null);
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);

  // Edit Customer Modal State
  const [selectedCustomerForEdit, setSelectedCustomerForEdit] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Sync URL query params (?search=ZB-CU-2B379E&type=Builder&track=ZB-CU-2B379E)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get("search") || params.get("customer_id") || "";
    if (q) {
      setSearchQuery(q);
    }
    const uType = (params.get("user_type") || params.get("type") || "").trim().toLowerCase();
    if (uType) {
      if (uType.includes("owner")) setSelectedUserType("Property Owner");
      else if (uType.includes("builder") || uType.includes("developer")) setSelectedUserType("Builder / Developer");
      else if (uType.includes("tenant")) setSelectedUserType("Tenant");
      else if (uType.includes("buyer")) setSelectedUserType("Buyer");
    } else {
      setSelectedUserType("All");
    }
  }, [location.search]);

  useEffect(() => {
    fetchCustomers();
  }, []);

  // If URL has ?track=ZB-CU-2B379E, auto-open that user's tracking modal once loaded
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const trackId = (params.get("track") || "").trim().toUpperCase();
    if (trackId && customers.length > 0) {
      const matched = customers.find((c) => {
        const cid = getCustomerId(c);
        return (
          cid === trackId ||
          cid.endsWith(trackId) ||
          String(c._id || "").toUpperCase() === trackId
        );
      });
      if (matched) {
        setSelectedUserForTracking(matched);
        setIsTrackingModalOpen(true);
      }
    }
  }, [location.search, customers]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${EP.API_GET_USERS}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({}),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch customers.");
      }

      const result = await response.json();

      if (result.status === 1 && Array.isArray(result.data)) {
        const normalized = result.data.map((u) => ({
          ...u,
          customer_id: getCustomerId(u),
        }));
        setCustomers(normalized);
      } else {
        setCustomers([]);
      }
    } catch (error) {
      console.error("Error fetching customers:", error);
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  };

  // Dynamically extract unique cities from customer data
  const availableCities = useMemo(() => {
    const set = new Set();
    customers.forEach((c) => {
      const city = String(c.city || "").trim();
      if (city) {
        const formatted = city
          .split(" ")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(" ");
        set.add(formatted);
      }
    });
    return Array.from(set).sort();
  }, [customers]);


  // Context-filtered customers: filtered by search, city, verification, account status, and registration date
  // (Excludes selectedUserType so the 4 User Type cards dynamically show counts for the active context!)
  const contextFilteredCustomers = useMemo(() => {
    let result = [...customers];

    // 1. Search Query (Customer ID, Name, Mobile Number, Email ID)
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter((c) => {
        const cid = getCustomerId(c).toLowerCase();
        const rawId = String(c._id || "").toLowerCase();
        const name = String(c.full_name || "").toLowerCase();
        const mobile = String(c.mobile_number || "").toLowerCase();
        const email = String(c.email || "").toLowerCase();
        return (
          cid.includes(q) ||
          rawId.includes(q) ||
          name.includes(q) ||
          mobile.includes(q) ||
          email.includes(q)
        );
      });
    }

    // 2. City
    if (selectedCity !== "All") {
      result = result.filter((c) => {
        const userCity = String(c.city || "").trim().toLowerCase();
        return userCity === selectedCity.toLowerCase();
      });
    }

    // 3. Verification Status
    if (selectedVerification !== "All") {
      result = result.filter((c) => {
        const statusLower = String(c.status || "").trim().toLowerCase();
        const isVerified = statusLower === "verified";
        if (selectedVerification === "Verified") return isVerified;
        if (selectedVerification === "Unverified") return !isVerified;
        return true;
      });
    }

    // 4. Account Status
    if (selectedAccountStatus !== "All") {
      result = result.filter((c) => {
        const statusLower = String(c.status || "").trim().toLowerCase();
        const isBlocked = statusLower === "block" || statusLower === "blocked";
        const isInactive = Boolean(c.deleted_at) || statusLower === "inactive";
        const isActive = !isBlocked && !isInactive;

        if (selectedAccountStatus === "Blocked") return isBlocked;
        if (selectedAccountStatus === "Inactive") return isInactive;
        if (selectedAccountStatus === "Active") return isActive;
        return true;
      });
    }

    // 5. Registration Date
    if (selectedDateRange !== "All") {
      const now = new Date();
      const todayIst = getIstDateString(now);

      result = result.filter((c) => {
        if (!c.created_at) return false;
        const regDate = parseApiDate(c.created_at);
        if (!regDate) return false;

        const regIst = getIstDateString(regDate);

        if (selectedDateRange === "today") {
          return regIst === todayIst;
        }
        if (selectedDateRange === "last_7_days") {
          const diffDays = Math.floor(
            (now.getTime() - regDate.getTime()) / (24 * 60 * 60 * 1000)
          );
          return diffDays >= 0 && diffDays <= 7;
        }
        if (selectedDateRange === "last_30_days") {
          const diffDays = Math.floor(
            (now.getTime() - regDate.getTime()) / (24 * 60 * 60 * 1000)
          );
          return diffDays >= 0 && diffDays <= 30;
        }
        if (selectedDateRange === "custom") {
          if (customStartDate) {
            return regIst === customStartDate;
          }
          return true;
        }
        if (selectedDateRange === "date_range") {
          if (customStartDate && regIst < customStartDate) return false;
          if (customEndDate && regIst > customEndDate) return false;
          return true;
        }
        return true;
      });
    }

    return result;
  }, [
    customers,
    searchQuery,
    selectedCity,
    selectedVerification,
    selectedAccountStatus,
    selectedDateRange,
    customStartDate,
    customEndDate,
  ]);

  // User Counts by Type: dynamically calculated based on current context filters (e.g. Today, City, Status)
  const userCounts = useMemo(() => {
    let total = contextFilteredCustomers.length;
    let buyer = 0;
    let tenant = 0;
    let propertyOwner = 0;
    let builderDeveloper = 0;

    contextFilteredCustomers.forEach((c) => {
      const uType = String(c.user_type || "").trim().toLowerCase();
      if (uType.includes("tenant")) {
        tenant++;
      } else if (uType.includes("buyer")) {
        buyer++;
      } else if (uType.includes("owner")) {
        propertyOwner++;
      } else if (uType.includes("builder") || uType.includes("developer")) {
        builderDeveloper++;
      }
    });

    return { total, buyer, tenant, propertyOwner, builderDeveloper };
  }, [contextFilteredCustomers]);

  // Filtered customers with user type filter and sorting applied
  const filteredCustomers = useMemo(() => {
    let result = [...contextFilteredCustomers];

    if (selectedUserType !== "All") {
      const target = selectedUserType.toLowerCase();
      result = result.filter((c) => {
        const uType = String(c.user_type || "").trim().toLowerCase();
        if (target.includes("tenant")) {
          return uType.includes("tenant");
        }
        if (target.includes("buyer")) {
          return uType.includes("buyer") && !uType.includes("tenant");
        }
        if (target.includes("owner")) {
          return uType.includes("owner");
        }
        if (target.includes("builder") || target.includes("developer")) {
          return uType.includes("builder") || uType.includes("developer");
        }
        return uType.includes(target);
      });
    }

    // Sort By
    result.sort((a, b) => {
      const dateA = parseApiDate(a.created_at);
      const dateB = parseApiDate(b.created_at);
      const timeA = dateA ? dateA.getTime() : 0;
      const timeB = dateB ? dateB.getTime() : 0;
      if (sortBy === "oldest") {
        return timeA - timeB;
      }
      return timeB - timeA;
    });

    return result;
  }, [contextFilteredCustomers, selectedUserType, sortBy]);

  // Dynamic filtered count summary e.g. "20 Owners (Today)", "7 Buyers", "4 Tenants", "14 Users"
  const filteredCountSummary = useMemo(() => {
    const count = filteredCustomers.length;

    let typeName = "Users";
    if (selectedUserType === "Property Owner") {
      typeName = count === 1 ? "Owner" : "Owners";
    } else if (selectedUserType === "Buyer") {
      typeName = count === 1 ? "Buyer" : "Buyers";
    } else if (selectedUserType === "Tenant") {
      typeName = count === 1 ? "Tenant" : "Tenants";
    } else if (selectedUserType === "Builder / Developer") {
      typeName = count === 1 ? "Builder" : "Builders";
    } else if (selectedUserType !== "All") {
      typeName = selectedUserType;
    }

    const contextParts = [];
    if (selectedDateRange === "today") {
      contextParts.push("Today");
    } else if (selectedDateRange === "last_7_days") {
      contextParts.push("Last 7 Days");
    } else if (selectedDateRange === "last_30_days") {
      contextParts.push("Last 30 Days");
    } else if (selectedDateRange === "custom" && customStartDate) {
      contextParts.push(customStartDate);
    } else if (selectedDateRange === "date_range" && (customStartDate || customEndDate)) {
      contextParts.push(`${customStartDate || "Start"} to ${customEndDate || "End"}`);
    }

    if (selectedCity !== "All") {
      contextParts.push(selectedCity);
    }
    if (selectedVerification !== "All") {
      contextParts.push(selectedVerification);
    }
    if (selectedAccountStatus !== "All") {
      contextParts.push(selectedAccountStatus);
    }
    if (searchQuery.trim()) {
      contextParts.push(`"${searchQuery.trim()}"`);
    }

    const contextStr = contextParts.length > 0 ? ` (${contextParts.join(" • ")})` : "";
    const shortText = `${count} ${typeName}`;
    const fullText = `${count} ${typeName}${contextStr}`;

    return {
      count,
      typeName,
      contextParts,
      contextStr,
      shortText,
      fullText,
    };
  }, [
    filteredCustomers.length,
    selectedUserType,
    selectedDateRange,
    customStartDate,
    customEndDate,
    selectedCity,
    selectedVerification,
    selectedAccountStatus,
    searchQuery,
  ]);

  // Active filters detection and count
  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedUserType !== "All" ||
    selectedCity !== "All" ||
    selectedVerification !== "All" ||
    selectedAccountStatus !== "All" ||
    selectedDateRange !== "All" ||
    Boolean(customStartDate) ||
    Boolean(customEndDate) ||
    sortBy !== "latest";

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim()) count++;
    if (selectedUserType !== "All") count++;
    if (selectedCity !== "All") count++;
    if (selectedVerification !== "All") count++;
    if (selectedAccountStatus !== "All") count++;
    if (selectedDateRange !== "All") count++;
    if (customStartDate || customEndDate) count++;
    if (sortBy !== "latest") count++;
    return count;
  }, [
    searchQuery,
    selectedUserType,
    selectedCity,
    selectedVerification,
    selectedAccountStatus,
    selectedDateRange,
    customStartDate,
    customEndDate,
    sortBy,
  ]);

  // Reset all filters handler
  const handleResetAllFilters = () => {
    setSearchQuery("");
    setSelectedUserType("All");
    setSelectedCity("All");
    setSelectedVerification("All");
    setSelectedAccountStatus("All");
    setSelectedDateRange("All");
    setCustomStartDate("");
    setCustomEndDate("");
    setSortBy("latest");
    setCurrentPage(1);
    if (location.search) {
      navigate(location.pathname, { replace: true });
    }
  };

  // Export Filtered Customers to Tabular PDF
  const handleExportPDF = () => {
    try {
      setIsExporting(true);
      if (!filteredCustomers || filteredCustomers.length === 0) {
        Swal.fire("Info", "No user records to export.", "info");
        setIsExporting(false);
        return;
      }

      const tableBody = [
        [
          { text: "#", style: "tableHeader", alignment: "center" },
          { text: "Customer ID", style: "tableHeader" },
          { text: "Profile & Name", style: "tableHeader" },
          { text: "Contact & City", style: "tableHeader" },
          { text: "User Type", style: "tableHeader" },
          { text: "Status", style: "tableHeader", alignment: "center" },
          { text: "Registered Date", style: "tableHeader" },
          { text: "Actions & Tracking", style: "tableHeader", alignment: "center" },
        ],
      ];

      filteredCustomers.forEach((c, idx) => {
        const cid = getCustomerId(c);
        const name = c.full_name || c.name || "N/A";
        const company = c.company_name || "Individual";
        const phone = c.mobile_number || c.mobile || "N/A";
        const email = c.email || "N/A";
        const city = c.city || "Pune";

        const uTypeRaw = String(c.user_type || c.type || "").trim();
        const uTypeLower = uTypeRaw.toLowerCase();
        let uType = "Property Owner";
        if (uTypeLower.includes("builder") || uTypeLower.includes("developer")) uType = "Builder / Developer";
        else if (uTypeLower.includes("tenant")) uType = "Tenant";
        else if (uTypeLower.includes("buyer")) uType = "Buyer";
        else if (uTypeRaw) uType = uTypeRaw;

        const isBlocked = String(c.status || "").toLowerCase() === "block";
        const statusText = isBlocked ? "Block" : "Verified";

        let regDateFormatted = formatRegDate(c.created_at || c.date || c.registration_date);
        let regTimeFormatted = "";
        try {
          const rawDate = c.created_at || c.date || c.registration_date;
          if (rawDate) {
            const d = new Date(rawDate);
            if (!isNaN(d.getTime())) {
              regTimeFormatted = d.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              });
            }
          }
        } catch (_) { }

        tableBody.push([
          { text: String(idx + 1), alignment: "center", fontSize: 8 },
          { text: cid, bold: true, fontSize: 8, color: "#7A0E2E" },
          {
            stack: [
              { text: name, bold: true, fontSize: 8 },
              { text: company, fontSize: 7, color: "#64748B" },
            ],
          },
          {
            stack: [
              { text: phone, fontSize: 8 },
              { text: email, fontSize: 7, color: "#64748B" },
              { text: city, fontSize: 7, color: "#334155" },
            ],
          },
          { text: uType, fontSize: 8, bold: true },
          {
            text: statusText,
            fontSize: 8,
            alignment: "center",
            color: isBlocked ? "#BE123C" : "#047857",
            bold: true,
          },
          {
            stack: [
              { text: regDateFormatted, fontSize: 8 },
              ...(regTimeFormatted ? [{ text: regTimeFormatted, fontSize: 7, color: "#64748B" }] : []),
            ],
          },
          { text: "Tracked / Active", fontSize: 7, alignment: "center", color: "#475569" },
        ]);
      });

      const docDefinition = {
        pageOrientation: "landscape",
        pageSize: "A4",
        pageMargins: [20, 25, 20, 25],
        header: (currentPage, pageCount) => {
          return {
            columns: [
              { text: "ZEROBRIKS PLATFORM USERS DIRECTORY", fontSize: 8, color: "#94A3B8", margin: [20, 10, 0, 0] },
              { text: `Page ${currentPage} of ${pageCount}`, fontSize: 8, color: "#94A3B8", alignment: "right", margin: [0, 10, 20, 0] },
            ],
          };
        },
        content: [
          {
            columns: [
              {
                stack: [
                  { text: "ZEROBRIKS - ALL USERS DIRECTORY", fontSize: 14, bold: true, color: "#7A0E2E" },
                  { text: `Exported on: ${new Date().toLocaleString("en-IN")} | Total Records: ${filteredCustomers.length}`, fontSize: 8, color: "#64748B", margin: [0, 2, 0, 8] },
                ],
              },
            ],
          },
          {
            table: {
              headerRows: 1,
              widths: [20, 75, 110, 140, 100, 70, 80, 75],
              body: tableBody,
            },
            layout: {
              fillColor: (rowIndex) => {
                if (rowIndex === 0) return "#7A0E2E";
                return rowIndex % 2 === 0 ? "#F8FAFC" : null;
              },
              hLineWidth: () => 0.5,
              vLineWidth: () => 0.5,
              hLineColor: () => "#E2E8F0",
              vLineColor: () => "#E2E8F0",
              paddingLeft: () => 4,
              paddingRight: () => 4,
              paddingTop: () => 5,
              paddingBottom: () => 5,
            },
          },
        ],
        styles: {
          tableHeader: {
            bold: true,
            fontSize: 8,
            color: "#FFFFFF",
          },
        },
      };

      pdfMake.createPdf(docDefinition).download(`ZeroBriks_Users_Directory_${new Date().toISOString().slice(0, 10)}.pdf`);
      setIsExporting(false);
    } catch (err) {
      console.error("PDF Export error:", err);
      Swal.fire("Error", "Failed to generate PDF. Please try again.", "error");
      setIsExporting(false);
    }
  };

  // Export Filtered Customers to Excel Spreadsheet with all separate individual fields
  const handleExportExcel = () => {
    try {
      setIsExportingExcel(true);
      if (!filteredCustomers || filteredCustomers.length === 0) {
        Swal.fire("Info", "No user records to export.", "info");
        setIsExportingExcel(false);
        return;
      }

      const excelRows = filteredCustomers.map((c, idx) => {
        const cid = getCustomerId(c);
        const name = c.full_name || c.name || "N/A";
        const company = c.company_name || "Individual";
        const countryCode = c.country_code || "+91";
        const phone = c.mobile_number || c.mobile || "N/A";
        const email = c.email || "N/A";
        const city = c.city || "";

        const uTypeRaw = String(c.user_type || c.type || "").trim();
        const uTypeLower = uTypeRaw.toLowerCase();
        let uType = "Property Owner";
        if (uTypeLower.includes("builder") || uTypeLower.includes("developer")) {
          uType = "Builder / Developer";
        } else if (uTypeLower.includes("tenant")) {
          uType = "Tenant";
        } else if (uTypeLower.includes("buyer")) {
          uType = "Buyer";
        } else if (uTypeRaw) {
          uType = uTypeRaw;
        }

        const statusRaw = String(c.status || "").trim();
        const isBlocked = statusRaw.toLowerCase() === "block" || statusRaw.toLowerCase() === "blocked";
        const accountStatus = isBlocked ? "Blocked" : (c.status || "Active");
        const verificationStatus = statusRaw.toLowerCase().includes("unverified")
          ? "Unverified"
          : "Verified";

        let regDateFormatted = "";
        let regTimeFormatted = "";
        try {
          const rawDate = c.created_at || c.date || c.registration_date;
          if (rawDate) {
            const d = new Date(rawDate);
            if (!isNaN(d.getTime())) {
              regDateFormatted = d.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              });
              regTimeFormatted = d.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              });
            }
          }
        } catch (_) { }

        return {
          "Sr No": idx + 1,
          "Customer ID": cid,
          "Full Name": name,
          "Company / Firm Name": company,
          "Country Code": countryCode,
          "Mobile Number": phone,
          "Email ID": email,
          "City": city || "—",
          "User Type": uType,
          "Verification Status": verificationStatus,
          "Account Status": accountStatus,
          "Registration Date": regDateFormatted || "—",
          "Registration Time": regTimeFormatted || "—",
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(excelRows);
      worksheet["!cols"] = [
        { wch: 8 },  // Sr No
        { wch: 16 }, // Customer ID
        { wch: 22 }, // Full Name
        { wch: 24 }, // Company
        { wch: 14 }, // Country Code
        { wch: 16 }, // Mobile Number
        { wch: 26 }, // Email ID
        { wch: 16 }, // City
        { wch: 20 }, // User Type
        { wch: 18 }, // Verification Status
        { wch: 16 }, // Account Status
        { wch: 16 }, // Registration Date
        { wch: 16 }, // Registration Time
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Users Directory");
      const dateStr = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(workbook, `ZeroBriks_Users_Directory_${dateStr}.xlsx`);
      setIsExportingExcel(false);
    } catch (err) {
      console.error("Excel export error:", err);
      Swal.fire("Error", "Failed to export Excel spreadsheet. Please try again.", "error");
      setIsExportingExcel(false);
    }
  };



  // Reset to page 1 whenever any filter or page size changes
  useEffect(() => {
    setCurrentPage(1);
    setSelectedUserIds([]);
  }, [
    searchQuery,
    selectedUserType,
    selectedCity,
    selectedVerification,
    selectedAccountStatus,
    selectedDateRange,
    customStartDate,
    customEndDate,
    sortBy,
    pageSize,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / pageSize));
  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCustomers.slice(start, start + pageSize);
  }, [filteredCustomers, currentPage, pageSize]);

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const ids = paginatedCustomers.map((c) => String(c._id || c.id)).filter(Boolean);
      setSelectedUserIds((prev) => Array.from(new Set([...prev, ...ids])));
    } else {
      const pageIds = new Set(paginatedCustomers.map((c) => String(c._id || c.id)));
      setSelectedUserIds((prev) => prev.filter((id) => !pageIds.has(id)));
    }
  };

  const handleSelectUser = (e, userId) => {
    e.stopPropagation();
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleDeleteUsers = async (userIdsToDelete) => {
    if (!userIdsToDelete || userIdsToDelete.length === 0) return;
    const count = userIdsToDelete.length;
    const confirm = await Swal.fire({
      title: count === 1 ? "Delete User?" : `Delete ${count} Users?`,
      text: count === 1
        ? "This user will be permanently deleted from the database. Their login will be blocked."
        : `These ${count} selected users will be permanently deleted from the database. Their logins will be blocked.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#DC2626",
      cancelButtonColor: "#64748B",
      confirmButtonText: count === 1 ? "Yes, Delete" : `Yes, Delete ${count}`,
      cancelButtonText: "Cancel",
      customClass: { popup: "compact-swal-modal" },
    });

    if (confirm.isConfirmed) {
      try {
        const response = await fetch(EP.API_DELETE_USERS_ADMIN, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_ids: userIdsToDelete }),
        });
        const data = await response.json();
        if (data.status === 1) {
          Swal.fire({
            icon: "success",
            title: "Deleted!",
            text: data.message || "User(s) deleted successfully.",
            timer: 2000,
            showConfirmButton: false,
            toast: true,
            position: "top-end",
          });
          setSelectedUserIds((prev) => prev.filter((id) => !userIdsToDelete.includes(id)));
          fetchCustomers();
        } else {
          Swal.fire({
            icon: "error",
            title: "Error",
            text: data.message || "Failed to delete user(s).",
            customClass: { popup: "compact-swal-modal" },
          });
        }
      } catch (err) {
        console.error("Delete user error:", err);
        Swal.fire({
          icon: "error",
          title: "Error",
          text: "Something went wrong while deleting user(s).",
          customClass: { popup: "compact-swal-modal" },
        });
      }
    }
  };

  const handleOpenUserTracking = (customer) => {
    setSelectedUserForTracking({
      ...customer,
      customer_id: getCustomerId(customer),
    });
    setIsTrackingModalOpen(true);
  };

  const handleOpenEditModal = (customer) => {
    setSelectedCustomerForEdit({
      ...customer,
      customer_id: getCustomerId(customer),
    });
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setSelectedCustomerForEdit(null);
  };

  const handleCustomerUpdated = (updatedCustomer) => {
    const updatedId = String(updatedCustomer._id || "");
    setCustomers((prev) =>
      prev.map((c) =>
        String(c._id) === updatedId ? { ...c, ...updatedCustomer } : c
      )
    );
    if (selectedUserForTracking && String(selectedUserForTracking._id) === updatedId) {
      setSelectedUserForTracking((prev) => ({
        ...prev,
        ...updatedCustomer,
      }));
    }
  };

  const handleCopyId = (e, cid) => {
    e.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(cid);
      setCopiedId(cid);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const handleStatusChange = async (currentStatus, _id) => {
    const newStatus = currentStatus === "Verified" ? "Block" : "Verified";

    if (
      window.confirm(`Are you sure you want to change status to ${newStatus}?`)
    ) {
      try {
        setSuccess("");
        setErrors("");

        await fetch(
          `${EP.API_UPDATE_USER_STATUS}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              user_id: _id,
              status: newStatus,
            }),
          }
        );

        setCustomers((prev) =>
          prev.map((c) => (c._id === _id ? { ...c, status: newStatus } : c))
        );

        if (newStatus === "Verified") {
          setSuccess("The user has been unblocked successfully.");
        } else {
          setErrors("The user has been blocked successfully.");
        }

        fetchCustomers();
      } catch (error) {
        console.error("Error updating customer status:", error);
        setCustomers((prev) =>
          prev.map((c) => (c._id === _id ? { ...c, status: newStatus } : c))
        );
      }
    }
  };

  const handleRestoreUser = async (_id) => {
    const confirm = await Swal.fire({
      title: "Restore User?",
      text: "Are you sure you want to restore this user?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, restore!",
      cancelButtonText: "Cancel",
    });

    if (confirm.isConfirmed) {
      try {
        const response = await fetch(
          `${EP.CUST_API_RESTORE_USER}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              user_id: _id,
            }),
          }
        );

        const result = await response.json();

        if (result.status === 1) {
          Swal.fire("Restored!", "User has been restored.", "success");
          fetchCustomers();
        } else {
          Swal.fire(
            "Error",
            result.message || "Failed to restore user.",
            "error"
          );
        }
      } catch (error) {
        console.error("Restore error:", error);
        Swal.fire("Error", "Something went wrong!", "error");
      }
    }
  };

  if (isTrackingModalOpen && selectedUserForTracking) {
    return (
      <UserTrackingModal
        isOpen={isTrackingModalOpen}
        onClose={() => {
          setIsTrackingModalOpen(false);
          if (location.search.includes("track=")) {
            navigate("/customers", { replace: true });
          }
        }}
        user={selectedUserForTracking}
        onStatusChange={(userId, newStatus) => {
          setCustomers((prev) =>
            prev.map((c) =>
              c._id === userId ? { ...c, status: newStatus } : c
            )
          );
        }}
        onUserUpdated={handleCustomerUpdated}
        availableCities={availableCities}
      />
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6">
      {/* Compact SweetAlert2 Modal Styling */}
      <style>{`
        .swal2-popup.compact-swal-modal {
          width: 360px !important;
          max-width: 90vw !important;
          padding: 18px 16px !important;
          border-radius: 18px !important;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.15) !important;
        }
        .swal2-popup.compact-swal-modal .swal2-icon {
          width: 44px !important;
          height: 44px !important;
          margin: 6px auto 10px !important;
          border-width: 3px !important;
        }
        .swal2-popup.compact-swal-modal .swal2-icon .swal2-icon-content {
          font-size: 24px !important;
        }
        .swal2-popup.compact-swal-modal .swal2-title {
          font-size: 15.5px !important;
          font-weight: 700 !important;
          color: #111827 !important;
          padding: 0 !important;
          margin-bottom: 5px !important;
        }
        .swal2-popup.compact-swal-modal .swal2-html-container {
          font-size: 12px !important;
          color: #4B5563 !important;
          line-height: 1.45 !important;
          margin: 0 !important;
          padding: 0 4px !important;
        }
        .swal2-popup.compact-swal-modal .swal2-actions {
          margin-top: 14px !important;
          gap: 8px !important;
          width: 100% !important;
          justify-content: center !important;
        }
        .swal2-popup.compact-swal-modal .swal2-actions button {
          font-size: 11.5px !important;
          font-weight: 600 !important;
          padding: 6px 14px !important;
          border-radius: 8px !important;
          margin: 0 !important;
        }
      `}</style>

      {/* Notifications */}
      {errors && (
        <div className="alert alert-danger shadow-sm rounded-xl mb-4 text-sm flex items-center justify-between">
          <span>{errors}</span>
          <button
            type="button"
            className="btn-close text-xs"
            onClick={() => setErrors("")}
          ></button>
        </div>
      )}

      {success && (
        <div className="alert alert-success shadow-sm rounded-xl mb-4 text-sm flex items-center justify-between">
          <span>{success}</span>
          <button
            type="button"
            className="btn-close text-xs"
            onClick={() => setSuccess("")}
          ></button>
        </div>
      )}

      {/* Main Container Card */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-4 sm:p-6 overflow-hidden">
        {/* ================================================================
            PAGE HEADER & HERO BADGE (Compact & Sleek)
        ================================================================= */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm flex-shrink-0"
              style={{ backgroundColor: "#7A0E2E" }}
            >
              <FontAwesomeIcon
                icon={faUsers}
                className="text-base text-amber-300"
              />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-gray-900 tracking-tight m-0">
                  All Users Directory
                </h2>
                {hasActiveFilters ? (
                  <>
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white shadow-2xs"
                      style={{
                        backgroundColor: "#7A0E2E",
                        border: "1px solid #630B25",
                      }}
                      title="Current filtered count and criteria"
                    >
                      <FontAwesomeIcon icon={faFilter} className="text-[10px] text-amber-300" />
                      <span>{filteredCountSummary.fullText}</span>
                    </span>
                    <span
                      className="badge rounded-pill fw-semibold text-gray-500 bg-gray-100"
                      style={{
                        fontSize: "11px",
                        padding: "3px 8px",
                      }}
                      title="Total users stored in database"
                    >
                      {customers.length} Total in DB
                    </span>
                  </>
                ) : (
                  <span
                    className="badge rounded-pill fw-semibold"
                    style={{
                      backgroundColor: "rgba(122, 14, 46, 0.08)",
                      color: "#7A0E2E",
                      fontSize: "11.5px",
                      padding: "3px 8px",
                    }}
                  >
                    {customers.length} Total
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 m-0">
                Manage, search, track, and monitor all registered users in tabular format
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExportingExcel || filteredCustomers.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-white shadow-2xs transition-all cursor-pointer hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
              style={{
                height: "31px",
                fontSize: "11.5px",
                backgroundColor: "#059669",
                border: "1px solid #047857",
              }}
              title="Download Excel spreadsheet of users with all separate fields"
            >
              <FontAwesomeIcon icon={faFileExcel} className="text-xs" />
              <span>{isExportingExcel ? "Exporting..." : "Export Excel"}</span>
            </button>

            <button
              type="button"
              onClick={handleExportPDF}
              disabled={isExporting || filteredCustomers.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-white shadow-2xs transition-all cursor-pointer hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
              style={{
                height: "31px",
                fontSize: "11.5px",
                backgroundColor: "#7A0E2E",
                border: "1px solid #630B25",
              }}
              title="Download PDF report of users"
            >
              <FontAwesomeIcon icon={faFilePdf} className="text-xs" />
              <span>{isExporting ? "Generating PDF..." : "Export PDF"}</span>
            </button>

            <div className="text-xs text-gray-500 font-medium ml-1">
              Showing <strong className="text-gray-900">{filteredCustomers.length}</strong> of{" "}
              <strong className="text-gray-900">{customers.length}</strong> users
            </div>
          </div>
        </div>

        {/* ================================================================
            DYNAMIC FILTERED COUNT SUMMARY BANNER (Shows e.g. "20 Owners (Today)")
        ================================================================= */}
        {hasActiveFilters && (
          <div className="flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-2xl bg-gradient-to-r from-[#7A0E2E]/10 via-amber-500/10 to-transparent border border-[#7A0E2E]/20 text-[#7A0E2E] shadow-2xs my-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="w-2.5 h-2.5 rounded-full bg-[#7A0E2E] animate-pulse flex-shrink-0" />
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-semibold text-gray-600">Active Filter Result:</span>
                <span className="inline-flex items-center gap-1.5 text-sm font-black text-[#7A0E2E] bg-white px-2.5 py-0.5 rounded-lg border border-[#7A0E2E]/25 shadow-2xs">
                  <FontAwesomeIcon icon={faFilter} className="text-[10px] text-amber-600" />
                  {filteredCountSummary.fullText}
                </span>
                <span className="text-gray-500 font-medium text-xs ml-1">
                  (Showing {filteredCustomers.length} of {customers.length} total users)
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetAllFilters}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A0E2E] hover:text-[#5c0a22] hover:bg-[#7A0E2E]/10 bg-white px-2.5 py-1 rounded-lg border border-[#7A0E2E]/20 transition-all cursor-pointer shadow-2xs flex-shrink-0"
              title="Reset all active filters"
            >
              <FontAwesomeIcon icon={faUndo} className="text-[10px]" />
              <span>Reset Filters</span>
            </button>
          </div>
        )}

        {/* ================================================================
            TOP USER TYPE SUMMARY STAT CARDS (Clickable Filter Cards)
        ================================================================= */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 my-3">
          {/* Card 1: Total Users */}
          <div
            onClick={() => setSelectedUserType("All")}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${
              selectedUserType === "All"
                ? "bg-[#7A0E2E]/5 border-[#7A0E2E] shadow-sm ring-1 ring-[#7A0E2E]"
                : "bg-white border-gray-200/90 hover:border-gray-300 hover:shadow-sm"
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                  Total Users
                </span>
                {hasActiveFilters && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-200">
                    Filtered
                  </span>
                )}
              </div>
              <span className="text-xl font-black text-gray-900 mt-0.5 block">
                {userCounts.total}
              </span>
            </div>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
              selectedUserType === "All" ? "bg-[#7A0E2E] text-white" : "bg-rose-50 text-[#7A0E2E]"
            }`}>
              <Users size={17} />
            </div>
          </div>

          {/* Card 2: Property Owners */}
          <div
            onClick={() => setSelectedUserType(selectedUserType === "Property Owner" ? "All" : "Property Owner")}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${
              selectedUserType === "Property Owner"
                ? "bg-amber-500/10 border-amber-600 shadow-sm ring-1 ring-amber-600"
                : "bg-white border-gray-200/90 hover:border-gray-300 hover:shadow-sm"
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                  Property Owners
                </span>
                {selectedUserType === "Property Owner" && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
                    Active
                  </span>
                )}
              </div>
              <span className="text-xl font-black text-gray-900 mt-0.5 block">
                {userCounts.propertyOwner}
              </span>
            </div>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
              selectedUserType === "Property Owner" ? "bg-amber-600 text-white" : "bg-amber-50 text-amber-600"
            }`}>
              <User size={17} />
            </div>
          </div>

          {/* Card 3: Buyers */}
          <div
            onClick={() => setSelectedUserType(selectedUserType === "Buyer" ? "All" : "Buyer")}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${
              selectedUserType === "Buyer"
                ? "bg-sky-500/10 border-sky-600 shadow-sm ring-1 ring-sky-600"
                : "bg-white border-gray-200/90 hover:border-gray-300 hover:shadow-sm"
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                  Buyers
                </span>
                {selectedUserType === "Buyer" && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 border border-sky-300">
                    Active
                  </span>
                )}
              </div>
              <span className="text-xl font-black text-gray-900 mt-0.5 block">
                {userCounts.buyer}
              </span>
            </div>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
              selectedUserType === "Buyer" ? "bg-sky-600 text-white" : "bg-sky-50 text-sky-600"
            }`}>
              <UserCheck size={17} />
            </div>
          </div>

          {/* Card 4: Tenants */}
          <div
            onClick={() => setSelectedUserType(selectedUserType === "Tenant" ? "All" : "Tenant")}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${
              selectedUserType === "Tenant"
                ? "bg-teal-500/10 border-teal-600 shadow-sm ring-1 ring-teal-600"
                : "bg-white border-gray-200/90 hover:border-gray-300 hover:shadow-sm"
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                  Tenants
                </span>
                {selectedUserType === "Tenant" && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-teal-100 text-teal-800 border border-teal-300">
                    Active
                  </span>
                )}
              </div>
              <span className="text-xl font-black text-gray-900 mt-0.5 block">
                {userCounts.tenant}
              </span>
            </div>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
              selectedUserType === "Tenant" ? "bg-teal-600 text-white" : "bg-teal-50 text-teal-600"
            }`}>
              <KeyRound size={17} />
            </div>
          </div>

          {/* Card 4: Builders / Developers */}
          <div
            onClick={() => setSelectedUserType(selectedUserType === "Builder / Developer" ? "All" : "Builder / Developer")}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${
              selectedUserType === "Builder / Developer"
                ? "bg-purple-500/10 border-purple-600 shadow-sm ring-1 ring-purple-600"
                : "bg-white border-gray-200/90 hover:border-gray-300 hover:shadow-sm"
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                  Builders / Devs
                </span>
                {selectedUserType === "Builder / Developer" && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-300">
                    Active
                  </span>
                )}
              </div>
              <span className="text-xl font-black text-gray-900 mt-0.5 block">
                {userCounts.builderDeveloper}
              </span>
            </div>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
              selectedUserType === "Builder / Developer" ? "bg-purple-600 text-white" : "bg-purple-50 text-purple-600"
            }`}>
              <Building2 size={17} />
            </div>
          </div>
        </div>

        {/* Scoped CSS for scrollbar hiding if screen narrows */}
        <style>{`
          .filter-horizontal-scroll::-webkit-scrollbar {
            display: none !important;
            width: 0 !important;
            height: 0 !important;
          }
          .filter-horizontal-scroll {
            -ms-overflow-style: none !important;
            scrollbar-width: none !important;
          }
        `}</style>

        {/* ================================================================
            HORIZONTAL SCROLLABLE FILTER TOOLBAR (WITH TOP RESET BUTTON)
        ================================================================= */}
        <div className="bg-gray-50/90 border border-gray-200/90 rounded-2xl p-2.5 sm:p-3 mb-4 mt-3 shadow-xs">
          {/* Top Bar: Always Visible Reset Button & Filter Status */}
          <div className="flex items-center justify-between gap-3 mb-2.5 px-0.5 border-b border-gray-200/60 pb-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <FontAwesomeIcon icon={faFilter} className="text-[#7A0E2E] text-xs" />
                <span>Filter & Search</span>
              </span>
              {hasActiveFilters && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#7A0E2E]/10 text-[#7A0E2E]">
                  {activeFiltersCount} active
                </span>
              )}
            </div>

            {/* Reset Button - Prominently at Top */}
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white shadow-xs transition-all cursor-pointer hover:opacity-95"
                style={{ backgroundColor: "#7A0E2E" }}
                title="Reset all filters to default"
              >
                <FontAwesomeIcon icon={faUndo} className="text-xs" />
                <span>Reset Filters ({activeFiltersCount})</span>
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium text-gray-400 bg-gray-100 border border-gray-200 cursor-not-allowed opacity-60"
                title="No active filters to reset"
              >
                <FontAwesomeIcon icon={faUndo} className="text-xs" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          <HorizontalScrollContainer gap="10px" btnHeight="36px">
            {/* 1. Search */}
            <div className="flex-shrink-0" style={{ width: "230px" }}>
              <div className="relative">
                <FontAwesomeIcon
                  icon={faSearch}
                  className="text-gray-400 text-xs absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ID, Name, Mobile, Email..."
                  className="w-full pl-8 pr-7 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#7A0E2E]"
                  style={{ height: "36px" }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                    title="Clear search"
                  >
                    <FontAwesomeIcon icon={faTimes} className="text-xs" />
                  </button>
                )}
              </div>
            </div>

            {/* 2. User Type: Buyer, Tenant, Property Owner, Builder / Developer */}
            <div className="flex-shrink-0" style={{ width: "210px" }}>
              <select
                value={selectedUserType}
                onChange={(e) => setSelectedUserType(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 font-medium focus:outline-none focus:border-[#7A0E2E] cursor-pointer"
                style={{ height: "36px" }}
              >
                <option value="All">All User Types ({userCounts.total})</option>
                <option value="Property Owner">Property Owner ({userCounts.propertyOwner})</option>
                <option value="Buyer">Buyer ({userCounts.buyer})</option>
                <option value="Tenant">Tenant ({userCounts.tenant})</option>
                <option value="Builder / Developer">Builder / Developer ({userCounts.builderDeveloper})</option>
              </select>
            </div>

            {/* 3. City */}
            <div className="flex-shrink-0" style={{ width: "145px" }}>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 font-medium focus:outline-none focus:border-[#7A0E2E] cursor-pointer"
                style={{ height: "36px" }}
              >
                <option value="All">Cities</option>
                {availableCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Verification Status */}
            <div className="flex-shrink-0" style={{ width: "155px" }}>
              <select
                value={selectedVerification}
                onChange={(e) => setSelectedVerification(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 font-medium focus:outline-none focus:border-[#7A0E2E] cursor-pointer"
                style={{ height: "36px" }}
              >
                <option value="All">Verification Status</option>
                <option value="Verified">Verified</option>
                <option value="Unverified">Unverified</option>
              </select>
            </div>

            {/* 5. Account Status */}
            <div className="flex-shrink-0" style={{ width: "145px" }}>
              <select
                value={selectedAccountStatus}
                onChange={(e) => setSelectedAccountStatus(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 font-medium focus:outline-none focus:border-[#7A0E2E] cursor-pointer"
                style={{ height: "36px" }}
              >
                <option value="All">Account Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Blocked">Blocked</option>
              </select>
            </div>

            {/* 6. Registration Date */}
            <div className="flex-shrink-0" style={{ width: "155px" }}>
              <select
                value={selectedDateRange}
                onChange={(e) => {
                  setSelectedDateRange(e.target.value);
                  if (
                    e.target.value === "All" ||
                    e.target.value === "today" ||
                    e.target.value === "last_7_days" ||
                    e.target.value === "last_30_days"
                  ) {
                    setCustomStartDate("");
                    setCustomEndDate("");
                  }
                }}
                className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 font-medium focus:outline-none focus:border-[#7A0E2E] cursor-pointer"
                style={{ height: "36px" }}
              >
                <option value="All">Registration Date</option>
                <option value="today">Today</option>
                <option value="last_7_days">Last 7 Days</option>
                <option value="last_30_days">Last 30 Days</option>
                <option value="custom">Custom Date</option>
                <option value="date_range">Date Range</option>
              </select>
            </div>

            {/* Custom Single Date (Particular Date) with Calendar Picker */}
            {selectedDateRange === "custom" && (
              <div className="flex-shrink-0" style={{ width: "175px" }}>
                <div
                  className="relative flex items-center bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 cursor-pointer hover:border-[#7A0E2E] focus-within:border-[#7A0E2E] transition-colors"
                  style={{ height: "36px" }}
                  onClick={(e) => {
                    const inp = e.currentTarget.querySelector("input[type='date']");
                    if (inp && inp.showPicker) {
                      try {
                        inp.showPicker();
                      } catch (_) { }
                    }
                  }}
                  title="Click to open calendar and select particular date"
                >
                  <FontAwesomeIcon
                    icon={faCalendarAlt}
                    className="text-[#7A0E2E] text-xs mr-2 pointer-events-none"
                  />
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="w-full bg-transparent text-xs text-gray-800 font-medium focus:outline-none cursor-pointer"
                  />
                  {customStartDate && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCustomStartDate("");
                      }}
                      className="text-gray-400 hover:text-gray-600 ml-1 p-0.5"
                      title="Clear date"
                    >
                      <FontAwesomeIcon icon={faTimes} className="text-[10px]" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Custom Date Range (From - To) with Calendar Pickers */}
            {selectedDateRange === "date_range" && (
              <>
                <div className="flex-shrink-0" style={{ width: "165px" }}>
                  <div
                    className="relative flex items-center bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 cursor-pointer hover:border-[#7A0E2E] focus-within:border-[#7A0E2E] transition-colors"
                    style={{ height: "36px" }}
                    onClick={(e) => {
                      const inp = e.currentTarget.querySelector("input[type='date']");
                      if (inp && inp.showPicker) {
                        try {
                          inp.showPicker();
                        } catch (_) { }
                      }
                    }}
                    title="From Date"
                  >
                    <FontAwesomeIcon
                      icon={faCalendarAlt}
                      className="text-[#7A0E2E] text-xs mr-2 pointer-events-none"
                    />
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="w-full bg-transparent text-xs text-gray-800 font-medium focus:outline-none cursor-pointer"
                    />
                    {customStartDate && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCustomStartDate("");
                        }}
                        className="text-gray-400 hover:text-gray-600 ml-1 p-0.5"
                        title="Clear start date"
                      >
                        <FontAwesomeIcon icon={faTimes} className="text-[10px]" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex-shrink-0" style={{ width: "165px" }}>
                  <div
                    className="relative flex items-center bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 cursor-pointer hover:border-[#7A0E2E] focus-within:border-[#7A0E2E] transition-colors"
                    style={{ height: "36px" }}
                    onClick={(e) => {
                      const inp = e.currentTarget.querySelector("input[type='date']");
                      if (inp && inp.showPicker) {
                        try {
                          inp.showPicker();
                        } catch (_) { }
                      }
                    }}
                    title="To Date"
                  >
                    <FontAwesomeIcon
                      icon={faCalendarAlt}
                      className="text-[#7A0E2E] text-xs mr-2 pointer-events-none"
                    />
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="w-full bg-transparent text-xs text-gray-800 font-medium focus:outline-none cursor-pointer"
                    />
                    {customEndDate && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCustomEndDate("");
                        }}
                        className="text-gray-400 hover:text-gray-600 ml-1 p-0.5"
                        title="Clear end date"
                      >
                        <FontAwesomeIcon icon={faTimes} className="text-[10px]" />
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* 7. Sort By */}
            <div className="flex-shrink-0" style={{ width: "155px" }}>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 font-medium focus:outline-none focus:border-[#7A0E2E] cursor-pointer"
                style={{ height: "36px" }}
              >
                <option value="latest">Sort By</option>
                <option value="oldest">Oldest Registered</option>
              </select>
            </div>

            {/* Page Size */}
            <div className="flex-shrink-0" style={{ width: "105px" }}>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 font-medium focus:outline-none focus:border-[#7A0E2E] cursor-pointer"
                style={{ height: "36px" }}
              >
                <option value={10}>10 / page</option>
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>
            </div>
          </HorizontalScrollContainer>
        </div>

        {/* ================================================================
            BULK ACTION BAR FOR USERS
        ================================================================= */}
        {selectedUserIds.length > 0 && (
          <div className="flex items-center justify-between gap-3 p-3 my-3 rounded-xl bg-rose-50 border border-rose-200 shadow-xs animate-fadeIn">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
              <span className="text-xs font-bold text-rose-900">
                {selectedUserIds.length} user{selectedUserIds.length > 1 ? "s" : ""} selected
              </span>
              <span className="text-xs text-rose-600 font-medium hidden sm:inline">
                (Permanent Hard Delete from Database)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedUserIds([])}
                className="px-3 py-1 text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              >
                Deselect All
              </button>
              {can("users", "delete") && (
                <button
                  type="button"
                  onClick={() => handleDeleteUsers(selectedUserIds)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  <FontAwesomeIcon icon={faTrash} className="text-xs" />
                  <span>Delete Selected ({selectedUserIds.length})</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            CUSTOMER DATA TABLE
        ================================================================= */}
        <StickyTableWrapper className="mt-4">
          <div className="overflow-x-auto">
          <table
            className="table table-hover align-middle border-separate border-spacing-0 w-full"
            style={{ borderRadius: "10px", overflow: "hidden" }}
          >
            <thead>
              <tr style={{ backgroundColor: "#7A0E2E" }}>
                <th
                  className="py-3 px-2 text-center text-xs font-bold text-white tracking-wide align-middle"
                  style={{ backgroundColor: "#7A0E2E", width: "40px" }}
                >
                  <input
                    type="checkbox"
                    className="cursor-pointer rounded border-gray-300 text-[#7A0E2E] focus:ring-[#7A0E2E]"
                    style={{ width: "16px", height: "16px" }}
                    checked={
                      paginatedCustomers.length > 0 &&
                      paginatedCustomers.every((c) =>
                        selectedUserIds.includes(String(c._id || c.id))
                      )
                    }
                    onChange={handleSelectAll}
                    title="Select All on Current Page"
                  />
                </th>
                <th
                  className="py-3 px-3 text-center text-xs font-bold text-white tracking-wide align-middle"
                  style={{ backgroundColor: "#7A0E2E", width: "48px" }}
                >
                  #
                </th>
                <th
                  className="py-3 px-3.5 text-left text-xs font-bold text-white tracking-wide align-middle"
                  style={{ backgroundColor: "#7A0E2E", minWidth: "150px" }}
                >
                  Customer ID
                </th>
                <th
                  className="py-3 px-3.5 text-left text-xs font-bold text-white tracking-wide align-middle"
                  style={{ backgroundColor: "#7A0E2E", minWidth: "180px" }}
                >
                  Profile & Name
                </th>
                <th
                  className="py-3 px-3.5 text-left text-xs font-bold text-white tracking-wide align-middle"
                  style={{ backgroundColor: "#7A0E2E", minWidth: "160px" }}
                >
                  Contact & City
                </th>
                <th
                  className="py-3 px-3.5 text-left text-xs font-bold text-white tracking-wide align-middle"
                  style={{ backgroundColor: "#7A0E2E", minWidth: "140px" }}
                >
                  User Type
                </th>
                <th
                  className="py-3 px-3.5 text-left text-xs font-bold text-white tracking-wide align-middle"
                  style={{ backgroundColor: "#7A0E2E", minWidth: "120px" }}
                >
                  Signed Up
                </th>
                <th
                  className="py-3 px-3.5 text-left text-xs font-bold text-white tracking-wide align-middle"
                  style={{ backgroundColor: "#7A0E2E", minWidth: "120px" }}
                >
                  Status
                </th>
                <th
                  className="py-3 px-3.5 text-left text-xs font-bold text-white tracking-wide align-middle"
                  style={{ backgroundColor: "#7A0E2E", minWidth: "140px" }}
                >
                  Registered Date
                </th>
                <th
                  className="py-3 px-3 text-center text-xs font-bold text-white tracking-wide align-middle"
                  style={{ backgroundColor: "#7A0E2E", minWidth: "150px" }}
                >
                  Actions & Tracking
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="text-center py-12">
                    <div
                      className="spinner-border text-danger"
                      role="status"
                      style={{ color: "#7A0E2E", width: "2.2rem", height: "2.2rem" }}
                    >
                      <span className="visually-hidden">Loading users...</span>
                    </div>
                    <p className="text-muted mt-2.5 text-xs font-semibold mb-0">
                      Loading user directory...
                    </p>
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="text-center py-10 text-xs text-gray-500 font-semibold"
                  >
                    No users found matching current filters.
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map((customer, index) => {
                  const isVerified = customer.status === "Verified";
                  const cid = getCustomerId(customer);
                  const rowNum = (currentPage - 1) * pageSize + index + 1;
                  const signup = formatSignupDate(customer.created_at);
                  const signedAgo = timeAgo(customer.created_at);
                  const userIdStr = String(customer._id || customer.id || "");

                  return (
                    <tr
                      key={customer._id || index}
                      className="hover:bg-amber-50/40 transition-colors cursor-pointer group border-b border-gray-100"
                      onClick={() => handleOpenUserTracking(customer)}
                    >
                      {/* Checkbox */}
                      <td
                        className="text-center py-3 px-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          className="cursor-pointer rounded border-gray-300 text-[#7A0E2E] focus:ring-[#7A0E2E]"
                          style={{ width: "16px", height: "16px" }}
                          checked={selectedUserIds.includes(userIdStr)}
                          onChange={(e) => handleSelectUser(e, userIdStr)}
                        />
                      </td>

                      {/* Index */}
                      <td className="text-center text-xs font-semibold text-gray-500 py-3 px-3">
                        {rowNum}
                      </td>

                      {/* Unique Customer ID (e.g. ZB-CU-2B379E) */}
                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50/80 border border-[#7A0E2E]/20">
                          <span className="font-mono text-xs font-bold text-[#7A0E2E] tracking-tight">
                            {cid}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleCopyId(e, cid)}
                            className="text-gray-400 hover:text-[#7A0E2E] transition-colors"
                            title="Copy Customer ID"
                          >
                            <FontAwesomeIcon
                              icon={copiedId === cid ? faCheck : faCopy}
                              className={`text-[11px] ${copiedId === cid ? "text-emerald-600" : ""
                                }`}
                            />
                          </button>
                        </div>
                      </td>

                      {/* Profile & Name */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="relative w-9 h-9 flex-shrink-0">
                            <div className="w-9 h-9 rounded-full bg-rose-50 border border-[#7A0E2E]/20 text-[#7A0E2E] flex items-center justify-center font-bold text-xs shadow-sm select-none">
                              {(customer.full_name || "U")
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                            {customer.profile_image && (
                              <img
                                src={
                                  customer.profile_image.startsWith("http")
                                    ? customer.profile_image
                                    : `${API_BASE_URL}/${customer.profile_image}`
                                }
                                alt=""
                                className="absolute inset-0 w-9 h-9 rounded-full object-cover border border-gray-200 shadow-sm"
                                onError={(e) => {
                                  e.target.style.display = "none";
                                }}
                              />
                            )}
                            <span
                              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${isVerified ? "bg-emerald-500" : "bg-amber-500"
                                }`}
                            />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-gray-900 group-hover:text-[#7A0E2E] transition-colors">
                              {customer.full_name || "Unnamed User"}
                            </div>
                            <span className="text-[11px] text-gray-500 block">
                              {customer.company_name || "Individual"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Contact Details & City */}
                      <td className="py-3 px-3 text-xs">
                        <div className="font-semibold text-gray-800">
                          {customer.mobile_number || "No contact"}
                        </div>
                        <div className="text-gray-500 text-[11px] truncate max-w-xs">
                          {customer.email || "No email"}
                        </div>
                        <div className="text-gray-600 text-[11px] font-medium flex items-center gap-1 mt-0.5">
                          <FontAwesomeIcon
                            icon={faCity}
                            className="text-[#7A0E2E] text-[10px]"
                          />
                          {customer.city || "Not set"}
                        </div>
                      </td>

                      {/* User Type */}
                      <td className="py-3 px-3">
                        {(() => {
                          const groupLabel = userTypeGroup(customer.user_type);
                          const gLower = groupLabel.toLowerCase();
                          const badgeStyle = gLower.includes("tenant")
                            ? "bg-teal-50 text-teal-700 border-teal-200"
                            : gLower.includes("buyer")
                              ? "bg-sky-50 text-sky-700 border-sky-200"
                              : gLower.includes("owner")
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : gLower.includes("builder") || gLower.includes("developer")
                                  ? "bg-purple-50 text-purple-700 border-purple-200"
                                  : "bg-gray-100 text-gray-700 border-gray-200";
                          return (
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeStyle}`}>
                              {groupLabel}
                            </span>
                          );
                        })()}
                      </td>

                      {/* Sign-up date */}
                      <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                        <div className="font-semibold text-gray-800">{signup.main}</div>
                        <div className="text-[11px] text-gray-500">
                          {[signup.sub, signedAgo].filter(Boolean).join(" · ")}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 ${isVerified
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : customer.status === "Block"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${isVerified
                              ? "bg-emerald-500"
                              : customer.status === "Block"
                                ? "bg-rose-500"
                                : "bg-amber-500"
                              }`}
                          ></span>
                          {customer.status || "Not set"}
                        </span>
                      </td>

                      {/* Registered Date */}
                      <td className="py-3 px-3 text-xs whitespace-nowrap">
                        <div className="font-semibold text-gray-800">
                          {formatRegDate(customer.created_at).main}
                        </div>
                        <span className="text-[10px] text-gray-500 font-medium">
                          {formatRegDate(customer.created_at).sub}
                        </span>
                      </td>

                      {/* Actions & Tracking Button */}
                      <td className="py-3 px-3 text-center">
                        <div
                          className="flex items-center justify-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {/* Edit Customer Button */}
                          {(!can || can("users", "update") || can("users", "edit")) && (
                            <button
                              type="button"
                              className="btn btn-sm text-xs py-1 px-2 rounded-lg font-medium shadow-none transition-all d-inline-flex align-items-center gap-1 border border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 hover:border-blue-300"
                              style={{
                                height: "28px",
                                fontSize: "11px",
                                fontWeight: "600",
                              }}
                              onClick={() => handleOpenEditModal(customer)}
                              title="Edit Customer Details"
                            >
                              <FontAwesomeIcon
                                icon={faEdit}
                                style={{ fontSize: "10px" }}
                              />
                              <span>Edit</span>
                            </button>
                          )}

                          {/* Clean, Compact Track User Button */}
                          <button
                            className="btn btn-sm text-xs py-1 px-2.5 rounded-lg text-white font-medium shadow-none transition-all d-inline-flex align-items-center gap-1"
                            style={{
                              backgroundColor: "#7A0E2E",
                              height: "28px",
                              fontSize: "11px",
                              fontWeight: "600",
                            }}
                            onClick={() => handleOpenUserTracking(customer)}
                            title="Open 360° User Tracking Dossier"
                          >
                            <FontAwesomeIcon
                              icon={faEye}
                              style={{ fontSize: "10px" }}
                            />
                            <span>Track</span>
                          </button>

                          {/* Block / Unblock Button */}
                          {customer.deleted_at ? (
                            can("users", "approve") && (
                              <button
                                className="btn btn-warning btn-sm text-xs py-1 px-2 rounded-lg d-inline-flex align-items-center gap-1"
                                style={{ height: "28px", fontSize: "11px" }}
                                title="Restore User"
                                onClick={() => handleRestoreUser(customer._id)}
                              >
                                <FontAwesomeIcon icon={faUndo} style={{ fontSize: "10px" }} />
                                <span>Restore</span>
                              </button>
                            )
                          ) : (
                            <button
                              className={`btn btn-sm text-xs py-1 px-2 rounded-lg font-medium d-inline-flex align-items-center ${isVerified
                                ? "btn-outline-danger"
                                : "btn-outline-success"
                                }`}
                              style={{ height: "28px", fontSize: "11px" }}
                              onClick={() =>
                                handleStatusChange(
                                  customer.status,
                                  customer._id
                                )
                              }
                              title={isVerified ? "Block User" : "Unblock User"}
                            >
                              {isVerified ? "Block" : "Unblock"}
                            </button>
                          )}

                          {/* Delete Button */}
                          {can("users", "delete") && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger text-xs py-1 px-2 rounded-lg font-medium d-inline-flex align-items-center gap-1"
                              style={{ height: "28px", fontSize: "11px" }}
                              onClick={() =>
                                handleDeleteUsers([userIdStr])
                              }
                              title="Delete User Permanently"
                            >
                              <FontAwesomeIcon
                                icon={faTrash}
                                style={{ fontSize: "10px" }}
                              />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        </StickyTableWrapper>

        {/* Full Professional Pagination at Bottom */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 mt-3 border-t border-gray-100 text-xs text-gray-600">
          <div>
            Showing{" "}
            <strong className="text-gray-900">
              {filteredCustomers.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </strong>{" "}
            to{" "}
            <strong className="text-gray-900">
              {Math.min(currentPage * pageSize, filteredCustomers.length)}
            </strong>{" "}
            of{" "}
            <strong className="text-gray-900">{filteredCustomers.length}</strong>{" "}
            users
          </div>

          <div className="flex items-center gap-2">
            <nav aria-label="Customer pagination">
              <ul className="pagination pagination-sm mb-0 gap-1 align-items-center flex-wrap">
                {/* First Page */}
                <li className={`page-item ${currentPage === 1 ? "disabled" : ""}`}>
                  <button
                    className="page-link rounded-2 px-2.5 py-1 text-xs border"
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    title="First Page"
                  >
                    « First
                  </button>
                </li>

                {/* Prev */}
                <li className={`page-item ${currentPage === 1 ? "disabled" : ""}`}>
                  <button
                    className="page-link rounded-2 px-2.5 py-1 text-xs border"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    title="Previous Page"
                  >
                    ‹ Prev
                  </button>
                </li>

                {/* Numbered Page Buttons */}
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => {
                    return (
                      p === 1 ||
                      p === totalPages ||
                      Math.abs(p - currentPage) <= 2
                    );
                  })
                  .map((pageNum, idx, arr) => {
                    const prev = arr[idx - 1];
                    const isActive = currentPage === pageNum;
                    return (
                      <React.Fragment key={pageNum}>
                        {prev && pageNum - prev > 1 && (
                          <li className="page-item disabled px-1 text-muted small">...</li>
                        )}
                        <li className={`page-item ${isActive ? "active" : ""}`}>
                          <button
                            className="page-link rounded-2 fw-bold text-xs d-flex align-items-center justify-content-center shadow-xs"
                            style={{
                              minWidth: "30px",
                              height: "30px",
                              backgroundColor: isActive ? "#7A0E2E" : undefined,
                              borderColor: isActive ? "#7A0E2E" : undefined,
                              color: isActive ? "#FFFFFF" : undefined,
                            }}
                            onClick={() => setCurrentPage(pageNum)}
                          >
                            {pageNum}
                          </button>
                        </li>
                      </React.Fragment>
                    );
                  })}

                {/* Next */}
                <li className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}>
                  <button
                    className="page-link rounded-2 px-2.5 py-1 text-xs border"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    title="Next Page"
                  >
                    Next ›
                  </button>
                </li>

                {/* Last Page */}
                <li className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}>
                  <button
                    className="page-link rounded-2 px-2.5 py-1 text-xs border"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    title="Last Page"
                  >
                    Last »
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </div>

      {/* Edit Customer Modal */}
      <EditCustomerModal
        isOpen={isEditModalOpen}
        onClose={handleCloseEditModal}
        customer={selectedCustomerForEdit}
        onCustomerUpdated={handleCustomerUpdated}
        availableCities={availableCities}
      />
    </div>
  );
};

export default CustomerList;
