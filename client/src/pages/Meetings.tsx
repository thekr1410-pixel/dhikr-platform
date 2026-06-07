import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { BookOpen, Calendar, Clock, Plus, User } from "lucide-react";
import { Link } from "wouter";
import DhikrLayout from "@/components/DhikrLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/_core/hooks/useAuth";

const statusColors: Record<string, string> = {
  "مجدول": "bg-blue-100 text-blue-700",
  "جارٍ": "bg-yellow-100 text-yellow-700",
  "منتهٍ": "bg-green-100 text-green-700",
  "ملغى": "bg-gray-100 text-gray-600",
};

export default function Meetings() {
  const { isAuthenticated } = useAuth();
  const { data: meetings, isLoading } = trpc.meetings.list.useQuery({ limit: 100 });

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BookOpen size={24} className="text-primary" />
              الاجتماعات
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {meetings?.length ?? 0} اجتماع مسجّل
            </p>
          </div>
          {isAuthenticated && (
            <Link href="/meetings/new">
              <Button className="gap-2">
                <Plus size={16} />
                اجتماع جديد
              </Button>
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : meetings && meetings.length > 0 ? (
          <div className="space-y-3 animate-stagger">
            {meetings.map((meeting) => (
              <Link key={meeting.id} href={`/meetings/${meeting.id}`}>
                <a className="block">
                  <Card className="glass border-border/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                            <BookOpen size={18} className="text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-foreground truncate">{meeting.title}</h3>
                            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar size={12} />
                                {new Date(meeting.date).toLocaleDateString("ar-SA", {
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                })}
                              </span>
                              {meeting.startTime && (
                                <span className="flex items-center gap-1">
                                  <Clock size={12} />
                                  {meeting.startTime}
                                  {meeting.endTime && ` - ${meeting.endTime}`}
                                </span>
                              )}
                              {meeting.secretary && (
                                <span className="flex items-center gap-1">
                                  <User size={12} />
                                  {meeting.secretary}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-secondary text-secondary-foreground">
                            {meeting.type}
                          </span>
                          <span
                            className={cn(
                              "text-xs px-2 py-0.5 rounded-full font-medium",
                              statusColors[meeting.status] ?? "bg-gray-100 text-gray-600"
                            )}
                          >
                            {meeting.status}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </a>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground glass rounded-2xl">
            <BookOpen size={48} className="mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">لا توجد اجتماعات بعد</p>
            <p className="text-sm mt-1">ابدأ بإنشاء أول اجتماع للجمعية</p>
            {isAuthenticated && (
              <Link href="/meetings/new">
                <Button className="mt-4 gap-2">
                  <Plus size={16} />
                  إنشاء اجتماع جديد
                </Button>
              </Link>
            )}
          </div>
        )}
      </div>
    </DhikrLayout>
  );
}
