import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { Calendar, FileText, Plus, Search, Trash2, User } from "lucide-react";
import { useState } from "react";
import { Link, useSearch } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";

const ALL_STATUSES = ["الكل", "لم يبدأ", "جاري التنفيذ", "منجزة", "متأخرة", "في الانتظار", "ملغاة"];

const statusBadgeMap: Record<string, string> = {
  "لم يبدأ": "status-badge status-pending",
  "جاري التنفيذ": "status-badge status-inprogress",
  "منجزة": "status-badge status-done",
  "متأخرة": "status-badge status-late",
  "في الانتظار": "status-badge status-waiting",
  "ملغاة": "status-badge status-cancelled",
};

export default function Recommendations() {
  const searchStr = useSearch();
  const params = new URLSearchParams(searchStr);
  const initialStatus = params.get("status") ?? "الكل";

  const [activeStatus, setActiveStatus] = useState(initialStatus);
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmDeleteTitle, setConfirmDeleteTitle] = useState("");
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();

  const { data: recommendations, isLoading } = trpc.recommendations.list.useQuery(
    activeStatus !== "الكل" ? { status: activeStatus } : {}
  );

  const deleteRec = trpc.recommendations.delete.useMutation({
    onSuccess: () => {
      utils.recommendations.list.invalidate();
      utils.dashboard.stats.invalidate();
      toast.success("تم حذف التوصية");
      setConfirmDeleteId(null);
    },
    onError: () => toast.error("فشل حذف التوصية"),
  });

  const filtered = recommendations?.filter((r) =>
    searchQuery
      ? r.title.includes(searchQuery) ||
        (r.assignee ?? "").includes(searchQuery) ||
        (r.description ?? "").includes(searchQuery)
      : true
  );

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <FileText size={24} className="text-primary" />
              التوصيات
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {filtered?.length ?? 0} توصية
            </p>
          </div>
          {isAuthenticated && (
            <Link href="/recommendations/new">
              <Button className="gap-2"><Plus size={16} />توصية جديدة</Button>
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث في التوصيات..."
              className="pr-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => setActiveStatus(s)}
                className={cn(
                  "text-xs px-3 py-1.5 rounded-full font-medium transition-all duration-150",
                  activeStatus === s
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : filtered && filtered.length > 0 ? (
          <div className="space-y-3 animate-stagger">
            {filtered.map((rec) => (
              <Card key={rec.id} className="glass border-border/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Link href={`/recommendations/${rec.id}`}>
                      <a className="flex-1 min-w-0 block">
                        <h3 className="font-semibold text-foreground hover:text-primary transition-colors">{rec.title}</h3>
                        {rec.description && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{rec.description}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
                          {rec.assignee && (
                            <span className="flex items-center gap-1"><User size={11} />{rec.assignee}</span>
                          )}
                          {rec.dueDate && (
                            <span className="flex items-center gap-1">
                              <Calendar size={11} />
                              {new Date(rec.dueDate).toLocaleDateString("ar-SA")}
                            </span>
                          )}
                        </div>
                      </a>
                    </Link>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={statusBadgeMap[rec.status] ?? "status-badge status-pending"}>
                        {rec.status}
                      </span>
                      {isAuthenticated && (
                        <button
                          onClick={() => { setConfirmDeleteId(rec.id); setConfirmDeleteTitle(rec.title); }}
                          className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                          title="حذف التوصية"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground glass rounded-2xl">
            <FileText size={48} className="mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">لا توجد توصيات</p>
            <p className="text-sm mt-1">
              {activeStatus !== "الكل" ? `لا توجد توصيات بحالة "${activeStatus}"` : "لم تتم إضافة أي توصيات بعد"}
            </p>
          </div>
        )}
      </div>

      {/* Confirm Delete Dialog */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <Card className="w-full max-w-sm glass shadow-2xl">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                  <Trash2 size={18} className="text-destructive" />
                </div>
                <div>
                  <h3 className="font-bold text-base">حذف التوصية</h3>
                  <p className="text-sm text-muted-foreground">هذا الإجراء لا يمكن التراجع عنه</p>
                </div>
              </div>
              <p className="text-sm text-foreground line-clamp-2">
                سيتم حذف التوصية "<strong>{confirmDeleteTitle}</strong>" وجميع شواهدها.
              </p>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>إلغاء</Button>
                <Button
                  variant="destructive"
                  onClick={() => deleteRec.mutate({ id: confirmDeleteId })}
                  disabled={deleteRec.isPending}
                  className="gap-1.5"
                >
                  <Trash2 size={14} />
                  {deleteRec.isPending ? "جاري الحذف..." : "حذف"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </DhikrLayout>
  );
}
