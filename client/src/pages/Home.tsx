import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Archive,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Lightbulb,
  Plus,
  TrendingUp,
  Users,
  XCircle,
  AlertCircle,
  Hourglass,
  Award,
} from "lucide-react";
import { Link } from "wouter";
import DhikrLayout from "@/components/DhikrLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

function StatCard({
  label,
  value,
  icon: Icon,
  color,
  sub,
}: {
  label: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
  sub?: string;
}) {
  return (
    <div className={cn("stat-card glass", color)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground font-medium mb-1">{label}</p>
          <p className="text-3xl font-bold text-foreground">{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
        </div>
        <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center", color.replace("border-", "bg-").replace("/30", "/20"))}>
          <Icon size={22} className="text-primary" />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    "لم يبدأ": "status-badge status-pending",
    "جاري التنفيذ": "status-badge status-inprogress",
    "منجزة": "status-badge status-done",
    "متأخرة": "status-badge status-late",
    "في الانتظار": "status-badge status-waiting",
    "ملغاة": "status-badge status-cancelled",
  };
  return <span className={map[status] ?? "status-badge status-pending"}>{status}</span>;
}

export default function Home() {
  const { isAuthenticated } = useAuth();
  const { data: stats, isLoading: statsLoading } = trpc.dashboard.stats.useQuery();
  const { data: recentAchievements, isLoading: achievementsLoading } =
    trpc.dashboard.recentAchievements.useQuery();
  const { data: meetings, isLoading: meetingsLoading } = trpc.meetings.list.useQuery({
    limit: 5,
  });

  return (
    <DhikrLayout>
      <div className="space-y-8 animate-stagger">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
          <div className="flex items-center gap-4 mb-2">
            <img
              src="/manus-storage/dhikr-logo_5a23f628.webp"
              alt="جمعية ذِكر لتحفيظ القرآن الكريم"
              className="h-14 w-auto object-contain"
            />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">
            منصة <span className="text-primary">ذِكر</span> لإدارة الاجتماعات
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            منظومة متكاملة لصناعة الإنجاز المؤسسي ومتابعته وتوثيقه
          </p>
          </div>
          {isAuthenticated && (
            <Link href="/meetings/new">
              <Button className="gap-2 shadow-md">
                <Plus size={18} />
                اجتماع جديد
              </Button>
            </Link>
          )}
        </div>

        {/* Stats Grid */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <BarChart3 size={20} className="text-primary" />
            لوحة المؤشرات
          </h2>
          {statsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-28 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                label="الاجتماعات"
                value={stats?.totalMeetings ?? 0}
                icon={BookOpen}
                color="border border-primary/30"
              />
              <StatCard
                label="التوصيات"
                value={stats?.totalRecommendations ?? 0}
                icon={FileText}
                color="border border-blue-500/30"
              />
              <StatCard
                label="المنجزة"
                value={stats?.doneRecommendations ?? 0}
                icon={CheckCircle2}
                color="border border-green-500/30"
              />
              <StatCard
                label="جاري التنفيذ"
                value={stats?.inProgressRecommendations ?? 0}
                icon={Clock}
                color="border border-yellow-500/30"
              />
              <StatCard
                label="المتأخرة"
                value={stats?.lateRecommendations ?? 0}
                icon={AlertCircle}
                color="border border-red-500/30"
              />
              <StatCard
                label="في الانتظار"
                value={stats?.waitingRecommendations ?? 0}
                icon={Hourglass}
                color="border border-purple-500/30"
              />
              <StatCard
                label="الملغاة"
                value={stats?.cancelledRecommendations ?? 0}
                icon={XCircle}
                color="border border-gray-400/30"
              />
              <StatCard
                label="الشواهد"
                value={stats?.totalEvidences ?? 0}
                icon={Award}
                color="border border-teal-500/30"
              />
            </div>
          )}

          {/* Achievement Rate */}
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
            <TrendingUp size={20} className="text-primary" />
            الوصول السريع
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {[
              { href: "/meetings/new", icon: Plus, label: "اجتماع جديد", primary: true },
              { href: "/meetings", icon: BookOpen, label: "الاجتماعات" },
              { href: "/recommendations", icon: FileText, label: "التوصيات" },
              { href: "/ideas", icon: Lightbulb, label: "بنك الأفكار" },
              { href: "/stats", icon: BarChart3, label: "المؤشرات" },
            ].map((item) => (
              <Link key={item.href} href={item.href}>
                <a
                  className={cn(
                    "flex flex-col items-center gap-2 p-4 rounded-2xl transition-all duration-200",
                    "hover:shadow-md hover:-translate-y-0.5 text-center",
                    item.primary
                      ? "bg-primary text-primary-foreground shadow-md"
                      : "glass hover:bg-primary/5"
                  )}
                >
                  <item.icon size={24} />
                  <span className="text-sm font-medium">{item.label}</span>
                </a>
              </Link>
            ))}
          </div>
        </section>

        {/* Bottom grid: Recent Achievements + Latest Meetings */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* حصاد الجمعية */}
          <section>
            <Card className="glass border-border/50 h-full">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Award size={18} className="text-primary" />
                  حصاد الجمعية — أبرز المنجزات
                </CardTitle>
              </CardHeader>
              <CardContent>
                {achievementsLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-14 rounded-xl" />
                    ))}
                  </div>
                ) : recentAchievements && recentAchievements.length > 0 ? (
                  <div className="space-y-2">
                    {recentAchievements.map((rec) => (
                      <Link key={rec.id} href={`/recommendations/${rec.id}`}>
                        <a className="flex items-start gap-3 p-3 rounded-xl hover:bg-primary/5 transition-colors group">
                          <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
                            <CheckCircle2 size={16} className="text-green-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                              {rec.title}
                            </p>
                            {rec.assignee && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                المسؤول: {rec.assignee}
                              </p>
                            )}
                          </div>
                        </a>
                      </Link>
                    ))}
                    <Link href="/recommendations?status=منجزة">
                      <a className="text-xs text-primary hover:underline block text-center mt-2">
                        عرض جميع المنجزات
                      </a>
                    </Link>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Award size={40} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد إنجازات بعد</p>
                    <p className="text-xs mt-1">ابدأ بإنشاء اجتماع وإضافة توصيات</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          {/* آخر الاجتماعات */}
          <section>
            <Card className="glass border-border/50 h-full">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <BookOpen size={18} className="text-primary" />
                  آخر الاجتماعات
                </CardTitle>
              </CardHeader>
              <CardContent>
                {meetingsLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-14 rounded-xl" />
                    ))}
                  </div>
                ) : meetings && meetings.length > 0 ? (
                  <div className="space-y-2">
                    {meetings.map((meeting) => (
                      <Link key={meeting.id} href={`/meetings/${meeting.id}`}>
                        <a className="flex items-start gap-3 p-3 rounded-xl hover:bg-primary/5 transition-colors group">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                            <BookOpen size={14} className="text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                              {meeting.title}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {new Date(meeting.date).toLocaleDateString("ar-SA", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              })}
                              {" · "}
                              <span
                                className={cn(
                                  "font-medium",
                                  meeting.status === "منتهٍ" && "text-green-600",
                                  meeting.status === "جارٍ" && "text-yellow-600",
                                  meeting.status === "مجدول" && "text-blue-600"
                                )}
                              >
                                {meeting.status}
                              </span>
                            </p>
                          </div>
                        </a>
                      </Link>
                    ))}
                    <Link href="/meetings">
                      <a className="text-xs text-primary hover:underline block text-center mt-2">
                        عرض جميع الاجتماعات
                      </a>
                    </Link>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <BookOpen size={40} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد اجتماعات بعد</p>
                    {isAuthenticated && (
                      <Link href="/meetings/new">
                        <Button size="sm" className="mt-3 gap-1">
                          <Plus size={14} />
                          إنشاء اجتماع
                        </Button>
                      </Link>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>
        </div>
      </div>
    </DhikrLayout>
  );
}
