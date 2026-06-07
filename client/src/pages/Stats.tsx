import DhikrLayout from "@/components/DhikrLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { BarChart3, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const STATUS_COLORS: Record<string, string> = {
  "لم يبدأ": "#f59e0b",
  "جاري التنفيذ": "#3b82f6",
  "منجزة": "#10b981",
  "متأخرة": "#ef4444",
  "في الانتظار": "#8b5cf6",
  "ملغاة": "#9ca3af",
};

export default function Stats() {
  const { data: stats, isLoading: statsLoading } = trpc.dashboard.stats.useQuery();
  const { data: monthlyData, isLoading: monthlyLoading } = trpc.dashboard.monthlyStats.useQuery();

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

  const notStarted =
    stats
      ? stats.totalRecommendations -
        stats.doneRecommendations -
        stats.inProgressRecommendations -
        stats.lateRecommendations -
        stats.waitingRecommendations -
        stats.cancelledRecommendations
      : 0;

  if (notStarted > 0) {
    pieData.unshift({ name: "لم يبدأ", value: notStarted });
  }

  const barData = monthlyData
    ? [...monthlyData]
        .reverse()
        .slice(-6)
        .map((m) => ({
          month: m.month,
          total: Number(m.total),
          done: Number(m.done),
        }))
    : [];

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 size={24} className="text-primary" />
            المؤشرات والإحصائيات
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            قياس أداء الجمعية وتتبع الإنجاز
          </p>
        </div>

        {/* Summary Cards */}
        {statsLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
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

        {/* Charts Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Pie Chart */}
          <Card className="glass border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp size={16} className="text-primary" />
                التوصيات حسب الحالة
              </CardTitle>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-64 rounded-xl" />
              ) : pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={STATUS_COLORS[entry.name] ?? "#9ca3af"}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [value, name]}
                      contentStyle={{
                        background: "rgba(255,255,255,0.9)",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        direction: "rtl",
                      }}
                    />
                    <Legend
                      formatter={(value) => (
                        <span style={{ fontSize: "12px", direction: "rtl" }}>{value}</span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
                  لا توجد بيانات بعد
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bar Chart */}
          <Card className="glass border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 size={16} className="text-primary" />
                الإنجاز الشهري
              </CardTitle>
            </CardHeader>
            <CardContent>
              {monthlyLoading ? (
                <Skeleton className="h-64 rounded-xl" />
              ) : barData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={barData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(val) => val.slice(5)}
                    />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(255,255,255,0.9)",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        direction: "rtl",
                      }}
                      formatter={(value, name) => [
                        value,
                        name === "total" ? "الإجمالي" : "المنجزة",
                      ]}
                    />
                    <Legend
                      formatter={(value) => (
                        <span style={{ fontSize: "12px" }}>
                          {value === "total" ? "الإجمالي" : "المنجزة"}
                        </span>
                      )}
                    />
                    <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="done" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
                  لا توجد بيانات شهرية بعد
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DhikrLayout>
  );
}
