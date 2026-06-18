import { useAuth } from "@/_core/hooks/useAuth";
import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { AlertTriangle, ArrowLeft, FileText, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Link, useLocation } from "wouter";
import { getLoginUrl } from "@/const";

export default function NewRecommendation() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignee, setAssignee] = useState("");
  const [assigneeOther, setAssigneeOther] = useState("");
  const REC_ASSIGNEES = ["عبدالله ناصر الشهري", "عبدالله زاهر الشهري"] as const;
  const [dueDate, setDueDate] = useState("");

  const { data: similar } = trpc.recommendations.checkSimilar.useQuery(
    { title },
    { enabled: title.length >= 3 }
  );

  const createRec = trpc.recommendations.create.useMutation({
    onSuccess: (result) => {
      utils.recommendations.list.invalidate();
      utils.dashboard.stats.invalidate();
      toast.success("تمت إضافة التوصية");
      navigate("/recommendations");
    },
  });

  if (!isAuthenticated) {
    return (
      <DhikrLayout>
        <div className="text-center py-16">
          <p className="text-muted-foreground mb-4">يجب تسجيل الدخول</p>
          <a href={getLoginUrl()}>
            <Button>تسجيل الدخول</Button>
          </a>
        </div>
      </DhikrLayout>
    );
  }

  const handleSubmit = () => {
    if (!title.trim()) { toast.error("يرجى إدخال عنوان التوصية"); return; }
    createRec.mutate({
      title,
      description: description || undefined,
      assignee: assignee || undefined,
      dueDate: dueDate || undefined,
    });
  };

  return (
    <DhikrLayout>
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <Link href="/recommendations">
            <a className="p-2 rounded-lg hover:bg-muted transition-colors">
              <ArrowLeft size={18} />
            </a>
          </Link>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <FileText size={20} className="text-primary" />
              توصية جديدة
            </h1>
          </div>
        </div>

        <Card className="glass border-border/50">
          <CardContent className="p-5 space-y-4">
            <div>
              <Label>عنوان التوصية *</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="أدخل عنوان التوصية"
                className="mt-1"
              />
            </div>

            {/* Similar Recommendations Warning */}
            {similar && similar.length > 0 && (
              <div className="p-3 rounded-xl bg-yellow-50 border border-yellow-200">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={16} className="text-yellow-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-yellow-800">
                      تم طرح توصية مشابهة سابقاً
                    </p>
                    <div className="mt-1 space-y-1">
                      {similar.map((s) => (
                        <Link key={s.id} href={`/recommendations/${s.id}`}>
                          <a className="text-xs text-yellow-700 hover:text-yellow-900 underline block">
                            {s.title}
                          </a>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div>
              <Label>الوصف</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="وصف مختصر للتوصية"
                rows={3}
                className="mt-1 resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>المسؤول عن التنفيذ</Label>
                <div className="mt-1 space-y-1">
                  <Select
                    value={REC_ASSIGNEES.includes(assignee as any) ? assignee : (assignee === "" ? "__none__" : "__other__")}
                    onValueChange={(v) => {
                      if (v === "__none__") { setAssignee(""); setAssigneeOther(""); }
                      else if (v === "__other__") { setAssignee(""); }
                      else { setAssignee(v); setAssigneeOther(""); }
                    }}
                  >
                    <SelectTrigger className="text-sm"><SelectValue placeholder="اختر المسؤول..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">— بدون مسؤول</SelectItem>
                      <SelectItem value="عبدالله ناصر الشهري">عبدالله ناصر الشهري</SelectItem>
                      <SelectItem value="عبدالله زاهر الشهري">عبدالله زاهر الشهري</SelectItem>
                      <SelectItem value="__other__">✏️ أخرى (كتابة اسم)</SelectItem>
                    </SelectContent>
                  </Select>
                  {!REC_ASSIGNEES.includes(assignee as any) && assignee !== "" && (
                    <Input
                      value={assignee}
                      onChange={(e) => setAssignee(e.target.value)}
                      placeholder="اكتب اسم المسؤول"
                      className="text-sm"
                      autoFocus
                    />
                  )}
                  {!REC_ASSIGNEES.includes(assignee as any) && assignee === "" && (
                    <Input
                      value={assigneeOther}
                      onChange={(e) => { setAssigneeOther(e.target.value); setAssignee(e.target.value); }}
                      placeholder="اكتب اسم المسؤول"
                      className="text-sm"
                    />
                  )}
                </div>
              </div>
              <div>
                <Label>تاريخ التسليم</Label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
            <div className="flex gap-3 justify-end pt-2">
              <Link href="/recommendations">
                <Button variant="outline">إلغاء</Button>
              </Link>
              <Button onClick={handleSubmit} disabled={createRec.isPending} className="gap-2">
                <Save size={16} />
                {createRec.isPending ? "جاري الحفظ..." : "حفظ التوصية"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DhikrLayout>
  );
}
