import DhikrLayout from "@/components/DhikrLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  AlertCircle, BarChart3, Calendar, CheckCircle2,
  Clock, Download, FileText, Loader2, TrendingUp, Volume2, VolumeX,
} from "lucide-react";
import { toast } from "sonner";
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

// ─── Helper: convert URL to base64 ───────────────────────────────────────────
async function toDataURL(url: string): Promise<string> {
  try {
    const r = await fetch(url);
    if (!r.ok) return "";
    const blob = await r.blob();
    return new Promise(res => {
      const reader = new FileReader();
      reader.onloadend = () => res(reader.result as string);
      reader.onerror = () => res("");
      reader.readAsDataURL(blob);
    });
  } catch { return ""; }
}

// ─── Sound settings hook ─────────────────────────────────────────────────────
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

// ─── Main component ───────────────────────────────────────────────────────────
export default function Stats() {
  const { data: stats, isLoading: statsLoading } = trpc.dashboard.stats.useQuery();
  const { data: monthlyData, isLoading: monthlyLoading } = trpc.dashboard.monthlyStats.useQuery();
  const { data: allRecs } = trpc.recommendations.list.useQuery({});
  const { data: allTaskItems } = trpc.tasks.list.useQuery({});

  const { enabled: soundEnabled, toggle: toggleSound } = useSoundSettings();
  const [reportPeriod, setReportPeriod] = useState<"weekly" | "monthly">("weekly");
  const [exporting, setExporting] = useState(false);

  // ─── Compute report data ──────────────────────────────────────────────────
  const reportData = useMemo(() => {
    const now = new Date();
    const cutoff = new Date(now.getTime() - (reportPeriod === "weekly" ? 7 : 30) * 24 * 60 * 60 * 1000);
    const recs = allRecs ?? [];
    const tasks = (allTaskItems ?? []).filter((t: any) => t.source === "task");

    const overdueRecs = recs.filter(r =>
      r.dueDate && new Date(r.dueDate) < now && r.status !== "منجزة" && r.status !== "ملغاة"
    );
    const urgentRecs = recs.filter(r => {
      if (!r.dueDate || r.status === "منجزة" || r.status === "ملغاة") return false;
      const diff = Math.ceil((new Date(r.dueDate).getTime() - now.getTime()) / 86400000);
      return diff >= 0 && diff <= 3;
    });
    const overdueTasks = tasks.filter((t: any) =>
      t.dueDate && new Date(t.dueDate) < now && t.status !== "تم الإنجاز" && t.status !== "ملغاة"
    );
    const urgentTasks = tasks.filter((t: any) => {
      if (!t.dueDate || t.status === "تم الإنجاز" || t.status === "ملغاة") return false;
      const diff = Math.ceil((new Date(t.dueDate).getTime() - now.getTime()) / 86400000);
      return diff >= 0 && diff <= 3;
    });
    const completedRecs = recs.filter(r =>
      r.status === "منجزة" && r.updatedAt && new Date(r.updatedAt) >= cutoff
    );
    const completedTasks = tasks.filter((t: any) =>
      t.status === "تم الإنجاز" && t.updatedAt && new Date(t.updatedAt) >= cutoff
    );
    const newRecs = recs.filter(r => r.createdAt && new Date(r.createdAt) >= cutoff);

    return { overdueRecs, urgentRecs, overdueTasks, urgentTasks, completedRecs, completedTasks, newRecs };
  }, [allRecs, allTaskItems, reportPeriod]);

  // ─── Export PDF ───────────────────────────────────────────────────────────
  const handleExportPDF = async () => {
    setExporting(true);
    toast.info("جاري تجهيز التقرير...");
    try {
      const [logoURL, jamiaURL] = await Promise.all([
        toDataURL("/manus-storage/dhikr-platform-logo_38b47890.webp"),
        toDataURL("/manus-storage/dhikr-logo_8a42e3e4.webp"),
      ]);

      const periodLabel = reportPeriod === "weekly" ? "الأسبوعي" : "الشهري";
      const today = new Date().toLocaleDateString("ar-SA", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

      const overdueRows = reportData.overdueRecs.map(r => {
        const days = Math.abs(Math.ceil((new Date(r.dueDate!).getTime() - Date.now()) / 86400000));
        return `<tr><td style="padding:5px 10px;border-bottom:1px solid #fee2e2;text-align:right;">${r.title}</td><td style="padding:5px 10px;border-bottom:1px solid #fee2e2;text-align:center;color:#dc2626;font-weight:700;">${r.assignee ?? "غير محدد"}</td><td style="padding:5px 10px;border-bottom:1px solid #fee2e2;text-align:center;color:#dc2626;">متأخرة ${days} ي</td></tr>`;
      }).join("");

      const urgentRows = reportData.urgentRecs.map(r => {
        const days = Math.ceil((new Date(r.dueDate!).getTime() - Date.now()) / 86400000);
        return `<tr><td style="padding:5px 10px;border-bottom:1px solid #fed7aa;text-align:right;">${r.title}</td><td style="padding:5px 10px;border-bottom:1px solid #fed7aa;text-align:center;">${r.assignee ?? "غير محدد"}</td><td style="padding:5px 10px;border-bottom:1px solid #fed7aa;text-align:center;color:#d97706;">${days === 0 ? "اليوم" : `بعد ${days} ي`}</td></tr>`;
      }).join("");

      const completedRows = reportData.completedRecs.map(r =>
        `<tr><td style="padding:5px 10px;border-bottom:1px solid #d1fae5;text-align:right;">${r.title}</td><td style="padding:5px 10px;border-bottom:1px solid #d1fae5;text-align:center;">${r.assignee ?? "غير محدد"}</td></tr>`
      ).join("");

      const summaryCards = [
        { label: "توصيات متأخرة", value: reportData.overdueRecs.length, bg: "#fef2f2", color: "#dc2626" },
        { label: "تسليم خلال 3 أيام", value: reportData.urgentRecs.length, bg: "#fff7ed", color: "#d97706" },
        { label: "منجزة في الفترة", value: reportData.completedRecs.length + reportData.completedTasks.length, bg: "#f0fdf4", color: "#16a34a" },
        { label: "توصيات جديدة", value: reportData.newRecs.length, bg: "#eff6ff", color: "#2563eb" },
      ].map(s => `<div style="background:${s.bg};border-radius:10px;padding:12px;text-align:center;"><div style="font-size:28px;font-weight:900;color:${s.color};">${s.value}</div><div style="font-size:11px;color:#6b7280;margin-top:4px;">${s.label}</div></div>`).join("");

      const html = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head><meta charset="utf-8"/><title>تقرير ذِكر ${periodLabel}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:'Segoe UI',Tahoma,Arial,sans-serif; background:#fff; color:#1f2937; font-size:13px; line-height:1.6; }
  @page { size:A4; margin:0; }
  @media print { body { -webkit-print-color-adjust:exact; print-color-adjust:exact; } }
</style>
</head>
<body>
  <div style="background:linear-gradient(135deg,#0f503c,#1a7a5e);padding:20px 28px;display:flex;align-items:center;justify-content:space-between;">
    ${jamiaURL ? `<img src="${jamiaURL}" style="height:60px;width:auto;object-fit:contain;"/>` : ""}
    <div style="text-align:center;flex:1;">
      <div style="color:#fff;font-size:20px;font-weight:800;">تقرير مدوّنة ذِكر ${periodLabel}</div>
      <div style="color:#a7f3d0;font-size:12px;margin-top:3px;">جمعية ذِكر لتحفيظ القرآن الكريم</div>
      <div style="color:#6ee7b7;font-size:11px;margin-top:2px;">تاريخ التقرير: ${today}</div>
    </div>
    ${logoURL ? `<img src="${logoURL}" style="height:60px;width:auto;object-fit:contain;"/>` : ""}
  </div>
  <div style="padding:24px 28px;">
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px;">${summaryCards}</div>
    ${reportData.overdueRecs.length > 0 ? `
    <div style="margin-bottom:18px;">
      <div style="font-size:14px;font-weight:800;color:#dc2626;margin-bottom:8px;padding:6px 10px;background:#fef2f2;border-radius:8px;border-right:3px solid #dc2626;">⚠️ توصيات متأخرة عن تاريخ التسليم (${reportData.overdueRecs.length})</div>
      <table style="width:100%;border-collapse:collapse;border:1px solid #fee2e2;border-radius:8px;overflow:hidden;">
        <thead><tr style="background:#fef2f2;"><th style="padding:6px 10px;text-align:right;font-size:12px;">التوصية</th><th style="padding:6px 10px;text-align:center;font-size:12px;">المسؤول</th><th style="padding:6px 10px;text-align:center;font-size:12px;">التأخر</th></tr></thead>
        <tbody>${overdueRows}</tbody>
      </table>
    </div>` : ""}
    ${reportData.urgentRecs.length > 0 ? `
    <div style="margin-bottom:18px;">
      <div style="font-size:14px;font-weight:800;color:#d97706;margin-bottom:8px;padding:6px 10px;background:#fff7ed;border-radius:8px;border-right:3px solid #d97706;">⏰ تسليم خلال 3 أيام (${reportData.urgentRecs.length})</div>
      <table style="width:100%;border-collapse:collapse;border:1px solid #fed7aa;border-radius:8px;overflow:hidden;">
        <thead><tr style="background:#fff7ed;"><th style="padding:6px 10px;text-align:right;font-size:12px;">التوصية</th><th style="padding:6px 10px;text-align:center;font-size:12px;">المسؤول</th><th style="padding:6px 10px;text-align:center;font-size:12px;">المتبقي</th></tr></thead>
        <tbody>${urgentRows}</tbody>
      </table>
    </div>` : ""}
    ${reportData.completedRecs.length > 0 ? `
    <div style="margin-bottom:18px;">
      <div style="font-size:14px;font-weight:800;color:#16a34a;margin-bottom:8px;padding:6px 10px;background:#f0fdf4;border-radius:8px;border-right:3px solid #16a34a;">✅ منجزة ${reportPeriod === "weekly" ? "هذا الأسبوع" : "هذا الشهر"} (${reportData.completedRecs.length})</div>
      <table style="width:100%;border-collapse:collapse;border:1px solid #d1fae5;border-radius:8px;overflow:hidden;">
        <thead><tr style="background:#f0fdf4;"><th style="padding:6px 10px;text-align:right;font-size:12px;">التوصية</th><th style="padding:6px 10px;text-align:center;font-size:12px;">المسؤول</th></tr></thead>
        <tbody>${completedRows}</tbody>
      </table>
    </div>` : ""}
    <div style="border-top:2px solid #e5e7eb;padding-top:10px;display:flex;justify-content:space-between;color:#9ca3af;font-size:11px;margin-top:20px;">
      <span>مدوّنة ذِكر — dhikrplat.xyz</span>
      <span>تاريخ الطباعة: ${today}</span>
    </div>
  </div>
</body>
</html>`;

      const win = window.open("", "_blank", "width=900,height=700");
      if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); setExporting(false); return; }
      win.document.write(html);
      win.document.close();
      await new Promise(r => setTimeout(r, 600));
      win.focus();
      win.print();
      toast.success("تم فتح نافذة الطباعة — اختر حفظ كـ PDF");
    } catch (e: any) {
      toast.error("فشل التصدير: " + (e?.message ?? "خطأ غير متوقع"));
    } finally {
      setExporting(false);
    }
  };

  // ─── Chart data ───────────────────────────────────────────────────────────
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
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BarChart3 size={24} className="text-primary" />المؤشرات والإحصائيات
            </h1>
            <p className="text-muted-foreground text-sm mt-1">قياس أداء الجمعية وتتبع الإنجاز</p>
          </div>
          <button
            onClick={toggleSound}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all border",
              soundEnabled ? "bg-primary/10 text-primary border-primary/30" : "bg-muted text-muted-foreground border-border"
            )}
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

        {/* ─── Periodic Report ─── */}
        <section>
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Calendar size={18} className="text-primary" />التقرير الدوري
            </h2>
            <div className="flex items-center gap-2">
              {(["weekly", "monthly"] as const).map((p) => (
                <button key={p} onClick={() => setReportPeriod(p)}
                  className={cn(
                    "text-xs px-3 py-1.5 rounded-full font-medium transition-all",
                    reportPeriod === p ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                  )}>
                  {p === "weekly" ? "أسبوعي" : "شهري"}
                </button>
              ))}
              <button
                onClick={handleExportPDF}
                disabled={exporting}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-60"
              >
                {exporting ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                {exporting ? "جاري التصدير..." : "تصدير PDF"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Overdue */}
            <Card className={cn("glass border-border/50", (reportData.overdueRecs.length + reportData.overdueTasks.length) > 0 && "border-red-200 bg-red-50/30")}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertCircle size={15} className="text-red-500" />متأخرة عن التسليم
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">توصيات متأخرة</span>
                  <span className={cn("text-lg font-black", reportData.overdueRecs.length > 0 ? "text-red-600" : "text-foreground")}>{reportData.overdueRecs.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">مهام متأخرة</span>
                  <span className={cn("text-lg font-black", reportData.overdueTasks.length > 0 ? "text-red-600" : "text-foreground")}>{reportData.overdueTasks.length}</span>
                </div>
                {reportData.overdueRecs.slice(0, 3).map(r => (
                  <Link key={r.id} href={`/recommendations/${r.id}`}>
                    <a className="text-xs text-red-600 hover:underline block truncate">• {r.title}</a>
                  </Link>
                ))}
                {reportData.overdueRecs.length > 3 && <span className="text-xs text-muted-foreground">+{reportData.overdueRecs.length - 3} أخرى</span>}
              </CardContent>
            </Card>

            {/* Urgent */}
            <Card className={cn("glass border-border/50", (reportData.urgentRecs.length + reportData.urgentTasks.length) > 0 && "border-orange-200 bg-orange-50/30")}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clock size={15} className="text-orange-500" />تسليم خلال 3 أيام
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">توصيات عاجلة</span>
                  <span className={cn("text-lg font-black", reportData.urgentRecs.length > 0 ? "text-orange-600" : "text-foreground")}>{reportData.urgentRecs.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">مهام عاجلة</span>
                  <span className={cn("text-lg font-black", reportData.urgentTasks.length > 0 ? "text-orange-600" : "text-foreground")}>{reportData.urgentTasks.length}</span>
                </div>
                {reportData.urgentRecs.slice(0, 3).map(r => (
                  <Link key={r.id} href={`/recommendations/${r.id}`}>
                    <a className="text-xs text-orange-600 hover:underline block truncate">• {r.title}</a>
                  </Link>
                ))}
              </CardContent>
            </Card>

            {/* Completed */}
            <Card className="glass border-border/50 border-green-200 bg-green-50/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-green-600" />منجزة {reportPeriod === "weekly" ? "هذا الأسبوع" : "هذا الشهر"}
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
                  <span className="text-lg font-black text-green-700">{reportData.completedRecs.length + reportData.completedTasks.length}</span>
                </div>
              </CardContent>
            </Card>

            {/* New */}
            <Card className="glass border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText size={15} className="text-blue-500" />جديدة {reportPeriod === "weekly" ? "هذا الأسبوع" : "هذا الشهر"}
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

        {/* Charts */}
        <div className="grid md:grid-cols-2 gap-6">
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
