import {
  AlignmentType, BorderStyle, Document, ImageRun, Packer, Paragraph,
  Table, TableCell, TableRow, TextRun, WidthType,
} from "docx";

export interface MinutesData {
  meeting: {
    id?: number;
    title: string;
    date: Date | string;
    startTime?: string | null;
    endTime?: string | null;
    secretary?: string | null;
    type: string;
    status: string;
    summary?: string | null;
  };
  attendance: { memberName: string; status: string; role?: string | null }[];
  agenda: { title: string; description?: string | null }[];
  recommendations: { title: string; assignee?: string | null; dueDate?: Date | string | null; status: string }[];
}

const PLATFORM_LOGO = "/manus-storage/dhikr-platform-logo_38b47890.webp";
const ASSOCIATION_LOGO = "/manus-storage/dhikr-logo_8a42e3e4.webp";
const TEAL = "#0f503c";

function escapeHtml(value: string | number | null | undefined) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDate(value: Date | string) {
  return new Date(value).toLocaleDateString("ar-SA", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

function recommendationDetails(item: MinutesData["recommendations"][number]) {
  return [
    item.assignee ? `المسؤول: ${item.assignee}` : "",
    item.dueDate ? `تاريخ التسليم: ${new Date(item.dueDate).toLocaleDateString("ar-SA")}` : "",
    `الحالة: ${item.status}`,
  ].filter(Boolean).join(" — ");
}

/** هوية محضر مدوّنة ذِكر الأولى قبل اعتماد كليشة الجمعية. */
export function buildMinutesIdentityHTML(data: MinutesData) {
  const { meeting, attendance, agenda, recommendations } = data;
  const attendanceRows = attendance.length
    ? attendance.map((person) => `<tr><td>${escapeHtml(person.status)}</td><td>${escapeHtml(person.memberName)}</td></tr>`).join("")
    : `<tr><td colspan="2" class="empty">لا يوجد حضور مسجل</td></tr>`;
  const list = (items: string[], empty: string) => items.length
    ? `<ol>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>`
    : `<p class="empty">${escapeHtml(empty)}</p>`;
  const agendaItems = agenda.map((item) => [item.title, item.description].filter(Boolean).join(" — "));
  const recommendationItems = recommendations.map((item) => `${item.title}. ${recommendationDetails(item)}`);
  const time = meeting.startTime ? `${meeting.startTime}${meeting.endTime ? ` — ${meeting.endTime}` : ""}` : "—";

  return `
    <article class="minutes" dir="rtl">
      <header class="minutes-header">
        <img class="platform-logo" src="${PLATFORM_LOGO}" alt="شعار مدوّنة ذِكر" />
        <div class="header-copy">
          <h1>محضر اجتماع</h1>
          <p>مدوّنة ذِكر — منظومة متكاملة لصناعة الإنجاز المؤسسي ومتابعته وتوثيقه</p>
          <span>جمعية ذِكر لتحفيظ القرآن الكريم</span>
        </div>
        <img class="association-logo" src="${ASSOCIATION_LOGO}" alt="شعار الجمعية" />
      </header>

      <section>
        <h2>بيانات الاجتماع</h2>
        <dl class="meeting-data">
          <div><dt>الاجتماع</dt><dd>${escapeHtml(meeting.title)}</dd></div>
          <div><dt>التاريخ</dt><dd>${escapeHtml(formatDate(meeting.date))}</dd></div>
          <div><dt>الوقت</dt><dd>${escapeHtml(time)}</dd></div>
          ${meeting.secretary ? `<div><dt>المقرر</dt><dd>${escapeHtml(meeting.secretary)}</dd></div>` : ""}
          <div><dt>النوع والحالة</dt><dd>${escapeHtml(`${meeting.type} — ${meeting.status}`)}</dd></div>
        </dl>
      </section>

      <section>
        <h2>الحضور <span>(${attendance.filter((person) => person.status === "حاضر").length}/${attendance.length})</span></h2>
        <table><thead><tr><th>الاسم</th><th>الحالة</th></tr></thead><tbody>${attendanceRows}</tbody></table>
      </section>

      <section><h2>محاور الاجتماع</h2>${list(agendaItems, "لا توجد محاور مسجلة")}</section>
      <section><h2>التوصيات</h2>${list(recommendationItems, "لا توجد توصيات مسجلة")}</section>
      <section><h2>ملخص الاجتماع</h2><p class="summary">${escapeHtml(meeting.summary?.trim() || "لا توجد ملاحظات مسجلة لهذا الاجتماع.")}</p></section>
      <footer><span>مدوّنة ذِكر — dhikrplat.xyz</span><span>تاريخ الطباعة: ${escapeHtml(new Date().toLocaleDateString("ar-SA"))}</span></footer>
    </article>`;
}

function identityStyles() {
  return `
    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&display=swap');
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; direction: rtl; }
    body { font-family: Cairo, Tahoma, Arial, sans-serif; color: #18241f; }
    .minutes { width: 210mm; min-height: 297mm; margin: 0 auto; padding: 0 15mm 15mm; }
    .minutes-header { margin: 0 -15mm 12mm; min-height: 46mm; padding: 7mm 15mm; background: ${TEAL}; color: #fff; display: grid; grid-template-columns: 35mm 1fr 35mm; align-items: center; gap: 5mm; text-align: center; }
    .minutes-header img { max-width: 31mm; max-height: 31mm; object-fit: contain; background: rgba(255,255,255,.94); border-radius: 4mm; padding: 2mm; }
    .platform-logo { justify-self: end; } .association-logo { justify-self: start; }
    .header-copy h1 { margin: 0 0 1mm; font-size: 21pt; line-height: 1.25; }
    .header-copy p { margin: 0 0 1mm; font-size: 10pt; font-weight: 600; } .header-copy span { font-size: 8.5pt; opacity: .88; }
    section { margin: 0 0 7mm; break-inside: avoid; } h2 { margin: 0 0 3mm; padding: 2.3mm 4mm; background: ${TEAL}; color: #fff; border-radius: 2mm; font-size: 12pt; } h2 span { font-size: 9pt; font-weight: 500; }
    .meeting-data { margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 2mm; } .meeting-data div { display: grid; grid-template-columns: 29mm 1fr; border: 1px solid #d4ddd8; border-radius: 1.5mm; overflow: hidden; } dt { padding: 2mm 3mm; background: #edf4f0; font-weight: 700; font-size: 9.5pt; } dd { margin: 0; padding: 2mm 3mm; font-size: 9.5pt; }
    table { width: 100%; border-collapse: collapse; font-size: 9.5pt; } th, td { border: 1px solid #d4ddd8; padding: 2.2mm 3mm; text-align: right; } th { background: #edf4f0; color: ${TEAL}; font-weight: 700; } td:first-child, th:first-child { width: 72%; } .empty { color: #68746d; text-align: center; }
    ol { margin: 0; padding: 0 7mm 0 0; } li { padding: 1.2mm 0; line-height: 1.8; font-size: 10pt; } .summary { margin: 0; padding: 3mm 4mm; min-height: 18mm; border: 1px solid #d4ddd8; border-radius: 2mm; white-space: pre-wrap; font-size: 10pt; line-height: 1.9; }
    footer { margin-top: 12mm; padding-top: 3mm; border-top: 1px solid #d4ddd8; display: flex; justify-content: space-between; color: #65736b; font-size: 8pt; }
    @page { size: A4; margin: 0; } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .minutes { margin: 0; } }
  `;
}

export function buildMinutesIdentityPrintableDocument(data: MinutesData, origin = window.location.origin) {
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8" /><base href="${origin}/" /><title>محضر-${escapeHtml(data.meeting.title)}</title><style>${identityStyles()}</style></head><body>${buildMinutesIdentityHTML(data)}</body></html>`;
}

export async function exportToPDF(data: MinutesData) {
  const printWindow = window.open("", "_blank", "width=980,height=760");
  if (!printWindow) throw new Error("يرجى السماح بالنوافذ المنبثقة لتصدير PDF");
  printWindow.document.write(buildMinutesIdentityPrintableDocument(data));
  printWindow.document.close();
  await new Promise((resolve) => setTimeout(resolve, 900));
  await printWindow.document.fonts?.ready;
  printWindow.focus();
  printWindow.print();
}

async function fetchImage(url: string) {
  try { const response = await fetch(url); return response.ok ? await response.arrayBuffer() : null; } catch { return null; }
}

export async function buildMinutesIdentityWordBlob(data: MinutesData, platformLogo: ArrayBuffer | null, associationLogo: ArrayBuffer | null) {
  const heading = (text: string) => new Paragraph({ children: [new TextRun({ text, bold: true, color: "FFFFFF", size: 22, font: "Cairo" })], shading: { fill: "0F503C", type: "clear" as any }, alignment: AlignmentType.RIGHT, spacing: { before: 180, after: 80 } });
  const body = (text: string, bold = false) => new Paragraph({ children: [new TextRun({ text, bold, size: 19, font: "Cairo" })], alignment: AlignmentType.RIGHT, spacing: { after: 45 } });
  const divider = () => new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 1, color: "D4DDD8" } }, spacing: { before: 80, after: 80 }, children: [] });
  const children: (Paragraph | Table)[] = [];
  const logos: ImageRun[] = [];
  if (platformLogo) logos.push(new ImageRun({ data: platformLogo, type: "webp" as any, transformation: { width: 96, height: 50 } }));
  if (associationLogo) logos.push(new ImageRun({ data: associationLogo, type: "webp" as any, transformation: { width: 52, height: 50 } }));
  if (logos.length) children.push(new Paragraph({ children: logos, alignment: AlignmentType.CENTER, spacing: { after: 80 } }));
  children.push(new Paragraph({ children: [new TextRun({ text: "محضر اجتماع", bold: true, size: 32, color: "0F503C", font: "Cairo" })], alignment: AlignmentType.CENTER, spacing: { after: 45 } }));
  children.push(new Paragraph({ children: [new TextRun({ text: "مدوّنة ذِكر — منظومة متكاملة لصناعة الإنجاز المؤسسي ومتابعته وتوثيقه", size: 17, color: "52645b", font: "Cairo" })], alignment: AlignmentType.CENTER, spacing: { after: 150 } }));
  children.push(heading("بيانات الاجتماع"));
  children.push(body(`الاجتماع: ${data.meeting.title}`, true));
  children.push(body(`التاريخ: ${formatDate(data.meeting.date)}`));
  if (data.meeting.startTime) children.push(body(`الوقت: ${data.meeting.startTime}${data.meeting.endTime ? ` — ${data.meeting.endTime}` : ""}`));
  if (data.meeting.secretary) children.push(body(`المقرر: ${data.meeting.secretary}`));
  children.push(body(`النوع: ${data.meeting.type} — الحالة: ${data.meeting.status}`));
  children.push(divider());
  children.push(heading(`الحضور (${data.attendance.filter((person) => person.status === "حاضر").length}/${data.attendance.length})`));
  children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [
    new TableRow({ children: [new TableCell({ shading: { fill: "EDF4F0", type: "clear" as any }, children: [body("الاسم", true)] }), new TableCell({ shading: { fill: "EDF4F0", type: "clear" as any }, children: [body("الحالة", true)] })] }),
    ...data.attendance.map((person) => new TableRow({ children: [new TableCell({ children: [body(person.memberName)] }), new TableCell({ children: [body(person.status)] })] })),
  ] }));
  if (data.agenda.length) { children.push(heading("محاور الاجتماع")); data.agenda.forEach((item, index) => { children.push(body(`${index + 1}. ${item.title}`, true)); if (item.description) children.push(body(item.description)); }); }
  if (data.recommendations.length) { children.push(heading("التوصيات")); data.recommendations.forEach((item, index) => children.push(body(`${index + 1}. ${item.title} — ${recommendationDetails(item)}`))); }
  children.push(heading("ملخص الاجتماع")); children.push(body(data.meeting.summary?.trim() || "لا توجد ملاحظات مسجلة لهذا الاجتماع."));
  children.push(divider()); children.push(new Paragraph({ children: [new TextRun({ text: `مدوّنة ذِكر — dhikrplat.xyz | تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}`, size: 15, color: "65736B", font: "Cairo" })], alignment: AlignmentType.CENTER, spacing: { before: 180 } }));
  const wordDocument = new Document({ sections: [{ properties: { page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } } }, children }] });
  return Packer.toBlob(wordDocument);
}

export async function exportToWord(data: MinutesData) {
  const [platformLogo, associationLogo] = await Promise.all([fetchImage(PLATFORM_LOGO), fetchImage(ASSOCIATION_LOGO)]);
  const blob = await buildMinutesIdentityWordBlob(data, platformLogo, associationLogo);
  const url = URL.createObjectURL(blob); const link = window.document.createElement("a"); link.href = url;
  link.download = `محضر-${data.meeting.title}-${new Date(data.meeting.date).toLocaleDateString("ar-SA").replace(/\//g, "-")}.docx`;
  link.click(); URL.revokeObjectURL(url);
}
