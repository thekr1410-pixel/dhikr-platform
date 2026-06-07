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
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit,
  FileText,
  Plus,
  Save,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Link, useParams } from "wouter";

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

export default function MeetingDetail() {
  const { id } = useParams<{ id: string }>();
  const meetingId = parseInt(id ?? "0");
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.meetings.byId.useQuery({ id: meetingId });
  const updateMeeting = trpc.meetings.update.useMutation({
    onSuccess: () => {
      utils.meetings.byId.invalidate({ id: meetingId });
      toast.success("تم الحفظ");
    },
  });
  const createRec = trpc.recommendations.create.useMutation({
    onSuccess: () => {
      utils.meetings.byId.invalidate({ id: meetingId });
      utils.dashboard.stats.invalidate();
      toast.success("تمت إضافة التوصية");
      setNewRecTitle("");
      setNewRecAssignee("");
      setNewRecDue("");
      setShowNewRec(false);
    },
  });

  const [editingSummary, setEditingSummary] = useState(false);
  const [summary, setSummary] = useState("");
  const [showNewRec, setShowNewRec] = useState(false);
  const [newRecTitle, setNewRecTitle] = useState("");
  const [newRecDesc, setNewRecDesc] = useState("");
  const [newRecAssignee, setNewRecAssignee] = useState("");
  const [newRecDue, setNewRecDue] = useState("");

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
          <Link href="/meetings">
            <Button variant="outline" className="mt-4">العودة للاجتماعات</Button>
          </Link>
        </div>
      </DhikrLayout>
    );
  }

  const { meeting, attendance, agenda, recommendations } = data;

  const handleSaveSummary = () => {
    updateMeeting.mutate({ id: meetingId, summary, status: "منتهٍ" });
    setEditingSummary(false);
  };

  const handleAddRec = () => {
    if (!newRecTitle.trim()) {
      toast.error("يرجى إدخال عنوان التوصية");
      return;
    }
    createRec.mutate({
      meetingId,
      title: newRecTitle,
      description: newRecDesc || undefined,
      assignee: newRecAssignee || undefined,
      dueDate: newRecDue || undefined,
    });
  };

  const presentCount = attendance.filter((a) => a.status === "حاضر").length;
  const excusedCount = attendance.filter((a) => a.status === "معتذر").length;
  const absentCount = attendance.filter((a) => a.status === "غائب").length;

  return (
    <DhikrLayout>
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
        {/* Header */}
        <div className="flex items-start gap-3">
          <Link href="/meetings">
            <a className="mt-1 p-2 rounded-lg hover:bg-muted transition-colors">
              <ArrowLeft size={18} />
            </a>
          </Link>
          <div className="flex-1">
            <h1 className="text-xl font-bold">{meeting.title}</h1>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Calendar size={13} />
                {new Date(meeting.date).toLocaleDateString("ar-SA", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
              {meeting.startTime && (
                <span className="flex items-center gap-1">
                  <Clock size={13} />
                  {meeting.startTime}{meeting.endTime && ` - ${meeting.endTime}`}
                </span>
              )}
              {meeting.secretary && (
                <span className="flex items-center gap-1">
                  <User size={13} />
                  {meeting.secretary}
                </span>
              )}
              <span className="px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground text-xs font-medium">
                {meeting.type}
              </span>
            </div>
          </div>
        </div>

        {/* Attendance */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users size={16} className="text-primary" />
              الحضور
              <div className="flex gap-2 mr-auto text-xs font-normal">
                <span className="text-green-600">{presentCount} حاضر</span>
                <span className="text-yellow-600">{excusedCount} معتذر</span>
                <span className="text-red-600">{absentCount} غائب</span>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {attendance.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-3">لم يتم تسجيل الحضور</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {attendance.map((att) => (
                  <span
                    key={att.id}
                    className={cn(
                      "text-xs px-3 py-1.5 rounded-full font-medium",
                      statusColors[att.status]
                    )}
                  >
                    {att.memberName}
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Agenda */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ClipboardList size={16} className="text-primary" />
              جدول الأعمال
            </CardTitle>
          </CardHeader>
          <CardContent>
            {agenda.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-3">لا توجد بنود</p>
            ) : (
              <ol className="space-y-2">
                {agenda.map((item, idx) => (
                  <li key={item.id} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{item.title}</p>
                      {item.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                      )}
                    </div>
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
              <CardTitle className="text-base flex items-center gap-2">
                <FileText size={16} className="text-primary" />
                التوصيات ({recommendations.length})
              </CardTitle>
              {isAuthenticated && (
                <Button size="sm" variant="outline" onClick={() => setShowNewRec(!showNewRec)}>
                  <Plus size={14} className="ml-1" />
                  توصية جديدة
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {showNewRec && (
              <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
                <Input
                  value={newRecTitle}
                  onChange={(e) => setNewRecTitle(e.target.value)}
                  placeholder="عنوان التوصية *"
                />
                <Textarea
                  value={newRecDesc}
                  onChange={(e) => setNewRecDesc(e.target.value)}
                  placeholder="وصف مختصر"
                  rows={2}
                  className="resize-none text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={newRecAssignee}
                    onChange={(e) => setNewRecAssignee(e.target.value)}
                    placeholder="المسؤول"
                  />
                  <Input
                    type="date"
                    value={newRecDue}
                    onChange={(e) => setNewRecDue(e.target.value)}
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button size="sm" variant="outline" onClick={() => setShowNewRec(false)}>
                    إلغاء
                  </Button>
                  <Button size="sm" onClick={handleAddRec} disabled={createRec.isPending}>
                    إضافة
                  </Button>
                </div>
              </div>
            )}

            {recommendations.length === 0 && !showNewRec ? (
              <p className="text-sm text-muted-foreground text-center py-3">لا توجد توصيات</p>
            ) : (
              <div className="space-y-2">
                {recommendations.map((rec) => (
                  <Link key={rec.id} href={`/recommendations/${rec.id}`}>
                    <a className="flex items-start gap-3 p-3 rounded-xl hover:bg-primary/5 transition-colors group border border-transparent hover:border-primary/20">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium group-hover:text-primary transition-colors">
                          {rec.title}
                        </p>
                        {rec.assignee && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            المسؤول: {rec.assignee}
                          </p>
                        )}
                      </div>
                      <span className={recStatusMap[rec.status] ?? "status-badge status-pending"}>
                        {rec.status}
                      </span>
                    </a>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Meeting Summary */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles size={16} className="text-primary" />
                بماذا خرجنا اليوم؟
              </CardTitle>
              {isAuthenticated && !editingSummary && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSummary(meeting.summary ?? "");
                    setEditingSummary(true);
                  }}
                >
                  <Edit size={14} className="ml-1" />
                  {meeting.summary ? "تعديل" : "إضافة ملخص"}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {editingSummary ? (
              <div className="space-y-3">
                <Textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="مثال: اعتماد برنامج جديد، إصدار 5 توصيات، تأجيل بند واحد..."
                  rows={4}
                  className="resize-none"
                />
                <div className="flex gap-2 justify-end">
                  <Button size="sm" variant="outline" onClick={() => setEditingSummary(false)}>
                    إلغاء
                  </Button>
                  <Button size="sm" onClick={handleSaveSummary} disabled={updateMeeting.isPending}>
                    <Save size={14} className="ml-1" />
                    حفظ
                  </Button>
                </div>
              </div>
            ) : meeting.summary ? (
              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                {meeting.summary}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                لم يتم إضافة ملخص للاجتماع بعد
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </DhikrLayout>
  );
}
