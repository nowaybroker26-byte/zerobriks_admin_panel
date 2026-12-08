import { EP, API_BASE_URL } from '../../Api/endpoints';
import React, { useState, useEffect, useRef, useContext } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import {
  Home,
  Building2,
  FolderKanban,
  Users,
  Bed,
  Globe,
  Bell,
  MessageSquare,
  Mail,
  FileBarChart,
  IndianRupee,
  MapPin,
  Activity,
  CreditCard,
  Gift,
  Smartphone,
  ShieldCheck,
  UserCog,
  Menu,
  LogOut,
  Lock,
  Search,
  Calendar,
  ChevronDown,
  Video,
  Megaphone,
  X,
} from "lucide-react";
import { FaUserCircle } from "react-icons/fa";
import axios from "axios";
import "./style.css";
import zerobriksLogo from "./zerobriks_logo.png";
import { MyContext } from "../../App";
import {
  clearRoleFromSession,
  clearAllowedCitiesFromSession,
} from "../../permissions/permissionConfig";

// Categorized Sidebar Configuration matching reference UI
const SIDEBAR_SECTIONS = [
  {
    section: null,
    items: [
      {
        name: "Dashboard",
        icon: Home,
        href: "/admin",
        moduleKey: "admin",
      },
    ],
  },
  {
    section: "PROPERTY MANAGEMENT",
    items: [
      {
        name: "Property Directory",
        icon: Building2,
        href: "/properties",
        moduleKey: "myInventory",
      },
      {
        name: "Builder Projects",
        icon: FolderKanban,
        href: "/projects",
        moduleKey: "projects",
      },
    ],
  },
  {
    section: "USERS MANAGEMENT",
    items: [
      {
        name: "All Users",
        icon: Users,
        href: "/customers",
        moduleKey: "users",
      },
      {
        name: "PG Seekers",
        icon: Bed,
        href: "/user-type/PG",
        moduleKey: "users",
        comingSoon: true,
        badge: "Soon",
      },
      {
        name: "NRI Clients",
        icon: Globe,
        href: "/customers",
        moduleKey: "users",
        comingSoon: true,
        badge: "Soon",
      },
    ],
  },
  {
    section: "COMMUNICATION",
    items: [
      {
        name: "Notifications",
        icon: Bell,
        href: "/notificationsList",
        moduleKey: "notifications",
        dot: true,
      },
      {
        name: "Inquiries",
        icon: Mail,
        href: "/inquiry",
        moduleKey: "inquiries",
      },
      {
        name: "Feedback",
        icon: MessageSquare,
        href: "/feedbacks",
        moduleKey: "feedback",
      },
      {
        name: "Virtual Tour",
        icon: Video,
        href: "/virtual-tour-all",
        moduleKey: "virtualTour",
      },
    ],
  },
  {
    section: "ADVERTISING",
    items: [
      {
        name: "Advertising",
        icon: Megaphone,
        href: "/hero-sliders",
        moduleKey: "offers",
      },
      {
        name: "Offers & Coupons",
        icon: Gift,
        href: "/offers",
        moduleKey: "offers",
      },
    ],
  },
  {
    section: "BUSINESS & ANALYTICS",
    items: [
      {
        name: "Reports",
        icon: FileBarChart,
        href: "/reports",
        moduleKey: "admin",
        comingSoon: true,
        badge: "Soon",
      },
      {
        name: "Revenue",
        icon: IndianRupee,
        href: "/plans-purchase-history",
        moduleKey: "planHistory",
      },
      {
        name: "City Analytics",
        icon: MapPin,
        href: "/city-analytics",
        moduleKey: "admin",
        comingSoon: true,
        badge: "Soon",
      },
      {
        name: "User Activity",
        icon: Activity,
        href: "/user-activity",
        moduleKey: "users",
        comingSoon: true,
        badge: "Soon",
      },
      {
        name: "Plan Subscriptions",
        icon: CreditCard,
        href: "/plans-purchase",
        moduleKey: "plans",
      },
    ],
  },
  {
    section: "SETTINGS",
    items: [
      {
        name: "App Settings",
        icon: Smartphone,
        href: "/admin-settings",
        moduleKey: "setting",
      },
      {
        name: "Legal & Compliance",
        icon: ShieldCheck,
        href: "/terms",
        moduleKey: "legal",
      },
      {
        name: "Admin Staff",
        icon: UserCog,
        href: "/admin-staff",
        superAdminOnly: true,
      },
      {
        name: "Roles & Permissions",
        icon: Lock,
        href: "/roles-permissions",
        superAdminOnly: true,
      },
    ],
  },
];

