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
  Award, Calendar, CheckCircle2, ChevronDown, ChevronUp,
  Edit, ExternalLink, FileText, Loader2, Plus, Save, Trash2,
  Upload, User, X, Zap,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Link } from "wouter";

const ASSIGNEES = ["عبدالله زاهر الشهري", "عبدالله ناصر الشهري", "أخرى"] as const;
const STATUSES = ["لم يتم", "جاري التنفيذ", "تم الإنجاز", "ملغاة"] as const;
const ALL_FILTERS = ["الكل", ...STATUSES];

const statusMap: Record<string, { cls: string; icon: React.ElementType }> = {
  "لم يتم":       { cls: "bg-yellow-100 text-yellow-700", icon: FileText },
  "جاري التنفيذ": { cls: "bg-blue-100 text-blue-700",   icon: Zap },
  "تم الإنجاز":   { cls: "bg-green-100 text-green-700", icon: CheckCircle2 },
  "ملغاة":        { cls: "bg-gray-100 text-gray-600",   icon: X },
};

const MAX_MB = 30;

export default function Tasks() {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [filter, setFilter] = useState("الكل");
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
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

  // Evidence upload
  const [evidenceTaskId, setEvidenceTaskId] = useState<string | null>(null);
  const [evidenceMode, setEvidenceMode] = useState<"file" | "link">("file");
  const [evidenceName, setEvidenceName] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [evidenceType, setEvidenceType] = useState<"صورة" | "PDF" | "Word" | "رابط" | "أخرى">("رابط");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const { data: allItems, isLoading } = trpc.tasks.list.useQuery(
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
  const deleteEvidence = trpc.tasks.deleteEvidence.useMutation({
    onSuccess: () => { utils.tasks.list.invalidate(); toast.success("تم الحذف"); },
  });

  const resetForm = () => { setShowForm(false); setTitle(""); setDesc(""); setAssignee("عبدالله زاهر الشهري"); setAssigneeOther(""); setDueDate(""); };
  const resetEvidence = () => { setEvidenceTaskId(null); setEvidenceName(""); setEvidenceUrl(""); setSelectedFiles([]); setUploading(false); setUploadProgress(0); if (fileInputRef.current) fileInputRef.current.value = ""; };

  const handleCreate = () => {
    if (!title.trim()) { toast.error("يرجى إدخال عنوان المهمة"); return; }
    createTask.mutate({ title, description: desc || undefined, assignee, assigneeOther: assigneeOther || undefined, dueDate: dueDate ? new Date(dueDate) : undefined });
  };

  const startEdit = (t: any) => {
    setEditingId(t.id);
    setEditTitle(t.title);
    setEditDesc(t.description ?? "");
    setEditAssignee(t.assignee);
    setEditAssigneeOther(t.assigneeOther ?? "");
    setEditStatus(t.status);
    setEditDue(t.dueDate ? new Date(t.dueDate).toISOString().split("T")[0] : "");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const valid = files.filter((f) => {
      if (f.size / 1024 / 1024 > MAX_MB) { toast.error(`حجم "${f.name}" يتجاوز ${MAX_MB} MB`); return false; }
      return true;
    });
    setSelectedFiles((prev) => [...prev, ...valid]);
    e.target.value = "";
  };

  const handleUploadFiles = async (taskId: number) => {
    if (selectedFiles.length === 0) { toast.error("يرجى اختيار ملف"); return; }
    setUploading(true);
    setUploadProgress(0);
    let successCount = 0;
    await new Promise<void>((resolve) => {
      const formData = new FormData();
      selectedFiles.forEach((f) => formData.append("files", f));
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `/api/upload/task-evidence/${taskId}`);
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 95)); };
      xhr.onload = () => {
        setUploadProgress(100);
        if (xhr.status === 200) {
          try { successCount = JSON.parse(xhr.responseText).count ?? selectedFiles.length; } catch { successCount = selectedFiles.length; }
        } else {
          try { toast.error("فشل الرفع: " + JSON.parse(xhr.responseText).error); } catch { toast.error("فشل رفع الملفات"); }
        }
        resolve();
      };
      xhr.onerror = () => { toast.error("تعذر الاتصال بالخادم"); resolve(); };
      xhr.send(formData);
    });
    setUploading(false);
    if (successCount > 0) {
      toast.success(`تم رفع ${successCount} ملف${successCount > 1 ? "ات" : ""} بنجاح`);
      utils.tasks.list.invalidate();
      resetEvidence();
    }
  };

  const getAssigneeName = (t: any) => t.assignee === "أخرى" ? (t.assigneeOther || "غير محدد") : t.assignee;
  const taskCount = allItems?.filter((t: any) => t.source === "task").length ?? 0;
  const recCount = allItems?.filter((t: any) => t.source === "recommendation").length ?? 0;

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
            <p className="text-muted-foreground text-sm mt-1">
              {taskCount} مهمة مباشرة · {recCount} توصية
            </p>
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

        {/* Items List */}
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
        ) : allItems && allItems.length > 0 ? (
          <div className="space-y-3 animate-stagger">
            {allItems.map((item: any) => {
              const isRec = item.source === "recommendation";
              const itemKey = isRec ? `rec-${item.recommendationId}` : `task-${item.id}`;
              const st = statusMap[item.status] ?? statusMap["لم يتم"];
              const StIcon = st.icon;

              return (
                <Card key={itemKey} className={cn("glass border-border/50", isRec && "border-r-2 border-r-primary/40")}>
                  <CardContent className="p-4">
                    {!isRec && editingId === item.id ? (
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
                          <Button size="sm" onClick={() => updateTask.mutate({ id: item.id, title: editTitle, description: editDesc || undefined, assignee: editAssignee, assigneeOther: editAssigneeOther || undefined, status: editStatus, dueDate: editDue || undefined })} disabled={updateTask.isPending}>حفظ</Button>
                        </div>
                      </div>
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
                                {isRec && (
                                  <span className="text-xs text-blue-500 font-medium">توصية</span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", st.cls)}>{item.status}</span>
                                {isAuthenticated && !isRec && (
                                  <>
                                    <button onClick={() => startEdit(item)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"><Edit size={13} /></button>
                                    <button onClick={() => setConfirmDeleteId(item.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={13} /></button>
                                  </>
                                )}
                                {isRec && (
                                  <Link href={`/recommendations/${item.recommendationId}`}>
                                    <a className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-colors" title="فتح التوصية">
                                      <ExternalLink size={13} />
                                    </a>
                                  </Link>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1"><User size={11} />{getAssigneeName(item)}</span>
                              {item.dueDate && <span className="flex items-center gap-1"><Calendar size={11} />{new Date(item.dueDate).toLocaleDateString("ar-SA")}</span>}
                            </div>
                            {item.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{item.description}</p>}
                          </div>
                        </div>

                        {/* Evidences */}
                        <div className="mt-2 pt-2 border-t border-border/30">
                          <button
                            onClick={() => setExpandedId(expandedId === itemKey ? null : itemKey)}
                            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                          >
                            <Award size={12} />
                            الشواهد ({item.evidences?.length ?? 0})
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

                              {/* Add evidence — only for manual tasks */}
                              {isAuthenticated && !isRec && evidenceTaskId !== itemKey && (
                                <button onClick={() => { setEvidenceTaskId(itemKey); setEvidenceMode("file"); }}
                                  className="text-xs text-primary hover:underline flex items-center gap-1">
                                  <Plus size={11} />إضافة شاهد
                                </button>
                              )}

                              {isAuthenticated && !isRec && evidenceTaskId === itemKey && (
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
                                        <p className="text-xs text-muted-foreground">اضغط لاختيار ملف أو أكثر</p>
                                        <input ref={fileInputRef} type="file" className="hidden" multiple accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp" onChange={handleFileChange} />
                                      </div>
                                      {selectedFiles.length > 0 && (
                                        <div className="space-y-1">
                                          {selectedFiles.map((f, i) => (
                                            <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-background border border-border text-xs">
                                              <span className="flex-1 truncate">{f.name}</span>
                                              <button onClick={() => setSelectedFiles(selectedFiles.filter((_, j) => j !== i))}><X size={11} /></button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                      {uploading && (
                                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                          <div className="h-full bg-primary transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                                        </div>
                                      )}
                                      <div className="flex gap-2 justify-end">
                                        <Button size="sm" variant="outline" onClick={resetEvidence}>إلغاء</Button>
                                        <Button size="sm" onClick={() => handleUploadFiles(item.id)} disabled={selectedFiles.length === 0 || uploading} className="gap-1">
                                          {uploading ? <><Loader2 size={12} className="animate-spin" />{uploadProgress}%</> : <><Upload size={12} />رفع</>}
                                        </Button>
                                      </div>
                                    </>
                                  ) : (
                                    <>
                                      <Input value={evidenceName} onChange={(e) => setEvidenceName(e.target.value)} placeholder="الاسم" className="h-8 text-xs" />
                                      <Input value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} placeholder="https://..." dir="ltr" className="h-8 text-xs" />
                                      <div className="flex gap-2 justify-end">
                                        <Button size="sm" variant="outline" onClick={resetEvidence}>إلغاء</Button>
                                        <Button size="sm" onClick={() => createEvidence.mutate({ taskId: item.id, type: "رابط", name: evidenceName, url: evidenceUrl })} disabled={createEvidence.isPending}>إضافة</Button>
                                      </div>
                                    </>
                                  )}
                                </div>
                              )}

                              {/* For recommendations: link to evidence in recommendation page */}
                              {isRec && (
                                <Link href={`/recommendations/${item.recommendationId}`}>
                                  <a className="text-xs text-primary hover:underline flex items-center gap-1">
                                    <ExternalLink size={11} />إدارة الشواهد في صفحة التوصية
                                  </a>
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
