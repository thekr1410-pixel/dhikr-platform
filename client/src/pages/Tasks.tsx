import { useAuth } from "@/_core/hooks/useAuth";
import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { EvidenceDropzone } from "@/components/EvidenceDropzone";
import { trpc } from "@/lib/trpc";
import { getAchievementDestination, getTaskIdFromLocation } from "@/lib/achievementNavigation";
import { shouldCreateDraftForImmediateEvidence, shouldDeleteDraftOnCancel } from "@/lib/newTaskDraft";
import { isDeleteAllConfirmed } from "@/lib/deletionConfirmation";
import { cn } from "@/lib/utils";
import {
  AlertCircle, Award, Calendar, CheckCircle2, ChevronDown, ChevronUp,
  Clock, Edit, ExternalLink, FileText, Loader2, Plus, Save,
  Sparkles, Star, Trash2, Upload, User, X, Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link, useLocation, useSearch } from "wouter";

const ASSIGNEES = ["عبدالله زاهر الشهري", "عبدالله ناصر الشهري", "أخرى"] as const;
const STATUSES = ["لم يتم", "جاري التنفيذ", "تم الإنجاز", "ملغاة"] as const;
const NEW_TASK_STATUS_OPTIONS = [
  { value: "لم يتم", label: "لم يتم" },
  { value: "جاري التنفيذ", label: "جاري العمل" },
  { value: "تم الإنجاز", label: "تم الإنجاز" },
  { value: "ملغاة", label: "ملغاة" },
] as const;

const statusMap: Record<string, { cls: string; icon: React.ElementType; label: string }> = {
  "لم يتم":       { cls: "bg-yellow-100 text-yellow-700",  icon: FileText,     label: "لم يتم" },
  "جاري التنفيذ": { cls: "bg-blue-100 text-blue-700",      icon: Zap,          label: "جاري التنفيذ" },
  "تم الإنجاز":   { cls: "bg-green-100 text-green-700",    icon: CheckCircle2, label: "تم الإنجاز" },
  "ملغاة":        { cls: "bg-gray-100 text-gray-500",      icon: X,            label: "ملغاة" },
};

const MAX_MB = 30;

type NewTaskDraft = {
  id: string;
  title: string;
  description: string;
  assignee: typeof ASSIGNEES[number];
  assigneeOther: string;
  status: typeof STATUSES[number];
  dueDate: string;
  files: File[];
  links: { name: string; url: string }[];
};

// ===== ACHIEVEMENT CARD (grid item) =====
function AchievementCard({ item, isRec, isAuthenticated, onDelete, onEdit, isFocused = false }: { item: any; isRec: boolean; isAuthenticated: boolean; onDelete?: () => void; onEdit?: () => void; isFocused?: boolean }) {
  const [, setLocation] = useLocation();
  const destination = getAchievementDestination(item);

  const openAchievement = () => {
    setLocation(destination);
  };
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openAchievement();
    }
  };

  return (
    <div className={cn(
      "relative rounded-2xl p-4 flex flex-col gap-2 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
      isFocused && "ring-2 ring-primary ring-offset-2 shadow-lg",
      isRec
        ? "bg-gradient-to-br from-blue-50 to-blue-100/60 border border-blue-200"
        : "bg-gradient-to-br from-green-50 to-emerald-100/60 border border-green-200"
    )}
      id={isRec ? undefined : `task-card-${item.id}`}
      role="link"
      tabIndex={0}
      aria-label={`فتح ${isRec ? "التوصية" : "المهمة"}: ${item.title}`}
      onClick={openAchievement}
      onKeyDown={handleKeyDown}
    >
      {/* Decorative circle */}
      <div className={cn(
        "absolute -top-4 -left-4 w-16 h-16 rounded-full opacity-20",
        isRec ? "bg-blue-400" : "bg-green-400"
      )} />

      {/* Icon + badge */}
      <div className="flex items-start justify-between">
        <div className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center",
          isRec ? "bg-blue-100" : "bg-green-100"
        )}>
          {isRec
            ? <FileText size={18} className="text-blue-600" />
            : <CheckCircle2 size={18} className="text-green-600" />
          }
        </div>
        <span className={cn(
          "text-xs px-2 py-0.5 rounded-full font-semibold",
          isRec ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"
        )}>
          {isRec ? "توصية" : "مهمة"}
        </span>
      </div>

      {/* Title */}
      <p className="font-semibold text-sm leading-snug line-clamp-2 hover:text-primary transition-colors">{item.title}</p>

      {/* Assignee + date */}
      <div className="flex flex-col gap-1 mt-auto">
        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <User size={10} />
          {item.assignee === "أخرى" ? (item.assigneeOther || "غير محدد") : item.assignee}
        </span>
        {item.dueDate && (
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Calendar size={10} />
            {new Date(item.dueDate).toLocaleDateString("ar-SA")}
          </span>
        )}
      </div>

      {/* Star decoration */}
      <Sparkles size={14} className={cn("absolute bottom-3 left-3 opacity-30", isRec ? "text-blue-500" : "text-green-500")} />

      {/* Action buttons */}
      {isAuthenticated && (
        <div className="absolute top-2 left-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onEdit && (
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onEdit(); }}
              className="p-1 rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary"
              title="تعديل"
            >
              <Edit size={13} />
            </button>
          )}
          {onDelete && (
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(); }}
              className="p-1 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
              title="حذف"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ===== EDIT TASK FORM =====
