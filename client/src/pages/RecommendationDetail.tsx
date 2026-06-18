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
import { useRef, useState, useEffect } from "react";
import { toast } from "sonner";
import { playCelebrationSound, playWarningSound } from "@/lib/celebrationSound";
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

const MAX_FILE_MB = 30;

export default function RecommendationDetail() {
  const { id } = useParams<{ id: string }>();
  const recId = parseInt(id ?? "0");
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [, navigate] = useLocation();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data, isLoading } = trpc.recommendations.byId.useQuery({ id: recId });
  const { data: membersList } = trpc.members.list.useQuery();

  // تنبيه تلقائي عند فتح التوصية
  useEffect(() => {
    if (!data?.recommendation) return;
    const rec = data.recommendation;
    // لا تنبيه للتوصيات المنجزة أو الملغاة
    if (rec.status === "منجزة" || rec.status === "ملغاة") return;
    if (!rec.dueDate) return;

    const now = new Date();
    const due = new Date(rec.dueDate);
    const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      // متأخرة
      const overdueDays = Math.abs(diffDays);
      setTimeout(() => {
        toast(
          <div className="flex items-start gap-3" dir="rtl">
            <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
              <span className="text-lg">⚠️</span>
            </div>
            <div>
              <p className="font-bold text-sm text-red-800">توصية متأخرة!</p>
              <p className="text-xs text-red-700 mt-0.5">تجاوز موعد التسليم بـ {overdueDays} يوم{overdueDays > 1 ? "اً" : ""} — يرجى المتابعة العاجلة</p>
            </div>
          </div>,
          { duration: 6000, style: { background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: "12px" } }
        );
        playWarningSound();
      }, 800);
    } else if (diffDays <= 3) {
      // قريب جداً (3 أيام أو أقل)
      setTimeout(() => {
        playWarningSound();
        toast(
          <div className="flex items-start gap-3" dir="rtl">
            <div className="w-9 h-9 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
              <span className="text-lg">⏰</span>
            </div>
            <div>
              <p className="font-bold text-sm text-orange-800">اقترب موعد التسليم</p>
              <p className="text-xs text-orange-700 mt-0.5">
                {diffDays === 0
                  ? "موعد التسليم اليوم — تأكد من التنفيذ"
                  : `متبقي ${diffDays} يوم${diffDays > 1 ? "اً" : ""} فقط على موعد التسليم`
                }
              </p>
            </div>
          </div>,
          { duration: 5000, style: { background: "#fff7ed", border: "1px solid #fdba74", borderRadius: "12px" } }
        );
      }, 800);
    }
  }, [data?.recommendation?.id]);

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
      utils.dashboard.stats.invalidate();
      utils.achievements.all.invalidate();
      playCelebrationSound();
      toast(
        <div className="flex items-start gap-3" dir="rtl">
          <div className="w-9 h-9 rounded-xl bg-green-100 flex items-center justify-center shrink-0">
            <span className="text-lg">🏆</span>
          </div>
          <div>
            <p className="font-bold text-sm text-green-800">تم الإنجاز!</p>
            <p className="text-xs text-green-700 mt-0.5">رحلة الإنجاز اكتملت — التوصية أصبحت “منجزة” بعد إضافة الشاهد</p>
          </div>
        </div>,
        { duration: 5000, style: { background: "#f0fdf4", border: "1px solid #86efac", borderRadius: "12px" } }
      );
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
      utils.dashboard.stats.invalidate();
      utils.achievements.all.invalidate();
      playCelebrationSound();
      toast(
        <div className="flex items-start gap-3" dir="rtl">
          <div className="w-9 h-9 rounded-xl bg-green-100 flex items-center justify-center shrink-0">
            <span className="text-lg">🏆</span>
          </div>
          <div>
            <p className="font-bold text-sm text-green-800">تم الإنجاز!</p>
            <p className="text-xs text-green-700 mt-0.5">رحلة الإنجاز اكتملت — التوصية أصبحت “منجزة” بعد رفع الشاهد</p>
          </div>
        </div>,
        { duration: 5000, style: { background: "#f0fdf4", border: "1px solid #86efac", borderRadius: "12px" } }
      );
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

  // Evidence state — multi-file + multi-link
  const [showAddEvidence, setShowAddEvidence] = useState(false);
  const [evidenceMode, setEvidenceMode] = useState<"file" | "link">("file");
  // Multiple files queue
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadingIdx, setUploadingIdx] = useState<number>(-1);
  const [uploadProgress, setUploadProgress] = useState<number>(0); // 0-100 per file
  const [fileReadProgress, setFileReadProgress] = useState<number>(0); // reading phase
  // Multiple links queue
  interface LinkRow { name: string; url: string; type: "صورة" | "PDF" | "Word" | "رابط" | "أخرى"; }
  const [linkRows, setLinkRows] = useState<LinkRow[]>([{ name: "", url: "", type: "رابط" }]);

  // legacy single-file state (kept for compat)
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
    setSelectedFiles([]);
    setUploadingIdx(-1);
    setUploadProgress(0);
    setFileReadProgress(0);
    setLinkRows([{ name: "", url: "", type: "رابط" }]);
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

  // Handle multi-file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const valid: File[] = [];
    for (const file of files) {
      if (file.size / 1024 / 1024 > MAX_FILE_MB) {
        toast.error(`حجم الملف "${file.name}" يتجاوز ${MAX_FILE_MB} ميجابايت`);
      } else {
        valid.push(file);
      }
    }
    setSelectedFiles((prev) => [...prev, ...valid]);
    e.target.value = "";
  };

  // Upload all selected files using multipart/form-data (no base64 limit)
  const handleUploadFiles = async () => {
    if (selectedFiles.length === 0) { toast.error("يرجى اختيار ملف واحد على الأقل"); return; }
    setUploading(true);
    setUploadProgress(0);
    setFileReadProgress(0);
    let successCount = 0;

    // Upload all files in one multipart request with XHR for real progress
    await new Promise<void>((resolve) => {
      const formData = new FormData();
      selectedFiles.forEach((f) => formData.append("files", f));

      const xhr = new XMLHttpRequest();
      xhr.open("POST", `/api/upload/evidence/${recId}`);

      // Real upload progress
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.round((e.loaded / e.total) * 95);
          setUploadProgress(pct);
          // Approximate per-file index
          const fileIdx = Math.min(
            Math.floor((e.loaded / e.total) * selectedFiles.length),
            selectedFiles.length - 1
          );
          setUploadingIdx(fileIdx);
        }
      };

      xhr.onload = () => {
        setUploadProgress(100);
        if (xhr.status === 200) {
          try {
            const result = JSON.parse(xhr.responseText);
            successCount = result.count ?? selectedFiles.length;
          } catch {
            successCount = selectedFiles.length;
          }
        } else {
          try {
            const err = JSON.parse(xhr.responseText);
            toast.error("فشل الرفع: " + (err.error || "خطأ غير متوقع"));
          } catch {
            toast.error("فشل رفع الملفات");
          }
        }
        resolve();
      };

      xhr.onerror = () => {
        toast.error("تعذر الاتصال بالخادم");
        resolve();
      };

      xhr.send(formData);
    });

    setUploading(false);
    setUploadingIdx(-1);
    setUploadProgress(0);
    setFileReadProgress(0);
    if (successCount > 0) {
      toast.success(`تم رفع ${successCount} ملف${successCount > 1 ? "ات" : ""} بنجاح`);
      utils.recommendations.byId.invalidate({ id: recId });
      setSelectedFiles([]);
      setShowAddEvidence(false);
    }
  };

  // Add all link rows
  const handleAddLinks = async () => {
    const valid = linkRows.filter((r) => r.name.trim() && r.url.trim());
    if (valid.length === 0) { toast.error("يرجى إدخال اسم ورابط واحد على الأقل"); return; }
    for (const row of valid) {
      await createEvidence.mutateAsync({ recommendationId: recId, type: row.type, name: row.name, url: row.url });
    }
    toast.success(`تمت إضافة ${valid.length} شاهد${valid.length > 1 ? "ات" : ""}`);
    setLinkRows([{ name: "", url: "", type: "رابط" }]);
    setShowAddEvidence(false);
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
                    {(membersList ?? []).length > 0 ? (
                      <div className="mt-1 space-y-1">
                        <Select
                          value={(membersList ?? []).some(m => m.name === editAssignee) ? editAssignee : "__custom__"}
                          onValueChange={(v) => { if (v !== "__custom__") setEditAssignee(v); else setEditAssignee(""); }}
                        >
                          <SelectTrigger className="text-sm"><SelectValue placeholder="اختر مسؤول..." /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">— بدون مسؤول</SelectItem>
                            {(membersList ?? []).map(m => (
                              <SelectItem key={m.id} value={m.name ?? ""}>{m.name}</SelectItem>
                            ))}
                            <SelectItem value="__custom__">✏️ كتابة اسم جديد</SelectItem>
                          </SelectContent>
                        </Select>
                        {(!(membersList ?? []).some(m => m.name === editAssignee) && editAssignee !== "") || (!(membersList ?? []).some(m => m.name === editAssignee) && editAssignee === "") ? (
                          <Input
                            value={editAssignee}
                            onChange={(e) => setEditAssignee(e.target.value)}
                            placeholder="اكتب اسم المسؤول"
                            className="text-sm"
                          />
                        ) : null}
                      </div>
                    ) : (
                      <Input value={editAssignee} onChange={(e) => setEditAssignee(e.target.value)} className="mt-1" placeholder="اسم المسؤول" />
                    )}
                  </div>
                  <div>
                    <Label>تاريخ التسليم</Label>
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
                  <button onClick={() => setEvidenceMode("file")}
                    className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                      evidenceMode === "file" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80")}>
                    <Upload size={14} />رفع ملفات
                  </button>
                  <button onClick={() => setEvidenceMode("link")}
                    className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                      evidenceMode === "link" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80")}>
                    <Link2 size={14} />إضافة روابط
                  </button>
                </div>

                {evidenceMode === "file" ? (
                  /* ===== MULTI-FILE UPLOAD ===== */
                  <div className="space-y-3">
                    <div
                      className="border-2 border-dashed border-primary/30 rounded-xl p-5 text-center cursor-pointer hover:border-primary/60 hover:bg-primary/5 transition-all"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={26} className="mx-auto mb-2 text-primary/50" />
                      <p className="text-sm font-medium">اضغط لاختيار ملف أو أكثر</p>
                      <p className="text-xs text-muted-foreground mt-1">PDF ، Word ، صور (JPG, PNG) — حد أقصى {MAX_FILE_MB} MB لكل ملف</p>
                      <input ref={fileInputRef} type="file" className="hidden" multiple
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp,.bmp,.tiff"
                        onChange={handleFileChange} />
                    </div>

                    {/* Files queue */}
                    {selectedFiles.length > 0 && (
                      <div className="space-y-1.5">
                        {selectedFiles.map((f, i) => {
                          const isCurrentlyUploading = uploading && uploadingIdx === i;
                          const isDone = uploading && uploadingIdx > i;
                          return (
                            <div key={i} className="rounded-xl bg-background border border-border overflow-hidden">
                              <div className="flex items-center gap-2 p-2.5">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                  isDone ? "bg-green-100" : isCurrentlyUploading ? "bg-primary/20" : "bg-primary/10"
                                }`}>
                                  {isDone
                                    ? <CheckCircle2 size={14} className="text-green-600" />
                                    : isCurrentlyUploading
                                    ? <Loader2 size={14} className="text-primary animate-spin" />
                                    : evidenceIcon(getEvidenceType(f))}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-medium truncate">{f.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {getEvidenceType(f)} · {(f.size/1024).toFixed(0)} KB
                                    {isCurrentlyUploading && (
                                      <span className="text-primary font-medium mr-2">
                                        {Math.round(uploadProgress)}%
                                      </span>
                                    )}
                                    {isDone && <span className="text-green-600 font-medium mr-2">✓ تم</span>}
                                  </p>
                                </div>
                                {!uploading && (
                                  <button onClick={() => setSelectedFiles(selectedFiles.filter((_,j)=>j!==i))} className="p-1 rounded hover:bg-muted">
                                    <X size={13} />
                                  </button>
                                )}
                              </div>
                              {/* Progress bar per file */}
                              {isCurrentlyUploading && (
                                <div className="h-1.5 bg-muted">
                                  <div
                                    className="h-full bg-primary transition-all duration-300 ease-out rounded-full"
                                    style={{ width: `${Math.min(uploadProgress, 100)}%` }}
                                  />
                                </div>
                              )}
                              {isDone && <div className="h-1.5 bg-green-500" />}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Overall progress when uploading multiple files */}
                    {uploading && selectedFiles.length > 1 && (
                      <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-primary">
                            رفع الملف {uploadingIdx + 1} من {selectedFiles.length}
                          </span>
                          <span className="text-muted-foreground">
                            {Math.round(((uploadingIdx) / selectedFiles.length) * 100 + (uploadProgress / selectedFiles.length))}%
                          </span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all duration-300 ease-out rounded-full"
                            style={{
                              width: `${Math.min(
                                ((uploadingIdx) / selectedFiles.length) * 100 + (uploadProgress / selectedFiles.length),
                                100
                              )}%`
                            }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {selectedFiles[uploadingIdx]?.name}
                        </p>
                      </div>
                    )}

                    <div className="flex gap-2 justify-end">
                      <Button size="sm" variant="outline" onClick={resetEvidenceForm} disabled={uploading}>إلغاء</Button>
                      <Button size="sm" onClick={handleUploadFiles}
                        disabled={selectedFiles.length === 0 || uploading} className="gap-1.5">
                        {uploading
                          ? <><Loader2 size={14} className="animate-spin" />جاري الرفع... {Math.round(uploadProgress)}%</>
                          : <><Upload size={14} />رفع {selectedFiles.length > 1 ? `${selectedFiles.length} ملفات` : "الملف"}</>}
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* ===== MULTI-LINK MODE ===== */
                  <div className="space-y-3">
                    {linkRows.map((row, i) => (
                      <div key={i} className="p-3 rounded-xl bg-background border border-border/50 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-primary">رابط {i+1}</span>
                          {linkRows.length > 1 && (
                            <button onClick={() => setLinkRows(linkRows.filter((_,j)=>j!==i))} className="p-1 rounded hover:bg-destructive/10 text-destructive"><X size={12} /></button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs">نوع الشاهد</Label>
                            <Select value={row.type} onValueChange={(v) => { const u=[...linkRows]; u[i].type=v as any; setLinkRows(u); }}>
                              <SelectTrigger className="mt-1 h-8 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent>{
                                ["رابط","صورة","PDF","Word","أخرى"].map(t=><SelectItem key={t} value={t}>{t}</SelectItem>)
                              }</SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">الاسم</Label>
                            <Input value={row.name} onChange={(e)=>{const u=[...linkRows];u[i].name=e.target.value;setLinkRows(u);}} placeholder="اسم الشاهد" className="mt-1 h-8 text-xs" />
                          </div>
                        </div>
                        <Input value={row.url} onChange={(e)=>{const u=[...linkRows];u[i].url=e.target.value;setLinkRows(u);}} placeholder="https://..." dir="ltr" className="h-8 text-xs" />
                      </div>
                    ))}
                    <button onClick={() => setLinkRows([...linkRows, {name:"",url:"",type:"رابط"}])}
                      className="text-xs text-primary hover:underline flex items-center gap-1">
                      <Plus size={12} />إضافة رابط آخر
                    </button>
                    <div className="flex gap-2 justify-end">
                      <Button size="sm" variant="outline" onClick={resetEvidenceForm}>إلغاء</Button>
                      <Button size="sm" onClick={handleAddLinks} disabled={createEvidence.isPending} className="gap-1">
                        <Plus size={13} />إضافة {linkRows.filter(r=>r.name&&r.url).length > 1 ? `${linkRows.filter(r=>r.name&&r.url).length} روابط` : "الرابط"}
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
