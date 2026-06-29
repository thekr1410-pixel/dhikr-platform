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
  label, value, icon: Icon, from, to, accent, sub,
}: { label: string; value: number | string; icon: React.ElementType; from: string; to: string; accent: string; sub?: string; }) {
  return (
    <div
      className="relative rounded-2xl p-5 overflow-hidden transition-all duration-200 hover:shadow-xl hover:-translate-y-1 cursor-default"
      style={{ background: `linear-gradient(135deg, ${from} 0%, ${to} 100%)` }}
    >
      {/* Glow */}
      <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full opacity-25 blur-2xl" style={{ background: accent }} />
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-xs font-bold mb-2 uppercase tracking-widest text-white/70">{label}</p>
          <p className="text-4xl font-black text-white leading-none">{value}</p>
          {sub && <p className="text-xs mt-1.5 text-white/60">{sub}</p>}
        </div>
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: "rgba(255,255,255,0.15)" }}>
          <Icon size={22} color="white" />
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
        <div className="relative">
          {/* Action buttons — top left */}
          {isAuthenticated && (
            <div className="absolute top-0 left-0 flex flex-col gap-2 z-10">
              <Link href="/meetings/new">
                <Button className="gap-2 shadow-md w-full"><Plus size={18} />اجتماع جديد</Button>
              </Link>
              <Link href="/tasks">
                <Button variant="outline" className="gap-2 shadow-sm w-full bg-background/70"><Plus size={18} />مهمة جديدة</Button>
              </Link>
            </div>
          )}

          {/* Giant centered logo */}
          <div className="flex flex-col items-center text-center gap-5 py-8">
            <img
              src="/manus-storage/dhikr-platform-logo_38b47890.webp"
              alt="مدوّنة ذِكر"
              className="h-80 md:h-[26rem] lg:h-[32rem] w-auto object-contain drop-shadow-md"
            />
            <p className="text-foreground/80 text-xl md:text-2xl font-semibold max-w-3xl leading-relaxed -mt-4" style={{fontSize: '23px', fontWeight: '200', marginBottom: '-12px', marginLeft: '-30px', marginRight: '2px', marginTop: '-127px'}}>
              منظومة متكاملة لصناعة الإنجاز المؤسسي ومتابعته وتوثيقه
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <BarChart3 size={20} className="text-primary" />لوحة المؤشرات
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="الاجتماعات"   value={statsLoading ? "-" : (stats?.totalMeetings ?? 0)}             icon={BookOpen}    from="#334155" to="#0f172a" accent="#94a3b8" />
            <StatCard label="التوصيات"   value={statsLoading ? "-" : (stats?.totalRecommendations ?? 0)}      icon={FileText}    from="#2563eb" to="#1e3a8a" accent="#93c5fd" />
            <StatCard label="المنجزة"    value={statsLoading ? "-" : ((stats?.doneRecommendations ?? 0) + (stats?.doneTasks ?? 0))}       icon={CheckCircle2} from="#059669" to="#064e3b" accent="#6ee7b7" sub={statsLoading ? undefined : `توصيات: ${stats?.doneRecommendations ?? 0} · مهام: ${stats?.doneTasks ?? 0}`} />
            <StatCard label="جاري التنفيذ" value={statsLoading ? "-" : (stats?.inProgressRecommendations ?? 0)} icon={Clock}       from="#d97706" to="#92400e" accent="#fcd34d" />
            <StatCard label="المتأخرة"   value={statsLoading ? "-" : (stats?.lateRecommendations ?? 0)}      icon={AlertCircle}  from="#dc2626" to="#7f1d1d" accent="#fca5a5" />
            <StatCard label="في الانتظار" value={statsLoading ? "-" : (stats?.waitingRecommendations ?? 0)}   icon={Hourglass}   from="#7c3aed" to="#3b0764" accent="#c4b5fd" />
            <StatCard label="الملغاة"    value={statsLoading ? "-" : (stats?.cancelledRecommendations ?? 0)} icon={XCircle}     from="#6b7280" to="#1f2937" accent="#e2e8f0" />
            <StatCard label="الشواهد"    value={statsLoading ? "-" : (stats?.totalEvidences ?? 0)}           icon={Award}       from="#0d9488" to="#134e4a" accent="#99f6e4" sub="تشمل شواهد التوصيات والمهام" />
          </div>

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
                {stats.doneRecommendations} توصية منجزة · {(stats as any).doneTasks ?? 0} مهمة منجزة · الإجمالي: {((stats as any).totalDone ?? 0)} إنجاز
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

        {/* Motivational Quote Card */}
        <div
          className="relative overflow-hidden rounded-2xl p-6 md:p-8"
          style={{ background: "linear-gradient(135deg, #0f503c 0%, #1a7a5e 50%, #0d4a35 100%)" }}
        >
          {/* Decorative circles */}
          <div className="absolute -top-8 -left-8 w-40 h-40 rounded-full opacity-10" style={{ background: "#6ee7b7" }} />
          <div className="absolute -bottom-6 -right-6 w-32 h-32 rounded-full opacity-10" style={{ background: "#a7f3d0" }} />
          <div className="absolute top-4 left-1/2 w-2 h-2 rounded-full opacity-30" style={{ background: "#6ee7b7" }} />

          <div className="relative z-10 flex flex-col gap-4">
            {/* Quote mark */}
            <div className="text-5xl font-black text-white/20 leading-none select-none">“</div>

            {/* Main quote */}
            <p className="text-white font-bold text-xl md:text-2xl leading-relaxed -mt-4">
              الاعتماد على الذاكرة في محيط العمل رهان خاسر..
            </p>

            {/* Divider */}
            <div className="w-16 h-0.5 rounded-full" style={{ background: "#6ee7b7" }} />

            {/* Sub text */}
            <p className="text-white/80 text-sm md:text-base leading-relaxed max-w-2xl">
              اجعل لك سجلًا خاصًا تدوّن فيه كل مشكلة حللتها، أو تكلفة اختصرتها، أو مشروعًا ساهمت في نموّه، ليكون دليلك القاطع على حجم أثرك الحقيقي.
            </p>

            {/* Logo watermark */}
            <div className="flex items-center gap-2 mt-2">
              <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: "rgba(255,255,255,0.15)" }}>
                <Sparkles size={14} className="text-white" />
              </div>
              <span className="text-white/50 text-xs">مدوّنة ذِكر</span>
            </div>
          </div>
        </div>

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
