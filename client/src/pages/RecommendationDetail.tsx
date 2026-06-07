import { useAuth } from "@/_core/hooks/useAuth";
import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  Edit,
  ExternalLink,
  FileText,
  Image,
  Lightbulb,
  Link2,
  Loader2,
  Plus,
  Save,
  Trash2,
  TrendingUp,
  Upload,
  User,
  X,
  Zap,
} from "lucide-react";
import { useLocation } from "wouter";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Link, useParams } from "wouter";

const JOURNEY_STEPS = [
  { label: "فكرة", icon: Lightbulb, stage: 1 },
  { label: "توصية", icon: FileText, stage: 2 },
  { label: "تكليف", icon: User, stage: 3 },
  { label: "تنفيذ", icon: Zap, stage: 4 },
  { label: "شاهد", icon: Award, stage: 5 },
  { label: "إنجاز", icon: CheckCircle2, stage: 6 },
];

const ALL_STATUSES = ["لم يبدأ", "جاري التنفيذ", "منجزة", "متأخرة", "في الانتظار", "ملغاة"] as const;
const WAITING_REASONS = [
  "بانتظار اعتماد",
  "بانتظار ميزانية",
  "بانتظار اعتماد مجلس الإدارة",
  "بانتظار جهة خارجية",
  "سبب آخر",
] as const;

const statusBadgeMap: Record<string, string> = {
  "لم يبدأ": "status-badge status-pending",
  "جاري التنفيذ": "status-badge status-inprogress",
  "منجزة": "status-badge status-done",
  "متأخرة": "status-badge status-late",
  "في الانتظار": "status-badge status-waiting",
  "ملغاة": "status-badge status-cancelled",
};

// Map file extensions → evidence type
function getEvidenceType(file: File): "صورة" | "PDF" | "Word" | "أخرى" {
  const name = file.name.toLowerCase();
  if (file.type.startsWith("image/")) return "صورة";
  if (name.endsWith(".pdf") || file.type === "application/pdf") return "PDF";
  if (name.endsWith(".doc") || name.endsWith(".docx") || file.type.includes("word")) return "Word";
  return "أخرى";
}

const MAX_FILE_MB = 15;

