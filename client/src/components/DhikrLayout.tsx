import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { cn } from "@/lib/utils";
import {
  Archive,
  BarChart3,
  BookOpen,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Home,
  Lightbulb,
  LogOut,
  Menu,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import AnimatedBackground from "./AnimatedBackground";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

const NAV_ITEMS = [
  { href: "/", icon: Home, label: "الرئيسية" },
  { href: "/meetings", icon: BookOpen, label: "الاجتماعات" },
  { href: "/recommendations", icon: BarChart3, label: "التوصيات" },
  { href: "/tasks", icon: CheckSquare, label: "مهام ذِكر" },
  { href: "/ideas", icon: Lightbulb, label: "بنك الأفكار" },
  { href: "/archive", icon: Archive, label: "الأرشيف" },
  { href: "/stats", icon: BarChart3, label: "المؤشرات" },
  { href: "/members", icon: Users, label: "الأعضاء" },
];

interface DhikrLayoutProps {
  children: React.ReactNode;
}

export default function DhikrLayout({ children }: DhikrLayoutProps) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { user, isAuthenticated, logout } = useAuth();
  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      logout();
      toast.success("تم تسجيل الخروج بنجاح");
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/archive?q=${encodeURIComponent(searchQuery)}`;
    }
  };

  return (
    <div className="min-h-screen flex" dir="rtl">
      <AnimatedBackground />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 right-0 h-full z-50 w-72 flex flex-col transition-transform duration-300",
          "lg:translate-x-0 lg:static lg:z-auto",
          sidebarOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0",
          "bg-sidebar text-sidebar-foreground shadow-2xl"
        )}
      >
        {/* Logo */}
        <div className="relative flex flex-col items-center gap-4 px-4 py-5 border-b border-sidebar-border">
          {/* Close button mobile */}
          <button
            className="lg:hidden absolute top-3 left-3 text-sidebar-foreground/60 hover:text-sidebar-foreground"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>

          {/* Platform logo - مدوّنة ذكر — أبيض على الخلفية الداكنة */}
          <img
            src="/manus-storage/dhikr-platform-logo_38b47890.webp"
            alt="مدوّنة ذكر"
            className="w-full h-auto object-contain brightness-0 invert"
          />
          <p className="text-sidebar-foreground/70 text-sm text-center font-medium">
            نحو إنجازٍ موثّقٍ ومستدام
          </p>

          {/* Divider */}
          <div className="w-full border-t border-sidebar-border/40" />

          {/* Association logo - شعار الجمعية */}
          <img
            src="/manus-storage/dhikr-logo_8a42e3e4.webp"
            alt="جمعية ذِكر لتحفيظ القرآن الكريم"
            className="w-full h-auto object-contain"
          />
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === "/" ? location === "/" : location.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href}>
                <a
                  className={cn(
                    "sidebar-nav-item",
                    isActive && "active"
                  )}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon size={18} />
                  <span>{item.label}</span>
                </a>
              </Link>
            );
          })}
        </nav>

        {/* User section */}
        <div className="px-3 py-4 border-t border-sidebar-border">
          {isAuthenticated && user ? (
            <div className="space-y-2">
              <Link href="/profile">
                <a className="sidebar-nav-item" onClick={() => setSidebarOpen(false)}>
                  <Avatar className="w-7 h-7">
                    <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-xs">
                      {user.name?.charAt(0) ?? "م"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{user.name ?? "المستخدم"}</p>
                    <p className="text-xs text-sidebar-foreground/50 truncate">مهامي</p>
                  </div>
                </a>
              </Link>
              <button
                className="sidebar-nav-item w-full text-destructive hover:text-destructive"
                onClick={() => logoutMutation.mutate()}
              >
                <LogOut size={16} />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          ) : (
            <a href={getLoginUrl()} className="sidebar-nav-item">
              <span>تسجيل الدخول</span>
            </a>
          )}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 lg:mr-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 glass border-b border-border/50 px-4 py-3 flex items-center gap-3">
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={20} />
          </button>

          <form onSubmit={handleSearch} className="flex-1 max-w-md">
            <div className="relative">
              <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث في الاجتماعات والتوصيات..."
                className="pr-9 bg-background/60 border-border/50 text-sm h-9"
              />
            </div>
          </form>

          <div className="flex items-center gap-2 mr-auto">
            {isAuthenticated && user && (
              <Link href="/profile">
                <a className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-primary text-primary-foreground text-sm font-bold">
                      {user.name?.charAt(0) ?? "م"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:block text-sm font-medium">{user.name}</span>
                </a>
              </Link>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
