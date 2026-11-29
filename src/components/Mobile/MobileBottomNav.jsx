import React, { useContext } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  FolderKanban,
  MessageSquare,
  Menu,
} from "lucide-react";
import { MyContext } from "../../App";

const MobileBottomNav = ({ isSidebarOpen, toggleSidebar }) => {
  const location = useLocation();
  const { can, currentRole } = useContext(MyContext) || {};

  const currentPath = location.pathname;

  const isActive = (path) => {
    if (path === "/admin") {
      return (
        currentPath === "/admin" ||
        currentPath === "/admin/" ||
        currentPath === "/admin/admin"
      );
    }
    return currentPath.includes(path);
  };

  const navItems = [
    {
      label: "Home",
      path: "/admin",
      icon: LayoutDashboard,
      moduleKey: "admin",
      show: Boolean(currentRole?.isSuperAdmin) || Boolean(can && can("admin", "view")),
    },
    {
      label: "Directory",
      path: "/properties",
      icon: Building2,
      moduleKey: "myInventory",
      show: Boolean(currentRole?.isSuperAdmin) || Boolean(can && can("myInventory", "view")),
    },
    {
      label: "Projects",
      path: "/projects",
      icon: FolderKanban,
      moduleKey: "projects",
      show: Boolean(currentRole?.isSuperAdmin) || Boolean(can && can("projects", "view")),
    },
    {
      label: "Inquiries",
      path: "/inquiry",
      icon: MessageSquare,
      moduleKey: "inquiries",
      show: Boolean(currentRole?.isSuperAdmin) || Boolean(can && can("inquiries", "view")),
    },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/90 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]"
      style={{
        paddingBottom: "max(env(safe-area-inset-bottom, 6px), 6px)",
      }}
      aria-label="Mobile Bottom Navigation"
    >
      <div className="flex items-center justify-around h-14 px-1.5 max-w-lg mx-auto">
        {navItems
          .filter((item) => item.show)
          .map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.path}
                className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all duration-150 active:scale-95 ${
                  active
                    ? "text-[#7A0E2E]"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                <div
                  className={`relative p-1 rounded-lg transition-colors ${
                    active ? "bg-rose-50" : ""
                  }`}
                >
                  <Icon
                    size={20}
                    strokeWidth={active ? 2.3 : 1.9}
                    className="transition-transform"
                  />
                  {active && (
                    <span className="absolute -top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-[#7A0E2E]" />
                  )}
                </div>
                <span
                  className={`text-[10px] mt-0.5 tracking-tight truncate ${
                    active ? "font-bold text-[#7A0E2E]" : "font-medium"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}

        {/* Menu Drawer Toggle Button */}
        <button
          type="button"
          onClick={toggleSidebar}
          className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all duration-150 active:scale-95 ${
            isSidebarOpen
              ? "text-[#7A0E2E]"
              : "text-gray-500 hover:text-gray-900"
          }`}
          aria-label="Open Full Navigation Menu"
        >
          <div
            className={`p-1 rounded-lg transition-colors ${
              isSidebarOpen ? "bg-rose-50 text-[#7A0E2E]" : ""
            }`}
          >
            <Menu size={20} strokeWidth={isSidebarOpen ? 2.3 : 1.9} />
          </div>
          <span
            className={`text-[10px] mt-0.5 tracking-tight ${
              isSidebarOpen ? "font-bold text-[#7A0E2E]" : "font-medium"
            }`}
          >
            Menu
          </span>
        </button>
      </div>
    </nav>
  );
};

export default MobileBottomNav;
