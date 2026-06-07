import { useAuth } from "@/_core/hooks/useAuth";
import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { getLoginUrl } from "@/const";
import { Calendar, CheckCircle2, Clock, FileText, User, AlertCircle, Hourglass } from "lucide-react";
import { Link } from "wouter";

const statusBadgeMap: Record<string, string> = {
  "لم يبدأ": "status-badge status-pending",
  "جاري التنفيذ": "status-badge status-inprogress",
  "منجزة": "status-badge status-done",
  "متأخرة": "status-badge status-late",
  "في الانتظار": "status-badge status-waiting",
  "ملغاة": "status-badge status-cancelled",
};

export default function Profile() {
  const { user, isAuthenticated, loading } = useAuth();
  const { data: allRecs, isLoading: recsLoading } = trpc.recommendations.list.useQuery(
    {},
    { enabled: isAuthenticated }
  );

  if (loading) {
    return (
      <DhikrLayout>
        <div className="max-w-2xl mx-auto space-y-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      </DhikrLayout>
    );
  }

  if (!isAuthenticated) {
    return (
      <DhikrLayout>
        <div className="text-center py-16">
          <User size={48} className="mx-auto mb-4 opacity-30 text-muted-foreground" />
          <p className="text-muted-foreground mb-4">يجب تسجيل الدخول لعرض ملفك الشخصي</p>
          <a href={getLoginUrl()}>
            <Button>تسجيل الدخول</Button>
          </a>
        </div>
      </DhikrLayout>
    );
  }

  const myRecs = allRecs?.filter(
    (r) => r.assignee && user?.name && r.assignee.includes(user.name)
  ) ?? [];

  const done = myRecs.filter((r) => r.status === "منجزة");
  const inProgress = myRecs.filter((r) => r.status === "جاري التنفيذ");
  const late = myRecs.filter((r) => r.status === "متأخرة");
  const waiting = myRecs.filter((r) => r.status === "في الانتظار");
  const notStarted = myRecs.filter((r) => r.status === "لم يبدأ");

  const sections = [
    { label: "المتأخرة", icon: AlertCircle, items: late, color: "text-red-600" },
    { label: "جاري التنفيذ", icon: Clock, items: inProgress, color: "text-blue-600" },
    { label: "في الانتظار", icon: Hourglass, items: waiting, color: "text-purple-600" },
    { label: "لم تبدأ", icon: FileText, items: notStarted, color: "text-yellow-600" },
    { label: "المنجزة", icon: CheckCircle2, items: done, color: "text-green-600" },
  ];

  return (
    <DhikrLayout>
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
        {/* Profile Header */}
        <Card className="glass border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                <span className="text-2xl font-bold text-primary">
                  {user?.name?.charAt(0) ?? "م"}
                </span>
              </div>
              <div>
                <h1 className="text-xl font-bold">{user?.name ?? "المستخدم"}</h1>
                <p className="text-muted-foreground text-sm">{user?.email ?? ""}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {myRecs.length} توصية مكلّف بها
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <Card className="glass border-border/50 text-center">
            <CardContent className="p-3">
              <p className="text-2xl font-bold text-green-600">{done.length}</p>
              <p className="text-xs text-muted-foreground">منجزة</p>
            </CardContent>
          </Card>
          <Card className="glass border-border/50 text-center">
            <CardContent className="p-3">
              <p className="text-2xl font-bold text-blue-600">{inProgress.length}</p>
              <p className="text-xs text-muted-foreground">جاري</p>
            </CardContent>
          </Card>
          <Card className="glass border-border/50 text-center">
            <CardContent className="p-3">
              <p className="text-2xl font-bold text-red-600">{late.length}</p>
              <p className="text-xs text-muted-foreground">متأخرة</p>
            </CardContent>
          </Card>
        </div>

        {/* Tasks */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText size={16} className="text-primary" />
              مهامي
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recsLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 rounded-xl" />
                ))}
              </div>
            ) : myRecs.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText size={36} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">لا توجد مهام مكلّف بها</p>
              </div>
            ) : (
              <div className="space-y-4">
                {sections.map((section) =>
                  section.items.length > 0 ? (
                    <div key={section.label}>
                      <h3 className={cn("text-xs font-semibold mb-2 flex items-center gap-1", section.color)}>
                        <section.icon size={12} />
                        {section.label} ({section.items.length})
                      </h3>
                      <div className="space-y-1.5">
                        {section.items.map((rec) => (
                          <Link key={rec.id} href={`/recommendations/${rec.id}`}>
                            <a className="flex items-center justify-between p-2.5 rounded-xl hover:bg-primary/5 transition-colors border border-transparent hover:border-primary/20">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{rec.title}</p>
                                {rec.dueDate && (
                                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                    <Calendar size={10} />
                                    {new Date(rec.dueDate).toLocaleDateString("ar-SA")}
                                  </p>
                                )}
                              </div>
                              <span className={statusBadgeMap[rec.status] ?? "status-badge status-pending"}>
                                {rec.status}
                              </span>
                            </a>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DhikrLayout>
  );
}
