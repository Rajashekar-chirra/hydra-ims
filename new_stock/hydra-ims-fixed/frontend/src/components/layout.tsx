import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Package,
  Tags,
  Truck,
  ArrowLeftRight,
  Send,
  BarChart3,
  Search,
  Menu,
  LogOut,
  User,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import hydraaLogo from "@assets/HYDRAA_LOGO-removebg-preview_1777539949114.png";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/items", label: "Inventory", icon: Package },
  { href: "/movements", label: "Movements", icon: ArrowLeftRight },
  { href: "/outwards", label: "Outwards", icon: Send },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/categories", label: "Categories", icon: Tags },
  { href: "/suppliers", label: "Suppliers", icon: Truck },
];

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-destructive/10 text-destructive border-destructive/30",
  operator: "bg-primary/10 text-primary border-primary/30",
  viewer: "bg-muted text-muted-foreground border-border",
};

function NavLinks({ closeSheet }: { closeSheet?: () => void }) {
  const [location] = useLocation();

  return (
    <nav className="space-y-1 py-4">
      {NAV_ITEMS.map((item) => {
        const isActive =
          location === item.href ||
          (item.href !== "/" && location.startsWith(item.href));
        return (
          <Link key={item.href} href={item.href} onClick={closeSheet}>
            <span
              className={cn(
                "flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors cursor-pointer relative",
                isActive
                  ? "text-primary bg-primary/10"
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent",
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r" />
              )}
              <item.icon className="h-5 w-5" />
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  const { user, logout, isAdmin } = useAuth();

  return (
    <aside className="hidden md:flex w-64 flex-col fixed inset-y-0 z-50 bg-sidebar border-r border-sidebar-border">
      <div className="p-5 flex items-center gap-3">
        <div className="bg-white/95 rounded-md p-1.5 shrink-0 shadow-sm">
          <img
            src={hydraaLogo}
            alt="Hydraa"
            className="h-10 w-10 object-contain"
          />
        </div>
        <div className="flex flex-col leading-tight min-w-0">
          <span className="text-xl font-black tracking-tight text-sidebar-foreground uppercase">
            HYDRAA
          </span>
          <span className="text-[10px] font-bold tracking-widest text-sidebar-foreground/60 uppercase">
            Inventory Management System
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        <NavLinks />
      </div>

      {/* User info panel */}
      <div className="p-4 border-t border-sidebar-border space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
            <User className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-sidebar-foreground truncate">
              {user?.fullName ?? user?.username}
            </p>
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border capitalize",
                ROLE_COLORS[user?.role ?? "viewer"],
              )}
            >
              {isAdmin && <ShieldCheck className="h-2.5 w-2.5" />}
              {user?.role}
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-sidebar-foreground/50 hover:text-destructive"
            onClick={logout}
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-[10px] text-sidebar-foreground/30 font-mono">
          Hydraa IMS v1.0.0
        </p>
      </div>
    </aside>
  );
}

export function Topbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { user, logout, isAdmin } = useAuth();

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const search = formData.get("search") as string;
    if (search) {
      setLocation(`/items?search=${encodeURIComponent(search)}`);
    } else {
      setLocation(`/items`);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-background border-b border-border shadow-sm">
      <div className="flex h-16 items-center px-4 md:px-6 gap-4">
        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle sidebar</span>
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="p-0 bg-sidebar border-r-sidebar-border w-72"
          >
            <div className="p-5 flex items-center gap-3 border-b border-sidebar-border">
              <div className="bg-white/95 rounded-md p-1.5 shrink-0 shadow-sm">
                <img
                  src={hydraaLogo}
                  alt="Hydraa"
                  className="h-10 w-10 object-contain"
                />
              </div>
              <div className="flex flex-col leading-tight min-w-0">
                <span className="text-xl font-black tracking-tight text-sidebar-foreground uppercase">
                  HYDRAA
                </span>
                <span className="text-[10px] font-bold tracking-widest text-sidebar-foreground/60 uppercase">
                  Inventory Management System
                </span>
              </div>
            </div>
            <NavLinks closeSheet={() => setIsMobileMenuOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex-1 flex items-center justify-end gap-3">
          <form onSubmit={handleSearch} className="w-full max-w-sm relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              name="search"
              placeholder="Search items by SKU or name..."
              className="w-full pl-9 bg-muted/50 border-none focus-visible:ring-primary h-10 font-mono text-sm"
            />
          </form>

          {/* User dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-10 gap-2 px-3">
                <div className="h-7 w-7 rounded-full bg-primary/20 flex items-center justify-center">
                  <User className="h-3.5 w-3.5 text-primary" />
                </div>
                <span className="hidden sm:block text-sm font-medium max-w-[120px] truncate">
                  {user?.fullName ?? user?.username}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="flex items-center gap-2">
                <span className="truncate">{user?.username}</span>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] capitalize ml-auto",
                    ROLE_COLORS[user?.role ?? "viewer"],
                  )}
                >
                  {user?.role}
                </Badge>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="text-destructive">
                <LogOut className="h-4 w-4 mr-2" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar />
      <div className="md:pl-64 flex flex-col min-h-screen">
        <Topbar />
        <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
