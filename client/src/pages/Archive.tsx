import DhikrLayout from "@/components/DhikrLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Award, CheckCircle2, ExternalLink, FileText, Image,
  Link2, Search, Shield,
} from "lucide-react";
import { useState } from "react";

// ─── Evidence icon helper ─────────────────────────────────────────────────────
function EvidenceIcon({ type }: { type: string }) {
  if (type === "صورة") return <Image size={13} className="text-blue-500 shrink-0" />;
  if (type === "PDF") return <FileText size={13} className="text-red-500 shrink-0" />;
  if (type === "Word") return <FileText size={13} className="text-blue-600 shrink-0" />;
  if (type === "رابط") return <Link2 size={13} className="text-primary shrink-0" />;
  return <Award size={13} className="text-primary shrink-0" />;
}

// ─── Single evidence pill ─────────────────────────────────────────────────────
function EvidencePill({ ev }: { ev: any }) {
  return (
    <a
      href={ev.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-background border border-border/50 text-xs hover:border-primary/40 hover:bg-primary/5 transition-all group"
    >
      <EvidenceIcon type={ev.type} />
      <span className="truncate max-w-[160px]">{ev.name}</span>
      <ExternalLink size={10} className="text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
    </a>
  );
}

// ─── Evidence section card ────────────────────────────────────────────────────
function EvidenceCard({ item, type }: { item: any; type: "recommendation" | "task" }) {
  const evidences: any[] = item.evidences ?? [];
  if (evidences.length === 0) return null;

  const isRec = type === "recommendation";

  return (
    <Card className={cn(
      "glass border-border/50 hover:shadow-md transition-all duration-200",
      isRec ? "border-r-2 border-r-blue-400/60" : "border-r-2 border-r-green-400/60"
    )}>
      <CardHeader className="pb-2 pt-4 px-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2 flex-1 min-w-0">
            <div className={cn(
              "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5",
              isRec ? "bg-blue-50" : "bg-green-50"
            )}>
              {isRec
                ? <FileText size={15} className="text-blue-600" />
                : <CheckCircle2 size={15} className="text-green-600" />
              }
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm leading-snug">{item.title}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={cn(
                  "text-xs px-2 py-0.5 rounded-full font-medium",
                  isRec ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"
                )}>
                  {isRec ? "توصية" : "مهمة"}
                </span>
                {item.assignee && (
                  <span className="text-xs text-muted-foreground">{item.assignee}</span>
                )}
              </div>
            </div>
          </div>
          <span className="text-xs text-muted-foreground shrink-0 font-medium">
            {evidences.length} شاهد
          </span>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <div className="flex flex-wrap gap-2">
          {evidences.map((ev: any) => (
            <EvidencePill key={ev.id} ev={ev} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function ArchivePage() {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "recommendations" | "tasks">("all");

  // Fetch all recommendations with evidences
  const { data: allRecs, isLoading: recsLoading } = trpc.recommendations.list.useQuery({});
  const { data: allTasks, isLoading: tasksLoading } = trpc.tasks.list.useQuery({});

  const isLoading = recsLoading || tasksLoading;

  // Filter recs with evidences
  const recsWithEvidences = (allRecs ?? []).filter((r: any) => {
    const evs: any[] = r.evidences ?? [];
    if (evs.length === 0) return false;
    if (!query.trim()) return true;
    return r.title?.toLowerCase().includes(query.toLowerCase()) ||
      evs.some((e: any) => e.name?.toLowerCase().includes(query.toLowerCase()));
  });

  // Filter tasks with evidences (direct tasks only)
  const tasksWithEvidences = (allTasks ?? [])
    .filter((t: any) => t.source === "task")
    .filter((t: any) => {
      const evs: any[] = t.evidences ?? [];
      if (evs.length === 0) return false;
      if (!query.trim()) return true;
      return t.title?.toLowerCase().includes(query.toLowerCase()) ||
        evs.some((e: any) => e.name?.toLowerCase().includes(query.toLowerCase()));
    });

  const totalEvidences =
    recsWithEvidences.reduce((acc: number, r: any) => acc + (r.evidences?.length ?? 0), 0) +
    tasksWithEvidences.reduce((acc: number, t: any) => acc + (t.evidences?.length ?? 0), 0);

  const FILTERS = [
    { key: "all", label: "الكل" },
    { key: "recommendations", label: "التوصيات" },
    { key: "tasks", label: "المهام" },
  ] as const;

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Shield size={24} className="text-primary" />الشواهد
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            جميع الشواهد الموثّقة للتوصيات والمهام — ملفات، صور، روابط
          </p>
        </div>

        {/* Stats bar */}
        {!isLoading && (
          <div className="flex items-center gap-4 p-4 glass rounded-2xl border border-border/50">
            <div className="text-center">
              <p className="text-2xl font-black text-primary">{totalEvidences}</p>
              <p className="text-xs text-muted-foreground">إجمالي الشواهد</p>
            </div>
            <div className="w-px h-10 bg-border/50" />
            <div className="text-center">
              <p className="text-2xl font-black text-blue-600">{recsWithEvidences.length}</p>
              <p className="text-xs text-muted-foreground">توصية موثّقة</p>
            </div>
            <div className="w-px h-10 bg-border/50" />
            <div className="text-center">
              <p className="text-2xl font-black text-green-600">{tasksWithEvidences.length}</p>
              <p className="text-xs text-muted-foreground">مهمة موثّقة</p>
            </div>
          </div>
        )}

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث في الشواهد أو أسماء المهام والتوصيات..."
              className="pr-9"
            />
          </div>
          <div className="flex gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setActiveFilter(f.key)}
                className={cn(
                  "text-xs px-3 py-2 rounded-xl font-medium transition-all",
                  activeFilter === f.key
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
        ) : (recsWithEvidences.length === 0 && tasksWithEvidences.length === 0) ? (
          <div className="text-center py-20 glass rounded-2xl">
            <Shield size={48} className="mx-auto mb-3 opacity-20 text-primary" />
            <p className="text-lg font-medium text-muted-foreground">
              {query ? "لا توجد نتائج مطابقة" : "لا توجد شواهد بعد"}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {query ? "جرّب كلمة بحث مختلفة" : "أضف شواهد للتوصيات والمهام لتظهر هنا"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Recommendations */}
            {(activeFilter === "all" || activeFilter === "recommendations") && recsWithEvidences.length > 0 && (
              <div className="space-y-3">
                {activeFilter === "all" && (
                  <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <FileText size={14} className="text-blue-500" />
                    التوصيات ({recsWithEvidences.length})
                  </h2>
                )}
                {recsWithEvidences.map((rec: any) => (
                  <EvidenceCard key={rec.id} item={rec} type="recommendation" />
                ))}
              </div>
            )}

            {/* Tasks */}
            {(activeFilter === "all" || activeFilter === "tasks") && tasksWithEvidences.length > 0 && (
              <div className="space-y-3">
                {activeFilter === "all" && (
                  <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2 mt-2">
                    <CheckCircle2 size={14} className="text-green-500" />
                    المهام ({tasksWithEvidences.length})
                  </h2>
                )}
                {tasksWithEvidences.map((task: any) => (
                  <EvidenceCard key={task.id} item={task} type="task" />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </DhikrLayout>
  );
}