const Sidebar = ({ isSidebarOpen, toggleSidebar }) => {
  const location = useLocation();
  const { can, currentRole } = useContext(MyContext) || { can: () => true };

  const isActive = (path, name) => {
    if (name === "Dashboard" && (location.pathname === "/admin" || location.pathname === "/admin/admin")) return true;
    if (name === "All Users" && (location.pathname === "/customers" || location.pathname === "/admin/customers")) return true;
    if (name === "Owners" && (location.pathname === "/user-type/Owner" || location.pathname === "/admin/user-type/Owner")) return true;
    if (name === "Buyers" && (location.pathname === "/user-type/Buyer" || location.pathname === "/admin/user-type/Buyer")) return true;
    if (name === "Tenants" && (location.pathname === "/user-type/Tenant" || location.pathname === "/admin/user-type/Tenant")) return true;
    if (name === "Builders" && (location.pathname === "/developers" || location.pathname === "/admin/developers")) return true;
    if (
      ["Reports", "City Analytics", "NRI Clients", "User Activity"].includes(name)
    ) {
      return false;
    }
    if (
      name === "Advertising" &&
      [
        "/hero-sliders",
        "/sliders",
        "/advertising",
        "/advertisement",
        "/admin/advertising",
        "/admin/hero-sliders",
      ].includes(location.pathname)
    ) {
      return true;
    }
    return location.pathname === path;
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div
          onClick={toggleSidebar}
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm transition-opacity"
        />
      )}

      {/* Sidebar Drawer */}
      <aside
        className={`fixed top-0 left-0 h-full z-50 flex flex-col shadow-xl transition-all duration-300 ease-in-out ${
          isSidebarOpen
            ? "w-60 translate-x-0"
            : "-translate-x-full md:translate-x-0 md:w-20"
        }`}
      >
        {/* Top White Logo Header (Matches Reference Screenshot) */}
        <div className="h-16 bg-white flex items-center justify-between px-4 border-b border-r border-gray-200 flex-shrink-0">
          {isSidebarOpen ? (
            <Link to="/admin" className="flex items-center gap-2 overflow-hidden">
              <img
                src={zerobriksLogo}
                alt="ZEROBRIKS"
                className="h-9 w-auto object-contain"
              />
            </Link>
          ) : (
            <Link
              to="/admin"
              className="mx-auto w-9 h-9 rounded-lg bg-[#7A0E2E] flex items-center justify-center font-black text-white text-xs"
            >
              ZB
            </Link>
          )}

          <button
            onClick={toggleSidebar}
            className="p-1.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
            title={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            <Menu size={19} />
          </button>
        </div>

        {/* Maroon Navigation Body */}
        <div
          className="flex-1 flex flex-col justify-between overflow-hidden"
          style={{
            background: "linear-gradient(180deg, #68091D 0%, #38020D 100%)",
          }}
        >
          {/* Scrollable Menu List */}
          <div className="flex-1 sidebar-no-scrollbar py-3 px-3 space-y-1">
            {SIDEBAR_SECTIONS.map((group, gIdx) => {
              const visibleItems = group.items.filter((item) =>
                item.superAdminOnly
                  ? Boolean(currentRole?.isSuperAdmin)
                  : Boolean(currentRole?.isSuperAdmin) ||
                    Boolean(item.moduleKey && can(item.moduleKey, "view"))
              );

              if (visibleItems.length === 0) return null;

              return (
                <div key={gIdx} className={gIdx > 0 ? "pt-2.5" : ""}>
                  {group.section && isSidebarOpen && (
                    <div className="px-2.5 pb-1.5 text-[10px] font-bold tracking-wider uppercase text-rose-200/60">
                      {group.section}
                    </div>
                  )}

                  <div className="space-y-0.5">
                    {visibleItems.map((item) => {
                      const active = isActive(item.href, item.name);
                      const IconComp = item.icon;
                      return (
                        <Link
                          key={item.name}
                          to={item.comingSoon ? "#" : item.href}
                          onClick={(e) => {
                            if (item.comingSoon) {
                              e.preventDefault();
                              Swal.fire({
                                title: `<div style="display:flex; align-items:center; justify-content:center; width:48px; height:48px; border-radius:14px; background:rgba(122,14,46,0.08); margin:0 auto 12px; color:#7A0E2E;">
                                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                                </div><span style="font-size:18px; font-weight:700; color:#1E293B;">Coming Soon</span>`,
                                html: `<p style="font-size:13.5px; color:#475569; margin:0 0 6px;"><strong>${item.name}</strong> is currently under active development.</p><p style="font-size:12px; color:#94A3B8; margin:0;">This feature will be available in the upcoming release.</p>`,
                                showConfirmButton: true,
                                confirmButtonText: "Got it",
                                confirmButtonColor: "#7A0E2E",
                                background: "#FFFFFF",
                                width: "380px",
                                padding: "24px 20px 20px",
                                customClass: {
                                  popup: "rounded-2xl shadow-2xl border border-slate-100",
                                  confirmButton: "rounded-xl px-5 py-2 text-xs font-semibold shadow-xs",
                                },
                              });
                              return;
                            }
                            if (
                              typeof window !== "undefined" &&
                              window.innerWidth < 768
                            ) {
                              toggleSidebar();
                            }
                          }}
                          className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                            active
                              ? "text-white shadow-sm font-bold"
                              : "text-rose-100/85 hover:bg-white/10 hover:text-white"
                          }`}
                          style={
                            active
                              ? {
                                  background:
                                    "linear-gradient(90deg, #D99B26 0%, #C48519 100%)",
                                }
                              : {}
                          }
                          title={!isSidebarOpen ? (item.comingSoon ? `${item.name} (Coming Soon)` : item.name) : ""}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="relative flex-shrink-0">
                              <IconComp
                                size={16}
                                className={
                                  active ? "text-white" : "text-amber-300/90"
                                }
                              />
                              {item.dot && (
                                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-500 border border-[#68091D]" />
                              )}
                            </div>
                            {isSidebarOpen && (
                              <span className="truncate leading-tight">
                                {item.name}
                              </span>
                            )}
                          </div>

                          {isSidebarOpen && item.badge && (
                            <span
                              className="px-1.5 py-0.5 text-[9px] font-bold rounded-full text-white leading-none shadow-xs"
                              style={{
                                backgroundColor: item.comingSoon
                                  ? "rgba(217, 155, 38, 0.95)"
                                  : "#DC2626",
                              }}
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile Install App Button */}
          {isSidebarOpen && (
            <div className="px-3 pt-2 md:hidden">
              <button
                type="button"
                onClick={() => {
                  toggleSidebar();
                  window.dispatchEvent(new CustomEvent("open-pwa-install"));
                }}
                className="w-full py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#38020D] font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <Smartphone size={15} />
                Install Mobile App
              </button>
            </div>
          )}

          {/* Bottom Brand Card matching Screenshot */}
          {isSidebarOpen && (
            <div className="p-3 flex-shrink-0">
              <div
                className="rounded-xl p-2.5 border border-amber-400/25 flex items-center gap-2.5"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(120, 12, 34, 0.7) 0%, rgba(56, 2, 13, 0.9) 100%)",
                }}
              >
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-300 to-amber-600 flex items-center justify-center text-[#38020D] font-black text-xs shadow-sm flex-shrink-0">
                  <Building2 size={18} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-white tracking-wide leading-tight">
                    ZEROBRIKS
                  </div>
                  <div className="text-[10px] text-amber-300/90 font-medium leading-tight">
                    Version 1.0.0
                  </div>
                  <div className="text-[9px] text-rose-200/70 truncate mt-0.5">
                    Your Digital Agent. Zero Brokerage.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

const Navbar = ({ isSidebarOpen, toggleSidebar }) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [allCachedUsers, setAllCachedUsers] = useState([]);
  const searchContainerRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { currentRole, setIsAuthenticated, dashboardDateRange, setDashboardDateRange } =
    useContext(MyContext) || {};

  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [customStart, setCustomStart] = useState(
    dashboardDateRange?.startDate || ""
  );
  const [customEnd, setCustomEnd] = useState(
    dashboardDateRange?.endDate || ""
  );
  const datePickerRef = useRef(null);

  const DATE_PRESETS = [
    {
      id: "all_time",
      name: "All Time (Overall Data)",
      start: "",
      end: "",
      label: "All Time (Overall Data)",
    },
    {
      id: "this_month",
      name: "This Month (Nov 2026)",
      start: "2026-11-01",
      end: "2026-11-30",
      label: "01 Nov 2026 – 30 Nov 2026",
    },
    {
      id: "last_30_days",
      name: "Last 30 Days",
      start: "2026-10-21",
      end: "2026-11-20",
      label: "21 Oct 2026 – 20 Nov 2026",
    },
    {
      id: "last_6_months",
      name: "Last 6 Months (01 Apr – 30 Sep 2026)",
      start: "2026-04-01",
      end: "2026-09-30",
      label: "01 Apr 2026 – 30 Sep 2026",
    },
    {
      id: "last_year",
      name: "Last 1 Year (Nov 2025 – Nov 2026)",
      start: "2025-11-01",
      end: "2026-11-20",
      label: "01 Nov 2025 – 20 Nov 2026",
    },
  ];

  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, "0");
    const month = d.toLocaleString("en-US", { month: "short" });
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const formatRangeLabel = (start, end) => {
    if (!start && !end) return "All Time (Overall Data)";
    if (start && end) return `${formatDateDisplay(start)} – ${formatDateDisplay(end)}`;
    if (start) return `From ${formatDateDisplay(start)}`;
    return `Until ${formatDateDisplay(end)}`;
  };

  const handleSelectPreset = (preset) => {
    if (setDashboardDateRange) {
      setDashboardDateRange({
        startDate: preset.start,
        endDate: preset.end,
        label: preset.label,
        preset: preset.id,
      });
    }
    setCustomStart(preset.start);
    setCustomEnd(preset.end);
    setIsDatePickerOpen(false);
  };

  const handleApplyCustomRange = (e) => {
    if (e) e.preventDefault();
    if (!customStart && !customEnd) return;
    const label = formatRangeLabel(customStart, customEnd);
    if (setDashboardDateRange) {
      setDashboardDateRange({
        startDate: customStart,
        endDate: customEnd,
        label: label,
        preset: "custom",
      });
    }
    setIsDatePickerOpen(false);
  };

  const handleResetToAllTime = (e) => {
    if (e) e.stopPropagation();
    if (setDashboardDateRange) {
      setDashboardDateRange({
        startDate: "",
        endDate: "",
        label: "All Time (Overall Data)",
        preset: "all_time",
      });
    }
    setCustomStart("");
    setCustomEnd("");
    setIsDatePickerOpen(false);
  };

  const hasFilterSelected =
    Boolean(dashboardDateRange?.preset) &&
    dashboardDateRange?.preset !== "all_time" &&
    (Boolean(dashboardDateRange?.startDate) ||
      Boolean(dashboardDateRange?.endDate) ||
      dashboardDateRange?.preset !== "all_time");

  const toggleUserMenu = () => setIsUserMenuOpen((prev) => !prev);

  // Load users for instant global search by Customer ID (e.g. ZB-CU-2B379E), Name, Mobile, Email, City
  useEffect(() => {
    const fetchAllUsers = async () => {
      try {
        const res = await fetch(
          `${EP.API_GET_USERS}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          }
        );
        if (res.ok) {
          const json = await res.json();
          if (json.status === 1 && Array.isArray(json.data)) {
            setAllCachedUsers(json.data);
          }
        }
      } catch (err) {
        // Ignore background prefetch errors
      }
    };
    fetchAllUsers();
  }, [location.pathname]);

  useEffect(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const matches = allCachedUsers
      .filter((u) => {
        const cid = String(
          u.customer_id || `ZB-CU-${String(u._id || "").slice(-6).toUpperCase()}`
        ).toLowerCase();
        const name = String(u.full_name || "").toLowerCase();
        const mobile = String(u.mobile_number || "").toLowerCase();
        const email = String(u.email || "").toLowerCase();
        const city = String(u.city || "").toLowerCase();
        return (
          cid.includes(q) ||
          name.includes(q) ||
          mobile.includes(q) ||
          email.includes(q) ||
          city.includes(q)
        );
      })
      .slice(0, 6);
    setSearchResults(matches);
  }, [globalSearch, allCachedUsers]);

  // Close search dropdown and date picker on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      ) {
        setIsSearchOpen(false);
      }
      if (
        datePickerRef.current &&
        !datePickerRef.current.contains(e.target)
      ) {
        setIsDatePickerOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectSearchUser = (u) => {
    const cid =
      u.customer_id || `ZB-CU-${String(u._id || "").slice(-6).toUpperCase()}`;
    setIsSearchOpen(false);
    setGlobalSearch(cid);
    navigate(`/customers?search=${encodeURIComponent(cid)}&track=${encodeURIComponent(cid)}`);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter" && globalSearch.trim()) {
      setIsSearchOpen(false);
      if (searchResults.length === 1) {
        handleSelectSearchUser(searchResults[0]);
      } else {
        navigate(`/customers?search=${encodeURIComponent(globalSearch.trim())}`);
      }
    }
  };

  const renderSearchDropdown = () => {
    if (!isSearchOpen || !globalSearch.trim()) return null;
    return (
      <div className="absolute left-0 right-0 top-10 bg-white rounded-xl shadow-xl border border-gray-200 py-1.5 z-50 max-h-80 overflow-y-auto">
        {searchResults.length === 0 ? (
          <div className="px-4 py-3 text-xs text-gray-500 text-center">
            No user found for{" "}
            <span className="font-mono font-bold text-gray-800">
              "{globalSearch}"
            </span>
          </div>
        ) : (
          <>
            <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100">
              Matching Users ({searchResults.length})
            </div>
            {searchResults.map((u) => {
              const cid =
                u.customer_id ||
                `ZB-CU-${String(u._id || "").slice(-6).toUpperCase()}`;
              return (
                <button
                  key={u._id || cid}
                  type="button"
                  onClick={() => handleSelectSearchUser(u)}
                  className="w-full px-3 py-2 text-left hover:bg-amber-50/60 flex items-center justify-between gap-2 transition-colors border-b border-gray-50 last:border-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-rose-50 text-[#7A0E2E] border border-[#7A0E2E]/20">
                        {cid}
                      </span>
                      <span className="text-xs font-bold text-gray-900 truncate">
                        {u.full_name || "User"}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-500 mt-0.5 truncate">
                      {u.mobile_number || "No mobile"} • {u.city || "Pune"} •{" "}
                      <span className="font-semibold text-gray-700">
                        {u.user_type || "Owner"}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-[#7A0E2E] whitespace-nowrap">
                    Track →
                  </span>
                </button>
              );
            })}
          </>
        )}
      </div>
    );
  };

  const handleLogout = async () => {
    const token = sessionStorage.getItem("token");
    try {
      if (token && API_BASE_URL) {
        await axios.post(
          `${EP.API_LOGOUT}`,
          {},
          {
            headers: {
              Authorization: `Token ${token}`,
            },
          }
        );
      }
    } catch (error) {
      console.warn("Logout endpoint error:", error);
    } finally {
      sessionStorage.removeItem("token");
      clearRoleFromSession();
      clearAllowedCitiesFromSession();
      if (setIsAuthenticated) setIsAuthenticated(false);
      navigate("/");
    }
  };

  const isDashboard =
    location.pathname === "/admin" || location.pathname === "/admin/admin";

  return (
    <header
      ref={searchContainerRef}
      className={`fixed top-0 right-0 z-40 h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 sm:px-6 transition-all duration-300 ${
        isSidebarOpen ? "md:left-60 left-0" : "md:left-20 left-0"
      }`}
    >
      {/* Left Title or Search */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 mr-2 sm:mr-0">
        <button
          onClick={toggleSidebar}
          className="p-1.5 sm:p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors md:hidden flex-shrink-0"
          aria-label="Toggle navigation drawer"
        >
          <Menu size={20} />
        </button>

        {/* Mobile App Brand Mark */}
        <Link to="/admin" className="md:hidden flex items-center flex-shrink-0 mr-0.5">
          <span className="w-8 h-8 rounded-lg bg-[#7A0E2E] flex items-center justify-center font-black text-white text-xs shadow-xs">
            ZB
          </span>
        </Link>

        <div className="relative flex-1 max-w-[200px] xs:max-w-xs sm:max-w-sm lg:max-w-[440px]">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={globalSearch}
            onFocus={() => setIsSearchOpen(true)}
            onChange={(e) => {
              setGlobalSearch(e.target.value);
              setIsSearchOpen(true);
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search..."
            className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-full text-xs text-gray-700 placeholder-gray-400 focus:outline-none focus:bg-white focus:border-[#7A0E2E] transition-all"
          />
          {renderSearchDropdown()}
        </div>
      </div>

      {/* Right Controls: Date Range (on dashboard), Bell, Profile */}
      <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
        {isDashboard ? (
          <div className="relative" ref={datePickerRef}>
            {/* Mobile Calendar Icon Button */}
            <button
              type="button"
              onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
              className="sm:hidden p-2 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-100 transition-colors"
              title="Filter by Date"
            >
              <Calendar size={15} className="text-amber-600" />
            </button>

            {/* Desktop Date Filter Button */}
            <button
              type="button"
              onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 cursor-pointer hover:border-gray-300 shadow-xs transition-all active:scale-95 group"
              title="Filter Dashboard by Date Range"
            >
              <Calendar size={14} className="text-amber-600 flex-shrink-0" />
              <span className="font-bold text-gray-800">
                {dashboardDateRange?.label || "All Time (Overall Data)"}
              </span>

              {hasFilterSelected && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={handleResetToAllTime}
                  className="p-0.5 rounded-full hover:bg-rose-100 text-gray-400 hover:text-[#7A0E2E] transition-colors ml-0.5 flex items-center justify-center"
                  title="Clear filter & show All Time (Overall Data)"
                >
                  <X size={13} strokeWidth={2.5} />
                </span>
              )}

              <ChevronDown
                size={13}
                className={`text-gray-400 transition-transform duration-200 ${
                  isDatePickerOpen ? "rotate-180 text-[#7A0E2E]" : ""
                }`}
              />
            </button>

            {/* Date Filter Dropdown Popover */}
            {isDatePickerOpen && (
              <div
                className="absolute right-0 top-11 bg-white rounded-2xl shadow-2xl border border-gray-200 p-3.5 z-50 w-72 sm:w-80 text-left animate-in fade-in zoom-in-95 duration-150"
                style={{ minWidth: "290px" }}
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100">
                  <span className="text-[11px] font-black uppercase tracking-wider text-gray-500">
                    Filter Dashboard By Date
                  </span>
                  <button
                    type="button"
                    onClick={handleResetToAllTime}
                    className="text-[10px] font-bold text-[#7A0E2E] hover:underline flex items-center gap-1"
                  >
                    <X size={11} />
                    Reset to All Time
                  </button>
                  </div>

                  {/* Presets */}
                  <div className="space-y-1 mb-3">
                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                      Quick Presets
                    </div>
                    {DATE_PRESETS.map((p) => {
                      const isSelected =
                        dashboardDateRange?.label === p.label ||
                        dashboardDateRange?.preset === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectPreset(p)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center justify-between ${
                            isSelected
                              ? "bg-rose-50 text-[#7A0E2E] font-bold border border-[#7A0E2E]/20"
                              : "text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          <span>{p.name}</span>
                          {isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#7A0E2E]" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Range */}
                  <div className="pt-2 border-t border-gray-100">
                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                      Custom Date Range
                    </div>
                    <div className="grid grid-cols-2 gap-2 mb-2.5">
                      <div>
                        <label className="text-[10px] text-gray-500 font-semibold block mb-0.5">
                          From Date
                        </label>
                        <input
                          type="date"
                          value={customStart}
                          onChange={(e) => setCustomStart(e.target.value)}
                          className="w-full px-2 py-1 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 font-medium focus:outline-none focus:border-[#7A0E2E]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-500 font-semibold block mb-0.5">
                          To Date
                        </label>
                        <input
                          type="date"
                          value={customEnd}
                          onChange={(e) => setCustomEnd(e.target.value)}
                          className="w-full px-2 py-1 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 font-medium focus:outline-none focus:border-[#7A0E2E]"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleApplyCustomRange}
                        className="flex-1 py-1.5 bg-[#7A0E2E] hover:bg-[#600922] text-white rounded-lg text-xs font-bold transition shadow-sm text-center"
                      >
                        Apply Date Range
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsDatePickerOpen(false)}
                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold transition text-center"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
        ) : null}

        {/* Notification Bell */}
        <Link
          to="/notificationsList"
          className="relative p-2 bg-white border border-gray-200 rounded-full text-gray-600 hover:text-gray-900"
        >
          <Bell size={16} />
          <span className="absolute -top-1 -right-0.5 bg-red-600 text-white text-[9px] font-bold px-1 min-w-[16px] h-4 rounded-full flex items-center justify-center">
            {isDashboard ? "1" : "12"}
          </span>
        </Link>

        {/* Admin User Pill */}
        <div className="relative">
          {(() => {
            let storedUser = null;
            try {
              const raw = sessionStorage.getItem("user");
              storedUser = raw ? JSON.parse(raw) : null;
            } catch (_) {}
            const userDisplayName =
              storedUser?.name ||
              storedUser?.first_name ||
              storedUser?.username ||
              (currentRole?.isSuperAdmin ? "Super Admin" : "Staff");
            const userInitial = (userDisplayName || "A").charAt(0).toUpperCase();

            return (
              <button
                onClick={toggleUserMenu}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 bg-white border border-gray-200 rounded-full hover:border-gray-300 transition-all"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#7A0E2E] to-[#D4AF37] text-white flex items-center justify-center font-bold text-xs shadow-sm">
                  {userInitial}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-bold text-gray-900 truncate max-w-[110px]">
                    {userDisplayName}
                  </div>
                  <div className="text-[10px] text-gray-500 font-medium">
                    {currentRole?.roleName || "No role"}
                  </div>
                </div>
                <ChevronDown size={13} className="text-gray-400 hidden sm:block" />
              </button>
            );
          })()}

          {/* Dropdown Menu */}
          {isUserMenuOpen && (
            <div className="absolute right-0 top-12 w-48 bg-white rounded-xl shadow-lg border border-gray-200 py-1.5 z-50">
              <Link
                to="/profile"
                onClick={() => setIsUserMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                <FaUserCircle size={15} className="text-[#7A0E2E]" />
                <span>Profile Settings</span>
              </Link>
              <Link
                to="/change-password"
                onClick={() => setIsUserMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                <Lock size={14} className="text-[#A57F38]" />
                <span>Change Password</span>
              </Link>
              <div className="my-1 border-t border-gray-100" />
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 text-left"
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

const SidebarLayout = ({ isSidebarOpen, toggleSidebar }) => {
  return (
    <>
      <Sidebar isSidebarOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
      <Navbar isSidebarOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
    </>
  );
};

export default SidebarLayout;
