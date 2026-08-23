import DhikrLayout from "@/components/DhikrLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Award, CheckCircle2, ExternalLink, FileText, Image,
  Link2, Search, Shield, File, Images, Video,
} from "lucide-react";
import { useMemo, useState } from "react";

type SourceFilter = "all" | "recommendations" | "tasks";
type TypeFilter = "all" | "image" | "video" | "pdf" | "document" | "link";

type EvidenceItem = {
  id: number;
  name: string;
  url: string;
  type: string;
  createdAt?: Date | string | null;
  source: "recommendation" | "task";
  sourceTitle: string;
  assignee?: string | null;
};

const evidenceTypeMeta: Record<string, { label: string; icon: typeof Image; tone: string; tile: string }> = {
  "صورة": { label: "صورة", icon: Image, tone: "text-violet-600 bg-violet-100", tile: "from-violet-50 to-fuchsia-50" },
  "فيديو": { label: "فيديو", icon: Video, tone: "text-amber-700 bg-amber-100", tile: "from-amber-50 to-orange-50" },
  "PDF": { label: "PDF", icon: FileText, tone: "text-red-600 bg-red-100", tile: "from-red-50 to-orange-50" },
  "Word": { label: "مستند Word", icon: FileText, tone: "text-blue-600 bg-blue-100", tile: "from-blue-50 to-cyan-50" },
  "رابط": { label: "رابط", icon: Link2, tone: "text-teal-700 bg-teal-100", tile: "from-teal-50 to-emerald-50" },
  "أخرى": { label: "ملف", icon: File, tone: "text-slate-600 bg-slate-100", tile: "from-slate-50 to-zinc-50" },
};

function getTypeMeta(type: string) {
  return evidenceTypeMeta[type] ?? evidenceTypeMeta["أخرى"];
}

function matchesTypeFilter(evidence: EvidenceItem, filter: TypeFilter) {
  if (filter === "all") return true;
  if (filter === "image") return evidence.type === "صورة";
  if (filter === "video") return evidence.type === "فيديو";
  if (filter === "pdf") return evidence.type === "PDF";
  if (filter === "document") return evidence.type === "Word" || evidence.type === "أخرى";
  return evidence.type === "رابط";
}

function formatEvidenceDate(value?: Date | string | null) {
  if (!value) return "شاهد موثّق";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "شاهد موثّق" : date.toLocaleDateString("ar-SA");
}

