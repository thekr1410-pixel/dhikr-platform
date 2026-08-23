import { useAuth } from "@/_core/hooks/useAuth";
import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { BookOpen, Calendar, ClipboardList, Edit, FileText, Lightbulb, Plus, Save, Trash2, Users, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { getLoginUrl } from "@/const";
import { RECOMMENDATION_ASSIGNEES } from "@/lib/recommendationAssignees";

interface AttendeeRow { memberName: string; status: "حاضر" | "معتذر" | "غائب"; }
interface TopicRow { title: string; description: string; editMode?: boolean; }
interface RecRow { title: string; description: string; assignee: string; assigneeIsOther?: boolean; dueDate: string; editMode?: boolean; }
interface IdeaRow { title: string; description: string; }

export default function NewMeeting() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  const [title, setTitle] = useState("");
  const [type, setType] = useState<"عادي" | "طارئ" | "دوري" | "استثنائي">("عادي");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [secretary, setSecretary] = useState("");
  const [attendees, setAttendees] = useState<AttendeeRow[]>([{ memberName: "", status: "حاضر" }]);
  const [topics, setTopics] = useState<TopicRow[]>([{ title: "", description: "" }]);
  const [recommendations, setRecommendations] = useState<RecRow[]>([]);
  const [ideas, setIdeas] = useState<IdeaRow[]>([]);

  const { data: membersList } = trpc.members.list.useQuery();
  const createMeeting = trpc.meetings.create.useMutation();
  const saveAttendance = trpc.meetings.saveAttendance.useMutation();
  const createAgenda = trpc.agenda.create.useMutation();
  const createRec = trpc.recommendations.create.useMutation();
  const createIdea = trpc.ideas.create.useMutation();

  if (!isAuthenticated) {
    return (
      <DhikrLayout>
        <div className="text-center py-16">
          <p className="text-muted-foreground mb-4">يجب تسجيل الدخول لإنشاء اجتماع</p>
          <a href={getLoginUrl()}><Button>تسجيل الدخول</Button></a>
        </div>
      </DhikrLayout>
    );
  }

  const handleSubmit = async () => {
    if (!title.trim()) { toast.error("يرجى إدخال عنوان الاجتماع"); return; }
    if (!date) { toast.error("يرجى تحديد تاريخ الاجتماع"); return; }
    try {
      const result = await createMeeting.mutateAsync({ title, type, date, startTime: startTime || undefined, endTime: endTime || undefined, secretary: secretary || undefined });
      const meetingId = result?.insertId;
      if (!meetingId) { toast.error("حدث خطأ أثناء إنشاء الاجتماع"); return; }

      const validAttendees = attendees.filter((a) => a.memberName.trim());
      if (validAttendees.length > 0) await saveAttendance.mutateAsync({ meetingId, attendees: validAttendees });

      const validTopics = topics.filter((t) => t.title.trim());
      for (let i = 0; i < validTopics.length; i++) {
        await createAgenda.mutateAsync({ meetingId, title: validTopics[i].title, description: validTopics[i].description || undefined, order: i + 1 });
      }

      const validRecs = recommendations.filter((r) => r.title.trim());
      for (const rec of validRecs) {
        await createRec.mutateAsync({ meetingId, title: rec.title, description: rec.description || undefined, assignee: rec.assignee || undefined, dueDate: rec.dueDate || undefined });
      }

      const validIdeas = ideas.filter((i) => i.title.trim());
      for (const idea of validIdeas) {
        await createIdea.mutateAsync({ title: idea.title, description: idea.description || undefined });
      }

      await utils.meetings.list.invalidate();
      await utils.dashboard.stats.invalidate();
      await utils.ideas.list.invalidate();
      toast.success("تم إنشاء الاجتماع بنجاح");
      navigate(`/meetings/${meetingId}`);
    } catch (err) { toast.error("حدث خطأ أثناء الحفظ"); }
  };

  const isLoading = createMeeting.isPending || saveAttendance.isPending || createAgenda.isPending || createRec.isPending || createIdea.isPending;

  return (
    <DhikrLayout>
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"><BookOpen size={20} className="text-primary" /></div>
          <div><h1 className="text-2xl font-bold">اجتماع جديد</h1><p className="text-muted-foreground text-sm">أدخل بيانات الاجتماع</p></div>
        </div>

        {/* Meeting Info */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><Calendar size={16} className="text-primary" />بيانات الاجتماع</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div><Label>عنوان الاجتماع *</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: اجتماع مجلس الإدارة الشهري" className="mt-1" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>نوع الاجتماع</Label>
                <Select value={type} onValueChange={(v) => setType(v as any)}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{["عادي", "طارئ", "دوري", "استثنائي"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>التاريخ *</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" /></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div><Label>وقت البداية</Label><Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="mt-1" /></div>
              <div><Label>وقت النهاية</Label><Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="mt-1" /></div>
              <div><Label>مقرر الاجتماع</Label><Input value={secretary} onChange={(e) => setSecretary(e.target.value)} placeholder="اسم المقرر" className="mt-1" /></div>
            </div>
          </CardContent>
        </Card>

        {/* Attendance */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2"><Users size={16} className="text-primary" />الحضور</CardTitle>
              <div className="flex gap-2">
                {/* Add all members at once */}
                {(membersList ?? []).length > 0 && (
                  <Button size="sm" variant="outline"
                    className="gap-1 text-green-700 border-green-300 hover:bg-green-50 text-xs"
                    onClick={() => {
                      const existing = new Set(attendees.map(a => a.memberName));
                      const toAdd = (membersList ?? []).filter(m => m.name && !existing.has(m.name));
                      if (toAdd.length === 0) { toast.info("جميع الأعضاء مضافون بالفعل"); return; }
                      setAttendees([...attendees.filter(a => a.memberName.trim()), ...toAdd.map(m => ({ memberName: m.name!, status: "حاضر" as const }))]);
                    }}
                  >
                    ✓ تسجيل حضور الكل
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => setAttendees([...attendees, { memberName: "", status: "حاضر" }])}><Plus size={14} className="ml-1" />إضافة</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {attendees.map((att, idx) => (
              <div key={idx} className="flex items-center gap-2">
                {/* Member dropdown */}
                <Select
                  value={att.memberName || "__empty__"}
                  onValueChange={(v) => {
                    const u = [...attendees];
                    u[idx].memberName = v === "__empty__" ? "" : v === "__custom__" ? "" : v;
                    setAttendees(u);
                  }}
                >
                  <SelectTrigger className="flex-1 text-sm">
                    <SelectValue placeholder="اختر عضو..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(membersList ?? []).map(m => (
                      <SelectItem key={m.id} value={m.name ?? ""}>{m.name}</SelectItem>
                    ))}
                    <SelectItem value="__custom__">➕ كتابة اسم جديد</SelectItem>
                  </SelectContent>
                </Select>
                {/* Show text input if custom name selected or no members in list */}
                {(att.memberName === "" || !(membersList ?? []).some(m => m.name === att.memberName)) && (
                  <Input
                    value={att.memberName}
                    onChange={(e) => { const u = [...attendees]; u[idx].memberName = e.target.value; setAttendees(u); }}
                    placeholder="اكتب الاسم"
                    className="flex-1 text-sm"
                  />
                )}
                <Select value={att.status} onValueChange={(v) => { const u = [...attendees]; u[idx].status = v as any; setAttendees(u); }}>
                  <SelectTrigger className="w-28 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="حاضر">حاضر</SelectItem>
                    <SelectItem value="معتذر">معتذر</SelectItem>
                    <SelectItem value="غائب">غائب</SelectItem>
                  </SelectContent>
                </Select>
                <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive shrink-0" onClick={() => setAttendees(attendees.filter((_, i) => i !== idx))}><X size={16} /></Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Topics (محاور الاجتماع) */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2"><ClipboardList size={16} className="text-primary" />محاور الاجتماع</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setTopics([...topics, { title: "", description: "" }])}><Plus size={14} className="ml-1" />إضافة محور</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {topics.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <div className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-2">{idx + 1}</div>
                <div className="flex-1 space-y-1.5">
                  <Input value={item.title} onChange={(e) => { const u = [...topics]; u[idx].title = e.target.value; setTopics(u); }} placeholder="عنوان المحور" />
                  <Textarea value={item.description} onChange={(e) => { const u = [...topics]; u[idx].description = e.target.value; setTopics(u); }} placeholder="ملاحظات (اختياري)" rows={2} className="resize-none text-sm" />
                </div>
                <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive mt-1" onClick={() => setTopics(topics.filter((_, i) => i !== idx))}><X size={16} /></Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2"><FileText size={16} className="text-primary" />التوصيات</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setRecommendations([...recommendations, { title: "", description: "", assignee: "", assigneeIsOther: false, dueDate: "" }])}><Plus size={14} className="ml-1" />إضافة توصية</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommendations.length === 0 && <p className="text-sm text-muted-foreground text-center py-3">لم تتم إضافة أي توصيات بعد</p>}
            {recommendations.map((rec, idx) => (
              <div key={idx} className="p-3 rounded-xl border border-border/50 space-y-2 bg-background/50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-primary">توصية {idx + 1}</span>
                  <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive h-7 w-7" onClick={() => setRecommendations(recommendations.filter((_, i) => i !== idx))}><X size={14} /></Button>
                </div>
                <Input value={rec.title} onChange={(e) => { const u = [...recommendations]; u[idx].title = e.target.value; setRecommendations(u); }} placeholder="عنوان التوصية *" />
                <Textarea value={rec.description} onChange={(e) => { const u = [...recommendations]; u[idx].description = e.target.value; setRecommendations(u); }} placeholder="وصف مختصر" rows={2} className="resize-none text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <Select value={rec.assigneeIsOther ? "__other__" : rec.assignee || "__none__"} onValueChange={(value) => {
                      const updated = [...recommendations];
                      updated[idx].assigneeIsOther = value === "__other__";
                      updated[idx].assignee = value === "__none__" || value === "__other__" ? "" : value;
                      setRecommendations(updated);
                    }}>
                      <SelectTrigger><SelectValue placeholder="المسؤول عن التنفيذ" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">— بدون مسؤول</SelectItem>
                        {RECOMMENDATION_ASSIGNEES.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
                        <SelectItem value="__other__">أخرى (كتابة اسم)</SelectItem>
                      </SelectContent>
                    </Select>
                    {rec.assigneeIsOther && <Input value={rec.assignee} onChange={(e) => { const updated = [...recommendations]; updated[idx].assignee = e.target.value; setRecommendations(updated); }} placeholder="اكتب اسم المسؤول" />}
                  </div>
                  <Input type="date" value={rec.dueDate} onChange={(e) => { const u = [...recommendations]; u[idx].dueDate = e.target.value; setRecommendations(u); }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Ideas Bank — أفكار طرأت أثناء الاجتماع */}
        <Card className="glass border-border/50 border-yellow-400/30">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Lightbulb size={16} className="text-yellow-500" />
                أفكار طرأت أثناء الاجتماع
                <span className="text-xs font-normal text-muted-foreground">(تُحفظ في بنك الأفكار)</span>
              </CardTitle>
              <Button size="sm" variant="outline" onClick={() => setIdeas([...ideas, { title: "", description: "" }])}><Plus size={14} className="ml-1" />إضافة فكرة</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {ideas.length === 0 && <p className="text-sm text-muted-foreground text-center py-3">لا توجد أفكار مسجّلة بعد</p>}
            {ideas.map((idea, idx) => (
              <div key={idx} className="p-3 rounded-xl border border-yellow-400/30 bg-yellow-50/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-yellow-600">فكرة {idx + 1}</span>
                  <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive h-7 w-7" onClick={() => setIdeas(ideas.filter((_, i) => i !== idx))}><X size={14} /></Button>
                </div>
                <Input value={idea.title} onChange={(e) => { const u = [...ideas]; u[idx].title = e.target.value; setIdeas(u); }} placeholder="عنوان الفكرة *" />
                <Textarea value={idea.description} onChange={(e) => { const u = [...ideas]; u[idx].description = e.target.value; setIdeas(u); }} placeholder="وصف الفكرة" rows={2} className="resize-none text-sm" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex gap-3 justify-end pb-8">
          <Button variant="outline" onClick={() => navigate("/meetings")}>إلغاء</Button>
          <Button onClick={handleSubmit} disabled={isLoading} className="gap-2">
            <Save size={16} />{isLoading ? "جاري الحفظ..." : "حفظ الاجتماع"}
          </Button>
        </div>
      </div>
    </DhikrLayout>
  );
}
