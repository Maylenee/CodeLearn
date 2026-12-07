import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import Navbar from "./Navbar.jsx";
import { broadcastAuth } from "../auth.js";
import { DashboardIcon, ProgressIcon, LeagueIcon, BookmarkIcon, CertificateIcon, ProfileIcon } from "./icons.jsx";

const NAV = [
  { label: "Dashboard", to: "/dashboard", Icon: DashboardIcon, end: true },
  { label: "My Progress", to: "/dashboard/progress", Icon: ProgressIcon },
  { label: "League", to: "/dashboard/league", Icon: LeagueIcon },
  { label: "Bookmarks", to: "/dashboard/bookmarks", Icon: BookmarkIcon },
  { label: "Certificates", to: "/dashboard/certificates", Icon: CertificateIcon },
  { label: "Profile", to: "/dashboard/profile", Icon: ProfileIcon },
];

// Header dan sidebar tetap di tempat; hanya area konten yang di-scroll.
export default function AccountLayout({ active, children }) {
  const navigate = useNavigate();

  const logout = () => {
    try {
      localStorage.removeItem("codelearn_user");
    } catch {
      /* abaikan */
    }
    broadcastAuth();
    navigate("/");
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-paper text-slate-900">
      <Navbar minimal />

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-60 shrink-0 flex-col justify-between overflow-y-auto border-r border-slate-200 bg-white p-3 md:flex">
          <nav className="flex flex-col gap-1" aria-label="Menu akun">
            {NAV.map((item) => {
              const isActive = item.label === active;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] transition-colors ${
                    isActive
                      ? "bg-green-50 font-semibold text-green-800"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <item.Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={logout}
            className="mt-6 flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-[14px] font-medium text-red-700 transition-colors hover:bg-red-50"
          >
            <LogOut size={16} />
            Logout
          </button>
        </aside>

        <main className="min-w-0 flex-1 overflow-y-auto">
          {/* Menu ringkas untuk layar kecil */}
          <nav className="no-scrollbar flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden" aria-label="Menu akun">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={`whitespace-nowrap rounded-full border px-3 py-1 text-sm ${
                  item.label === active ? "border-green-700 bg-green-50 text-green-800" : "border-slate-300 text-slate-700"
                }`}
              >
                {item.label}
              </NavLink>
            ))}
            <button type="button" onClick={logout} className="ml-auto whitespace-nowrap rounded-full border border-red-200 px-3 py-1 text-sm text-red-700">
              Logout
            </button>
          </nav>
          <div className="mx-auto max-w-6xl px-6 py-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
