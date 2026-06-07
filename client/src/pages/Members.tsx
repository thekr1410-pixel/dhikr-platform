import { useAuth } from "@/_core/hooks/useAuth";
import DhikrLayout from "@/components/DhikrLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { Edit, Plus, Save, Trash2, Users, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function Members() {
  const { isAuthenticated, user } = useAuth();
  const utils = trpc.useUtils();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [phone, setPhone] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState("");

  const { data: members, isLoading } = trpc.members.list.useQuery();
  const createMember = trpc.members.create.useMutation({
    onSuccess: () => {
      utils.members.list.invalidate();
      toast.success("تمت إضافة العضو");
      setName(""); setRole(""); setPhone(""); setShowForm(false);
    },
  });
  const updateMember = trpc.members.update.useMutation({
    onSuccess: () => {
      utils.members.list.invalidate();
      toast.success("تم التحديث");
      setEditingId(null);
    },
  });
  const deleteMember = trpc.members.delete.useMutation({
    onSuccess: () => {
      utils.members.list.invalidate();
      toast.success("تم الحذف");
    },
  });

  const isAdmin = user?.role === "admin";

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users size={24} className="text-primary" />
              الأعضاء
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {members?.length ?? 0} عضو نشط
            </p>
          </div>
          {isAdmin && (
            <Button className="gap-2" onClick={() => setShowForm(!showForm)}>
              <Plus size={16} />
              عضو جديد
            </Button>
          )}
        </div>

        {showForm && isAdmin && (
          <Card className="glass border-primary/30">
            <CardContent className="p-4 space-y-3">
              <h3 className="font-semibold text-sm">إضافة عضو جديد</h3>
              <div className="grid grid-cols-2 gap-3">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم *" />
                <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="المنصب / الدور" />
              </div>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="رقم الجوال" />
              <div className="flex gap-2 justify-end">
                <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>إلغاء</Button>
                <Button
                  size="sm"
                  onClick={() => {
                    if (!name.trim()) { toast.error("يرجى إدخال الاسم"); return; }
                    createMember.mutate({ name, role: role || undefined, phone: phone || undefined });
                  }}
                  disabled={createMember.isPending}
                >
                  <Save size={14} className="ml-1" />
                  حفظ
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : members && members.length > 0 ? (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3 animate-stagger">
            {members.map((member) => (
              <Card key={member.id} className="glass border-border/50">
                <CardContent className="p-4">
                  {editingId === member.id ? (
                    <div className="space-y-2">
                      <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="الاسم" />
                      <Input value={editRole} onChange={(e) => setEditRole(e.target.value)} placeholder="المنصب" />
                      <div className="flex gap-2 justify-end">
                        <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>إلغاء</Button>
                        <Button
                          size="sm"
                          onClick={() => updateMember.mutate({ id: member.id, name: editName, role: editRole || undefined })}
                          disabled={updateMember.isPending}
                        >
                          حفظ
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <span className="font-bold text-primary">{member.name.charAt(0)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate">{member.name}</p>
                        {member.role && (
                          <p className="text-xs text-muted-foreground truncate">{member.role}</p>
                        )}
                      </div>
                      {isAdmin && (
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            onClick={() => { setEditingId(member.id); setEditName(member.name); setEditRole(member.role ?? ""); }}
                          >
                            <Edit size={12} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => deleteMember.mutate({ id: member.id })}
                          >
                            <Trash2 size={12} />
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground glass rounded-2xl">
            <Users size={48} className="mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">لا يوجد أعضاء</p>
            {isAdmin && <p className="text-sm mt-1">ابدأ بإضافة أعضاء الجمعية</p>}
          </div>
        )}
      </div>
    </DhikrLayout>
  );
}
