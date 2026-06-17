import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileText,
  Hourglass,
  Lightbulb,
  Plus,
  Sparkles,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { Link } from "wouter";
import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/_core/hooks/useAuth";

function StatCard({
  label, value, icon: Icon, color, sub,
}: { label: string; value: number | string; icon: React.ElementType; color: string; sub?: string; }) {
  return (
    <div className={cn("stat-card glass", color)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground font-medium mb-1">{label}</p>
          <p className="text-3xl font-bold text-foreground">{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
        </div>
        <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center">
          <Icon size={22} className="text-primary" />
        </div>
      </div>
    </div>
  );
}

// Same achievement card as Tasks page
function AchievementCard({ item, isRec }: { item: any; isRec: boolean }) {
  return (
    <div className={cn(
      "relative rounded-2xl p-4 flex flex-col gap-2 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer",
      isRec
        ? "bg-gradient-to-br from-blue-50 to-blue-100/60 border border-blue-200"
        : "bg-gradient-to-br from-green-50 to-emerald-100/60 border border-green-200"
    )}>
      {/* Decorative circle */}
      <div className={cn("absolute -top-4 -left-4 w-16 h-16 rounded-full opacity-20", isRec ? "bg-blue-400" : "bg-green-400")} />

      {/* Icon + badge */}
      <div className="flex items-start justify-between">
        <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center", isRec ? "bg-blue-100" : "bg-green-100")}>
          {isRec
            ? <FileText size={16} className="text-blue-600" />
            : <CheckCircle2 size={16} className="text-green-600" />
          }
        </div>
        <span className={cn("text-xs px-2 py-0.5 rounded-full font-semibold", isRec ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700")}>
          {isRec ? "توصية" : "مهمة"}
        </span>
      </div>

      {/* Title */}
      {isRec ? (
        <Link href={`/recommendations/${item.recommendationId}`}>
          <a className="font-semibold text-sm leading-snug line-clamp-2 hover:text-primary transition-colors">
            {item.title}
          </a>
        </Link>
      ) : (
        <Link href="/tasks">
          <a className="font-semibold text-sm leading-snug line-clamp-2 hover:text-primary transition-colors">
            {item.title}
          </a>
        </Link>
      )}

      {/* Assignee */}
      <div className="flex flex-col gap-0.5 mt-auto">
        <span className="text-xs text-muted-foreground truncate">
          {item.assignee === "أخرى" ? (item.assigneeOther || "غير محدد") : item.assignee}
        </span>
      </div>

      <Sparkles size={12} className={cn("absolute bottom-3 left-3 opacity-30", isRec ? "text-blue-500" : "text-green-500")} />
    </div>
  );
}

export default function Home() {
  const { isAuthenticated } = useAuth();
  const { data: stats, isLoading: statsLoading } = trpc.dashboard.stats.useQuery();
  // Use tasks.list to get achievements (same source as Tasks page)
  const { data: allTaskItems, isLoading: tasksLoading } = trpc.tasks.list.useQuery({});

  const doneItems = allTaskItems?.filter((t: any) => t.status === "تم الإنجاز") ?? [];

  return (
    <DhikrLayout>
      <div className="space-y-8 animate-stagger">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-4 mb-2">
              <img src="/manus-storage/dhikr-platform-logo_38b47890.webp" alt="مدوّنة ذِكر" className="h-24 w-auto object-contain" />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">
              <span className="text-primary">مدوّنة ذِكر</span> — إدارة الاجتماعات
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              منظومة متكاملة لصناعة الإنجاز المؤسسي ومتابعته وتوثيقه
            </p>
          </div>
          {isAuthenticated && (
            <Link href="/meetings/new">
              <Button className="gap-2 shadow-md"><Plus size={18} />اجتماع جديد</Button>
            </Link>
          )}
        </div>

        {/* Stats Grid */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <BarChart3 size={20} className="text-primary" />لوحة المؤشرات
          </h2>
          {statsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="الاجتماعات" value={stats?.totalMeetings ?? 0} icon={BookOpen} color="border border-primary/30" />
              <StatCard label="التوصيات" value={stats?.totalRecommendations ?? 0} icon={FileText} color="border border-blue-500/30" />
              <StatCard label="المنجزة" value={stats?.doneRecommendations ?? 0} icon={CheckCircle2} color="border border-green-500/30" />
              <StatCard label="جاري التنفيذ" value={stats?.inProgressRecommendations ?? 0} icon={Clock} color="border border-yellow-500/30" />
              <StatCard label="المتأخرة" value={stats?.lateRecommendations ?? 0} icon={AlertCircle} color="border border-red-500/30" />
              <StatCard label="في الانتظار" value={stats?.waitingRecommendations ?? 0} icon={Hourglass} color="border border-purple-500/30" />
              <StatCard label="الملغاة" value={stats?.cancelledRecommendations ?? 0} icon={XCircle} color="border border-gray-400/30" />
              <StatCard label="الشواهد" value={stats?.totalEvidences ?? 0} icon={Award} color="border border-teal-500/30" />
            </div>
          )}

          {!statsLoading && stats && (
            <div className="mt-4 glass rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp size={18} className="text-primary" />
                  <span className="font-semibold">نسبة الإنجاز العامة</span>
                </div>
                <span className="text-2xl font-bold text-primary">{stats.achievementRate}%</span>
              </div>
              <Progress value={stats.achievementRate} className="h-3" />
              <p className="text-xs text-muted-foreground mt-2">
                {stats.doneRecommendations} منجزة من أصل {stats.totalRecommendations} توصية
              </p>
            </div>
          )}
        </section>

        {/* Quick Access */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-primary" />الوصول السريع
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {[
              { href: "/meetings/new", icon: Plus, label: "اجتماع جديد", primary: true },
              { href: "/meetings", icon: BookOpen, label: "الاجتماعات" },
              { href: "/recommendations", icon: FileText, label: "التوصيات" },
              { href: "/tasks", icon: CheckSquare, label: "مهام ذِكر" },
              { href: "/ideas", icon: Lightbulb, label: "بنك الأفكار" },
              { href: "/stats", icon: BarChart3, label: "المؤشرات" },
            ].map((item) => (
              <Link key={item.href} href={item.href}>
                <a className={cn(
                  "flex flex-col items-center gap-2 p-4 rounded-2xl transition-all duration-200",
                  "hover:shadow-md hover:-translate-y-0.5 text-center",
                  item.primary ? "bg-primary text-primary-foreground shadow-md" : "glass hover:bg-primary/5"
                )}>
                  <item.icon size={22} />
                  <span className="text-xs font-medium">{item.label}</span>
                </a>
              </Link>
            ))}
          </div>
        </section>

        {/* Achievements Board — same cards as Tasks page */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Award size={20} className="text-primary" />
              لوحة المنجزات
              {doneItems.length > 0 && (
                <span className="text-xs font-normal text-muted-foreground bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                  {doneItems.length} منجز
                </span>
              )}
            </h2>
            <Link href="/tasks?tab=done">
              <a className="text-xs text-primary hover:underline flex items-center gap-1">
                <CheckSquare size={12} />
                عرض الكل في مهام ذِكر
              </a>
            </Link>
          </div>

          {tasksLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}
            </div>
          ) : doneItems.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 animate-stagger">
              {doneItems.slice(0, 10).map((item: any) => (
                <AchievementCard
                  key={item.source === "recommendation" ? `rec-${item.recommendationId}` : `task-${item.id}`}
                  item={item}
                  isRec={item.source === "recommendation"}
                />
              ))}
              {doneItems.length > 10 && (
                <Link href="/tasks">
                  <a className="rounded-2xl border-2 border-dashed border-border/50 flex flex-col items-center justify-center gap-2 p-4 text-muted-foreground hover:text-primary hover:border-primary/40 transition-all min-h-[140px]">
                    <Plus size={20} />
                    <span className="text-xs font-medium">+{doneItems.length - 10} أخرى</span>
                  </a>
                </Link>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground glass rounded-2xl">
              <Award size={44} className="mx-auto mb-3 opacity-25" />
              <p className="font-medium">لا توجد إنجازات بعد</p>
              <p className="text-sm mt-1">أنجز مهمة أو توصية لتظهر هنا</p>
            </div>
          )}
        </section>
      </div>
    </DhikrLayout>
  );
}
