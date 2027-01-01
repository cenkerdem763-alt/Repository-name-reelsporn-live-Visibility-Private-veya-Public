import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, Play, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useApp } from "@/contexts/AppContext";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Navbar({ inFlow = false }: { inFlow?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const { user, profile, logout } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`${inFlow ? "relative z-50 border-b border-white/10 bg-background pt-[env(safe-area-inset-top)]" : "fixed inset-x-0 top-0 z-50 transition-all duration-300"} ${
        inFlow ? "" : scrolled ? "border-b border-primary/20 bg-black/90 shadow-[0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-xl" : "bg-gradient-to-b from-black/95 via-black/70 to-transparent"
      }`}
    >
      <div className="grid h-16 grid-cols-[auto_1fr_auto] items-center gap-4 px-4 md:px-10">
        <Link to="/" className="inline-flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-md border border-primary/30 bg-primary text-white shadow-[0_12px_30px_rgba(121,83,185,0.24)]">
            <Play className="h-4 w-4 fill-current" />
          </span>
          <span className="text-[1.45rem] font-black leading-none tracking-tight">
            <span className="text-foreground">Reels</span>
            <span className="text-primary">Porn</span>
          </span>
        </Link>

        <div className="flex items-center justify-end gap-2 md:gap-4">
          <Link to="/arsivler" className={`hidden text-xs font-bold transition sm:inline-flex ${location.pathname === "/arsivler" ? "text-primary" : "text-zinc-400 hover:text-white"}`}>Arşivler</Link>
          {location.pathname !== "/" && (
            <button type="button" onClick={() => navigate("/ara")} aria-label="Video ara" className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-[#15111e] text-zinc-300 transition hover:border-primary/40 hover:text-white">
              <Search className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2 md:gap-4">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 outline-none group">
                <div className={`h-8 w-8 rounded bg-gradient-to-br ${profile?.color ?? "from-primary to-primary-glow"} grid place-items-center text-xs font-bold`}>
                  {profile?.name?.[0] ?? user.email?.[0]?.toUpperCase() ?? "U"}
                </div>
                <ChevronDown className="hidden md:block h-4 w-4 text-muted-foreground group-hover:rotate-180 transition-transform" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-popover border-border">
                <DropdownMenuItem onClick={() => navigate("/listem")}>Listem</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => { logout(); navigate("/"); }}>
                  <LogOut className="mr-2 h-4 w-4" /> Çıkış Yap
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </div>
    </header>
  );
}
