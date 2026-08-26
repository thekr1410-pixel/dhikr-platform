import { useAuth } from "@/_core/hooks/useAuth";
import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { BellRing, BookOpen, Calendar, CheckCircle2, ClipboardList, Clock3, Edit, FileText, Lightbulb, ListChecks, Pause, Play, Plus, RotateCcw, Save, TimerReset, Trash2, Users, Volume2, VolumeX, X } from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useLocation, useParams } from "wouter";
import { getLoginUrl } from "@/const";
import { RECOMMENDATION_ASSIGNEES } from "@/lib/recommendationAssignees";
import { formatMeetingCountdown, getMeetingProgress } from "@/lib/meetingTools";
import { clearNewMeetingDraft, hasMeetingDraftContent, loadNewMeetingDraft, saveNewMeetingDraft, type NewMeetingDraft } from "@/lib/meetingDraft";

interface AttendeeRow { memberName: string; status: "حاضر" | "معتذر" | "غائب"; }
interface TopicRow { id?: number; title: string; description: string; editMode?: boolean; isCompleted?: boolean; }
interface RecRow { id?: number; title: string; description: string; assignee: string; assigneeIsOther?: boolean; dueDate: string; editMode?: boolean; }
interface IdeaRow { title: string; description: string; }

export default function NewMeeting() {
  const { isAuthenticated } = useAuth();
  const { id } = useParams<{ id?: string }>();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const editingMeetingId = Number(id ?? 0);
  const isEditMode = Number.isInteger(editingMeetingId) && editingMeetingId > 0;
  const [restoredDraft] = useState<NewMeetingDraft | null>(() => isEditMode ? null : loadNewMeetingDraft());

  const [title, setTitle] = useState(() => restoredDraft?.title ?? "");
  const [type, setType] = useState<"عادي" | "طارئ" | "دوري" | "استثنائي">(() => restoredDraft?.type ?? "عادي");
  const [date, setDate] = useState(() => restoredDraft?.date ?? "");
  const [startTime, setStartTime] = useState(() => restoredDraft?.startTime ?? "");
  const [endTime, setEndTime] = useState(() => restoredDraft?.endTime ?? "");
  const [secretary, setSecretary] = useState(() => restoredDraft?.secretary ?? "");
  const [attendees, setAttendees] = useState<AttendeeRow[]>(() => restoredDraft?.attendees ?? [{ memberName: "", status: "حاضر" }]);
  const [topics, setTopics] = useState<TopicRow[]>(() => restoredDraft?.topics ?? [{ title: "", description: "" }]);
  const [recommendations, setRecommendations] = useState<RecRow[]>(() => restoredDraft?.recommendations ?? []);
  const [ideas, setIdeas] = useState<IdeaRow[]>(() => restoredDraft?.ideas ?? []);
  const [activeTopicIndex, setActiveTopicIndex] = useState(() => restoredDraft?.activeTopicIndex ?? 0);
  const [topicDurationMinutes, setTopicDurationMinutes] = useState(() => restoredDraft?.topicDurationMinutes ?? 10);
  const [remainingSeconds, setRemainingSeconds] = useState(() => restoredDraft?.remainingSeconds ?? 10 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [hasTimerExceeded, setHasTimerExceeded] = useState(false);
  const [isSoundAlertEnabled, setIsSoundAlertEnabled] = useState(() => restoredDraft?.isSoundAlertEnabled ?? true);
  const [loadedMeetingId, setLoadedMeetingId] = useState<number | null>(null);
  const [isDraftSaved, setIsDraftSaved] = useState(Boolean(restoredDraft));
  const hasStartedDraftRef = useRef(Boolean(restoredDraft));
  const audioContextRef = useRef<AudioContext | null>(null);

  const { data: membersList } = trpc.members.list.useQuery();
  const { data: existingMeetingData, isLoading: isLoadingExistingMeeting } = trpc.meetings.byId.useQuery({ id: editingMeetingId }, { enabled: isEditMode });
  const createMeeting = trpc.meetings.create.useMutation();
  const updateMeeting = trpc.meetings.update.useMutation();
  const saveAttendance = trpc.meetings.saveAttendance.useMutation();
  const createAgenda = trpc.agenda.create.useMutation();
  const updateAgenda = trpc.agenda.update.useMutation();
  const deleteAgenda = trpc.agenda.delete.useMutation();
  const createRec = trpc.recommendations.create.useMutation();
  const updateRec = trpc.recommendations.update.useMutation();
  const deleteRec = trpc.recommendations.delete.useMutation();
  const createIdea = trpc.ideas.create.useMutation();

  useEffect(() => {
    if (!isEditMode || !existingMeetingData || loadedMeetingId === editingMeetingId) return;
    const { meeting, attendance: savedAttendance, agenda, recommendations: savedRecommendations } = existingMeetingData;
    setTitle(meeting.title);
    setType(meeting.type);
    setDate(new Date(meeting.date).toISOString().slice(0, 10));
    setStartTime(meeting.startTime ?? "");
    setEndTime(meeting.endTime ?? "");
    setSecretary(meeting.secretary ?? "");
    setAttendees(savedAttendance.length > 0 ? savedAttendance.map((attendee) => ({ memberName: attendee.memberName, status: attendee.status as AttendeeRow["status"] })) : [{ memberName: "", status: "حاضر" }]);
    setTopics(agenda.length > 0 ? agenda.map((topic) => ({ id: topic.id, title: topic.title, description: topic.description ?? "" })) : [{ title: "", description: "" }]);
    setRecommendations(savedRecommendations.map((recommendation) => ({ id: recommendation.id, title: recommendation.title, description: recommendation.description ?? "", assignee: recommendation.assignee ?? "", assigneeIsOther: Boolean(recommendation.assignee && !RECOMMENDATION_ASSIGNEES.includes(recommendation.assignee as typeof RECOMMENDATION_ASSIGNEES[number])), dueDate: recommendation.dueDate ? new Date(recommendation.dueDate).toISOString().slice(0, 10) : "" })));
    setLoadedMeetingId(editingMeetingId);
  }, [editingMeetingId, existingMeetingData, isEditMode, loadedMeetingId]);

  const draft = useMemo<Omit<NewMeetingDraft, "savedAt">>(() => ({
    title, type, date, startTime, endTime, secretary, attendees,
    topics: topics.map(({ title: topicTitle, description, isCompleted }) => ({ title: topicTitle, description, isCompleted })),
    recommendations, ideas, activeTopicIndex, topicDurationMinutes, remainingSeconds, isSoundAlertEnabled,
  }), [activeTopicIndex, attendees, date, endTime, ideas, isSoundAlertEnabled, recommendations, remainingSeconds, secretary, startTime, title, topicDurationMinutes, topics, type]);

  useEffect(() => {
    if (isEditMode) return;
    if (hasMeetingDraftContent(draft)) hasStartedDraftRef.current = true;
    if (!hasStartedDraftRef.current) return;
    saveNewMeetingDraft({ ...draft, savedAt: new Date().toISOString() });
    setIsDraftSaved(true);
  }, [draft, isEditMode]);

  useEffect(() => {
    if (isEditMode || !hasStartedDraftRef.current) return;
    const persistBeforeExit = () => saveNewMeetingDraft({ ...draft, savedAt: new Date().toISOString() });
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      persistBeforeExit();
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("pagehide", persistBeforeExit);
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => {
      window.removeEventListener("pagehide", persistBeforeExit);
      window.removeEventListener("beforeunload", warnBeforeUnload);
    };
  }, [draft, isEditMode]);

  useEffect(() => {
    if (!isEditMode && restoredDraft) toast.info("تمت استعادة مسودة الاجتماع المحفوظة تلقائياً");
  }, [isEditMode, restoredDraft]);

  const activeTopicTitle = topics[activeTopicIndex]?.title.trim() || `المحور ${activeTopicIndex + 1}`;

  const prepareTimerAudio = () => {
    if (typeof window === "undefined") return null;
    const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextConstructor) return null;

    const audioContext = audioContextRef.current ?? new AudioContextConstructor();
    audioContextRef.current = audioContext;
    if (audioContext.state === "suspended") void audioContext.resume();
    return audioContext;
  };

  const playTimerAlert = () => {
    const audioContext = prepareTimerAudio();
    if (!audioContext) return;

    const masterGain = audioContext.createGain();
    masterGain.connect(audioContext.destination);
    masterGain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.16, audioContext.currentTime + 0.02);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.58);

    [
      { frequency: 880, start: 0, duration: 0.18 },
      { frequency: 1047, start: 0.25, duration: 0.3 },
    ].forEach(({ frequency, start, duration }) => {
      const oscillator = audioContext.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime + start);
      oscillator.connect(masterGain);
      oscillator.start(audioContext.currentTime + start);
      oscillator.stop(audioContext.currentTime + start + duration);
    });
  };

  useEffect(() => {
    if (!isTimerRunning) return;
    const intervalId = window.setInterval(() => {
      setRemainingSeconds((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isTimerRunning]);

  useEffect(() => {
    if (remainingSeconds !== 0 || !isTimerRunning) return;
    setIsTimerRunning(false);
    setHasTimerExceeded(true);
    if (isSoundAlertEnabled) playTimerAlert();
    toast.warning(`انتهى الوقت المحدد لـ ${activeTopicTitle}`);
  }, [activeTopicTitle, isSoundAlertEnabled, isTimerRunning, remainingSeconds]);

  useEffect(() => () => {
    if (audioContextRef.current?.state !== "closed") void audioContextRef.current?.close();
  }, []);

  const configuredTopics = useMemo(() => topics.filter((topic) => topic.title.trim()), [topics]);
  const completedTopics = useMemo(() => configuredTopics.filter((topic) => topic.isCompleted).length, [configuredTopics]);
  const meetingProgress = getMeetingProgress(completedTopics, configuredTopics.length);

  if (!isAuthenticated) {
    return (
      <DhikrLayout>
        <div className="text-center py-16">
          <p className="text-muted-foreground mb-4">يجب تسجيل الدخول لإنشاء اجتماع</p>
          <Button onClick={() => { window.location.href = getLoginUrl(); }}>تسجيل الدخول</Button>
        </div>
      </DhikrLayout>
    );
  }

  if (isEditMode && isLoadingExistingMeeting) {
    return <DhikrLayout><div className="max-w-6xl mx-auto py-16 text-center text-muted-foreground">جاري تحميل بيانات الاجتماع...</div></DhikrLayout>;
  }

  if (isEditMode && !existingMeetingData) {
    return <DhikrLayout><div className="max-w-6xl mx-auto py-16 text-center"><p className="text-muted-foreground">الاجتماع غير موجود</p><Button variant="outline" className="mt-4" onClick={() => navigate("/meetings")}>العودة للاجتماعات</Button></div></DhikrLayout>;
  }

  const handleSubmit = async () => {
    if (!title.trim()) { toast.error("يرجى إدخال عنوان الاجتماع"); return; }
    if (!date) { toast.error("يرجى تحديد تاريخ الاجتماع"); return; }
    try {
      const meetingId = isEditMode ? editingMeetingId : (await createMeeting.mutateAsync({ title, type, date, startTime: startTime || undefined, endTime: endTime || undefined, secretary: secretary || undefined }))?.insertId;
      if (!meetingId) { toast.error(isEditMode ? "تعذر العثور على الاجتماع" : "حدث خطأ أثناء إنشاء الاجتماع"); return; }

      if (isEditMode) {
        await updateMeeting.mutateAsync({ id: meetingId, title, type, date, startTime: startTime || undefined, endTime: endTime || undefined, secretary: secretary || undefined });
      }

      const validAttendees = attendees.filter((a) => a.memberName.trim());
      await saveAttendance.mutateAsync({ meetingId, attendees: validAttendees });

      const validTopics = topics.filter((t) => t.title.trim());
      if (isEditMode) {
        for (const savedTopic of existingMeetingData?.agenda ?? []) {
          if (!validTopics.some((topic) => topic.id === savedTopic.id)) await deleteAgenda.mutateAsync({ id: savedTopic.id });
        }
      }
      for (let i = 0; i < validTopics.length; i++) {
        const topic = validTopics[i];
        if (isEditMode && topic.id) await updateAgenda.mutateAsync({ id: topic.id, title: topic.title, description: topic.description, order: i + 1 });
        else await createAgenda.mutateAsync({ meetingId, title: topic.title, description: topic.description || undefined, order: i + 1 });
      }

      const validRecs = recommendations.filter((r) => r.title.trim());
      if (isEditMode) {
        for (const savedRecommendation of existingMeetingData?.recommendations ?? []) {
          if (!validRecs.some((recommendation) => recommendation.id === savedRecommendation.id)) await deleteRec.mutateAsync({ id: savedRecommendation.id });
        }
      }
      for (const rec of validRecs) {
        if (isEditMode && rec.id) await updateRec.mutateAsync({ id: rec.id, title: rec.title, description: rec.description, assignee: rec.assignee, dueDate: rec.dueDate || null });
        else await createRec.mutateAsync({ meetingId, title: rec.title, description: rec.description || undefined, assignee: rec.assignee || undefined, dueDate: rec.dueDate || undefined });
      }

      const validIdeas = ideas.filter((i) => i.title.trim());
      for (const idea of validIdeas) {
        await createIdea.mutateAsync({ title: idea.title, description: idea.description || undefined });
      }

      await utils.meetings.list.invalidate();
      if (isEditMode) await utils.meetings.byId.invalidate({ id: meetingId });
      await utils.dashboard.stats.invalidate();
      await utils.ideas.list.invalidate();
      if (!isEditMode) clearNewMeetingDraft();
      toast.success(isEditMode ? "تم حفظ تعديلات الاجتماع" : "تم إنشاء الاجتماع بنجاح");
      navigate(`/meetings/${meetingId}`);
    } catch (err) { toast.error("حدث خطأ أثناء الحفظ"); }
  };

  const isLoading = createMeeting.isPending || updateMeeting.isPending || saveAttendance.isPending || createAgenda.isPending || updateAgenda.isPending || deleteAgenda.isPending || createRec.isPending || updateRec.isPending || deleteRec.isPending || createIdea.isPending;

  const cancelDraft = () => {
    if (isEditMode) { navigate(`/meetings/${editingMeetingId}`); return; }
    if (!window.confirm("سيتم حذف مسودة الاجتماع المحفوظة. هل تريد الإلغاء؟")) return;
    clearNewMeetingDraft();
    navigate("/meetings");
  };

  const resetTimer = (duration = topicDurationMinutes) => {
    const validDuration = Math.min(120, Math.max(1, duration || 1));
    setTopicDurationMinutes(validDuration);
    setRemainingSeconds(validDuration * 60);
    setIsTimerRunning(false);
    setHasTimerExceeded(false);
  };

  const selectActiveTopic = (index: number) => {
    setActiveTopicIndex(index);
    resetTimer();
  };

  const toggleTimer = () => {
    if (!topics[activeTopicIndex]?.title.trim()) {
      toast.error("أدخل عنوان المحور أولاً لبدء المؤقت");
      return;
    }

    if (remainingSeconds === 0) {
      setRemainingSeconds(topicDurationMinutes * 60);
      setHasTimerExceeded(false);
      if (isSoundAlertEnabled) prepareTimerAudio();
      setIsTimerRunning(true);
      return;
    }

    if (!isTimerRunning && isSoundAlertEnabled) prepareTimerAudio();
    setIsTimerRunning((current) => !current);
  };

  const addMinute = () => {
    setRemainingSeconds((current) => current + 60);
    setHasTimerExceeded(false);
  };

  const completeActiveTopic = () => {
    if (!topics[activeTopicIndex]?.title.trim()) {
      toast.error("أدخل عنوان المحور أولاً قبل إنهائه");
      return;
    }

    const nextTopics = topics.map((topic, index) => index === activeTopicIndex ? { ...topic, isCompleted: true } : topic);
    setTopics(nextTopics);
    setIsTimerRunning(false);
    setHasTimerExceeded(false);

    const nextTopicIndex = nextTopics.findIndex((topic, index) => index > activeTopicIndex && topic.title.trim() && !topic.isCompleted);
    if (nextTopicIndex >= 0) {
      setActiveTopicIndex(nextTopicIndex);
      setRemainingSeconds(topicDurationMinutes * 60);
      toast.success("تم إنهاء المحور والانتقال إلى المحور التالي");
      return;
    }

    setRemainingSeconds(0);
    toast.success("تمت جميع محاور الاجتماع المسجلة");
  };

  const removeTopic = (index: number) => {
    const nextTopics = topics.filter((_, topicIndex) => topicIndex !== index);
    const normalizedTopics = nextTopics.length > 0 ? nextTopics : [{ title: "", description: "" }];
    const nextActiveIndex = Math.max(0, Math.min(index < activeTopicIndex ? activeTopicIndex - 1 : activeTopicIndex, normalizedTopics.length - 1));
    setTopics(normalizedTopics);
    setActiveTopicIndex(nextActiveIndex);
    resetTimer();
  };

  return (
    <DhikrLayout>
      <div className="max-w-6xl mx-auto space-y-6 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"><BookOpen size={20} className="text-primary" /></div>
          <div><h1 className="text-2xl font-bold">{isEditMode ? "تعديل الاجتماع" : "اجتماع جديد"}</h1><p className="text-muted-foreground text-sm">{isEditMode ? "عدّل بيانات الاجتماع ومحاوره وحضوره وتوصياته" : isDraftSaved ? "مسودتك محفوظة تلقائياً على هذا الجهاز" : "أدخل بيانات الاجتماع — سيُحفظ ما تكتبه تلقائياً"}</p></div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] items-start">
        <main className="order-2 lg:order-1 min-w-0 space-y-6">
        {/* Meeting Info */}
        <Card className="glass border-border/50">
          <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><Calendar size={16} className="text-primary" />بيانات الاجتماع</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div><Label htmlFor="meeting-title">عنوان الاجتماع *</Label><Input id="meeting-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: اجتماع مجلس الإدارة الشهري" className="mt-1" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>نوع الاجتماع</Label>
                <Select value={type} onValueChange={(v) => setType(v as any)}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{["عادي", "طارئ", "دوري", "استثنائي"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label htmlFor="meeting-date">التاريخ *</Label><Input id="meeting-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" /></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div><Label htmlFor="meeting-start-time">وقت البداية</Label><Input id="meeting-start-time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="mt-1" /></div>
              <div><Label htmlFor="meeting-end-time">وقت النهاية</Label><Input id="meeting-end-time" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="mt-1" /></div>
              <div><Label htmlFor="meeting-secretary">مقرر الاجتماع</Label><Input id="meeting-secretary" value={secretary} onChange={(e) => setSecretary(e.target.value)} placeholder="اسم المقرر" className="mt-1" /></div>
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
              <Button size="sm" variant="outline" onClick={() => { setTopics([...topics, { title: "", description: "" }]); setActiveTopicIndex(topics.length); resetTimer(); }}><Plus size={14} className="ml-1" />إضافة محور</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {topics.map((item, idx) => (
              <div key={idx} className={`flex items-start gap-2 rounded-xl p-1 transition-colors ${activeTopicIndex === idx ? "bg-primary/5" : ""}`}>
                <button type="button" onClick={() => selectActiveTopic(idx)} aria-label={`تحديد المحور ${idx + 1} كمحور حالي`} className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-2 transition-colors ${item.isCompleted ? "bg-emerald-500 text-white" : activeTopicIndex === idx ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"}`}>{item.isCompleted ? <CheckCircle2 size={15} /> : idx + 1}</button>
                <div className="flex-1 space-y-1.5">
                  <Input value={item.title} onChange={(e) => { const u = [...topics]; u[idx].title = e.target.value; setTopics(u); }} placeholder="عنوان المحور" />
                  <Textarea value={item.description} onChange={(e) => { const u = [...topics]; u[idx].description = e.target.value; setTopics(u); }} placeholder="ملاحظات (اختياري)" rows={2} className="resize-none text-sm" />
                </div>
                <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive mt-1" onClick={() => removeTopic(idx)}><X size={16} /></Button>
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
          <Button variant="outline" onClick={cancelDraft}>{isEditMode ? "إلغاء" : "إلغاء المسودة"}</Button>
          <Button onClick={handleSubmit} disabled={isLoading} className="gap-2">
            <Save size={16} />{isLoading ? "جاري الحفظ..." : isEditMode ? "حفظ تعديلات الاجتماع" : "حفظ الاجتماع"}
          </Button>
        </div>
        </main>

        <aside className="order-1 lg:order-2 space-y-4 lg:sticky lg:top-6">
          <Card className={`border shadow-sm ${hasTimerExceeded ? "border-red-400 bg-red-50/40" : "border-primary/20 bg-primary/[0.03]"}`}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2"><Clock3 size={17} className={hasTimerExceeded ? "text-red-600" : "text-primary"} />مؤقت المحور</CardTitle>
              <p className="text-xs text-muted-foreground truncate" title={activeTopicTitle}>الحالي: {activeTopicTitle}</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Label className="text-xs">مدة المحور (دقيقة)</Label>
                  <Input type="number" min={1} max={120} value={topicDurationMinutes} onChange={(event) => setTopicDurationMinutes(Number(event.target.value) || 1)} className="mt-1 text-center tabular-nums" />
                </div>
                <Button size="icon" variant="outline" title="إعادة ضبط المؤقت" onClick={() => resetTimer()}><TimerReset size={16} /></Button>
              </div>
              <div className={`rounded-2xl py-4 text-center font-mono text-4xl font-bold tracking-wider ${hasTimerExceeded ? "bg-red-100 text-red-700" : "bg-background text-foreground"}`} aria-live="polite">
                {formatMeetingCountdown(remainingSeconds)}
              </div>
              {hasTimerExceeded && <div className="flex items-start gap-2 rounded-xl bg-red-100 px-3 py-2 text-xs leading-5 text-red-700"><BellRing size={15} className="mt-0.5 shrink-0" />تجاوز المحور الوقت المحدد. أضف دقيقة أو انتقل للمحور التالي.</div>}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" role="switch" aria-checked={isSoundAlertEnabled} aria-label={`التنبيه الصوتي: ${isSoundAlertEnabled ? "مفعّل" : "متوقف"}`} onClick={() => setIsSoundAlertEnabled((current) => !current)} className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${isSoundAlertEnabled ? "border-teal-300 bg-teal-50 text-teal-800" : "border-border bg-muted/50 text-muted-foreground"}`}>
                  {isSoundAlertEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
                  {isSoundAlertEnabled ? "الصوت مفعّل" : "الصوت متوقف"}
                </button>
                <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={playTimerAlert} disabled={!isSoundAlertEnabled}><Volume2 size={14} />اختبار الصوت</Button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Button size="sm" variant="outline" onClick={addMinute}>+1 د</Button>
                <Button size="sm" onClick={toggleTimer} className="gap-1">{isTimerRunning ? <Pause size={14} /> : <Play size={14} />}{isTimerRunning ? "إيقاف" : "بدء"}</Button>
                <Button size="sm" variant="outline" onClick={() => resetTimer()}><RotateCcw size={14} /></Button>
              </div>
              <Button size="sm" variant="secondary" className="w-full gap-1" onClick={completeActiveTopic}><CheckCircle2 size={15} />إنهاء المحور</Button>
            </CardContent>
          </Card>

          <Card className="glass border-border/60">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2"><CardTitle className="text-base flex items-center gap-2"><ListChecks size={17} className="text-primary" />تقدّم الاجتماع</CardTitle><span className="text-xs font-semibold text-primary">{meetingProgress}%</span></div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="تقدّم محاور الاجتماع" aria-valuemin={0} aria-valuemax={100} aria-valuenow={meetingProgress}><div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${meetingProgress}%` }} /></div>
              <p className="text-xs text-muted-foreground">تم إنجاز {completedTopics} من {configuredTopics.length} محاور مسجلة</p>
              {configuredTopics.length > 0 ? <div className="space-y-1.5">{topics.map((topic, index) => topic.title.trim() && <button type="button" key={`${topic.title}-${index}`} onClick={() => selectActiveTopic(index)} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-right text-xs transition-colors ${activeTopicIndex === index ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}><span className={`h-2 w-2 rounded-full ${topic.isCompleted ? "bg-emerald-500" : activeTopicIndex === index ? "bg-primary" : "bg-muted-foreground/40"}`} /><span className="truncate">{topic.title}</span></button>)}</div> : <p className="text-xs text-muted-foreground">أضف عناوين المحاور ليظهر التقدّم.</p>}
            </CardContent>
          </Card>

          <Card className="border-violet-200 bg-violet-50/30 shadow-sm">
            <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><FileText size={17} className="text-violet-600" />ملخص حيّ للمحضر</CardTitle><p className="text-xs font-normal text-muted-foreground">يتحدّث تلقائياً عند كتابة توصية أو فكرة.</p></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2"><div className="flex items-center justify-between text-xs font-semibold text-violet-700"><span>التوصيات</span><span>{recommendations.filter((recommendation) => recommendation.title.trim() || recommendation.description.trim()).length}</span></div>{recommendations.filter((recommendation) => recommendation.title.trim() || recommendation.description.trim()).slice(0, 3).map((recommendation, index) => <div key={`${recommendation.title}-${index}`} className="rounded-lg bg-white/80 px-2.5 py-2 text-xs shadow-sm"><p className="font-medium text-foreground line-clamp-1">{recommendation.title || `توصية ${index + 1} قيد التحرير`}</p>{recommendation.description && <p className="mt-0.5 text-muted-foreground line-clamp-2">{recommendation.description}</p>}</div>)}{recommendations.filter((recommendation) => recommendation.title.trim() || recommendation.description.trim()).length === 0 && <p className="rounded-lg border border-dashed border-violet-200 px-2.5 py-2 text-xs text-muted-foreground">ستظهر التوصيات هنا تلقائياً.</p>}</div>
              <div className="space-y-2"><div className="flex items-center justify-between text-xs font-semibold text-amber-700"><span>الأفكار</span><span>{ideas.filter((idea) => idea.title.trim() || idea.description.trim()).length}</span></div>{ideas.filter((idea) => idea.title.trim() || idea.description.trim()).slice(0, 3).map((idea, index) => <div key={`${idea.title}-${index}`} className="rounded-lg bg-amber-50/80 px-2.5 py-2 text-xs shadow-sm"><p className="font-medium text-foreground line-clamp-1">{idea.title || `فكرة ${index + 1} قيد التحرير`}</p>{idea.description && <p className="mt-0.5 text-muted-foreground line-clamp-2">{idea.description}</p>}</div>)}{ideas.filter((idea) => idea.title.trim() || idea.description.trim()).length === 0 && <p className="rounded-lg border border-dashed border-amber-200 px-2.5 py-2 text-xs text-muted-foreground">ستظهر الأفكار هنا تلقائياً.</p>}</div>
            </CardContent>
          </Card>
        </aside>
        </div>
      </div>
    </DhikrLayout>
  );
}
