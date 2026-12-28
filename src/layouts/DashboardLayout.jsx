
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Ruler,
  Palette,
  ShoppingBag,
  CreditCard,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const navigation = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Clients", path: "/clients", icon: Users },
  { name: "Measurements", path: "/measurements", icon: Ruler },
  { name: "Designs", path: "/designs", icon: Palette },
  { name: "Orders", path: "/orders", icon: ShoppingBag },
  { name: "Payments", path: "/payments", icon: CreditCard },
];

function DashboardLayout({ children }) {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error.message);
    }
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F5F0E8]">

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex h-dvh w-64 flex-col
          overflow-hidden bg-[#1C1C1C] px-5 py-7 text-white
          transition-transform duration-300
          md:translate-x-0
          ${
            isSidebarOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }
        `}
      >

        {/* Brand */}
        <div className="mb-12 flex shrink-0 items-start justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-wide">
              HIR
            </h1>
            <p className="mt-1 text-xs tracking-widest text-[#B89B72]">
              FASHION MANAGEMENT
            </p>
          </div>

          <button
            type="button"
            onClick={closeSidebar}
            className="rounded-lg p-2 text-gray-300 hover:bg-white/10 md:hidden"
            aria-label="Close menu"
          >
            <X size={21} />
          </button>
        </div>

        <p className="mb-4 shrink-0 text-xs font-semibold uppercase tracking-wider text-gray-500">
          Main Menu
        </p>

        {/* Navigation */}
        <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={closeSidebar}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
                    isActive
                      ? "bg-[#B89B72] font-semibold text-[#1C1C1C]"
                      : "text-gray-300 hover:bg-white/10"
                  }`
                }
              >
                <Icon size={19} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="mt-4 flex shrink-0 items-center gap-3 rounded-lg px-4 py-3 text-sm text-gray-300 transition hover:bg-white/10 hover:text-white"
        >
          <LogOut size={19} />
          Logout
        </button>
      </aside>

      {/* Main Content */}
      <div className="min-h-screen min-w-0 md:ml-64">

        {/* Header */}
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-3 border-b border-[#E5DED3] bg-white px-4 py-3 sm:px-6 md:px-8">

          <div className="flex min-w-0 items-center gap-3">

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="rounded-lg p-2 text-[#1C1C1C] transition hover:bg-[#F5F0E8] md:hidden"
              aria-label="Open navigation menu"
            >
              <Menu size={23} />
            </button>

            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold sm:text-lg">
                Fashion Studio
              </h2>
              <p className="hidden text-sm text-[#77736D] sm:block">
                Management Dashboard
              </p>
            </div>
          </div>

          {/* Admin Profile */}
          <div className="min-w-0 text-right">
            <p className="truncate text-sm font-semibold">
              {profile?.full_name || "Admin"}
            </p>
            <p className="text-xs text-[#77736D]">
              Administrator
            </p>
          </div>
        </header>

        {/* Page Content */}
        <main className="min-w-0 p-4 sm:p-6 md:p-8">
          {children}
        </main>

      </div>
    </div>
  );
}

export default DashboardLayout;