function EditTaskForm({ item, editTitle, setEditTitle, editDesc, setEditDesc, editAssignee, setEditAssignee, editAssigneeOther, setEditAssigneeOther, editStatus, setEditStatus, editDue, setEditDue, updateTask, onCancel }: any) {
  const { data: membersList } = trpc.members.list.useQuery();
  const members = membersList ?? [];
  const utils = trpc.useUtils();

  // Evidence state inside edit form
  const [showEvidence, setShowEvidence] = useState(true);
  const [evidenceMode, setEvidenceMode] = useState<"file" | "link">("file");
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newLinks, setNewLinks] = useState<{name: string; url: string}[]>([{ name: "", url: "" }]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const createEvidence = trpc.tasks.createEvidence.useMutation({
    onSuccess: () => { utils.tasks.list.invalidate(); toast.success("تمت إضافة الشاهد"); setNewLinks([{ name: "", url: "" }]); }
  });
  const deleteEvidence = trpc.tasks.deleteEvidence.useMutation({
    onSuccess: () => { utils.tasks.list.invalidate(); toast.success("تم الحذف"); }
  });

  const handleUploadNewFiles = async (filesToUpload: File[]) => {
    if (filesToUpload.length === 0) return;
    setUploading(true);
    setNewFiles(filesToUpload);
    setUploadProgress(0);
    let wasSuccessful = false;
    await new Promise<void>((resolve) => {
      const formData = new FormData();
      filesToUpload.forEach((file) => formData.append("files", file));
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `/api/upload/task-evidence/${item.id}`);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100));
      };
      xhr.onload = () => {
        if (xhr.status === 200) wasSuccessful = true;
        else toast.error("فشل الرفع، يرجى اختيار الملف مرة أخرى");
        resolve();
      };
      xhr.onerror = () => { toast.error("تعذر رفع الملف، يرجى المحاولة مرة أخرى"); resolve(); };
      xhr.send(formData);
    });
    if (wasSuccessful) {
      utils.tasks.list.invalidate();
      toast.success(`تم رفع ${filesToUpload.length} ${filesToUpload.length === 1 ? "ملف" : "ملفات"}`);
    }
    setNewFiles([]);
    setUploadProgress(0);
    setUploading(false);
  };

  const handleAddLinks = async () => {
    const valid = newLinks.filter(l => l.name.trim() && l.url.trim());
    if (valid.length === 0) { toast.error("يرجى إدخال اسم ورابط"); return; }
    for (const link of valid) {
      await createEvidence.mutateAsync({ taskId: item.id, type: "رابط", name: link.name, url: link.url });
    }
    setNewLinks([]);
  };

  return (
    <div className="space-y-3 p-1">
      <div>
        <Label className="text-xs">عنوان المهمة</Label>
        <Input value={editTitle} onChange={(e: any) => setEditTitle(e.target.value)} placeholder="عنوان المهمة" className="mt-1" />
      </div>
      <div>
        <Label className="text-xs">الوصف (اختياري)</Label>
        <Textarea value={editDesc} onChange={(e: any) => setEditDesc(e.target.value)} rows={2} className="mt-1 resize-none text-sm" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">المنفذ</Label>
          <Select
            value={members.some((m: any) => m.name === editAssignee) ? editAssignee : (editAssignee === "أخرى" ? "أخرى" : "__custom__")}
            onValueChange={(v: any) => { setEditAssignee(v); if (v !== "أخرى" && v !== "__custom__") setEditAssigneeOther(""); }}
          >
            <SelectTrigger className="mt-1 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              {members.map((m: any) => <SelectItem key={m.id} value={m.name}>{m.name}</SelectItem>)}
              <SelectItem value="أخرى">✏️ كتابة اسم جديد</SelectItem>
            </SelectContent>
          </Select>
          {(editAssignee === "أخرى" || (!members.some((m: any) => m.name === editAssignee) && editAssignee !== "")) && (
            <Input value={editAssigneeOther} onChange={(e: any) => setEditAssigneeOther(e.target.value)} placeholder="اسم المنفذ" className="mt-1 text-sm" />
          )}
        </div>
        <div>
          <Label className="text-xs">الحالة</Label>
          <Select value={editStatus} onValueChange={(v: any) => setEditStatus(v)}>
            <SelectTrigger className="mt-1 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label className="text-xs">تاريخ التسليم</Label>
        <Input type="date" value={editDue} onChange={(e: any) => setEditDue(e.target.value)} className="mt-1" />
      </div>
      {/* Evidences section */}
      <div className="border border-border/40 rounded-xl overflow-hidden">
        <button type="button" onClick={() => setShowEvidence(!showEvidence)}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors">
          <span className="flex items-center gap-1.5">
            <Award size={13} />الشواهد
            {(item.evidences?.length ?? 0) > 0 && <span className="bg-primary/10 text-primary px-1.5 rounded-full">{item.evidences.length}</span>}
          </span>
          {showEvidence ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
        {showEvidence && (
          <div className="p-3 border-t border-border/40 space-y-3 bg-muted/10">
            {/* Existing evidences */}
            {(item.evidences ?? []).length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground font-medium">الشواهد الحالية</p>
                {item.evidences.map((ev: any) => (
                  <div key={ev.id} className="flex items-center gap-2 p-2 rounded-lg bg-background border border-border/50 text-xs">
                    <FileText size={11} className="text-primary shrink-0" />
                    <span className="flex-1 truncate">{ev.name}</span>
                    <a href={ev.url} target="_blank" rel="noopener noreferrer" className="p-1 hover:bg-muted rounded">
                      <ExternalLink size={11} className="text-primary" />
                    </a>
                    <button onClick={() => deleteEvidence.mutate({ id: ev.id })} className="p-1 hover:bg-destructive/10 rounded text-destructive">
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add new evidences */}
            <div>
              <p className="text-xs text-muted-foreground font-medium mb-2">إضافة شاهد جديد</p>
              <div className="flex gap-2 mb-2">
                {(["file", "link"] as const).map(m => (
                  <button key={m} type="button" onClick={() => setEvidenceMode(m)}
                    className={cn("text-xs px-2.5 py-1 rounded-lg font-medium transition-all",
                      evidenceMode === m ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                    )}>{m === "file" ? "رفع ملف" : "رابط"}
                  </button>
                ))}
              </div>
              {evidenceMode === "file" ? (
                <>
                  <EvidenceDropzone onFiles={(files) => { void handleUploadNewFiles(files); }} disabled={uploading} compact />
                  {newFiles.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {newFiles.map((f: any, i: number) => (
                        <div key={i} className="flex items-center gap-2 p-1.5 rounded-lg bg-background border border-border text-xs">
                          <FileText size={11} className="text-primary shrink-0" />
                          <span className="flex-1 truncate">{f.name}</span>
                          <Loader2 size={12} className="text-primary animate-spin shrink-0" />
                        </div>
                      ))}
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                      </div>
                      <p className="text-[11px] text-primary text-center">جاري الرفع… {uploadProgress}%</p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {newLinks.map((link: any, i: number) => (
                    <div key={i} className="flex gap-2 items-center mb-1">
                      <Input value={link.name} onChange={(e: any) => { const l = [...newLinks]; l[i].name = e.target.value; setNewLinks(l); }} placeholder="اسم الشاهد" className="h-7 text-xs flex-1" />
                      <Input value={link.url} onChange={(e: any) => { const l = [...newLinks]; l[i].url = e.target.value; setNewLinks(l); }} placeholder="https://..." dir="ltr" className="h-7 text-xs flex-1" />
                      <button type="button" onClick={() => setNewLinks(newLinks.filter((_: any, j: number) => j !== i))} className="p-1 hover:bg-destructive/10 rounded text-destructive"><X size={11} /></button>
                    </div>
                  ))}
                  <div className="flex gap-2 items-center mt-1">
                    <button type="button" onClick={() => setNewLinks([...newLinks, { name: "", url: "" }])} className="text-xs text-primary hover:underline flex items-center gap-1"><Plus size={11} />إضافة رابط آخر</button>
                    <Button
                      size="sm"
                      onClick={handleAddLinks}
                      disabled={createEvidence.isPending || !newLinks.some((l: any) => l.name.trim() && l.url.trim())}
                      className="gap-1 h-7 text-xs"
                    >
                      {createEvidence.isPending ? <><Loader2 size={11} className="animate-spin" />جاري...</> : <><Plus size={11} />حفظ الرابط</>}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2 justify-end pt-1">
        <Button variant="outline" size="sm" onClick={onCancel}>إلغاء</Button>
        <Button size="sm" onClick={() => updateTask.mutate({ id: item.id, title: editTitle, description: editDesc || undefined, assignee: editAssignee, assigneeOther: editAssigneeOther || undefined, status: editStatus, dueDate: editDue || undefined })} disabled={updateTask.isPending} className="gap-1">
          <Save size={12} />حفظ
        </Button>
      </div>
    </div>
  );
}

// ===== ACTIVE TASK ROW =====
function TaskRow({
  item, isRec, isAuthenticated, editingId, setEditingId,
  editTitle, setEditTitle, editDesc, setEditDesc,
  editAssignee, setEditAssignee, editAssigneeOther, setEditAssigneeOther,
  editStatus, setEditStatus, editDue, setEditDue,
  updateTask, setConfirmDeleteId,
  expandedId, setExpandedId,
  evidenceTaskId, setEvidenceTaskId,
  evidenceMode, setEvidenceMode,
  evidenceName, setEvidenceName,
  evidenceUrl, setEvidenceUrl,
  selectedFiles, setSelectedFiles,
  uploading, uploadProgress,
  fileInputRef, handleUploadFiles,
  createEvidence, deleteEvidence,
}: any) {
  const [, setLocation] = useLocation();
  const st = statusMap[item.status] ?? statusMap["لم يتم"];
  const StIcon = st.icon;
  const itemKey = isRec ? `rec-${item.recommendationId}` : `task-${item.id}`;
  const getAssigneeName = (t: any) => t.assignee === "أخرى" ? (t.assigneeOther || "غير محدد") : t.assignee;
  const openItem = () => {
    if (isRec) {
      setLocation(`/recommendations/${item.recommendationId}`);
      return;
    }
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditDesc(item.description ?? "");
    setEditAssignee(item.assignee);
    setEditAssigneeOther(item.assigneeOther ?? "");
    setEditStatus(item.status);
    setEditDue(item.dueDate ? new Date(item.dueDate).toISOString().split("T")[0] : "");
  };
  const isInteractiveTarget = (target: EventTarget | null) =>
    target instanceof Element && Boolean(target.closest("button, a, input, textarea, label, [role='combobox'], [role='option']"));
  const handleRowClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!isInteractiveTarget(event.target)) openItem();
  };
  const handleRowKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    openItem();
  };

  return (
    <Card
      className={cn("glass border-border/50 cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2", isRec && "border-r-2 border-r-blue-400/60")}
      role="link"
      tabIndex={0}
      aria-label={`فتح ${isRec ? "التوصية" : "المهمة"}: ${item.title}`}
      onClick={handleRowClick}
      onKeyDown={handleRowKeyDown}
    >
      <CardContent className="p-4">
        {!isRec && editingId === item.id ? (
          <EditTaskForm
            item={item}
            editTitle={editTitle} setEditTitle={setEditTitle}
            editDesc={editDesc} setEditDesc={setEditDesc}
            editAssignee={editAssignee} setEditAssignee={setEditAssignee}
            editAssigneeOther={editAssigneeOther} setEditAssigneeOther={setEditAssigneeOther}
            editStatus={editStatus} setEditStatus={setEditStatus}
            editDue={editDue} setEditDue={setEditDue}
            updateTask={updateTask}
            onCancel={() => setEditingId(null)}
          />
        ) : (
          <>
            <div className="flex items-start gap-3">
              <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0", isRec ? "bg-blue-50" : "bg-primary/10")}>
                <StIcon size={16} className={isRec ? "text-blue-600" : "text-primary"} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    {isRec ? (
                      <Link href={`/recommendations/${item.recommendationId}`}>
                        <a className="font-semibold text-sm hover:text-primary transition-colors">{item.title}</a>
                      </Link>
                    ) : (
                      <p className="font-semibold text-sm">{item.title}</p>
                    )}
                    {isRec && <span className="text-xs text-blue-500 font-medium">توصية</span>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", st.cls)}>{item.status}</span>
                    {isAuthenticated && !isRec && (
                      <>
                        <button onClick={() => { setEditingId(item.id); setEditTitle(item.title); setEditDesc(item.description ?? ""); setEditAssignee(item.assignee); setEditAssigneeOther(item.assigneeOther ?? ""); setEditStatus(item.status); setEditDue(item.dueDate ? new Date(item.dueDate).toISOString().split("T")[0] : ""); }} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"><Edit size={13} /></button>
                        <button onClick={() => setConfirmDeleteId(item.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={13} /></button>
                      </>
                    )}
                    {isRec && (
                      <Link href={`/recommendations/${item.recommendationId}`}>
                        <a className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-colors"><ExternalLink size={13} /></a>
                      </Link>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><User size={11} />{getAssigneeName(item)}</span>
                  {item.dueDate && (() => {
                    const due = new Date(item.dueDate);
                    const now = new Date();
                    const isOverdue = due < now && item.status !== "تم الإنجاز" && item.status !== "ملغاة";
                    const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                    const isUrgent = diffDays >= 0 && diffDays <= 3 && item.status !== "تم الإنجاز" && item.status !== "ملغاة";
                    return (
                      <span className={cn(
                        "flex items-center gap-1 font-medium",
                        isOverdue ? "text-red-600" : isUrgent ? "text-orange-500" : ""
                      )}>
                        {isOverdue && <AlertCircle size={11} className="text-red-500" />}
                        <Calendar size={11} />
                        {due.toLocaleDateString("ar-SA")}
                        {isOverdue && <span className="text-red-500">· متأخر {Math.abs(diffDays)} ي</span>}
                        {isUrgent && !isOverdue && <span className="text-orange-500">· {diffDays === 0 ? "اليوم" : `بعد ${diffDays} ي`}</span>}
                      </span>
                    );
                  })()}
                </div>
                {item.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{item.description}</p>}
              </div>
            </div>

            {/* Evidences */}
            <div className="mt-2 pt-2 border-t border-border/30">
              <button onClick={() => setExpandedId(expandedId === itemKey ? null : itemKey)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors">
                <Award size={12} />الشواهد ({item.evidences?.length ?? 0})
                {expandedId === itemKey ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
              {expandedId === itemKey && (
                <div className="mt-2 space-y-2">
                  {item.evidences?.map((ev: any) => (
                    <div key={ev.id} className="flex items-center gap-2 p-2 rounded-lg bg-background/50 border border-border/30">
                      <FileText size={12} className="text-primary shrink-0" />
                      <span className="text-xs flex-1 truncate">{ev.name}</span>
                      <a href={ev.url} target="_blank" rel="noopener noreferrer" className="p-1 hover:bg-muted rounded"><ExternalLink size={11} className="text-primary" /></a>
                      {isAuthenticated && !isRec && <button onClick={() => deleteEvidence.mutate({ id: ev.id })} className="p-1 hover:bg-destructive/10 rounded text-destructive"><Trash2 size={11} /></button>}
                    </div>
                  ))}
                  {isAuthenticated && !isRec && evidenceTaskId !== itemKey && (
                    <button onClick={() => { setEvidenceTaskId(itemKey); setEvidenceMode("file"); }} className="text-xs text-primary hover:underline flex items-center gap-1"><Plus size={11} />إضافة شاهد</button>
                  )}
                  {isAuthenticated && !isRec && evidenceTaskId === itemKey && (
                    <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
                      <div className="flex gap-2">
                        {(["file", "link"] as const).map((m) => (
                          <button key={m} onClick={() => setEvidenceMode(m)} className={cn("text-xs px-2 py-1 rounded-lg font-medium transition-all", evidenceMode === m ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{m === "file" ? "رفع ملف" : "رابط"}</button>
                        ))}
                      </div>
                      {evidenceMode === "file" ? (
                        <>
                          <EvidenceDropzone onFiles={(files) => { setSelectedFiles(files); void handleUploadFiles(item.id, files); }} disabled={uploading} compact />
                          {selectedFiles.length > 0 && <div className="space-y-1">{selectedFiles.map((f: any, i: number) => (<div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-background border border-border text-xs"><span className="flex-1 truncate">{f.name}</span><Loader2 size={11} className="text-primary animate-spin" /></div>))}</div>}
                          {uploading && <div className="h-1.5 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary transition-all duration-300" style={{ width: `${uploadProgress}%` }} /></div>}
                          <div className="flex gap-2 justify-end">
                            <Button size="sm" variant="outline" onClick={() => { setEvidenceTaskId(null); setSelectedFiles([]); }} disabled={uploading}>إلغاء</Button>
                          </div>
                        </>
                      ) : (
                        <>
                          <Input value={evidenceName} onChange={(e: any) => setEvidenceName(e.target.value)} placeholder="الاسم" className="h-8 text-xs" />
                          <Input value={evidenceUrl} onChange={(e: any) => setEvidenceUrl(e.target.value)} placeholder="https://..." dir="ltr" className="h-8 text-xs" />
                          <div className="flex gap-2 justify-end">
                            <Button size="sm" variant="outline" onClick={() => setEvidenceTaskId(null)}>إلغاء</Button>
                            <Button size="sm" onClick={() => createEvidence.mutate({ taskId: item.id, type: "رابط", name: evidenceName, url: evidenceUrl })} disabled={createEvidence.isPending}>إضافة</Button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                  {isRec && (
                    <Link href={`/recommendations/${item.recommendationId}`}>
                      <a className="text-xs text-primary hover:underline flex items-center gap-1"><ExternalLink size={11} />إدارة الشواهد في صفحة التوصية</a>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ===== MAIN PAGE =====
export default function Tasks() {
  const { isAuthenticated } = useAuth();
  const search = useSearch();
  const utils = trpc.useUtils();

  const [activeTab, setActiveTab] = useState<"active" | "done">("active");
  const [filter, setFilter] = useState("الكل");
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deleteAllConfirmationText, setDeleteAllConfirmationText] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [focusedTaskId, setFocusedTaskId] = useState<number | null>(null);

  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [assignee, setAssignee] = useState<typeof ASSIGNEES[number]>("عبدالله زاهر الشهري");
  const [assigneeOther, setAssigneeOther] = useState("");
  const [newTaskStatus, setNewTaskStatus] = useState<typeof STATUSES[number]>("لم يتم");
  const [dueDate, setDueDate] = useState("");

  // New task evidence state
  const [newTaskFiles, setNewTaskFiles] = useState<File[]>([]);
  const [newTaskLinks, setNewTaskLinks] = useState<{name: string; url: string}[]>([]);
  const [showNewTaskEvidence, setShowNewTaskEvidence] = useState(false);
  const [newTaskEvidenceMode, setNewTaskEvidenceMode] = useState<"file" | "link">("file");
  const [pendingNewTasks, setPendingNewTasks] = useState<NewTaskDraft[]>([]);
  const [isSavingTaskBatch, setIsSavingTaskBatch] = useState(false);
  const [draftTaskId, setDraftTaskId] = useState<number | null>(null);
  const [isSavingNewTaskEvidence, setIsSavingNewTaskEvidence] = useState(false);
  const [newTaskUploadProgress, setNewTaskUploadProgress] = useState(0);

  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editAssignee, setEditAssignee] = useState<typeof ASSIGNEES[number]>("عبدالله زاهر الشهري");
  const [editAssigneeOther, setEditAssigneeOther] = useState("");
  const [editStatus, setEditStatus] = useState<typeof STATUSES[number]>("لم يتم");
  const [editDue, setEditDue] = useState("");

  const [evidenceTaskId, setEvidenceTaskId] = useState<string | null>(null);
  const [evidenceMode, setEvidenceMode] = useState<"file" | "link">("file");
  const [evidenceName, setEvidenceName] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const { data: allItems, isLoading } = trpc.tasks.list.useQuery({});

  useEffect(() => {
    const taskId = getTaskIdFromLocation(search);
    const targetTask = taskId
      ? allItems?.find((item: any) => item.source === "task" && item.id === taskId)
      : undefined;

    if (!targetTask) {
      setFocusedTaskId(null);
      return;
    }

    setActiveTab("done");
    setFocusedTaskId(taskId);
    setEditingRecAchievementId(null);
    setEditingAchievementId(targetTask.id);
    setAchieveEditTitle(targetTask.title);
    setAchieveEditDesc(targetTask.description ?? "");
    setAchieveEditAssignee(targetTask.assignee);
    setAchieveEditAssigneeOther(targetTask.assigneeOther ?? "");
    setAchieveEditStatus(targetTask.status);
    setAchieveEditDue(targetTask.dueDate ? new Date(targetTask.dueDate).toISOString().split("T")[0] : "");
    const frame = window.requestAnimationFrame(() => {
      const details = document.getElementById(`task-details-${taskId}`);
      details?.scrollIntoView({ behavior: "smooth", block: "center" });
      details?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [allItems, search]);

  const createTask = trpc.tasks.create.useMutation();
  const createTasks = trpc.tasks.createMany.useMutation();
  const createNewTaskEvidence = trpc.tasks.createEvidence.useMutation();
  const updateTask = trpc.tasks.update.useMutation({ onSuccess: () => { utils.tasks.list.invalidate(); utils.dashboard.stats.invalidate(); toast.success("تم التحديث"); setEditingId(null); setEditingAchievementId(null); } });

  const resetCurrentNewTask = () => {
    setTitle("");
    setDesc("");
    setAssignee("عبدالله زاهر الشهري");
    setAssigneeOther("");
    setNewTaskStatus("لم يتم");
    setDueDate("");
    setNewTaskFiles([]);
    setNewTaskLinks([]);
    setShowNewTaskEvidence(false);
    setNewTaskEvidenceMode("file");
    setDraftTaskId(null);
    setNewTaskUploadProgress(0);
  };

  const currentTaskDraft = (): NewTaskDraft => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title: title.trim(),
    description: desc.trim(),
    assignee,
    assigneeOther: assigneeOther.trim(),
    status: newTaskStatus,
    dueDate,
    files: newTaskFiles,
    links: newTaskLinks.filter((link) => link.name.trim() && link.url.trim()),
  });

  const taskInputFromForm = () => ({
    title: title.trim(),
    description: desc.trim() || undefined,
    assignee,
    assigneeOther: assigneeOther.trim() || undefined,
    status: newTaskStatus,
    dueDate: dueDate ? new Date(dueDate) : undefined,
  });

  const ensureDraftTask = async () => {
    if (!title.trim()) {
      toast.error("اكتب عنوان المهمة أولاً ليُحفظ الشاهد معها مباشرة");
      return null;
    }

    const taskInput = taskInputFromForm();
    const existingTaskId = draftTaskId;
    if (!shouldCreateDraftForImmediateEvidence(existingTaskId) && existingTaskId !== null) {
      await updateTask.mutateAsync({ id: existingTaskId, ...taskInput, dueDate: dueDate || undefined });
      return existingTaskId;
    }

    const result = await createTask.mutateAsync(taskInput);
    const taskId = (result as any)?.insertId;
    if (!taskId) throw new Error("لم يتم استلام معرف المهمة الجديدة");
    setDraftTaskId(taskId);
    await Promise.all([utils.tasks.list.invalidate(), utils.dashboard.stats.invalidate()]);
    return taskId;
  };

  const uploadNewTaskFilesNow = async (files: File[]) => {
    if (files.length === 0) return;
    setIsSavingNewTaskEvidence(true);
    setNewTaskFiles(files);
    setNewTaskUploadProgress(0);
    try {
      const taskId = await ensureDraftTask();
      if (!taskId) return;
      await new Promise<void>((resolve, reject) => {
        const formData = new FormData();
        files.forEach((file) => formData.append("files", file));
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `/api/upload/task-evidence/${taskId}`);
        xhr.upload.onprogress = (event) => { if (event.lengthComputable) setNewTaskUploadProgress(Math.round((event.loaded / event.total) * 100)); };
        xhr.onload = () => xhr.status === 200 ? resolve() : reject(new Error("فشل رفع الملفات"));
        xhr.onerror = () => reject(new Error("تعذر الاتصال بالخادم"));
        xhr.send(formData);
      });
      await utils.tasks.list.invalidate();
      toast.success(`تم حفظ ${files.length === 1 ? "الشاهد" : `${files.length} شواهد`} مباشرة مع المهمة`);
    } catch (error: any) {
      toast.error(error?.message || "تعذر حفظ الشاهد، يرجى المحاولة مرة أخرى");
    } finally {
      setNewTaskFiles([]);
      setNewTaskUploadProgress(0);
      setIsSavingNewTaskEvidence(false);
    }
  };

  const saveNewTaskLinksNow = async () => {
    const validLinks = newTaskLinks.filter((link) => link.name.trim() && link.url.trim());
    if (validLinks.length === 0) { toast.error("أدخل اسم الرابط وعنوانه أولاً"); return; }
    setIsSavingNewTaskEvidence(true);
    try {
      const taskId = await ensureDraftTask();
      if (!taskId) return;
      for (const link of validLinks) {
        await createNewTaskEvidence.mutateAsync({ taskId, type: "رابط", name: link.name.trim(), url: link.url.trim() });
      }
      setNewTaskLinks([{ name: "", url: "" }]);
      await utils.tasks.list.invalidate();
      toast.success("تم حفظ الرابط مباشرة مع المهمة");
    } catch {
      toast.error("تعذر حفظ الرابط، يرجى المحاولة مرة أخرى");
    } finally {
      setIsSavingNewTaskEvidence(false);
    }
  };

  const addAnotherTask = async () => {
    if (!title.trim()) {
      toast.error("يرجى إدخال عنوان المهمة قبل إضافة مهمة أخرى");
      return;
    }
    if (draftTaskId) {
      setIsSavingTaskBatch(true);
      try {
        await updateTask.mutateAsync({ id: draftTaskId, ...taskInputFromForm(), dueDate: dueDate || undefined });
        toast.success("تم حفظ المهمة والشواهد. يمكنك الآن إضافة مهمة أخرى");
        resetCurrentNewTask();
      } finally {
        setIsSavingTaskBatch(false);
      }
      return;
    }
    setPendingNewTasks((tasks) => [...tasks, currentTaskDraft()]);
    resetCurrentNewTask();
    toast.success("أُضيفت المهمة إلى قائمة الحفظ");
  };

  const saveTaskBatch = async () => {
    const tasksToCreate = draftTaskId ? pendingNewTasks : (title.trim() ? [...pendingNewTasks, currentTaskDraft()] : pendingNewTasks);
    if (tasksToCreate.length === 0 && !draftTaskId) {
      toast.error("أضف مهمة واحدة على الأقل قبل الحفظ");
      return;
    }

    setIsSavingTaskBatch(true);
    try {
      if (draftTaskId && title.trim()) {
        await updateTask.mutateAsync({ id: draftTaskId, ...taskInputFromForm(), dueDate: dueDate || undefined });
      }
      const results = tasksToCreate.length > 0 ? await createTasks.mutateAsync({
        tasks: tasksToCreate.map((task) => ({
          title: task.title,
          description: task.description || undefined,
          assignee: task.assignee,
          assigneeOther: task.assigneeOther || undefined,
          status: task.status,
          dueDate: task.dueDate ? new Date(task.dueDate) : undefined,
        })),
      }) as any[] : [];

      let evidenceFailures = 0;
      await Promise.all(tasksToCreate.map(async (task, index) => {
        const taskId = results[index]?.insertId;
        if (!taskId) {
          if (task.files.length > 0 || task.links.length > 0) evidenceFailures += 1;
          return;
        }

        try {
          if (task.files.length > 0) {
            const formData = new FormData();
            task.files.forEach((file) => formData.append("files", file));
            const response = await fetch(`/api/upload/task-evidence/${taskId}`, { method: "POST", body: formData });
            if (!response.ok) evidenceFailures += 1;
          }

          for (const link of task.links) {
            try {
              await createNewTaskEvidence.mutateAsync({ taskId, type: "رابط", name: link.name, url: link.url });
            } catch {
              evidenceFailures += 1;
            }
          }
        } catch {
          evidenceFailures += 1;
        }
      }));

      await Promise.all([utils.tasks.list.invalidate(), utils.dashboard.stats.invalidate()]);
      setShowForm(false);
      setPendingNewTasks([]);
      resetCurrentNewTask();
      const savedCount = tasksToCreate.length + (draftTaskId ? 1 : 0);
      toast.success(`تم حفظ ${savedCount} ${savedCount === 1 ? "مهمة" : "مهام"}`);
      if (evidenceFailures > 0) toast.warning("تم حفظ المهام، لكن تعذر حفظ بعض الشواهد. يمكنك إضافتها من تفاصيل المهمة.");
    } catch {
      toast.error("تعذر حفظ المهام. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsSavingTaskBatch(false);
    }
  };
  const deleteTask = trpc.tasks.delete.useMutation({ onSuccess: () => { utils.tasks.list.invalidate(); utils.dashboard.stats.invalidate(); toast.success("تم الحذف"); setConfirmDeleteId(null); } });
  const deleteDraftTask = trpc.tasks.delete.useMutation();
  const createEvidence = trpc.tasks.createEvidence.useMutation({ onSuccess: () => { utils.tasks.list.invalidate(); toast.success("تمت إضافة الشاهد"); setEvidenceTaskId(null); setEvidenceName(""); setEvidenceUrl(""); } });
  const deleteEvidence = trpc.tasks.deleteEvidence.useMutation({ onSuccess: () => { utils.tasks.list.invalidate(); toast.success("تم الحذف"); } });
  const deleteAllTasks = trpc.deleteAll.tasks.useMutation({ onSuccess: () => { utils.tasks.list.invalidate(); utils.dashboard.stats.invalidate(); toast.success("تم حذف جميع المهام"); setConfirmDeleteAll(false); setDeleteAllConfirmationText(""); } });
  const deleteRec = trpc.recommendations.delete.useMutation({ onSuccess: () => { utils.tasks.list.invalidate(); utils.recommendations.list.invalidate(); utils.dashboard.stats.invalidate(); utils.achievements.all.invalidate(); toast.success("تم حذف التوصية"); setConfirmDeleteRecId(null); } });
  const [confirmDeleteRecId, setConfirmDeleteRecId] = useState<number | null>(null);
  const [editingAchievementId, setEditingAchievementId] = useState<number | null>(null);
  // Rec editing from achievement board
  const [editingRecAchievementId, setEditingRecAchievementId] = useState<number | null>(null);
  const [recAchieveTitle, setRecAchieveTitle] = useState("");
  const [recAchieveAssignee, setRecAchieveAssignee] = useState("");
  const [recAchieveDue, setRecAchieveDue] = useState("");
  const [recAchieveStatus, setRecAchieveStatus] = useState("منجزة");
  const updateRec = trpc.recommendations.update.useMutation({
    onSuccess: () => {
      utils.tasks.list.invalidate();
      utils.recommendations.list.invalidate();
      utils.dashboard.stats.invalidate();
      toast.success("تم تحديث التوصية");
      setEditingRecAchievementId(null);
    }
  });
  const [achieveEditTitle, setAchieveEditTitle] = useState("");
  const [achieveEditDesc, setAchieveEditDesc] = useState("");
  const [achieveEditAssignee, setAchieveEditAssignee] = useState<typeof ASSIGNEES[number]>("عبدالله زاهر الشهري");
  const [achieveEditAssigneeOther, setAchieveEditAssigneeOther] = useState("");
  const [achieveEditStatus, setAchieveEditStatus] = useState<typeof STATUSES[number]>("تم الإنجاز");
  const [achieveEditDue, setAchieveEditDue] = useState("");

  const cancelNewTask = async () => {
    const taskId = draftTaskId;
    if (!shouldDeleteDraftOnCancel(taskId) || taskId === null) {
      setShowForm(false);
      setPendingNewTasks([]);
      resetCurrentNewTask();
      return;
    }

    setIsSavingTaskBatch(true);
    try {
      await deleteDraftTask.mutateAsync({ id: taskId });
      await Promise.all([utils.tasks.list.invalidate(), utils.dashboard.stats.invalidate()]);
      toast.success("تم إلغاء المهمة المسودة وحذف شواهدها");
      setShowForm(false);
      setPendingNewTasks([]);
      resetCurrentNewTask();
    } catch {
      toast.error("تعذر إلغاء المهمة المسودة. حاول مرة أخرى.");
    } finally {
      setIsSavingTaskBatch(false);
    }
  };

  const toggleNewTaskForm = () => {
    if (showForm) {
      void cancelNewTask();
    } else {
      setShowForm(true);
    }
  };

  const handleUploadFiles = async (taskId: number, filesToUpload: File[] = selectedFiles) => {
    if (filesToUpload.length === 0) { toast.error("يرجى اختيار ملف"); return; }
    setUploading(true); setUploadProgress(0);
    let successCount = 0;
    await new Promise<void>((resolve) => {
      const formData = new FormData();
      filesToUpload.forEach((file) => formData.append("files", file));
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `/api/upload/task-evidence/${taskId}`);
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 95)); };
      xhr.onload = () => { setUploadProgress(100); if (xhr.status === 200) { try { successCount = JSON.parse(xhr.responseText).count ?? filesToUpload.length; } catch { successCount = filesToUpload.length; } } else { toast.error("فشل رفع الملفات، يرجى اختيارها مرة أخرى"); } resolve(); };
      xhr.onerror = () => { toast.error("تعذر الاتصال بالخادم"); resolve(); };
      xhr.send(formData);
    });
    setUploading(false);
    setSelectedFiles([]);
    setUploadProgress(0);
    if (successCount > 0) { toast.success(`تم رفع ${successCount} ملف${successCount > 1 ? "ات" : ""}`); utils.tasks.list.invalidate(); setEvidenceTaskId(null); }
  };

  // Separate done vs active
  const doneItems = allItems?.filter((t: any) => t.status === "تم الإنجاز") ?? [];
  const activeItems = allItems?.filter((t: any) => t.status !== "تم الإنجاز") ?? [];

  const ACTIVE_FILTERS = ["الكل", "لم يتم", "جاري التنفيذ", "ملغاة"];
  const filteredActive = filter === "الكل" ? activeItems : activeItems.filter((t: any) => t.status === filter);

  const taskProps = { isAuthenticated, editingId, setEditingId, editTitle, setEditTitle, editDesc, setEditDesc, editAssignee, setEditAssignee, editAssigneeOther, setEditAssigneeOther, editStatus, setEditStatus, editDue, setEditDue, updateTask, setConfirmDeleteId, expandedId, setExpandedId, evidenceTaskId, setEvidenceTaskId, evidenceMode, setEvidenceMode, evidenceName, setEvidenceName, evidenceUrl, setEvidenceUrl, selectedFiles, setSelectedFiles, uploading, uploadProgress, handleUploadFiles, createEvidence, deleteEvidence };

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <CheckCircle2 size={24} className="text-primary" />مهام ذِكر
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {activeItems.length} مهمة نشطة · {doneItems.length} منجزة
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isAuthenticated && allItems && allItems.filter((t: any) => t.source === "task").length > 0 && (
              <Button variant="outline" size="sm" className="gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30" onClick={() => { setDeleteAllConfirmationText(""); setConfirmDeleteAll(true); }}>
                <Trash2 size={14} />حذف الكل
              </Button>
            )}
            {isAuthenticated && (
              <Button className="gap-2" onClick={toggleNewTaskForm}>
                <Plus size={16} />مهمة جديدة
              </Button>
            )}
          </div>
        </div>

        {/* New Task Form */}
        {showForm && (
          <Card className="glass border-primary/30">
            <CardHeader className="pb-2"><CardTitle className="text-sm">إضافة مهمة جديدة</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {pendingNewTasks.length > 0 && (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold flex items-center gap-1.5"><CheckCircle2 size={15} className="text-primary" />مهام جاهزة للحفظ ({pendingNewTasks.length})</p>
                    <span className="text-xs text-muted-foreground">أضف مهمة أخرى أو احفظها كلها دفعة واحدة</span>
                  </div>
                  <div className="space-y-1.5">
                    {pendingNewTasks.map((task, index) => (
                      <div key={task.id} className="flex items-center gap-2 rounded-lg bg-background/80 border border-border/50 px-2.5 py-2 text-xs">
                        <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0">{index + 1}</span>
                        <span className="font-medium flex-1 truncate">{task.title}</span>
                        <span className="text-muted-foreground hidden sm:inline">{task.assignee === "أخرى" ? task.assigneeOther : task.assignee}</span>
                        <button type="button" onClick={() => setPendingNewTasks((tasks) => tasks.filter((entry) => entry.id !== task.id))} className="p-1 rounded hover:bg-destructive/10 text-destructive" aria-label={`حذف ${task.title}`}>
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان المهمة *" />
              {draftTaskId && <p className="text-xs text-primary bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">تم إنشاء المهمة وحفظ شواهدها مباشرة. سيحفظ زر «حفظ» أي تعديلات إضافية.</p>}
              <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="وصف المهمة" rows={2} className="resize-none text-sm" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs">المنفذ</Label>
                  <Select value={assignee} onValueChange={(v) => setAssignee(v as any)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>{ASSIGNEES.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                  </Select>
                  {assignee === "أخرى" && <Input value={assigneeOther} onChange={(e) => setAssigneeOther(e.target.value)} placeholder="اسم المنفذ" className="mt-1" />}
                </div>
                <div>
                  <Label className="text-xs">الحالة</Label>
                  <Select value={newTaskStatus} onValueChange={(v) => setNewTaskStatus(v as typeof STATUSES[number])}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="اختر الحالة" /></SelectTrigger>
                    <SelectContent>
                      {NEW_TASK_STATUS_OPTIONS.map((status) => (
                        <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">تاريخ التسليم</Label>
                  <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1" />
                </div>
              </div>
              {/* Evidences — optional */}
              <div className="border border-border/40 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowNewTaskEvidence(!showNewTaskEvidence)}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  <span className="flex items-center gap-1.5"><Award size={13} />الشواهد (اختياري) {(newTaskFiles.length + newTaskLinks.filter(l => l.name.trim()).length) > 0 && <span className="bg-primary/10 text-primary px-1.5 rounded-full">{newTaskFiles.length + newTaskLinks.filter(l => l.name.trim()).length}</span>}</span>
                  {showNewTaskEvidence ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>
                {showNewTaskEvidence && (
                  <div className="p-3 border-t border-border/40 space-y-3 bg-muted/20">
                    <div className="flex gap-2">
                      {(["file", "link"] as const).map(m => (
                        <button key={m} type="button" onClick={() => setNewTaskEvidenceMode(m)}
                          className={cn("text-xs px-2.5 py-1 rounded-lg font-medium transition-all",
                            newTaskEvidenceMode === m ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                          )}>{m === "file" ? "رفع ملف" : "رابط"}
                        </button>
                      ))}
                    </div>
                    {newTaskEvidenceMode === "file" ? (
                      <>
                          <EvidenceDropzone onFiles={(files) => { void uploadNewTaskFilesNow(files); }} disabled={isSavingTaskBatch || isSavingNewTaskEvidence} compact />
                        {newTaskFiles.length > 0 && (
                          <div className="space-y-1">
                            {newTaskFiles.map((f, i) => (
                              <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-background border border-border text-xs">
                                <FileText size={11} className="text-primary shrink-0" />
                                <span className="flex-1 truncate">{f.name}</span>
                                <span className="text-muted-foreground shrink-0">{(f.size/1024/1024).toFixed(1)}MB</span>
                                <Loader2 size={11} className="text-primary animate-spin" />
                              </div>
                            ))}
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary transition-all duration-300" style={{ width: `${newTaskUploadProgress}%` }} /></div>
                            <p className="text-[11px] text-primary text-center">جاري حفظ الشاهد… {newTaskUploadProgress}%</p>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        {newTaskLinks.map((link, i) => (
                          <div key={i} className="flex gap-2 items-center">
                            <Input value={link.name} onChange={e => { const l = [...newTaskLinks]; l[i].name = e.target.value; setNewTaskLinks(l); }} placeholder="اسم الشاهد" className="h-7 text-xs flex-1" />
                            <Input value={link.url} onChange={e => { const l = [...newTaskLinks]; l[i].url = e.target.value; setNewTaskLinks(l); }} placeholder="https://..." dir="ltr" className="h-7 text-xs flex-1" />
                            <button type="button" onClick={() => setNewTaskLinks(newTaskLinks.filter((_, j) => j !== i))} className="p-1 hover:bg-destructive/10 rounded text-destructive"><X size={11} /></button>
                          </div>
                        ))}
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => setNewTaskLinks([...newTaskLinks, { name: "", url: "" }])} className="text-xs text-primary hover:underline flex items-center gap-1">
                            <Plus size={11} />إضافة رابط آخر
                          </button>
                          <Button type="button" size="sm" onClick={() => { void saveNewTaskLinksNow(); }} disabled={isSavingNewTaskEvidence || !newTaskLinks.some((link) => link.name.trim() && link.url.trim())} className="h-7 text-xs gap-1">
                            {isSavingNewTaskEvidence ? <><Loader2 size={11} className="animate-spin" />جاري الحفظ</> : <><Save size={11} />حفظ الرابط الآن</>}
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-2 justify-end">
                <Button variant="outline" size="sm" onClick={() => { void cancelNewTask(); }} disabled={isSavingTaskBatch || isSavingNewTaskEvidence}>إلغاء</Button>
                <Button variant="secondary" size="sm" onClick={addAnotherTask} disabled={isSavingTaskBatch} className="gap-1">
                  <Plus size={13} />إضافة مهمة أخرى
                </Button>
                <Button size="sm" onClick={saveTaskBatch} disabled={isSavingTaskBatch} className="gap-1">
                  <Save size={13} />{isSavingTaskBatch ? "جاري الحفظ..." : `حفظ${pendingNewTasks.length > 0 ? ` الكل (${pendingNewTasks.length + (title.trim() ? 1 : 0)})` : ""}`}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-border/50 pb-0">
          <button
            onClick={() => setActiveTab("active")}
            className={cn("px-4 py-2 text-sm font-medium border-b-2 transition-all -mb-px flex items-center gap-2",
              activeTab === "active" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Clock size={15} />المهام النشطة
            <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">{activeItems.length}</span>
          </button>
          <button
            onClick={() => setActiveTab("done")}
            className={cn("px-4 py-2 text-sm font-medium border-b-2 transition-all -mb-px flex items-center gap-2",
              activeTab === "done" ? "border-green-500 text-green-600" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Award size={15} />المنجزات
            <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">{doneItems.length}</span>
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}</div>
        ) : activeTab === "done" ? (
          /* ===== ACHIEVEMENTS GRID ===== */
          doneItems.length > 0 ? (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Star size={18} className="text-yellow-500 fill-yellow-400" />
                <h2 className="font-bold text-base">لوحة الإنجازات</h2>
                <span className="text-xs text-muted-foreground">({doneItems.length} منجز)</span>
              </div>
              {/* Edit form for achievement recommendation */}
              {editingRecAchievementId && (
                <Card className="glass border-blue-200/60 mb-2">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <FileText size={14} className="text-blue-600" />تعديل التوصية
                      </CardTitle>
                      <button onClick={() => setEditingRecAchievementId(null)} className="p-1 hover:bg-muted rounded text-muted-foreground"><X size={14} /></button>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div>
                      <Label className="text-xs">عنوان التوصية</Label>
                      <Input value={recAchieveTitle} onChange={(e) => setRecAchieveTitle(e.target.value)} className="mt-1 text-sm" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs">المسؤول</Label>
                        <Select
                          value={["عبدالله ناصر الشهري", "عبدالله زاهر الشهري"].includes(recAchieveAssignee) ? recAchieveAssignee : (recAchieveAssignee === "" ? "__none__" : "__other__")}
                          onValueChange={(v) => { if (v === "__none__") setRecAchieveAssignee(""); else if (v === "__other__") setRecAchieveAssignee(""); else setRecAchieveAssignee(v); }}
                        >
                          <SelectTrigger className="mt-1 text-sm"><SelectValue placeholder="اختر..." /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">— بدون مسؤول</SelectItem>
                            <SelectItem value="عبدالله ناصر الشهري">عبدالله ناصر الشهري</SelectItem>
                            <SelectItem value="عبدالله زاهر الشهري">عبدالله زاهر الشهري</SelectItem>
                            <SelectItem value="__other__">✏️ أخرى</SelectItem>
                          </SelectContent>
                        </Select>
                        {!["عبدالله ناصر الشهري", "عبدالله زاهر الشهري", ""].includes(recAchieveAssignee) && (
                          <Input value={recAchieveAssignee} onChange={(e) => setRecAchieveAssignee(e.target.value)} placeholder="اكتب الاسم" className="mt-1 text-sm" autoFocus />
                        )}
                      </div>
                      <div>
                        <Label className="text-xs">الحالة</Label>
                        <Select value={recAchieveStatus} onValueChange={setRecAchieveStatus}>
                          <SelectTrigger className="mt-1 text-sm"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["لم يبدأ", "جاري التنفيذ", "منجزة", "متأخرة", "في الانتظار", "ملغاة"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">تاريخ التسليم</Label>
                      <Input type="date" value={recAchieveDue} onChange={(e) => setRecAchieveDue(e.target.value)} className="mt-1" />
                    </div>
                    <div className="flex gap-2 justify-end pt-1">
                      <Button variant="outline" size="sm" onClick={() => setEditingRecAchievementId(null)}>إلغاء</Button>
                      <Button size="sm" className="gap-1" disabled={updateRec.isPending}
                        onClick={() => updateRec.mutate({
                          id: editingRecAchievementId!,
                          title: recAchieveTitle || undefined,
                          assignee: recAchieveAssignee || undefined,
                          status: recAchieveStatus as any,
                          dueDate: recAchieveDue || null,
                        })}>
                        <Save size={12} />{updateRec.isPending ? "جاري..." : "حفظ"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Edit form for achievement task */}
              {editingAchievementId && (
                <Card id={`task-details-${editingAchievementId}`} tabIndex={-1} className="glass border-primary/30 mb-2 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">تفاصيل المهمة</CardTitle>
                      <button onClick={() => setEditingAchievementId(null)} className="p-1 hover:bg-muted rounded text-muted-foreground"><X size={14} /></button>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <EditTaskForm
                      item={doneItems.find((t: any) => t.source === "task" && t.id === editingAchievementId)}
                      editTitle={achieveEditTitle} setEditTitle={setAchieveEditTitle}
                      editDesc={achieveEditDesc} setEditDesc={setAchieveEditDesc}
                      editAssignee={achieveEditAssignee} setEditAssignee={setAchieveEditAssignee}
                      editAssigneeOther={achieveEditAssigneeOther} setEditAssigneeOther={setAchieveEditAssigneeOther}
                      editStatus={achieveEditStatus} setEditStatus={setAchieveEditStatus}
                      editDue={achieveEditDue} setEditDue={setAchieveEditDue}
                      updateTask={{ mutate: (data: any) => updateTask.mutate(data), isPending: updateTask.isPending }}
                      onCancel={() => setEditingAchievementId(null)}
                    />
                  </CardContent>
                </Card>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 animate-stagger">
                {doneItems.map((item: any) => (
                  <AchievementCard
                    key={item.source === "recommendation" ? `rec-${item.recommendationId}` : `task-${item.id}`}
                    item={item}
                    isRec={item.source === "recommendation"}
                    isAuthenticated={isAuthenticated}
                    isFocused={item.source === "task" && item.id === focusedTaskId}
                    onEdit={isAuthenticated ? () => {
                      if (item.source === "task") {
                        setEditingRecAchievementId(null);
                        setEditingAchievementId(item.id);
                        setAchieveEditTitle(item.title);
                        setAchieveEditDesc(item.description ?? "");
                        setAchieveEditAssignee(item.assignee);
                        setAchieveEditAssigneeOther(item.assigneeOther ?? "");
                        setAchieveEditStatus(item.status);
                        setAchieveEditDue(item.dueDate ? new Date(item.dueDate).toISOString().split("T")[0] : "");
                      } else {
                        setEditingAchievementId(null);
                        setEditingRecAchievementId(item.recommendationId);
                        setRecAchieveTitle(item.title);
                        setRecAchieveAssignee(item.assignee ?? "");
                        setRecAchieveStatus(item.status ?? "منجزة");
                        setRecAchieveDue(item.dueDate ? new Date(item.dueDate).toISOString().split("T")[0] : "");
                      }
                    } : undefined}
                    onDelete={() => {
                      if (item.source === "recommendation") {
                        setConfirmDeleteRecId(item.recommendationId);
                      } else {
                        setConfirmDeleteId(item.id);
                      }
                    }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-16 text-muted-foreground glass rounded-2xl">
              <Award size={48} className="mx-auto mb-3 opacity-30" />
              <p className="text-lg font-medium">لا توجد إنجازات بعد</p>
              <p className="text-sm mt-1">أنجز مهمة أو توصية لتظهر هنا</p>
            </div>
          )
        ) : (
          /* ===== ACTIVE TASKS LIST ===== */
          <>
            <div className="flex flex-wrap gap-2">
              {ACTIVE_FILTERS.map((f) => (
                <button key={f} onClick={() => setFilter(f)}
                  className={cn("text-xs px-3 py-1.5 rounded-full font-medium transition-all",
                    filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  )}>{f}</button>
              ))}
            </div>
            {filteredActive.length > 0 ? (
              <div className="space-y-3 animate-stagger">
                {filteredActive.map((item: any) => (
                  <TaskRow
                    key={item.source === "recommendation" ? `rec-${item.recommendationId}` : `task-${item.id}`}
                    item={item}
                    isRec={item.source === "recommendation"}
                    {...taskProps}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 text-muted-foreground glass rounded-2xl">
                <CheckCircle2 size={48} className="mx-auto mb-3 opacity-30" />
                <p className="text-lg font-medium">لا توجد مهام نشطة</p>
                {isAuthenticated && <Button className="mt-4 gap-2" onClick={() => setShowForm(true)}><Plus size={16} />إضافة مهمة</Button>}
              </div>
            )}
          </>
        )}
      </div>

      {/* Confirm Delete */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <Card className="w-full max-w-sm glass shadow-2xl">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center"><Trash2 size={18} className="text-destructive" /></div>
                <div><h3 className="font-bold">حذف المهمة</h3><p className="text-sm text-muted-foreground">لا يمكن التراجع عن هذا الإجراء</p></div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>إلغاء</Button>
                <Button variant="destructive" onClick={() => deleteTask.mutate({ id: confirmDeleteId })} disabled={deleteTask.isPending} className="gap-1">
                  <Trash2 size={14} />{deleteTask.isPending ? "جاري الحذف..." : "حذف"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {confirmDeleteAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <Card className="w-full max-w-sm glass shadow-2xl">
            <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center"><Trash2 size={18} className="text-destructive" /></div>
                  <div><h3 className="font-bold">تأكيد حذف جميع المهام</h3><p className="text-sm text-muted-foreground">سيتم حذف جميع المهام المباشرة نهائياً. لا يمكن التراجع عن هذا الإجراء.</p></div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="delete-all-confirmation" className="text-xs">اكتب كلمة <span className="font-bold text-destructive">حذف</span> لتفعيل زر الحذف</Label>
                  <Input id="delete-all-confirmation" value={deleteAllConfirmationText} onChange={(event) => setDeleteAllConfirmationText(event.target.value)} placeholder="اكتب: حذف" autoComplete="off" />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => { setConfirmDeleteAll(false); setDeleteAllConfirmationText(""); }} disabled={deleteAllTasks.isPending}>إلغاء</Button>
                  <Button variant="destructive" onClick={() => deleteAllTasks.mutate()} disabled={deleteAllTasks.isPending || !isDeleteAllConfirmed(deleteAllConfirmationText)} className="gap-1">
                  <Trash2 size={14} />{deleteAllTasks.isPending ? "جاري الحذف..." : "تأكيد حذف الكل"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      {/* Confirm Delete Recommendation */}
      {confirmDeleteRecId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <Card className="w-full max-w-sm glass shadow-2xl">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center"><Trash2 size={18} className="text-destructive" /></div>
                <div><h3 className="font-bold">حذف التوصية</h3><p className="text-sm text-muted-foreground">سيتم حذف التوصية وشواهدها نهائياً.</p></div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setConfirmDeleteRecId(null)}>إلغاء</Button>
                <Button variant="destructive" onClick={() => deleteRec.mutate({ id: confirmDeleteRecId })} disabled={deleteRec.isPending} className="gap-1">
                  <Trash2 size={14} />{deleteRec.isPending ? "جاري الحذف..." : "حذف"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </DhikrLayout>
  );
}
