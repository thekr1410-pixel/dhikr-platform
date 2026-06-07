import { useAuth } from "@/_core/hooks/useAuth";
import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Plus,
  Save,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { getLoginUrl } from "@/const";

interface AttendeeRow {
  memberName: string;
  status: "حاضر" | "معتذر" | "غائب";
}

interface AgendaRow {
  title: string;
  description: string;
}

interface RecommendationRow {
  title: string;
  description: string;
  assignee: string;
  dueDate: string;
}

export default function NewMeeting() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  // Form state
  const [title, setTitle] = useState("");
  const [type, setType] = useState<"عادي" | "طارئ" | "دوري" | "استثنائي">("عادي");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [secretary, setSecretary] = useState("");

  const [attendees, setAttendees] = useState<AttendeeRow[]>([
    { memberName: "", status: "حاضر" },
  ]);
  const [agendaItems, setAgendaItems] = useState<AgendaRow[]>([{ title: "", description: "" }]);
  const [recommendations, setRecommendations] = useState<RecommendationRow[]>([]);

  const createMeeting = trpc.meetings.create.useMutation();
  const saveAttendance = trpc.meetings.saveAttendance.useMutation();
  const createAgenda = trpc.agenda.create.useMutation();
  const createRec = trpc.recommendations.create.useMutation();

  if (!isAuthenticated) {
    return (
      <DhikrLayout>
        <div className="text-center py-16">
          <p className="text-muted-foreground mb-4">يجب تسجيل الدخول لإنشاء اجتماع</p>
          <a href={getLoginUrl()}>
            <Button>تسجيل الدخول</Button>
          </a>
        </div>
      </DhikrLayout>
    );
  }

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error("يرجى إدخال عنوان الاجتماع");
      return;
    }
    if (!date) {
      toast.error("يرجى تحديد تاريخ الاجتماع");
      return;
    }

    try {
      const result = await createMeeting.mutateAsync({
        title,
        type,
        date,
        startTime: startTime || undefined,
        endTime: endTime || undefined,
        secretary: secretary || undefined,
      });

      // Get meeting ID from insert result
      const meetingId = result?.insertId;
      if (!meetingId) {
        toast.error("حدث خطأ أثناء إنشاء الاجتماع");
        return;
      }

      // Save attendance
      const validAttendees = attendees.filter((a) => a.memberName.trim());
      if (validAttendees.length > 0) {
        await saveAttendance.mutateAsync({ meetingId, attendees: validAttendees });
      }

      // Save agenda items
      const validAgenda = agendaItems.filter((a) => a.title.trim());
      for (let i = 0; i < validAgenda.length; i++) {
        await createAgenda.mutateAsync({
          meetingId,
          title: validAgenda[i].title,
          description: validAgenda[i].description || undefined,
          order: i + 1,
        });
      }

      // Save recommendations
      const validRecs = recommendations.filter((r) => r.title.trim());
      for (const rec of validRecs) {
        await createRec.mutateAsync({
          meetingId,
          title: rec.title,
          description: rec.description || undefined,
          assignee: rec.assignee || undefined,
          dueDate: rec.dueDate || undefined,
        });
      }

      await utils.meetings.list.invalidate();
      await utils.dashboard.stats.invalidate();
      toast.success("تم إنشاء الاجتماع بنجاح");
      navigate(`/meetings/${meetingId}`);
    } catch (err) {
      toast.error("حدث خطأ أثناء الحفظ");
      console.error(err);
    }
  };

  const isLoading =
    createMeeting.isPending ||
    saveAttendance.isPending ||
    createAgenda.isPending ||
    createRec.isPending;

  return (
    <DhikrLayout>
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <BookOpen size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">اجتماع جديد</h1>
            <p className="text-muted-foreground text-sm">أدخل بيانات الاجتماع</p>
          </div>
        </div>

        {/* Meeting Info */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar size={16} className="text-primary" />
              بيانات الاجتماع
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>عنوان الاجتماع *</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: اجتماع مجلس الإدارة الشهري"
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>نوع الاجتماع</Label>
                <Select value={type} onValueChange={(v) => setType(v as any)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["عادي", "طارئ", "دوري", "استثنائي"].map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>التاريخ *</Label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>وقت البداية</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>وقت النهاية</Label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>مقرر الاجتماع</Label>
                <Input
                  value={secretary}
                  onChange={(e) => setSecretary(e.target.value)}
                  placeholder="اسم المقرر"
                  className="mt-1"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Attendance */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Users size={16} className="text-primary" />
                الحضور
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setAttendees([...attendees, { memberName: "", status: "حاضر" }])}
              >
                <Plus size={14} className="ml-1" />
                إضافة
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {attendees.map((att, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  value={att.memberName}
                  onChange={(e) => {
                    const updated = [...attendees];
                    updated[idx].memberName = e.target.value;
                    setAttendees(updated);
                  }}
                  placeholder="اسم العضو"
                  className="flex-1"
                />
                <Select
                  value={att.status}
                  onValueChange={(v) => {
                    const updated = [...attendees];
                    updated[idx].status = v as any;
                    setAttendees(updated);
                  }}
                >
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="حاضر">حاضر</SelectItem>
                    <SelectItem value="معتذر">معتذر</SelectItem>
                    <SelectItem value="غائب">غائب</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setAttendees(attendees.filter((_, i) => i !== idx))}
                >
                  <X size={16} />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Agenda */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <ClipboardList size={16} className="text-primary" />
                جدول الأعمال
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setAgendaItems([...agendaItems, { title: "", description: "" }])}
              >
                <Plus size={14} className="ml-1" />
                إضافة بند
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {agendaItems.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <div className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-2">
                  {idx + 1}
                </div>
                <div className="flex-1 space-y-1.5">
                  <Input
                    value={item.title}
                    onChange={(e) => {
                      const updated = [...agendaItems];
                      updated[idx].title = e.target.value;
                      setAgendaItems(updated);
                    }}
                    placeholder="عنوان البند"
                  />
                  <Textarea
                    value={item.description}
                    onChange={(e) => {
                      const updated = [...agendaItems];
                      updated[idx].description = e.target.value;
                      setAgendaItems(updated);
                    }}
                    placeholder="وصف مختصر (اختياري)"
                    rows={2}
                    className="resize-none text-sm"
                  />
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-destructive hover:text-destructive mt-1"
                  onClick={() => setAgendaItems(agendaItems.filter((_, i) => i !== idx))}
                >
                  <X size={16} />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <ClipboardList size={16} className="text-primary" />
                التوصيات
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setRecommendations([
                    ...recommendations,
                    { title: "", description: "", assignee: "", dueDate: "" },
                  ])
                }
              >
                <Plus size={14} className="ml-1" />
                إضافة توصية
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {recommendations.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                لم تتم إضافة أي توصيات بعد
              </p>
            )}
            {recommendations.map((rec, idx) => (
              <div key={idx} className="p-3 rounded-xl border border-border/50 space-y-2 bg-background/50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-primary">توصية {idx + 1}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive hover:text-destructive h-7 w-7"
                    onClick={() => setRecommendations(recommendations.filter((_, i) => i !== idx))}
                  >
                    <X size={14} />
                  </Button>
                </div>
                <Input
                  value={rec.title}
                  onChange={(e) => {
                    const updated = [...recommendations];
                    updated[idx].title = e.target.value;
                    setRecommendations(updated);
                  }}
                  placeholder="عنوان التوصية *"
                />
                <Textarea
                  value={rec.description}
                  onChange={(e) => {
                    const updated = [...recommendations];
                    updated[idx].description = e.target.value;
                    setRecommendations(updated);
                  }}
                  placeholder="وصف مختصر"
                  rows={2}
                  className="resize-none text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={rec.assignee}
                    onChange={(e) => {
                      const updated = [...recommendations];
                      updated[idx].assignee = e.target.value;
                      setRecommendations(updated);
                    }}
                    placeholder="المسؤول عن التنفيذ"
                  />
                  <Input
                    type="date"
                    value={rec.dueDate}
                    onChange={(e) => {
                      const updated = [...recommendations];
                      updated[idx].dueDate = e.target.value;
                      setRecommendations(updated);
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex gap-3 justify-end">
          <Button variant="outline" onClick={() => navigate("/meetings")}>
            إلغاء
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading} className="gap-2">
            <Save size={16} />
            {isLoading ? "جاري الحفظ..." : "حفظ الاجتماع"}
          </Button>
        </div>
      </div>
    </DhikrLayout>
  );
}
