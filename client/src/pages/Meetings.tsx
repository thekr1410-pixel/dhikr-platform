import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { BookOpen, Calendar, Clock, Plus, Trash2, User } from "lucide-react";
import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  "مجدول": "bg-blue-100 text-blue-700",
  "جارٍ": "bg-yellow-100 text-yellow-700",
  "منتهٍ": "bg-green-100 text-green-700",
  "ملغى": "bg-gray-100 text-gray-600",
};

function ConfirmDialog({ title, message, onConfirm, onCancel, loading }: { title: string; message: string; onConfirm: () => void; onCancel: () => void; loading?: boolean; }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <Card className="w-full max-w-sm glass shadow-2xl">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
              <Trash2 size={18} className="text-destructive" />
            </div>
            <div>
              <h3 className="font-bold text-base">{title}</h3>
              <p className="text-sm text-muted-foreground">{message}</p>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={onCancel} disabled={loading}>إلغاء</Button>
            <Button variant="destructive" onClick={onConfirm} disabled={loading} className="gap-1.5">
              <Trash2 size={14} />{loading ? "جاري الحذف..." : "حذف"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Meetings() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const utils = trpc.useUtils();

  const { data: meetings, isLoading } = trpc.meetings.list.useQuery({ limit: 100 });

  const deleteMeeting = trpc.meetings.delete.useMutation({
    onSuccess: () => { utils.meetings.list.invalidate(); utils.dashboard.stats.invalidate(); toast.success("تم حذف الاجتماع"); setConfirmDeleteId(null); },
    onError: () => toast.error("فشل حذف الاجتماع"),
  });

  const deleteAll = trpc.deleteAll.meetings.useMutation({
    onSuccess: () => { utils.meetings.list.invalidate(); utils.dashboard.stats.invalidate(); toast.success("تم حذف جميع الاجتماعات"); setConfirmDeleteAll(false); },
    onError: () => toast.error("فشل الحذف"),
  });

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BookOpen size={24} className="text-primary" />الاجتماعات
            </h1>
            <p className="text-muted-foreground text-sm mt-1">{meetings?.length ?? 0} اجتماع مسجّل</p>
          </div>
          <div className="flex items-center gap-2">
            {isAuthenticated && meetings && meetings.length > 0 && (
              <Button variant="outline" size="sm" className="gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30" onClick={() => setConfirmDeleteAll(true)}>
                <Trash2 size={14} />حذف الكل
              </Button>
            )}
            {isAuthenticated && (
              <Link href="/meetings/new">
                <Button className="gap-2"><Plus size={16} />اجتماع جديد</Button>
              </Link>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
        ) : meetings && meetings.length > 0 ? (
          <div className="space-y-3 animate-stagger">
            {meetings.map((meeting) => (
              <Card
                key={meeting.id}
                className="glass border-border/50 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                role="link"
                tabIndex={0}
                aria-label={`فتح وتعديل الاجتماع: ${meeting.title}`}
                onClick={() => navigate(`/meetings/${meeting.id}`)}
                onKeyDown={(event) => {
                  if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
                    event.preventDefault();
                    navigate(`/meetings/${meeting.id}`);
                  }
                }}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                        <BookOpen size={18} className="text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground truncate">{meeting.title}</h3>
                        <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><Calendar size={12} />{new Date(meeting.date).toLocaleDateString("ar-SA", { year: "numeric", month: "long", day: "numeric" })}</span>
                          {meeting.startTime && <span className="flex items-center gap-1"><Clock size={12} />{meeting.startTime}{meeting.endTime && ` - ${meeting.endTime}`}</span>}
                          {meeting.secretary && <span className="flex items-center gap-1"><User size={12} />{meeting.secretary}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-secondary text-secondary-foreground">{meeting.type}</span>
                      <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", statusColors[meeting.status] ?? "bg-gray-100 text-gray-600")}>{meeting.status}</span>
                      {isAuthenticated && (
                        <button onClick={(event) => { event.stopPropagation(); setConfirmDeleteId(meeting.id); }} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors" title="حذف">
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground glass rounded-2xl">
            <BookOpen size={48} className="mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">لا توجد اجتماعات بعد</p>
            {isAuthenticated && <Link href="/meetings/new"><Button className="mt-4 gap-2"><Plus size={16} />إنشاء اجتماع جديد</Button></Link>}
          </div>
        )}
      </div>

      {confirmDeleteId && (
        <ConfirmDialog
          title="حذف الاجتماع"
          message="سيتم حذف الاجتماع وبيانات الحضور وجدول الأعمال. التوصيات لن تُحذف."
          onConfirm={() => deleteMeeting.mutate({ id: confirmDeleteId })}
          onCancel={() => setConfirmDeleteId(null)}
          loading={deleteMeeting.isPending}
        />
      )}

      {confirmDeleteAll && (
        <ConfirmDialog
          title="حذف جميع الاجتماعات"
          message={`سيتم حذف جميع الاجتماعات (${meetings?.length ?? 0}) نهائياً مع بيانات الحضور وجداول الأعمال. هذا الإجراء لا يمكن التراجع عنه.`}
          onConfirm={() => deleteAll.mutate()}
          onCancel={() => setConfirmDeleteAll(false)}
          loading={deleteAll.isPending}
        />
      )}
    </DhikrLayout>
  );
}
