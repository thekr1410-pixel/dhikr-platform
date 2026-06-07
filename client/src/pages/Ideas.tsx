import { useAuth } from "@/_core/hooks/useAuth";
import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { ArrowRight, Edit, Lightbulb, Plus, Save, Trash2, X, Zap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const ALL_STATUSES = ["الكل", "جديدة", "تحت الدراسة", "معتمدة", "مؤجلة", "مرفوضة"];

const ideaStatusMap: Record<string, string> = {
  "جديدة": "bg-blue-100 text-blue-700",
  "تحت الدراسة": "bg-yellow-100 text-yellow-700",
  "معتمدة": "bg-green-100 text-green-700",
  "مؤجلة": "bg-orange-100 text-orange-700",
  "مرفوضة": "bg-red-100 text-red-700",
};

export default function Ideas() {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const [activeStatus, setActiveStatus] = useState("الكل");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editStatus, setEditStatus] = useState<string>("جديدة");
  const [convertingId, setConvertingId] = useState<number | null>(null);

  const { data: ideas, isLoading } = trpc.ideas.list.useQuery();
  const createIdea = trpc.ideas.create.useMutation({
    onSuccess: () => {
      utils.ideas.list.invalidate();
      toast.success("تمت إضافة الفكرة");
      setTitle("");
      setDescription("");
      setShowForm(false);
    },
  });
  const updateIdea = trpc.ideas.update.useMutation({
    onSuccess: () => {
      utils.ideas.list.invalidate();
      toast.success("تم التحديث");
      setEditingId(null);
    },
  });
  const deleteIdea = trpc.ideas.delete.useMutation({
    onSuccess: () => {
      utils.ideas.list.invalidate();
      toast.success("تم الحذف");
    },
  });
  const convertToRec = trpc.ideas.convertToRecommendation.useMutation({
    onSuccess: () => {
      utils.ideas.list.invalidate();
      utils.recommendations.list.invalidate();
      utils.dashboard.stats.invalidate();
      toast.success("تم تحويل الفكرة إلى توصية");
      setConvertingId(null);
    },
  });

  const filtered = ideas?.filter((i) => activeStatus === "الكل" || i.status === activeStatus);

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Lightbulb size={24} className="text-primary" />
              بنك الأفكار
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {ideas?.length ?? 0} فكرة مسجّلة
            </p>
          </div>
          {isAuthenticated && (
            <Button className="gap-2" onClick={() => setShowForm(!showForm)}>
              <Plus size={16} />
              فكرة جديدة
            </Button>
          )}
        </div>

        {/* Add Form */}
        {showForm && (
          <Card className="glass border-primary/30">
            <CardContent className="p-4 space-y-3">
              <h3 className="font-semibold text-sm">إضافة فكرة جديدة</h3>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="عنوان الفكرة *"
              />
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="وصف الفكرة (اختياري)"
                rows={3}
                className="resize-none"
              />
              <div className="flex gap-2 justify-end">
                <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>إلغاء</Button>
                <Button
                  size="sm"
                  onClick={() => {
                    if (!title.trim()) { toast.error("يرجى إدخال عنوان الفكرة"); return; }
                    createIdea.mutate({ title, description: description || undefined });
                  }}
                  disabled={createIdea.isPending}
                >
                  <Save size={14} className="ml-1" />
                  حفظ
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Status Filter */}
        <div className="flex flex-wrap gap-2">
          {ALL_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setActiveStatus(s)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-full font-medium transition-all duration-150",
                activeStatus === s
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              )}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Ideas List */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-2xl" />
            ))}
          </div>
        ) : filtered && filtered.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-3 animate-stagger">
            {filtered.map((idea) => (
              <Card key={idea.id} className="glass border-border/50">
                <CardContent className="p-4">
                  {editingId === idea.id ? (
                    <div className="space-y-2">
                      <Input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="العنوان"
                      />
                      <Textarea
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        rows={2}
                        className="resize-none text-sm"
                      />
                      <Select value={editStatus} onValueChange={setEditStatus}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {["جديدة", "تحت الدراسة", "معتمدة", "مؤجلة", "مرفوضة"].map((s) => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="flex gap-2 justify-end">
                        <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>إلغاء</Button>
                        <Button
                          size="sm"
                          onClick={() =>
                            updateIdea.mutate({
                              id: idea.id,
                              title: editTitle,
                              description: editDesc || undefined,
                              status: editStatus as any,
                            })
                          }
                          disabled={updateIdea.isPending}
                        >
                          حفظ
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-semibold text-sm flex-1">{idea.title}</h3>
                        <span
                          className={cn(
                            "text-xs px-2 py-0.5 rounded-full font-medium shrink-0",
                            ideaStatusMap[idea.status] ?? "bg-gray-100 text-gray-600"
                          )}
                        >
                          {idea.status}
                        </span>
                      </div>
                      {idea.description && (
                        <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                          {idea.description}
                        </p>
                      )}
                      {isAuthenticated && (
                        <div className="flex items-center gap-1 flex-wrap">
                          {idea.convertedToRecommendationId ? (
                            <span className="text-xs text-green-600 flex items-center gap-1">
                              <Zap size={11} />
                              تم التحويل لتوصية
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs gap-1"
                              onClick={() => setConvertingId(idea.id)}
                            >
                              <ArrowRight size={11} />
                              تحويل لتوصية
                            </Button>
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            onClick={() => {
                              setEditingId(idea.id);
                              setEditTitle(idea.title);
                              setEditDesc(idea.description ?? "");
                              setEditStatus(idea.status);
                            }}
                          >
                            <Edit size={12} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => deleteIdea.mutate({ id: idea.id })}
                          >
                            <Trash2 size={12} />
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground glass rounded-2xl">
            <Lightbulb size={48} className="mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">لا توجد أفكار</p>
            <p className="text-sm mt-1">ابدأ بتسجيل أفكارك وابتكاراتك</p>
          </div>
        )}

        {/* Convert Dialog */}
        {convertingId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <Card className="w-full max-w-sm mx-4 glass">
              <CardContent className="p-5 space-y-3">
                <h3 className="font-bold">تحويل الفكرة إلى توصية</h3>
                <p className="text-sm text-muted-foreground">
                  سيتم إنشاء توصية جديدة من هذه الفكرة
                </p>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setConvertingId(null)}>إلغاء</Button>
                  <Button
                    onClick={() => convertToRec.mutate({ ideaId: convertingId })}
                    disabled={convertToRec.isPending}
                  >
                    تحويل
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DhikrLayout>
  );
}
