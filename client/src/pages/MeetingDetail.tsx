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
import { toMeetingEditorDraft, toMeetingUpdateInput, type MeetingEditorDraft } from "@/lib/meetingEditor";
import { MeetingDetailsEditor } from "@/components/MeetingDetailsEditor";
import {
  ArrowLeft, BookOpen, Calendar, CheckCircle2, ChevronDown, ClipboardList,
  Clock, Download, Edit, FileText, Loader2, Plus, Save, Sparkles, Trash2, User, Users, X,
} from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";
import { Link, useParams } from "wouter";
import { exportToPDF, exportToWord } from "@/lib/exportMinutes";

// ===== Attendance Section Component =====
function AttendanceSection({
  meetingId, attendance, isAuthenticated, onRefresh,
}: {
  meetingId: number;
  attendance: { id: number; memberName: string; status: string }[];
  isAuthenticated: boolean;
  onRefresh: () => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [selectedMember, setSelectedMember] = useState("");
  const [customName, setCustomName] = useState("");
  const [newStatus, setNewStatus] = useState<"حاضر" | "معتذر" | "غائب">("حاضر");
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editStatus, setEditStatus] = useState<"حاضر" | "معتذر" | "غائب">("حاضر");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Fetch members list for dropdown
  const { data: membersList } = trpc.members.list.useQuery();

  const addAttendee = trpc.meetings.addAttendee.useMutation({
    onSuccess: () => { onRefresh(); setShowAdd(false); setSelectedMember(""); setCustomName(""); setNewStatus("حاضر"); toast.success("تمت الإضافة"); },
    onError: () => toast.error("فشلت الإضافة"),
  });
  const updateAttendee = trpc.meetings.updateAttendee.useMutation({
    onSuccess: () => { onRefresh(); setEditId(null); toast.success("تم التحديث"); },
    onError: () => toast.error("فشل التحديث"),
  });
  const deleteAttendee = trpc.meetings.deleteAttendee.useMutation({
    onSuccess: () => { onRefresh(); setConfirmDeleteId(null); toast.success("تم الحذف"); },
    onError: () => toast.error("فشل الحذف"),
  });

  const presentCount = attendance.filter(a => a.status === "حاضر").length;

  const statusColors: Record<string, string> = {
    "حاضر": "bg-green-100 text-green-700",
    "معتذر": "bg-yellow-100 text-yellow-700",
    "غائب": "bg-red-100 text-red-700",
  };

  // Already-added names to exclude from dropdown
  const addedNames = new Set(attendance.map(a => a.memberName));

  // Available members not yet added
  const availableMembers = (membersList ?? []).filter(m => !addedNames.has(m.name ?? ""));

  const handleAdd = () => {
    const name = selectedMember === "__custom__" ? customName.trim() : selectedMember.trim();
    if (!name) { toast.error("يرجى اختيار اسم العضو"); return; }
    addAttendee.mutate({ meetingId, memberName: name, status: newStatus });
  };

  const [addingAll, setAddingAll] = useState(false);

  const handleAddAll = async () => {
    const remaining = availableMembers.filter(m => m.name?.trim());
    if (remaining.length === 0) {
      toast.info("جميع الأعضاء مسجّلون بالفعل");
      return;
    }
    setAddingAll(true);
    try {
      for (const m of remaining) {
        await addAttendee.mutateAsync({ meetingId, memberName: m.name!, status: "حاضر" });
      }
      toast.success(`تمت إضافة ${remaining.length} عضو${remaining.length > 1 ? "اً" : ""} بحالة حاضر`);
    } catch {
      toast.error("حدث خطأ أثناء الإضافة");
    } finally {
      setAddingAll(false);
    }
  };

  return (
    <Card className="glass border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Users size={16} className="text-primary" />الحضور
            <div className="flex gap-2 mr-2 text-xs font-normal">
              <span className="text-green-600">{presentCount} حاضر</span>
              <span className="text-yellow-600">{attendance.filter(a => a.status === "معتذر").length} معتذر</span>
              <span className="text-red-600">{attendance.filter(a => a.status === "غائب").length} غائب</span>
            </div>
          </CardTitle>
          {isAuthenticated && (
            <div className="flex gap-2">
              {availableMembers.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleAddAll}
                  disabled={addingAll}
                  className="gap-1 text-green-700 border-green-300 hover:bg-green-50"
                >
                  {addingAll ? (
                    <><Loader2 size={13} className="animate-spin" />جاري...</>
                  ) : (
                    <><CheckCircle2 size={13} />تسجيل حضور الكل ({availableMembers.length})</>
                  )}
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => setShowAdd(!showAdd)} className="gap-1">
                <Plus size={13} />إضافة عضو
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Add form */}
        {showAdd && (
          <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">اختر العضو</Label>
                <Select value={selectedMember} onValueChange={v => { setSelectedMember(v); if (v !== "__custom__") setCustomName(""); }}>
                  <SelectTrigger className="mt-1 h-8 text-sm">
                    <SelectValue placeholder="اختر من القائمة..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableMembers.map(m => (
                      <SelectItem key={m.id} value={m.name ?? ""}>{m.name}</SelectItem>
                    ))}
                    <SelectItem value="__custom__">➕ إضافة اسم جديد</SelectItem>
                  </SelectContent>
                </Select>
                {selectedMember === "__custom__" && (
                  <Input
                    value={customName}
                    onChange={e => setCustomName(e.target.value)}
                    placeholder="اكتب الاسم"
                    className="mt-1 h-8 text-sm"
                    autoFocus
                  />
                )}
              </div>
              <div>
                <Label className="text-xs">الحالة</Label>
                <Select value={newStatus} onValueChange={v => setNewStatus(v as any)}>
                  <SelectTrigger className="mt-1 h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="حاضر">حاضر</SelectItem>
                    <SelectItem value="معتذر">معتذر</SelectItem>
                    <SelectItem value="غائب">غائب</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button size="sm" variant="outline" onClick={() => { setShowAdd(false); setSelectedMember(""); setCustomName(""); }}>إلغاء</Button>
              <Button size="sm" onClick={handleAdd} disabled={addAttendee.isPending} className="gap-1">
                <Plus size={12} />إضافة
              </Button>
            </div>
          </div>
        )}

        {/* Attendance list */}
        {attendance.length === 0 && !showAdd ? (
          <p className="text-sm text-muted-foreground text-center py-3">لم يتم تسجيل الحضور</p>
        ) : (
          <div className="space-y-1.5">
            {attendance.map(att => (
              <div key={att.id} className="flex items-center gap-2 group">
                {editId === att.id ? (
                  <>
                    <Input value={editName} onChange={e => setEditName(e.target.value)} className="h-7 text-xs flex-1" />
                    <Select value={editStatus} onValueChange={v => setEditStatus(v as any)}>
                      <SelectTrigger className="h-7 text-xs w-24"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="حاضر">حاضر</SelectItem>
                        <SelectItem value="معتذر">معتذر</SelectItem>
                        <SelectItem value="غائب">غائب</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button size="sm" className="h-7 px-2 text-xs" onClick={() => updateAttendee.mutate({ id: att.id, memberName: editName, status: editStatus })} disabled={updateAttendee.isPending}><Save size={11} /></Button>
                    <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setEditId(null)}><X size={11} /></Button>
                  </>
                ) : (
                  <>
                    <span className={cn("text-xs px-3 py-1.5 rounded-full font-medium flex-1", statusColors[att.status])}>{att.memberName}</span>
                    {isAuthenticated && (
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button onClick={() => { setEditId(att.id); setEditName(att.memberName); setEditStatus(att.status as any); }} className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"><Edit size={12} /></button>
                        <button onClick={() => setConfirmDeleteId(att.id)} className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={12} /></button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Confirm delete */}
        {confirmDeleteId && (
          <div className="p-3 rounded-xl border border-destructive/30 bg-destructive/5 flex items-center justify-between gap-3">
            <p className="text-sm text-destructive">حذف هذا العضو من سجل الحضور؟</p>
            <div className="flex gap-2 shrink-0">
              <Button size="sm" variant="outline" onClick={() => setConfirmDeleteId(null)}>إلغاء</Button>
              <Button size="sm" variant="destructive" onClick={() => deleteAttendee.mutate({ id: confirmDeleteId })} disabled={deleteAttendee.isPending} className="gap-1">
                <Trash2 size={12} />{deleteAttendee.isPending ? "جاري..." : "حذف"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const statusColors: Record<string, string> = {
  "حاضر": "bg-green-100 text-green-700",
  "معتذر": "bg-yellow-100 text-yellow-700",
  "غائب": "bg-red-100 text-red-700",
};

const recStatusMap: Record<string, string> = {
  "لم يبدأ": "status-badge status-pending",
  "جاري التنفيذ": "status-badge status-inprogress",
  "منجزة": "status-badge status-done",
  "متأخرة": "status-badge status-late",
  "في الانتظار": "status-badge status-waiting",
  "ملغاة": "status-badge status-cancelled",
};

const ALL_REC_STATUSES = ["لم يبدأ", "جاري التنفيذ", "منجزة", "متأخرة", "في الانتظار", "ملغاة"] as const;

export default function MeetingDetail() {
  const { id } = useParams<{ id: string }>();
  const meetingId = parseInt(id ?? "0");
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.meetings.byId.useQuery({ id: meetingId });

  const updateMeeting = trpc.meetings.update.useMutation({
    onSuccess: () => { utils.meetings.byId.invalidate({ id: meetingId }); utils.meetings.list.invalidate(); toast.success("تم الحفظ"); setEditingSummary(false); setEditingMeeting(false); },
  });
  const createRec = trpc.recommendations.create.useMutation({
    onSuccess: () => { utils.meetings.byId.invalidate({ id: meetingId }); utils.dashboard.stats.invalidate(); toast.success("تمت إضافة التوصية"); setShowNewRec(false); setNewRecTitle(""); setNewRecAssignee(""); setNewRecDue(""); setNewRecDesc(""); },
  });
  const updateRec = trpc.recommendations.update.useMutation({
    onSuccess: () => { utils.meetings.byId.invalidate({ id: meetingId }); toast.success("تم التحديث"); setEditingRecId(null); },
  });
  const deleteRec = trpc.recommendations.delete.useMutation({
    onSuccess: () => { utils.meetings.byId.invalidate({ id: meetingId }); utils.dashboard.stats.invalidate(); toast.success("تم الحذف"); setConfirmDeleteRecId(null); },
  });
  const createTopic = trpc.agenda.create.useMutation({
    onSuccess: () => { utils.meetings.byId.invalidate({ id: meetingId }); toast.success("تمت إضافة المحور"); setShowNewTopic(false); setNewTopicTitle(""); setNewTopicDesc(""); },
  });
  const updateTopic = trpc.agenda.update.useMutation({
    onSuccess: () => { utils.meetings.byId.invalidate({ id: meetingId }); toast.success("تم التحديث"); setEditingTopicId(null); },
  });
  const deleteTopic = trpc.agenda.delete.useMutation({
    onSuccess: () => { utils.meetings.byId.invalidate({ id: meetingId }); toast.success("تم الحذف"); },
  });

  const [editingSummary, setEditingSummary] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState(false);
  const [meetingDraft, setMeetingDraft] = useState<MeetingEditorDraft | null>(null);
  const [summary, setSummary] = useState("");
  const [showNewRec, setShowNewRec] = useState(false);
  const [newRecTitle, setNewRecTitle] = useState("");
  const [newRecDesc, setNewRecDesc] = useState("");
  const [newRecAssignee, setNewRecAssignee] = useState("");
  const [newRecDue, setNewRecDue] = useState("");
  const [editingRecId, setEditingRecId] = useState<number | null>(null);
  const [editRecTitle, setEditRecTitle] = useState("");
  const [editRecAssignee, setEditRecAssignee] = useState("");
  const [editRecDue, setEditRecDue] = useState("");
  const [editRecStatus, setEditRecStatus] = useState<typeof ALL_REC_STATUSES[number]>("لم يبدأ");
  const [confirmDeleteRecId, setConfirmDeleteRecId] = useState<number | null>(null);
  const [showNewTopic, setShowNewTopic] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [newTopicDesc, setNewTopicDesc] = useState("");
  const [editingTopicId, setEditingTopicId] = useState<number | null>(null);
  const [editTopicTitle, setEditTopicTitle] = useState("");
  const [editTopicDesc, setEditTopicDesc] = useState("");
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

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
          <p>الاجتماع غير موجود</p>
          <Link href="/meetings"><Button variant="outline" className="mt-4">العودة للاجتماعات</Button></Link>
        </div>
      </DhikrLayout>
    );
  }

  const { meeting, attendance, agenda, recommendations } = data;
  const presentCount = attendance.filter((a) => a.status === "حاضر").length;

  const minutesData = () => ({ meeting, attendance, agenda, recommendations });

  const handleExportPDF = async () => {
    setExportMenuOpen(false);
    toast.info("جاري توليد ملف PDF...");
    try {
      await exportToPDF(minutesData());
      toast.success("تم تصدير المحضر بصيغة PDF");
    } catch (e: any) {
      console.error("[PDF Export Error]", e);
      toast.error("فشل تصدير PDF: " + (e?.message ?? "خطأ غير متوقع"));
    }
  };

  const handleExportWord = async () => {
    setExportMenuOpen(false);
    toast.info("جاري توليد ملف Word...");
    try {
      await exportToWord(minutesData());
      toast.success("تم تصدير المحضر بصيغة Word");
    } catch (e: any) {
      console.error("[Word Export Error]", e);
      toast.error("فشل تصدير Word: " + (e?.message ?? "خطأ غير متوقع"));
    }
  };

  const openMeetingEditor = () => {
    setMeetingDraft(toMeetingEditorDraft(meeting));
    setEditingMeeting(true);
  };

  const saveMeetingDetails = () => {
    if (!meetingDraft?.title.trim()) {
      toast.error("يرجى إدخال عنوان الاجتماع");
      return;
    }
    updateMeeting.mutate(toMeetingUpdateInput(meetingId, meetingDraft));
  };

  return (
    <DhikrLayout>
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
        {/* Header */}
        <div className="flex items-start gap-3">
          <Link href="/meetings" className="mt-1 p-2 rounded-lg hover:bg-muted transition-colors"><ArrowLeft size={18} /></Link>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-2">
              <h1 className="text-xl font-bold">{meeting.title}</h1>
              {isAuthenticated && (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={openMeetingEditor} className="gap-1.5"><Edit size={14} />تعديل الاجتماع</Button>
                  <div className="relative shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setExportMenuOpen(!exportMenuOpen)}
                      className="gap-1.5"
                    >
                      <Download size={14} />تصدير المحضر <ChevronDown size={12} />
                    </Button>
                    {exportMenuOpen && (
                      <div className="absolute left-0 top-full mt-1 w-44 glass rounded-xl shadow-xl border border-border/50 overflow-hidden z-50">
                        <button onClick={handleExportPDF} className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-primary/10 transition-colors text-right"><FileText size={14} className="text-red-500" />تصدير PDF</button>
                        <button onClick={handleExportWord} className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-primary/10 transition-colors text-right border-t border-border/30"><FileText size={14} className="text-blue-500" />تصدير Word</button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><Calendar size={13} />{new Date(meeting.date).toLocaleDateString("ar-SA", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</span>
              {meeting.startTime && <span className="flex items-center gap-1"><Clock size={13} />{meeting.startTime}{meeting.endTime && ` - ${meeting.endTime}`}</span>}
              {meeting.secretary && <span className="flex items-center gap-1"><User size={13} />{meeting.secretary}</span>}
              <span className="px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground text-xs font-medium">{meeting.type}</span>
            </div>
          </div>
        </div>

        {editingMeeting && meetingDraft && <MeetingDetailsEditor draft={meetingDraft} isSaving={updateMeeting.isPending} onChange={setMeetingDraft} onCancel={() => setEditingMeeting(false)} onSave={saveMeetingDetails} />}

        {/* Attendance */}
        <AttendanceSection
          meetingId={meetingId}
          attendance={attendance}
          isAuthenticated={isAuthenticated}
          onRefresh={() => utils.meetings.byId.invalidate({ id: meetingId })}
        />

        {/* Topics (محاور الاجتماع) */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2"><ClipboardList size={16} className="text-primary" />محاور الاجتماع</CardTitle>
              {isAuthenticated && (
                <Button size="sm" variant="outline" onClick={() => setShowNewTopic(!showNewTopic)}><Plus size={14} className="ml-1" />إضافة محور</Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {showNewTopic && (
              <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
                <Input value={newTopicTitle} onChange={(e) => setNewTopicTitle(e.target.value)} placeholder="عنوان المحور *" />
                <Textarea value={newTopicDesc} onChange={(e) => setNewTopicDesc(e.target.value)} placeholder="ملاحظات" rows={2} className="resize-none text-sm" />
                <div className="flex gap-2 justify-end">
                  <Button size="sm" variant="outline" onClick={() => setShowNewTopic(false)}>إلغاء</Button>
                  <Button size="sm" onClick={() => { if (!newTopicTitle.trim()) { toast.error("يرجى إدخال العنوان"); return; } createTopic.mutate({ meetingId, title: newTopicTitle, description: newTopicDesc || undefined, order: agenda.length + 1 }); }} disabled={createTopic.isPending}>إضافة</Button>
                </div>
              </div>
            )}
            {agenda.length === 0 && !showNewTopic ? (
              <p className="text-sm text-muted-foreground text-center py-3">لا توجد محاور</p>
            ) : (
              <ol className="space-y-2">
                {agenda.map((item, idx) => (
                  <li key={item.id}>
                    {editingTopicId === item.id ? (
                      <div className="p-2 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
                        <Input value={editTopicTitle} onChange={(e) => setEditTopicTitle(e.target.value)} />
                        <Textarea value={editTopicDesc} onChange={(e) => setEditTopicDesc(e.target.value)} rows={2} className="resize-none text-sm" />
                        <div className="flex gap-2 justify-end">
                          <Button size="sm" variant="outline" onClick={() => setEditingTopicId(null)}>إلغاء</Button>
                          <Button size="sm" onClick={() => updateTopic.mutate({ id: item.id, title: editTopicTitle, description: editTopicDesc || undefined })} disabled={updateTopic.isPending}>حفظ</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3 group">
                        <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{idx + 1}</span>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{item.title}</p>
                          {item.description && <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>}
                        </div>
                        {isAuthenticated && (
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setEditingTopicId(item.id); setEditTopicTitle(item.title); setEditTopicDesc(item.description ?? ""); }} className="p-1 rounded hover:bg-muted"><Edit size={12} className="text-muted-foreground" /></button>
                            <button onClick={() => deleteTopic.mutate({ id: item.id })} className="p-1 rounded hover:bg-destructive/10"><Trash2 size={12} className="text-destructive" /></button>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2"><FileText size={16} className="text-primary" />التوصيات ({recommendations.length})</CardTitle>
              {isAuthenticated && <Button size="sm" variant="outline" onClick={() => setShowNewRec(!showNewRec)}><Plus size={14} className="ml-1" />توصية جديدة</Button>}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {showNewRec && (
              <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
                <Input value={newRecTitle} onChange={(e) => setNewRecTitle(e.target.value)} placeholder="عنوان التوصية *" />
                <Textarea value={newRecDesc} onChange={(e) => setNewRecDesc(e.target.value)} placeholder="وصف مختصر" rows={2} className="resize-none text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <Input value={newRecAssignee} onChange={(e) => setNewRecAssignee(e.target.value)} placeholder="المسؤول" />
                  <Input type="date" value={newRecDue} onChange={(e) => setNewRecDue(e.target.value)} />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button size="sm" variant="outline" onClick={() => setShowNewRec(false)}>إلغاء</Button>
                  <Button size="sm" onClick={() => { if (!newRecTitle.trim()) { toast.error("يرجى إدخال عنوان التوصية"); return; } createRec.mutate({ meetingId, title: newRecTitle, description: newRecDesc || undefined, assignee: newRecAssignee || undefined, dueDate: newRecDue || undefined }); }} disabled={createRec.isPending}>إضافة</Button>
                </div>
              </div>
            )}
            {recommendations.length === 0 && !showNewRec ? (
              <p className="text-sm text-muted-foreground text-center py-3">لا توجد توصيات</p>
            ) : (
              <div className="space-y-2">
                {recommendations.map((rec) => (
                  <div key={rec.id}>
                    {editingRecId === rec.id ? (
                      <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
                        <Input value={editRecTitle} onChange={(e) => setEditRecTitle(e.target.value)} placeholder="العنوان" />
                        <div className="grid grid-cols-2 gap-2">
                          <Input value={editRecAssignee} onChange={(e) => setEditRecAssignee(e.target.value)} placeholder="المسؤول" />
                          <Input type="date" value={editRecDue} onChange={(e) => setEditRecDue(e.target.value)} />
                        </div>
                        <Select value={editRecStatus} onValueChange={(v) => setEditRecStatus(v as any)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{ALL_REC_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                        <div className="flex gap-2 justify-end">
                          <Button size="sm" variant="outline" onClick={() => setEditingRecId(null)}>إلغاء</Button>
                          <Button size="sm" onClick={() => updateRec.mutate({ id: rec.id, title: editRecTitle, assignee: editRecAssignee || undefined, dueDate: editRecDue || undefined, status: editRecStatus })} disabled={updateRec.isPending}>حفظ</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3 p-3 rounded-xl hover:bg-primary/5 transition-colors group border border-transparent hover:border-primary/20">
                        <div className="flex-1 min-w-0">
                          <Link href={`/recommendations/${rec.id}`} className="text-sm font-medium hover:text-primary transition-colors">{rec.title}</Link>
                          {rec.assignee && <p className="text-xs text-muted-foreground mt-0.5">المسؤول: {rec.assignee}</p>}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={recStatusMap[rec.status] ?? "status-badge status-pending"}>{rec.status}</span>
                          {isAuthenticated && (
                            <>
                              <button onClick={() => { setEditingRecId(rec.id); setEditRecTitle(rec.title); setEditRecAssignee(rec.assignee ?? ""); setEditRecDue(rec.dueDate ? new Date(rec.dueDate).toISOString().split("T")[0] : ""); setEditRecStatus(rec.status as any); }} className="p-1 rounded hover:bg-muted opacity-0 group-hover:opacity-100 transition-opacity"><Edit size={12} className="text-muted-foreground" /></button>
                              <button onClick={() => setConfirmDeleteRecId(rec.id)} className="p-1 rounded hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={12} className="text-destructive" /></button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Meeting Summary */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2"><Sparkles size={16} className="text-primary" />بماذا خرجنا اليوم؟</CardTitle>
              {isAuthenticated && !editingSummary && (
                <Button size="sm" variant="outline" onClick={() => { setSummary(meeting.summary ?? ""); setEditingSummary(true); }}>
                  <Edit size={14} className="ml-1" />{meeting.summary ? "تعديل" : "إضافة ملخص"}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {editingSummary ? (
              <div className="space-y-3">
                <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="مثال: اعتماد برنامج جديد، إصدار 5 توصيات..." rows={4} className="resize-none" />
                <div className="flex gap-2 justify-end">
                  <Button size="sm" variant="outline" onClick={() => setEditingSummary(false)}>إلغاء</Button>
                  <Button size="sm" onClick={() => updateMeeting.mutate({ id: meetingId, summary, status: "منتهٍ" })} disabled={updateMeeting.isPending}><Save size={14} className="ml-1" />حفظ</Button>
                </div>
              </div>
            ) : meeting.summary ? (
              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{meeting.summary}</p>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">لم يتم إضافة ملخص للاجتماع بعد</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Confirm Delete Rec */}
      {confirmDeleteRecId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <Card className="w-full max-w-sm glass shadow-2xl">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center"><Trash2 size={18} className="text-destructive" /></div>
                <div><h3 className="font-bold">حذف التوصية</h3><p className="text-sm text-muted-foreground">لا يمكن التراجع عن هذا الإجراء</p></div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setConfirmDeleteRecId(null)}>إلغاء</Button>
                <Button variant="destructive" onClick={() => deleteRec.mutate({ id: confirmDeleteRecId })} disabled={deleteRec.isPending} className="gap-1"><Trash2 size={14} />{deleteRec.isPending ? "جاري الحذف..." : "حذف"}</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </DhikrLayout>
  );
}
