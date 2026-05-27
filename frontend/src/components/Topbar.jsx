import { Menu, LogOut, User } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import PwaInstallButton from "./PwaInstallButton.jsx";

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const initials = (user?.username || user?.email || "U")
    .split(/[\s@.]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur lg:px-6">
      <button
        onClick={onMenuClick}
        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        aria-label="Open sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="ml-1 hidden lg:block">
        <h1 className="text-lg font-semibold text-slate-900">
          Welcome back{user?.username ? `, ${user.username}` : ""}
        </h1>
        <p className="text-xs text-slate-500">
          Here's a snapshot of your finances.
        </p>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <PwaInstallButton />
        <div className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 sm:flex">
          <div className="grid h-7 w-7 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">
            {initials || <User className="h-4 w-4" />}
          </div>
          <div className="text-xs leading-tight">
            <p className="font-medium text-slate-800">
              {user?.username || "User"}
            </p>
            <p className="text-slate-500">{user?.email || ""}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="btn-secondary"
          title="Log out"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
