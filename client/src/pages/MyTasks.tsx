import DhikrLayout from "@/components/DhikrLayout";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { getMyWorkDestination, groupMyWork, MY_TASK_ASSIGNEES, type MyWorkFilter, type MyWorkItem } from "@/lib/myTasks";
import { AlertCircle, ArrowLeft, CalendarDays, CheckCircle2, CheckSquare, Clock3, FileText, Inbox, RefreshCw, UserRound } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "wouter";

const WORK_GROUPS = [
  { key: "overdue", title: "متأخرة", description: "تحتاج متابعة عاجلة", color: "red", icon: AlertCircle },
  { key: "today", title: "مهام اليوم", description: "موعدها اليوم", color: "teal", icon: Clock3 },
  { key: "upcoming", title: "الأيام القادمة", description: "موعدها لاحقاً", color: "blue", icon: CalendarDays },
  { key: "unscheduled", title: "دون تاريخ", description: "تحتاج تحديد موعد", color: "slate", icon: Inbox },
] as const;

const colorClasses = {
  red: { panel: "border-red-200 bg-red-50/50", icon: "bg-red-100 text-red-700", dot: "bg-red-500", count: "text-red-700" },
  teal: { panel: "border-teal-200 bg-teal-50/50", icon: "bg-teal-100 text-teal-700", dot: "bg-teal-500", count: "text-teal-700" },
  blue: { panel: "border-blue-200 bg-blue-50/50", icon: "bg-blue-100 text-blue-700", dot: "bg-blue-500", count: "text-blue-700" },
  slate: { panel: "border-slate-200 bg-slate-50/60", icon: "bg-slate-100 text-slate-600", dot: "bg-slate-400", count: "text-slate-600" },
};

const STATUS_FILTERS: Array<{ key: MyWorkFilter; label: string; icon: typeof Clock3 }> = [
  { key: "in-progress", label: "قيد التنفيذ", icon: Clock3 },
  { key: "overdue", label: "متأخرة", icon: AlertCircle },
  { key: "completed", label: "مكتملة", icon: CheckCircle2 },
];

function dueDateLabel(value?: Date | string | null) {
  if (!value) return "دون تاريخ تسليم";
  return new Date(value).toLocaleDateString("ar-SA", { day: "numeric", month: "short", year: "numeric" });
}

