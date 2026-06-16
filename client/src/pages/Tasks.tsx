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
  Award,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  User,
  X,
  Zap,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

const ASSIGNEES = ["عبدالله زاهر الشهري", "عبدالله ناصر الشهري", "أخرى"] as const;
const STATUSES = ["لم يتم", "جاري التنفيذ", "تم الإنجاز", "ملغاة"] as const;
const ALL_FILTERS = ["الكل", ...STATUSES];

const statusMap: Record<string, { cls: string; icon: React.ElementType }> = {
  "لم يتم": { cls: "bg-yellow-100 text-yellow-700", icon: FileText },
  "جاري التنفيذ": { cls: "bg-blue-100 text-blue-700", icon: Zap },
  "تم الإنجاز": { cls: "bg-green-100 text-green-700", icon: CheckCircle2 },
  "ملغاة": { cls: "bg-gray-100 text-gray-600", icon: X },
};

const MAX_MB = 15;

export default function Tasks() {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [filter, setFilter] = useState("الكل");
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  // New task form
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [assignee, setAssignee] = useState<typeof ASSIGNEES[number]>("عبدالله زاهر الشهري");
  const [assigneeOther, setAssigneeOther] = useState("");
  const [dueDate, setDueDate] = useState("");

  // Edit form
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editAssignee, setEditAssignee] = useState<typeof ASSIGNEES[number]>("عبدالله زاهر الشهري");
  const [editAssigneeOther, setEditAssigneeOther] = useState("");
  const [editStatus, setEditStatus] = useState<typeof STATUSES[number]>("لم يتم");
  const [editDue, setEditDue] = useState("");

  // Evidence
  const [evidenceTaskId, setEvidenceTaskId] = useState<number | null>(null);
  const [evidenceMode, setEvidenceMode] = useState<"file" | "link">("file");
  const [evidenceName, setEvidenceName] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [evidenceType, setEvidenceType] = useState<"صورة" | "PDF" | "Word" | "رابط" | "أخرى">("رابط");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: allTasks, isLoading } = trpc.tasks.list.useQuery(
    filter !== "الكل" ? { status: filter } : {}
  );

  const createTask = trpc.tasks.create.useMutation({
    onSuccess: () => { utils.tasks.list.invalidate(); utils.dashboard.stats.invalidate(); toast.success("تمت إضافة المهمة"); resetForm(); },
  });
  const updateTask = trpc.tasks.update.useMutation({
    onSuccess: () => { utils.tasks.list.invalidate(); utils.dashboard.stats.invalidate(); toast.success("تم التحديث"); setEditingId(null); },
  });
  const deleteTask = trpc.tasks.delete.useMutation({
    onSuccess: () => { utils.tasks.list.invalidate(); utils.dashboard.stats.invalidate(); toast.success("تم الحذف"); setConfirmDeleteId(null); },
  });
  const createEvidence = trpc.tasks.createEvidence.useMutation({
    onSuccess: () => { utils.tasks.list.invalidate(); toast.success("تمت إضافة الشاهد"); resetEvidence(); },
  });
  const uploadEvidence = trpc.tasks.uploadEvidence.useMutation({
    onSuccess: () => { utils.tasks.list.invalidate(); toast.success("تم رفع الملف"); resetEvidence(); },
  });
  const deleteEvidence = trpc.tasks.deleteEvidence.useMutation({
    onSuccess: () => { utils.tasks.list.invalidate(); toast.success("تم الحذف"); },
  });

  const resetForm = () => { setShowForm(false); setTitle(""); setDesc(""); setAssignee("عبدالله زاهر الشهري"); setAssigneeOther(""); setDueDate(""); };
  const resetEvidence = () => { setEvidenceTaskId(null); setEvidenceName(""); setEvidenceUrl(""); setSelectedFile(null); setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ""; };

  const handleCreate = () => {
    if (!title.trim()) { toast.error("يرجى إدخال عنوان المهمة"); return; }
    createTask.mutate({ title, description: desc || undefined, assignee, assigneeOther: assigneeOther || undefined, dueDate: dueDate ? new Date(dueDate) : undefined });
  };

  const startEdit = (t: any) => {
    setEditingId(t.id); setEditTitle(t.title); setEditDesc(t.description ?? "");
    setEditAssignee(t.assignee); setEditAssigneeOther(t.assigneeOther ?? "");
    setEditStatus(t.status); setEditDue(t.dueDate ? new Date(t.dueDate).toISOString().split("T")[0] : "");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size / 1024 / 1024 > MAX_MB) { toast.error(`حجم الملف يتجاوز ${MAX_MB} ميجابايت`); return; }
    setSelectedFile(file); setEvidenceName(file.name);
    if (file.type.startsWith("image/")) setEvidenceType("صورة");
    else if (file.name.endsWith(".pdf")) setEvidenceType("PDF");
    else if (file.name.endsWith(".doc") || file.name.endsWith(".docx")) setEvidenceType("Word");
    else setEvidenceType("أخرى");
  };

  const handleUploadEvidence = async () => {
    if (!selectedFile || !evidenceTaskId) return;
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(",")[1];
      await uploadEvidence.mutateAsync({ taskId: evidenceTaskId, fileName: selectedFile.name, mimeType: selectedFile.type || "application/octet-stream", base64Data: base64, type: evidenceType === "رابط" ? "أخرى" : evidenceType });
      setUploading(false);
    };
    reader.readAsDataURL(selectedFile);
  };

  const getAssigneeName = (t: any) => t.assignee === "أخرى" ? (t.assigneeOther || "أخرى") : t.assignee;

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <CheckCircle2 size={24} className="text-primary" />
              مهام ذِكر
            </h1>
            <p className="text-muted-foreground text-sm mt-1">{allTasks?.length ?? 0} مهمة</p>
          </div>
          {isAuthenticated && (
            <Button className="gap-2" onClick={() => setShowForm(!showForm)}>
              <Plus size={16} />مهمة جديدة
            </Button>
          )}
        </div>

        {/* New Task Form */}
        {showForm && (
          <Card className="glass border-primary/30">
            <CardHeader className="pb-2"><CardTitle className="text-sm">إضافة مهمة جديدة</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان المهمة *" />
              <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="وصف المهمة" rows={2} className="resize-none text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">المنفذ</Label>
                  <Select value={assignee} onValueChange={(v) => setAssignee(v as any)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>{ASSIGNEES.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                  </Select>
                  {assignee === "أخرى" && <Input value={assigneeOther} onChange={(e) => setAssigneeOther(e.target.value)} placeholder="اسم المنفذ" className="mt-1" />}
                </div>
                <div>
                  <Label className="text-xs">تاريخ الاستحقاق</Label>
                  <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1" />
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" size="sm" onClick={resetForm}>إلغاء</Button>
                <Button size="sm" onClick={handleCreate} disabled={createTask.isPending} className="gap-1">
                  <Save size={13} />{createTask.isPending ? "جاري الحفظ..." : "حفظ"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filter */}
        <div className="flex flex-wrap gap-2">
          {ALL_FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={cn("text-xs px-3 py-1.5 rounded-full font-medium transition-all",
                filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              )}>{f}</button>
          ))}
        </div>

        {/* Tasks List */}
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
        ) : allTasks && allTasks.length > 0 ? (
          <div className="space-y-3 animate-stagger">
            {allTasks.map((task) => {
              const st = statusMap[task.status] ?? statusMap["لم يتم"];
              const StIcon = st.icon;
              return (
                <Card key={task.id} className="glass border-border/50">
                  <CardContent className="p-4">
                    {editingId === task.id ? (
                      <div className="space-y-3">
                        <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="العنوان" />
                        <Textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={2} className="resize-none text-sm" />
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs">المنفذ</Label>
                            <Select value={editAssignee} onValueChange={(v) => setEditAssignee(v as any)}>
                              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                              <SelectContent>{ASSIGNEES.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                            </Select>
                            {editAssignee === "أخرى" && <Input value={editAssigneeOther} onChange={(e) => setEditAssigneeOther(e.target.value)} placeholder="اسم المنفذ" className="mt-1" />}
                          </div>
                          <div>
                            <Label className="text-xs">الحالة</Label>
                            <Select value={editStatus} onValueChange={(v) => setEditStatus(v as any)}>
                              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                              <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                        </div>
                        <Input type="date" value={editDue} onChange={(e) => setEditDue(e.target.value)} />
                        <div className="flex gap-2 justify-end">
                          <Button variant="outline" size="sm" onClick={() => setEditingId(null)}>إلغاء</Button>
                          <Button size="sm" onClick={() => updateTask.mutate({ id: task.id, title: editTitle, description: editDesc || undefined, assignee: editAssignee, assigneeOther: editAssigneeOther || undefined, status: editStatus, dueDate: editDue || undefined })} disabled={updateTask.isPending}>حفظ</Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                            <StIcon size={16} className="text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-semibold text-sm">{task.title}</p>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", st.cls)}>{task.status}</span>
                                {isAuthenticated && (
                                  <>
                                    <button onClick={() => startEdit(task)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"><Edit size={13} /></button>
                                    <button onClick={() => setConfirmDeleteId(task.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={13} /></button>
                                  </>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1"><User size={11} />{getAssigneeName(task)}</span>
                              {task.dueDate && <span className="flex items-center gap-1"><Calendar size={11} />{new Date(task.dueDate).toLocaleDateString("ar-SA")}</span>}
                            </div>
                            {task.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{task.description}</p>}
                          </div>
                        </div>

                        {/* Expand for evidences */}
                        <div className="mt-2 pt-2 border-t border-border/30">
                          <button
                            onClick={() => setExpandedId(expandedId === task.id ? null : task.id)}
                            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                          >
                            <Award size={12} />
                            الشواهد
                            {expandedId === task.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          </button>

                          {expandedId === task.id && (
                            <div className="mt-2 space-y-2">
                              {/* Evidence list */}
                              {(task as any).evidences?.map((ev: any) => (
                                <div key={ev.id} className="flex items-center gap-2 p-2 rounded-lg bg-background/50 border border-border/30">
                                  <FileText size={12} className="text-primary shrink-0" />
                                  <span className="text-xs flex-1 truncate">{ev.name}</span>
                                  <a href={ev.url} target="_blank" rel="noopener noreferrer" className="p-1 hover:bg-muted rounded"><ExternalLink size={11} className="text-primary" /></a>
                                  {isAuthenticated && <button onClick={() => deleteEvidence.mutate({ id: ev.id })} className="p-1 hover:bg-destructive/10 rounded text-destructive"><Trash2 size={11} /></button>}
                                </div>
                              ))}

                              {/* Add evidence */}
                              {isAuthenticated && evidenceTaskId !== task.id && (
                                <button onClick={() => { setEvidenceTaskId(task.id); setEvidenceMode("file"); }} className="text-xs text-primary hover:underline flex items-center gap-1">
                                  <Plus size={11} />إضافة شاهد
                                </button>
                              )}

                              {evidenceTaskId === task.id && (
                                <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
                                  <div className="flex gap-2">
                                    {(["file", "link"] as const).map((m) => (
                                      <button key={m} onClick={() => setEvidenceMode(m)}
                                        className={cn("text-xs px-2 py-1 rounded-lg font-medium transition-all", evidenceMode === m ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
                                        {m === "file" ? "رفع ملف" : "رابط"}
                                      </button>
                                    ))}
                                  </div>
                                  {evidenceMode === "file" ? (
                                    <>
                                      <div className="border-2 border-dashed border-primary/30 rounded-xl p-4 text-center cursor-pointer hover:border-primary/60 transition-all" onClick={() => fileInputRef.current?.click()}>
                                        <Upload size={20} className="mx-auto mb-1 text-primary/50" />
                                        <p className="text-xs text-muted-foreground">اضغط لاختيار ملف (PDF، Word، صور)</p>
                                        <input ref={fileInputRef} type="file" className="hidden" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp" onChange={handleFileChange} />
                                      </div>
                                      {selectedFile && <p className="text-xs text-foreground truncate">{selectedFile.name}</p>}
                                      <div className="flex gap-2 justify-end">
                                        <Button size="sm" variant="outline" onClick={resetEvidence}>إلغاء</Button>
                                        <Button size="sm" onClick={handleUploadEvidence} disabled={!selectedFile || uploading || uploadEvidence.isPending} className="gap-1">
                                          {uploading ? <><Loader2 size={12} className="animate-spin" />رفع...</> : <><Upload size={12} />رفع</>}
                                        </Button>
                                      </div>
                                    </>
                                  ) : (
                                    <>
                                      <Input value={evidenceName} onChange={(e) => setEvidenceName(e.target.value)} placeholder="الاسم" />
                                      <Input value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} placeholder="https://..." dir="ltr" />
                                      <div className="flex gap-2 justify-end">
                                        <Button size="sm" variant="outline" onClick={resetEvidence}>إلغاء</Button>
                                        <Button size="sm" onClick={() => createEvidence.mutate({ taskId: task.id, type: "رابط", name: evidenceName, url: evidenceUrl })} disabled={createEvidence.isPending}>إضافة</Button>
                                      </div>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground glass rounded-2xl">
            <CheckCircle2 size={48} className="mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">لا توجد مهام</p>
            {isAuthenticated && <Button className="mt-4 gap-2" onClick={() => setShowForm(true)}><Plus size={16} />إضافة مهمة</Button>}
          </div>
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
    </DhikrLayout>
  );
}
