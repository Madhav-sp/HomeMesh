import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSidebar } from "../context/SidebarContext";
import {
  LayoutDashboard,
  Image,
  UploadCloud,
  ArrowRightLeft,
  Cpu,
  Shield,
  LogOut,
  Menu,
  ChevronLeft,
  Smartphone,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/photos", label: "Photos", icon: Image },
  { to: "/upload", label: "Upload File", icon: UploadCloud },
  { to: "/files", label: "Transfers", icon: ArrowRightLeft },
  { to: "/compute", label: "Compute Nodes", icon: Cpu },
  { to: "/join", label: "Phone / Join", icon: Smartphone },
];

export default function Sidebar() {
  const { user, logoutUser } = useAuth();
  const { open, setOpen, toggle } = useSidebar();
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    logoutUser();
    navigate("/login");
  }

  function isActive(path: string) {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  }

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Floating Toggle button */}
      <button
        onClick={toggle}
        className={`fixed top-4 z-50 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0d0d10] text-zinc-300 shadow-lg transition-all duration-300 hover:bg-zinc-850 hover:text-white hover:border-white/20 ${
          open ? "left-[244px]" : "left-4"
        }`}
        aria-label="Toggle navigation"
        title={open ? "Collapse sidebar" : "Expand sidebar"}
      >
        {open ? <ChevronLeft className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>

      {/* Sidebar aside panel */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r border-white/5 bg-[#09090b] text-zinc-200 transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand header */}
        <div className="px-5 pt-5 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-800 text-zinc-200 border border-white/10 shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
                HomeMesh
                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-zinc-850 text-zinc-400 font-semibold border border-white/10">OS</span>
              </h1>
              <p className="text-[11px] font-medium tracking-wide text-zinc-400">
                Personal Distributed Cloud
              </p>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="mx-4 h-px bg-white/5" />

        {/* Navigation */}
        <nav className="mt-4 flex-1 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const IconComponent = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => {
                  // On mobile screen size, close sidebar after clicking
                  if (window.innerWidth < 768) {
                    setOpen(false);
                  }
                }}
                className={`group flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-zinc-850/80 text-white font-medium border-l-2 border-zinc-500 pl-3 shadow-inner"
                    : "text-zinc-400 hover:bg-zinc-900/90 hover:text-zinc-100"
                }`}
              >
                <IconComponent className={`h-4 w-4 ${active ? "text-zinc-200" : "text-zinc-400 group-hover:text-zinc-200"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User profile & Logout */}
        <div className="border-t border-white/5 p-4 bg-[#070709]">
          {user && (
            <div className="mb-3 flex items-center gap-2.5 px-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-800 text-xs font-semibold text-zinc-300 border border-white/10">
                {user.email.charAt(0).toUpperCase()}
              </div>
              <p className="truncate text-xs font-medium text-zinc-300">{user.email}</p>
            </div>
          )}

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-rose-500/10 hover:text-rose-400 border border-transparent hover:border-rose-500/20"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}