function EvidenceTile({ evidence }: { evidence: EvidenceItem }) {
  const meta = getTypeMeta(evidence.type);
  const Icon = meta.icon;
  const isImage = evidence.type === "صورة";
  const isVideo = evidence.type === "فيديو";

  return (
    <a
      href={evidence.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-2xl"
      aria-label={`فتح ${evidence.name}`}
    >
      <Card className="h-full overflow-hidden border-border/60 transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-lg group-hover:border-primary/30">
        <CardContent className="p-0 h-full flex flex-col">
          <div className={cn("relative h-28 overflow-hidden bg-gradient-to-br flex items-center justify-center", meta.tile)}>
            {isImage ? (
              <img
                src={evidence.url}
                alt={evidence.name}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : isVideo ? (
              <video src={evidence.url} muted playsInline preload="metadata" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
            ) : (
              <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm", meta.tone)}>
                <Icon size={24} />
              </div>
            )}
            <div className="absolute top-2 right-2 flex items-center gap-1.5">
              <span className={cn("rounded-lg px-2 py-1 text-[11px] font-bold shadow-sm", meta.tone)}>{meta.label}</span>
              <span className={cn("rounded-lg px-2 py-1 text-[11px] font-bold shadow-sm", evidence.source === "recommendation" ? "bg-blue-600 text-white" : "bg-green-600 text-white")}>
                {evidence.source === "recommendation" ? "توصية" : "مهمة"}
              </span>
            </div>
            <div className="absolute bottom-2 left-2 w-7 h-7 rounded-lg bg-background/85 backdrop-blur-sm flex items-center justify-center text-muted-foreground group-hover:text-primary transition-colors">
              <ExternalLink size={14} />
            </div>
          </div>

          <div className="p-3 flex-1 flex flex-col gap-2">
            <p className="font-semibold text-sm leading-snug line-clamp-2 group-hover:text-primary transition-colors">{evidence.name}</p>
            <div className="pt-2 border-t border-border/50 mt-auto">
              <p className="text-xs text-muted-foreground line-clamp-1">{evidence.sourceTitle}</p>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="text-[11px] text-muted-foreground">{formatEvidenceDate(evidence.createdAt)}</span>
                {evidence.assignee && <span className="text-[11px] text-muted-foreground truncate">{evidence.assignee}</span>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </a>
  );
}

function StatCard({ label, value, icon: Icon, tone }: { label: string; value: number; icon: typeof Shield; tone: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background/70 px-4 py-3">
      <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center", tone)}><Icon size={17} /></div>
      <div><p className="text-xl font-black leading-none">{value}</p><p className="text-xs text-muted-foreground mt-1">{label}</p></div>
    </div>
  );
}

export default function ArchivePage() {
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const { data: allRecs, isLoading: recsLoading } = trpc.recommendations.list.useQuery({});
  const { data: allTasks, isLoading: tasksLoading } = trpc.tasks.list.useQuery({});
  const isLoading = recsLoading || tasksLoading;

  const allEvidences = useMemo<EvidenceItem[]>(() => {
    const recommendationEvidences = (allRecs ?? []).flatMap((recommendation: any) =>
      (recommendation.evidences ?? []).map((evidence: any) => ({
        ...evidence,
        source: "recommendation" as const,
        sourceTitle: recommendation.title,
        assignee: recommendation.assignee,
      }))
    );
    const taskEvidences = (allTasks ?? [])
      .filter((task: any) => task.source === "task")
      .flatMap((task: any) => (task.evidences ?? []).map((evidence: any) => ({
        ...evidence,
        source: "task" as const,
        sourceTitle: task.title,
        assignee: task.assignee === "أخرى" ? task.assigneeOther : task.assignee,
      })));

    return [...recommendationEvidences, ...taskEvidences].sort((a, b) =>
      new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime()
    );
  }, [allRecs, allTasks]);

  const visibleEvidences = allEvidences.filter((evidence) => {
    const needle = query.trim().toLowerCase();
    const matchesSearch = !needle || [evidence.name, evidence.sourceTitle, evidence.assignee ?? ""].some((value) => value.toLowerCase().includes(needle));
    const matchesSource = sourceFilter === "all" || (sourceFilter === "recommendations" ? evidence.source === "recommendation" : evidence.source === "task");
    return matchesSearch && matchesSource && matchesTypeFilter(evidence, typeFilter);
  });

  const typeCounts = {
    all: allEvidences.length,
    image: allEvidences.filter((evidence) => evidence.type === "صورة").length,
    video: allEvidences.filter((evidence) => evidence.type === "فيديو").length,
    pdf: allEvidences.filter((evidence) => evidence.type === "PDF").length,
    document: allEvidences.filter((evidence) => evidence.type === "Word" || evidence.type === "أخرى").length,
    link: allEvidences.filter((evidence) => evidence.type === "رابط").length,
  };
  const sourceCounts = {
    recommendations: allEvidences.filter((evidence) => evidence.source === "recommendation").length,
    tasks: allEvidences.filter((evidence) => evidence.source === "task").length,
  };
  const sourceFilters: { key: SourceFilter; label: string }[] = [
    { key: "all", label: "الكل" }, { key: "recommendations", label: "التوصيات" }, { key: "tasks", label: "المهام" },
  ];
  const typeFilters: { key: TypeFilter; label: string; count: number }[] = [
    { key: "all", label: "كل الشواهد", count: typeCounts.all },
    { key: "image", label: "الصور", count: typeCounts.image },
    { key: "video", label: "الفيديوهات", count: typeCounts.video },
    { key: "pdf", label: "PDF", count: typeCounts.pdf },
    { key: "document", label: "المستندات", count: typeCounts.document },
    { key: "link", label: "الروابط", count: typeCounts.link },
  ];

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><Shield size={24} className="text-primary" />الشواهد</h1>
            <p className="text-muted-foreground text-sm mt-1">مكتبة موحّدة لكل الملفات والصور والروابط المرفوعة في المنصة</p>
          </div>
          {!isLoading && <span className="text-sm font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-xl">{allEvidences.length} شاهد موثّق</span>}
        </div>

        {!isLoading && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <StatCard label="إجمالي الشواهد" value={allEvidences.length} icon={Shield} tone="bg-primary/10 text-primary" />
            <StatCard label="الصور" value={typeCounts.image} icon={Images} tone="bg-violet-100 text-violet-600" />
            <StatCard label="الفيديوهات" value={typeCounts.video} icon={Video} tone="bg-amber-100 text-amber-700" />
            <StatCard label="الملفات والمستندات" value={typeCounts.pdf + typeCounts.document} icon={FileText} tone="bg-red-100 text-red-600" />
            <StatCard label="الروابط" value={typeCounts.link} icon={Link2} tone="bg-teal-100 text-teal-700" />
          </div>
        )}

        <Card className="glass border-border/50"><CardContent className="p-4 space-y-4">
          <div className="relative"><Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث باسم الشاهد أو المهمة أو التوصية أو المنفذ..." className="pr-9" /></div>
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:justify-between">
            <div className="flex flex-wrap gap-2">
              <span className="text-xs font-semibold text-muted-foreground self-center ml-1">المصدر:</span>
              {sourceFilters.map((filter) => <button key={filter.key} onClick={() => setSourceFilter(filter.key)} className={cn("text-xs px-3 py-1.5 rounded-xl font-medium transition-all", sourceFilter === filter.key ? "bg-primary text-primary-foreground shadow-sm" : "bg-secondary text-secondary-foreground hover:bg-secondary/80")}>{filter.label}{filter.key === "recommendations" ? ` (${sourceCounts.recommendations})` : filter.key === "tasks" ? ` (${sourceCounts.tasks})` : ""}</button>)}
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="text-xs font-semibold text-muted-foreground self-center ml-1">النوع:</span>
              {typeFilters.map((filter) => <button key={filter.key} onClick={() => setTypeFilter(filter.key)} className={cn("text-xs px-3 py-1.5 rounded-xl font-medium transition-all", typeFilter === filter.key ? "bg-foreground text-background shadow-sm" : "bg-background border border-border/60 text-muted-foreground hover:text-foreground")}>{filter.label} <span className="opacity-70">{filter.count}</span></button>)}
            </div>
          </div>
        </CardContent></Card>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">{Array.from({ length: 8 }).map((_, index) => <Skeleton key={index} className="h-56 rounded-2xl" />)}</div>
        ) : visibleEvidences.length === 0 ? (
          <div className="text-center py-20 glass rounded-2xl"><Shield size={48} className="mx-auto mb-3 opacity-20 text-primary" /><p className="text-lg font-medium text-muted-foreground">{query ? "لا توجد شواهد مطابقة" : "لا توجد شواهد ضمن هذا التصنيف"}</p><p className="text-sm text-muted-foreground mt-1">غيّر البحث أو الفلاتر، أو أضف شاهداً من المهمة أو التوصية</p></div>
        ) : (
          <>
            <div className="flex items-center justify-between"><h2 className="font-bold text-base">الشواهد المرفوعة</h2><span className="text-xs text-muted-foreground">يعرض {visibleEvidences.length} شاهد</span></div>
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 animate-stagger">
              {visibleEvidences.map((evidence) => <EvidenceTile key={`${evidence.source}-${evidence.id}`} evidence={evidence} />)}
            </div>
          </>
        )}
      </div>
    </DhikrLayout>
  );
}