export default function RecommendationDetail() {
  const { id } = useParams<{ id: string }>();
  const recId = parseInt(id ?? "0");
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [, navigate] = useLocation();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data, isLoading } = trpc.recommendations.byId.useQuery({ id: recId });

  const updateRec = trpc.recommendations.update.useMutation({
    onSuccess: () => {
      utils.recommendations.byId.invalidate({ id: recId });
      utils.dashboard.stats.invalidate();
      toast.success("تم التحديث");
      setEditing(false);
    },
  });

  const deleteEvidence = trpc.evidences.delete.useMutation({
    onSuccess: () => {
      utils.recommendations.byId.invalidate({ id: recId });
      toast.success("تم الحذف");
    },
  });

  const createEvidence = trpc.evidences.create.useMutation({
    onSuccess: () => {
      utils.recommendations.byId.invalidate({ id: recId });
      toast.success("تمت إضافة الشاهد");
      resetEvidenceForm();
    },
  });

  const deleteRec = trpc.recommendations.delete.useMutation({
    onSuccess: () => {
      utils.recommendations.list.invalidate();
      utils.dashboard.stats.invalidate();
      toast.success("تم حذف التوصية");
      navigate("/recommendations");
    },
    onError: () => toast.error("فشل حذف التوصية"),
  });

  const uploadFile = trpc.evidences.uploadFile.useMutation({
    onSuccess: () => {
      utils.recommendations.byId.invalidate({ id: recId });
      toast.success("تم رفع الملف وإضافته كشاهد");
      resetEvidenceForm();
    },
    onError: (err) => {
      toast.error("فشل رفع الملف: " + err.message);
    },
  });

  // Edit state
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editAssignee, setEditAssignee] = useState("");
  const [editDue, setEditDue] = useState("");
  const [editStatus, setEditStatus] = useState<typeof ALL_STATUSES[number]>("لم يبدأ");
  const [editWaitingReason, setEditWaitingReason] = useState<typeof WAITING_REASONS[number] | "">("");
  const [editWaitingOther, setEditWaitingOther] = useState("");

  // Evidence state
  const [showAddEvidence, setShowAddEvidence] = useState(false);
  const [evidenceMode, setEvidenceMode] = useState<"file" | "link">("file");
  const [evidenceType, setEvidenceType] = useState<"صورة" | "PDF" | "Word" | "رابط" | "أخرى">("رابط");
  const [evidenceName, setEvidenceName] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const resetEvidenceForm = () => {
    setShowAddEvidence(false);
    setEvidenceMode("file");
    setEvidenceType("رابط");
    setEvidenceName("");
    setEvidenceUrl("");
    setSelectedFile(null);
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (isLoading) {
    return (
      <DhikrLayout>
        <div className="space-y-4 max-w-3xl mx-auto">
          <Skeleton className="h-12 w-2/3 rounded-xl" />
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      </DhikrLayout>
    );
  }

  if (!data) {
    return (
      <DhikrLayout>
        <div className="text-center py-16 text-muted-foreground">
          <p>التوصية غير موجودة</p>
          <Link href="/recommendations">
            <Button variant="outline" className="mt-4">العودة للتوصيات</Button>
          </Link>
        </div>
      </DhikrLayout>
    );
  }

  const { recommendation: rec, evidences } = data;

  const startEditing = () => {
    setEditTitle(rec.title);
    setEditDesc(rec.description ?? "");
    setEditAssignee(rec.assignee ?? "");
    setEditDue(rec.dueDate ? new Date(rec.dueDate).toISOString().split("T")[0] : "");
    setEditStatus(rec.status as any);
    setEditWaitingReason((rec.waitingReason as any) ?? "");
    setEditWaitingOther(rec.waitingReasonOther ?? "");
    setEditing(true);
  };

  const handleSave = () => {
    updateRec.mutate({
      id: recId,
      title: editTitle,
      description: editDesc || undefined,
      assignee: editAssignee || undefined,
      dueDate: editDue || undefined,
      status: editStatus,
      waitingReason: editWaitingReason || null,
      waitingReasonOther: editWaitingOther || null,
      journeyStage:
        editStatus === "منجزة" ? 6
        : editStatus === "جاري التنفيذ" ? 4
        : editStatus === "لم يبدأ" ? 2
        : rec.journeyStage,
    });
  };

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeMB = file.size / (1024 * 1024);
    if (sizeMB > MAX_FILE_MB) {
      toast.error(`حجم الملف يتجاوز ${MAX_FILE_MB} ميجابايت`);
      e.target.value = "";
      return;
    }
    setSelectedFile(file);
    setEvidenceName(file.name);
    setEvidenceType(getEvidenceType(file));
  };

  // Upload file as base64 to server
  const handleUploadFile = async () => {
    if (!selectedFile) { toast.error("يرجى اختيار ملف"); return; }
    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(",")[1];
        await uploadFile.mutateAsync({
          recommendationId: recId,
          fileName: selectedFile.name,
          mimeType: selectedFile.type || "application/octet-stream",
          base64Data: base64,
          type: evidenceType === "رابط" ? "أخرى" : evidenceType,
        });
        setUploading(false);
      };
      reader.onerror = () => {
        toast.error("فشل قراءة الملف");
        setUploading(false);
      };
      reader.readAsDataURL(selectedFile);
    } catch {
      setUploading(false);
    }
  };

  // Add link evidence
  const handleAddLink = () => {
    if (!evidenceName.trim() || !evidenceUrl.trim()) {
      toast.error("يرجى إدخال الاسم والرابط");
      return;
    }
    createEvidence.mutate({
      recommendationId: recId,
      type: evidenceType,
      name: evidenceName,
      url: evidenceUrl,
    });
  };

  const evidenceIcon = (type: string) => {
    if (type === "صورة") return <Image size={14} className="text-primary" />;
    if (type === "PDF") return <FileText size={14} className="text-red-500" />;
    if (type === "Word") return <FileText size={14} className="text-blue-500" />;
    if (type === "رابط") return <Link2 size={14} className="text-primary" />;
    return <Award size={14} className="text-primary" />;
  };

  return (
    <DhikrLayout>
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
        {/* Header */}
        <div className="flex items-start gap-3">
          <Link href="/recommendations">
            <a className="mt-1 p-2 rounded-lg hover:bg-muted transition-colors">
              <ArrowLeft size={18} />
            </a>
          </Link>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-xl font-bold">{rec.title}</h1>
              <div className="flex items-center gap-2">
                <span className={statusBadgeMap[rec.status] ?? "status-badge status-pending"}>
                  {rec.status}
                </span>
                {isAuthenticated && (
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                    title="حذف التوصية"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
              {rec.assignee && (
                <span className="flex items-center gap-1"><User size={13} />{rec.assignee}</span>
              )}
              {rec.dueDate && (
                <span className="flex items-center gap-1">
                  <Calendar size={13} />
                  {new Date(rec.dueDate).toLocaleDateString("ar-SA")}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Journey */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp size={16} className="text-primary" />
              رحلة الإنجاز
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center overflow-x-auto pb-2">
              {JOURNEY_STEPS.map((step, idx) => (
                <div key={step.stage} className="flex items-center shrink-0">
                  <div className="journey-step">
                    <div className={cn("journey-step-circle",
                      rec.journeyStage >= step.stage && "completed",
                      rec.journeyStage === step.stage && "active"
                    )}>
                      <step.icon size={16} />
                    </div>
                    <span className="text-xs text-muted-foreground mt-1 whitespace-nowrap">{step.label}</span>
                  </div>
                  {idx < JOURNEY_STEPS.length - 1 && (
                    <div className={cn("journey-connector mx-1", rec.journeyStage > step.stage && "completed")} />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Details / Edit */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText size={16} className="text-primary" />
                تفاصيل التوصية
              </CardTitle>
              {isAuthenticated && !editing && (
                <Button size="sm" variant="outline" onClick={startEditing}>
                  <Edit size={14} className="ml-1" />تعديل
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {editing ? (
              <div className="space-y-4">
                <div>
                  <Label>العنوان</Label>
                  <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>الوصف</Label>
                  <Textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={3} className="mt-1 resize-none" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>المسؤول</Label>
                    <Input value={editAssignee} onChange={(e) => setEditAssignee(e.target.value)} className="mt-1" />
                  </div>
                  <div>
                    <Label>تاريخ الاستحقاق</Label>
                    <Input type="date" value={editDue} onChange={(e) => setEditDue(e.target.value)} className="mt-1" />
                  </div>
                </div>
                <div>
                  <Label>الحالة</Label>
                  <Select value={editStatus} onValueChange={(v) => setEditStatus(v as any)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ALL_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {editStatus === "في الانتظار" && (
                  <div className="space-y-2 p-3 rounded-xl bg-purple-50 border border-purple-200">
                    <Label>سبب الانتظار</Label>
                    <Select value={editWaitingReason} onValueChange={(v) => setEditWaitingReason(v as any)}>
                      <SelectTrigger><SelectValue placeholder="اختر السبب" /></SelectTrigger>
                      <SelectContent>
                        {WAITING_REASONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {editWaitingReason === "سبب آخر" && (
                      <Textarea value={editWaitingOther} onChange={(e) => setEditWaitingOther(e.target.value)} placeholder="اذكر السبب..." rows={2} className="resize-none" />
                    )}
                  </div>
                )}
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setEditing(false)}>إلغاء</Button>
                  <Button onClick={handleSave} disabled={updateRec.isPending}>
                    <Save size={14} className="ml-1" />حفظ
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {rec.description && <p className="text-sm text-foreground leading-relaxed">{rec.description}</p>}
                {rec.status === "في الانتظار" && rec.waitingReason && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-purple-50 border border-purple-200">
                    <AlertTriangle size={16} className="text-purple-600 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-purple-800">سبب الانتظار</p>
                      <p className="text-sm text-purple-700">
                        {rec.waitingReason === "سبب آخر" ? rec.waitingReasonOther : rec.waitingReason}
                      </p>
                    </div>
                  </div>
                )}
                {!rec.description && rec.status !== "في الانتظار" && (
                  <p className="text-sm text-muted-foreground">لا يوجد وصف</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Evidences */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Award size={16} className="text-primary" />
                الشواهد ({evidences.length})
              </CardTitle>
              {isAuthenticated && (
                <Button size="sm" variant="outline" onClick={() => setShowAddEvidence(!showAddEvidence)}>
                  <Plus size={14} className="ml-1" />
                  إضافة شاهد
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">

            {/* Add Evidence Form */}
            {showAddEvidence && (
              <div className="p-4 rounded-xl border border-primary/30 bg-primary/5 space-y-3">
                {/* Mode toggle */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setEvidenceMode("file")}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                      evidenceMode === "file"
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                    )}
                  >
                    <Upload size={14} />
                    رفع ملف
                  </button>
                  <button
                    onClick={() => setEvidenceMode("link")}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                      evidenceMode === "link"
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                    )}
                  >
                    <Link2 size={14} />
                    إضافة رابط
                  </button>
                </div>

                {evidenceMode === "file" ? (
                  /* ===== FILE UPLOAD MODE ===== */
                  <div className="space-y-3">
                    {/* Drop zone */}
                    <div
                      className="border-2 border-dashed border-primary/30 rounded-xl p-6 text-center cursor-pointer hover:border-primary/60 hover:bg-primary/5 transition-all"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={28} className="mx-auto mb-2 text-primary/50" />
                      <p className="text-sm font-medium text-foreground">
                        اضغط لاختيار ملف
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        PDF، Word، صور (JPG، PNG) — حد أقصى {MAX_FILE_MB} ميجابايت
                      </p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp,.bmp,.tiff"
                        onChange={handleFileChange}
                      />
                    </div>

                    {/* Selected file preview */}
                    {selectedFile && (
                      <div className="flex items-center gap-3 p-3 rounded-xl bg-background border border-border">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          {evidenceIcon(evidenceType)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{selectedFile.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {evidenceType} · {(selectedFile.size / 1024).toFixed(0)} كيلوبايت
                          </p>
                        </div>
                        <button
                          onClick={() => { setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                          className="p-1 rounded hover:bg-muted"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}

                    <div className="flex gap-2 justify-end">
                      <Button size="sm" variant="outline" onClick={resetEvidenceForm}>إلغاء</Button>
                      <Button
                        size="sm"
                        onClick={handleUploadFile}
                        disabled={!selectedFile || uploading || uploadFile.isPending}
                        className="gap-1.5"
                      >
                        {(uploading || uploadFile.isPending) ? (
                          <><Loader2 size={14} className="animate-spin" />جاري الرفع...</>
                        ) : (
                          <><Upload size={14} />رفع الملف</>
                        )}
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* ===== LINK MODE ===== */
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs">نوع الشاهد</Label>
                        <Select value={evidenceType} onValueChange={(v) => setEvidenceType(v as any)}>
                          <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["رابط", "صورة", "PDF", "Word", "أخرى"].map((t) => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs">الاسم</Label>
                        <Input
                          value={evidenceName}
                          onChange={(e) => setEvidenceName(e.target.value)}
                          placeholder="اسم الشاهد"
                          className="mt-1"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">الرابط</Label>
                      <Input
                        value={evidenceUrl}
                        onChange={(e) => setEvidenceUrl(e.target.value)}
                        placeholder="https://..."
                        className="mt-1"
                        dir="ltr"
                      />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Button size="sm" variant="outline" onClick={resetEvidenceForm}>إلغاء</Button>
                      <Button size="sm" onClick={handleAddLink} disabled={createEvidence.isPending}>
                        إضافة
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Evidence list */}
            {evidences.length === 0 && !showAddEvidence ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                لم تتم إضافة أي شواهد بعد
              </p>
            ) : (
              <div className="space-y-2">
                {evidences.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-border/50 hover:bg-muted/30 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      {evidenceIcon(ev.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{ev.name}</p>
                      <p className="text-xs text-muted-foreground">{ev.type}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <a
                        href={ev.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg hover:bg-muted transition-colors"
                        title="فتح"
                      >
                        <ExternalLink size={14} className="text-primary" />
                      </a>
                      {isAuthenticated && (
                        <button
                          onClick={() => deleteEvidence.mutate({ id: ev.id })}
                          className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors text-destructive"
                          title="حذف"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Confirm Delete Dialog */}
      {confirmDelete && (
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
              <p className="text-sm text-foreground">
                سيتم حذف التوصية <strong>"{rec.title}"</strong> وجميع شواهدها نهائياً.
              </p>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setConfirmDelete(false)}>إلغاء</Button>
                <Button
                  variant="destructive"
                  onClick={() => deleteRec.mutate({ id: recId })}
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