function WorkCard({ item, assigneeSlug }: { item: MyWorkItem; assigneeSlug: string }) {
  const destination = getMyWorkDestination(item, assigneeSlug);
  const isRecommendation = item.source === "recommendation";

  return (
    <Link href={destination} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
      <article className="group rounded-xl border border-border/60 bg-background/85 p-3.5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isRecommendation ? "bg-blue-100 text-blue-700" : "bg-primary/10 text-primary"}`}>
            {isRecommendation ? <FileText size={17} /> : <CheckSquare size={17} />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="line-clamp-2 text-sm font-bold leading-6 group-hover:text-primary">{item.title}</h3>
              <ArrowLeft size={16} className="mt-1 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5 group-hover:text-primary" />
            </div>
            {item.description && <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{item.description}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className={isRecommendation ? "bg-blue-100 text-blue-700" : "bg-primary/10 text-primary"}>{isRecommendation ? "توصية" : "مهمة"}</Badge>
              <Badge variant="outline" className="text-xs">{item.status}</Badge>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays size={12} />{dueDateLabel(item.dueDate)}</span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}

export default function MyTasks() {
  const { assignee: assigneeSlug } = useParams<{ assignee?: string }>();
  const selectedAssignee = MY_TASK_ASSIGNEES.find((item) => item.slug === assigneeSlug) ?? MY_TASK_ASSIGNEES[0];
  const [statusFilter, setStatusFilter] = useState<MyWorkFilter>("in-progress");
  const { data: allItems, isLoading, isFetching, dataUpdatedAt } = trpc.tasks.list.useQuery({}, {
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
  const groups = groupMyWork((allItems ?? []) as MyWorkItem[], selectedAssignee.name, new Date(), statusFilter);
  const activeCount = groups.overdue.length + groups.today.length + groups.upcoming.length + groups.unscheduled.length;

  return (
    <DhikrLayout>
      <div className="mx-auto max-w-6xl space-y-6 animate-fade-in-up">
        <section className="overflow-hidden rounded-3xl border border-primary/15 bg-gradient-to-l from-primary/10 via-background to-background p-5 md:p-7">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20"><CheckSquare size={22} /></div>
              <div>
                <p className="text-sm font-medium text-primary">متابعة شخصية</p>
                <h1 className="mt-1 text-2xl font-bold">مهامي</h1>
                <p className="mt-1 text-sm text-muted-foreground">مهام وتوصيات {selectedAssignee.name} حسب أولوية تاريخ التسليم.</p>
              </div>
            </div>
            <div className="rounded-2xl bg-background/85 px-4 py-3 text-center shadow-sm ring-1 ring-border/50">
              <p className="text-2xl font-bold text-primary">{activeCount}</p>
              <p className="text-xs text-muted-foreground">عنصر نشط</p>
            </div>
          </div>
        </section>

        <nav aria-label="اختيار المسؤول" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {MY_TASK_ASSIGNEES.map((assignee) => {
            const isSelected = assignee.slug === selectedAssignee.slug;
            return <Link key={assignee.slug} href={`/my-tasks/${assignee.slug}`} className={`flex items-center gap-3 rounded-2xl border p-4 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isSelected ? "border-primary bg-primary text-primary-foreground shadow-md" : "border-border bg-card hover:border-primary/40 hover:bg-primary/5"}`}>
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${isSelected ? "bg-primary-foreground/15" : "bg-primary/10 text-primary"}`}><UserRound size={18} /></span>
              <span className="min-w-0 flex-1"><span className="block font-bold">{assignee.name}</span><span className={`mt-0.5 block text-xs ${isSelected ? "text-primary-foreground/75" : "text-muted-foreground"}`}>عرض الصفحة الشخصية</span></span>
            </Link>;
          })}
        </nav>

        <section className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card/80 p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2" aria-label="فلترة حالة العمل">
            {STATUS_FILTERS.map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => setStatusFilter(key)} className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-all ${statusFilter === key ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"}`}>
                <Icon size={15} />{label}
              </button>
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <RefreshCw size={13} className={isFetching ? "animate-spin text-primary" : "text-primary"} />
            {isFetching ? "جارِ التحديث…" : dataUpdatedAt ? "يتحدث تلقائياً كل 30 ثانية" : "يستعد للتحديث التلقائي"}
          </p>
        </section>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-56 rounded-2xl" />)}</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {WORK_GROUPS.map(({ key, title, description, color, icon: Icon }) => {
              const items = groups[key];
              const colors = colorClasses[color];
              return <Card key={key} className={`${colors.panel} shadow-sm`}>
                <CardContent className="p-4 md:p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5"><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${colors.icon}`}><Icon size={17} /></span><div><h2 className="font-bold">{title}</h2><p className="text-xs text-muted-foreground">{description}</p></div></div>
                    <span className={`text-lg font-bold ${colors.count}`}>{items.length}</span>
                  </div>
                  {items.length > 0 ? <div className="space-y-2.5">{items.map((item) => <WorkCard key={`${item.source}-${item.id}`} item={item} assigneeSlug={selectedAssignee.slug} />)}</div> : <div className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 bg-background/40 text-center"><span className={`h-2.5 w-2.5 rounded-full ${colors.dot}`} /><p className="text-xs text-muted-foreground">لا توجد عناصر في هذه القائمة</p></div>}
                </CardContent>
              </Card>;
            })}
          </div>
        )}
      </div>
    </DhikrLayout>
  );
}
