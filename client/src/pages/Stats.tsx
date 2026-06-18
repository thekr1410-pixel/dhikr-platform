import DhikrLayout from "@/components/DhikrLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  AlertCircle, BarChart3, Bell, BellOff, Calendar, CheckCircle2,
  Clock, FileText, TrendingUp, Volume2, VolumeX,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const STATUS_COLORS: Record<string, string> = {
  "لم يبدأ": "#f59e0b",
  "جاري التنفيذ": "#3b82f6",
  "منجزة": "#10b981",
  "متأخرة": "#ef4444",
  "في الانتظار": "#8b5cf6",
  "ملغاة": "#9ca3af",
};

// ─── Sound settings ──────────────────────────────────────────────────────────
function useSoundSettings() {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem("dhikr_sound") !== "off"; } catch { return true; }
  });
  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    try { localStorage.setItem("dhikr_sound", next ? "on" : "off"); } catch {}
  };
  return { enabled, toggle };
}

// ─── Weekly/Monthly summary card ─────────────────────────────────────────────
function SummaryCard({ title, icon: Icon, color, items }: {
  title: string;
  icon: React.ElementType;
  color: string;
  items: { label: string; value: number | string; highlight?: boolean }[];
}) {
  return (
    <Card className="glass border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Icon size={16} className={color} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.map((item) => (
          <div key={item.label} className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{item.label}</span>
            <span className={cn(
              "text-sm font-bold",
              item.highlight ? "text-red-600" : "text-foreground"
            )}>{item.value}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function Stats() {
  const { data: stats, isLoading: statsLoading } = trpc.dashboard.stats.useQuery();
  const { data: monthlyData, isLoading: monthlyLoading } = trpc.dashboard.monthlyStats.useQuery();
  const { data: allRecs } = trpc.recommendations.list.useQuery({});
  const { data: allTaskItems } = trpc.tasks.list.useQuery({});

  const { enabled: soundEnabled, toggle: toggleSound } = useSoundSettings();
  const [reportPeriod, setReportPeriod] = useState<"weekly" | "monthly">("weekly");

  // ─── Compute report data ──────────────────────────────────────────────────
  const reportData = useMemo(() => {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const cutoff = reportPeriod === "weekly" ? weekAgo : monthAgo;

    const recs = allRecs ?? [];
    const tasks = (allTaskItems ?? []).filter((t: any) => t.source === "task");

    // Overdue recs
    const overdueRecs = recs.filter(r =>
      r.dueDate && new Date(r.dueDate) < now &&
      r.status !== "منجزة" && r.status !== "ملغاة"
    );

    // Urgent recs (within 3 days)
    const urgentRecs = recs.filter(r => {
      if (!r.dueDate || r.status === "منجزة" || r.status === "ملغاة") return false;
      const diff = Math.ceil((new Date(r.dueDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return diff >= 0 && diff <= 3;
    });

    // Overdue tasks
    const overdueTasks = tasks.filter((t: any) =>
      t.dueDate && new Date(t.dueDate) < now &&
      t.status !== "تم الإنجاز" && t.status !== "ملغاة"
    );

    // Urgent tasks
    const urgentTasks = tasks.filter((t: any) => {
      if (!t.dueDate || t.status === "تم الإنجاز" || t.status === "ملغاة") return false;
      const diff = Math.ceil((new Date(t.dueDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return diff >= 0 && diff <= 3;
    });

    // Completed in period
    const completedRecs = recs.filter(r =>
      r.status === "منجزة" && r.updatedAt && new Date(r.updatedAt) >= cutoff
    );
    const completedTasks = tasks.filter((t: any) =>
      t.status === "تم الإنجاز" && t.updatedAt && new Date(t.updatedAt) >= cutoff
    );

    // New recs in period
    const newRecs = recs.filter(r => r.createdAt && new Date(r.createdAt) >= cutoff);

    return {
      overdueRecs, urgentRecs, overdueTasks, urgentTasks,
      completedRecs, completedTasks, newRecs,
    };
  }, [allRecs, allTaskItems, reportPeriod]);

  const pieData = stats
    ? [
        { name: "لم يبدأ", value: 0 },
        { name: "جاري التنفيذ", value: stats.inProgressRecommendations },
        { name: "منجزة", value: stats.doneRecommendations },
        { name: "متأخرة", value: stats.lateRecommendations },
        { name: "في الانتظار", value: stats.waitingRecommendations },
        { name: "ملغاة", value: stats.cancelledRecommendations },
      ].filter((d) => d.value > 0)
    : [];

  const notStarted = stats
    ? stats.totalRecommendations - stats.doneRecommendations - stats.inProgressRecommendations
      - stats.lateRecommendations - stats.waitingRecommendations - stats.cancelledRecommendations
    : 0;
  if (notStarted > 0) pieData.unshift({ name: "لم يبدأ", value: notStarted });

  const barData = monthlyData
    ? [...monthlyData].reverse().slice(-6).map((m) => ({
        month: m.month, total: Number(m.total), done: Number(m.done),
      }))
    : [];

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BarChart3 size={24} className="text-primary" />المؤشرات والإحصائيات
            </h1>
            <p className="text-muted-foreground text-sm mt-1">قياس أداء الجمعية وتتبع الإنجاز</p>
          </div>
          {/* Sound toggle */}
          <button
            onClick={toggleSound}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all border",
              soundEnabled
                ? "bg-primary/10 text-primary border-primary/30"
                : "bg-muted text-muted-foreground border-border"
            )}
            title={soundEnabled ? "إيقاف الأصوات" : "تفعيل الأصوات"}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {soundEnabled ? "الأصوات مفعّلة" : "الأصوات موقوفة"}
          </button>
        </div>

        {/* Summary Cards */}
        {statsLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
        ) : stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "الاجتماعات", value: stats.totalMeetings, color: "text-primary" },
              { label: "التوصيات", value: stats.totalRecommendations, color: "text-blue-600" },
              { label: "المنجزة", value: stats.doneRecommendations, color: "text-green-600" },
              { label: "نسبة الإنجاز", value: `${stats.achievementRate}%`, color: "text-primary" },
            ].map((item) => (
              <Card key={item.label} className="glass border-border/50">
                <CardContent className="p-4 text-center">
                  <p className={`text-3xl font-bold ${item.color}`}>{item.value}</p>
                  <p className="text-sm text-muted-foreground mt-1">{item.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* ─── Weekly / Monthly Report ─── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Calendar size={18} className="text-primary" />
              التقرير الدوري
            </h2>
            <div className="flex gap-2">
              {(["weekly", "monthly"] as const).map((p) => (
                <button key={p} onClick={() => setReportPeriod(p)}
                  className={cn(
                    "text-xs px-3 py-1.5 rounded-full font-medium transition-all",
                    reportPeriod === p ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                  )}>
                  {p === "weekly" ? "أسبوعي" : "شهري"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Overdue */}
            <Card className={cn("glass border-border/50", (reportData.overdueRecs.length + reportData.overdueTasks.length) > 0 && "border-red-200 bg-red-50/30")}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertCircle size={15} className="text-red-500" />
                  متأخرة عن التسليم
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">توصيات متأخرة</span>
                  <span className={cn("text-lg font-black", reportData.overdueRecs.length > 0 ? "text-red-600" : "text-foreground")}>
                    {reportData.overdueRecs.length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">مهام متأخرة</span>
                  <span className={cn("text-lg font-black", reportData.overdueTasks.length > 0 ? "text-red-600" : "text-foreground")}>
                    {reportData.overdueTasks.length}
                  </span>
                </div>
                {reportData.overdueRecs.length > 0 && (
                  <div className="pt-1 space-y-1">
                    {reportData.overdueRecs.slice(0, 3).map(r => (
                      <Link key={r.id} href={`/recommendations/${r.id}`}>
                        <a className="text-xs text-red-600 hover:underline block truncate">• {r.title}</a>
                      </Link>
                    ))}
                    {reportData.overdueRecs.length > 3 && (
                      <span className="text-xs text-muted-foreground">+{reportData.overdueRecs.length - 3} أخرى</span>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Urgent */}
            <Card className={cn("glass border-border/50", (reportData.urgentRecs.length + reportData.urgentTasks.length) > 0 && "border-orange-200 bg-orange-50/30")}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clock size={15} className="text-orange-500" />
                  تسليم خلال 3 أيام
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">توصيات عاجلة</span>
                  <span className={cn("text-lg font-black", reportData.urgentRecs.length > 0 ? "text-orange-600" : "text-foreground")}>
                    {reportData.urgentRecs.length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">مهام عاجلة</span>
                  <span className={cn("text-lg font-black", reportData.urgentTasks.length > 0 ? "text-orange-600" : "text-foreground")}>
                    {reportData.urgentTasks.length}
                  </span>
                </div>
                {reportData.urgentRecs.slice(0, 3).map(r => (
                  <Link key={r.id} href={`/recommendations/${r.id}`}>
                    <a className="text-xs text-orange-600 hover:underline block truncate">• {r.title}</a>
                  </Link>
                ))}
              </CardContent>
            </Card>

            {/* Completed in period */}
            <Card className="glass border-border/50 border-green-200 bg-green-50/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-green-600" />
                  منجزة {reportPeriod === "weekly" ? "هذا الأسبوع" : "هذا الشهر"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">توصيات منجزة</span>
                  <span className="text-lg font-black text-green-600">{reportData.completedRecs.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">مهام منجزة</span>
                  <span className="text-lg font-black text-green-600">{reportData.completedTasks.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">إجمالي الإنجاز</span>
                  <span className="text-lg font-black text-green-700">
                    {reportData.completedRecs.length + reportData.completedTasks.length}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* New recs in period */}
            <Card className="glass border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText size={15} className="text-blue-500" />
                  جديدة {reportPeriod === "weekly" ? "هذا الأسبوع" : "هذا الشهر"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">توصيات جديدة</span>
                  <span className="text-lg font-black text-blue-600">{reportData.newRecs.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">إجمالي التوصيات</span>
                  <span className="text-lg font-black">{allRecs?.length ?? 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">نسبة الإنجاز</span>
                  <span className="text-lg font-black text-primary">{stats?.achievementRate ?? 0}%</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Charts Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Pie Chart */}
          <Card className="glass border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp size={16} className="text-primary" />التوصيات حسب الحالة
              </CardTitle>
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-64 rounded-xl" /> : pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="value">
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name] ?? "#9ca3af"} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [value, name]} contentStyle={{ background: "rgba(255,255,255,0.9)", border: "1px solid #e5e7eb", borderRadius: "8px", direction: "rtl" }} />
                    <Legend formatter={(value) => <span style={{ fontSize: "12px", direction: "rtl" }}>{value}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">لا توجد بيانات بعد</div>
              )}
            </CardContent>
          </Card>

          {/* Bar Chart */}
          <Card className="glass border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 size={16} className="text-primary" />الإنجاز الشهري
              </CardTitle>
            </CardHeader>
            <CardContent>
              {monthlyLoading ? <Skeleton className="h-64 rounded-xl" /> : barData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={barData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} tickFormatter={(val) => val.slice(5)} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "rgba(255,255,255,0.9)", border: "1px solid #e5e7eb", borderRadius: "8px", direction: "rtl" }} formatter={(value, name) => [value, name === "total" ? "الإجمالي" : "المنجزة"]} />
                    <Legend formatter={(value) => <span style={{ fontSize: "12px" }}>{value === "total" ? "الإجمالي" : "المنجزة"}</span>} />
                    <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="done" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">لا توجد بيانات شهرية بعد</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DhikrLayout>
  );
}
