import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { MeetingEditorDraft } from "@/lib/meetingEditor";
import { Edit, Save } from "lucide-react";

type MeetingDetailsEditorProps = {
  draft: MeetingEditorDraft;
  isSaving: boolean;
  onChange: (draft: MeetingEditorDraft) => void;
  onCancel: () => void;
  onSave: () => void;
};

export function MeetingDetailsEditor({ draft, isSaving, onChange, onCancel, onSave }: MeetingDetailsEditorProps) {
  return (
    <Card className="glass border-primary/35 shadow-md">
      <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><Edit size={16} className="text-primary" />تعديل بيانات الاجتماع</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Label htmlFor="meeting-title" className="text-xs">عنوان الاجتماع</Label><Input id="meeting-title" value={draft.title} onChange={(event) => onChange({ ...draft, title: event.target.value })} className="mt-1" /></div>
          <div><Label className="text-xs">نوع الاجتماع</Label><Select value={draft.type} onValueChange={(value) => onChange({ ...draft, type: value as MeetingEditorDraft["type"] })}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{["عادي", "طارئ", "دوري", "استثنائي"].map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent></Select></div>
          <div><Label className="text-xs">حالة الاجتماع</Label><Select value={draft.status} onValueChange={(value) => onChange({ ...draft, status: value as MeetingEditorDraft["status"] })}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{["مجدول", "جارٍ", "منتهٍ", "ملغى"].map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="meeting-date" className="text-xs">التاريخ</Label><Input id="meeting-date" type="date" value={draft.date} onChange={(event) => onChange({ ...draft, date: event.target.value })} className="mt-1" /></div>
          <div><Label htmlFor="meeting-secretary" className="text-xs">أمين الاجتماع</Label><Input id="meeting-secretary" value={draft.secretary} onChange={(event) => onChange({ ...draft, secretary: event.target.value })} className="mt-1" /></div>
          <div><Label htmlFor="meeting-start-time" className="text-xs">وقت البداية</Label><Input id="meeting-start-time" type="time" value={draft.startTime} onChange={(event) => onChange({ ...draft, startTime: event.target.value })} className="mt-1" /></div>
          <div><Label htmlFor="meeting-end-time" className="text-xs">وقت النهاية</Label><Input id="meeting-end-time" type="time" value={draft.endTime} onChange={(event) => onChange({ ...draft, endTime: event.target.value })} className="mt-1" /></div>
        </div>
        <div className="flex justify-end gap-2"><Button size="sm" variant="outline" onClick={onCancel}>إلغاء</Button><Button size="sm" onClick={onSave} disabled={isSaving} className="gap-1.5"><Save size={14} />{isSaving ? "جاري الحفظ..." : "حفظ التعديلات"}</Button></div>
      </CardContent>
    </Card>
  );
}
