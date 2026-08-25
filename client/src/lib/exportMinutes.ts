import { renderMinutesTemplatePages } from "./minutesTemplatePages";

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
  recommendations: {
    title: string;
    assignee?: string | null;
    dueDate?: Date | string | null;
    status: string;
  }[];
}

const TEMPLATE_PAGE_ONE = "/manus-storage/minutes-template-1_306d9e70.png";
const TEMPLATE_PAGE_TWO = "/manus-storage/minutes-template-2_8112b4cb.png";
const TEMPLATE_GOLD = "#8a7100";

function escapeHtml(value: string | number | null | undefined) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function fmtDate(date: Date | string) {
  return new Date(date).toLocaleDateString("ar-SA", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
}

function formatRecommendation(recommendation: MinutesData["recommendations"][number]) {
  const details = [
    recommendation.assignee ? `المسؤول: ${recommendation.assignee}` : "",
    recommendation.dueDate ? `تاريخ التسليم: ${new Date(recommendation.dueDate).toLocaleDateString("ar-SA")}` : "",
  ].filter(Boolean);
  return [recommendation.title, details.join(" — ")].filter(Boolean).join(". ");
}

function withoutListMarker(value: string) {
  return value.replace(/^\s*\d+[\s.،-]*/, "").trim();
}

function buildRows(items: string[], emptyLabel: string) {
  if (items.length === 0) return `<div class="template-empty">${escapeHtml(emptyLabel)}</div>`;
  return `<ol>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>`;
}

/**
 * يبني محضراً من صفحتين فوق الكليشة المعتمدة. الخلفية لا تُعاد صياغتها؛
 * تُغطى البيانات النموذجية فقط ثم تُملأ بيانات الاجتماع الحالي في مواضعها.
 */
export function buildMinutesTemplateHTML(data: MinutesData) {
  const { meeting, attendance, agenda, recommendations } = data;
  const meetingNumber = meeting.id ? String(meeting.id) : "—";
  const agendaText = agenda.map((item) => [withoutListMarker(item.title), item.description].filter(Boolean).join(" — "));
  const recommendationsText = recommendations.map(formatRecommendation);
  const notes = meeting.summary?.trim() || "لا توجد ملاحظات مسجلة لهذا الاجتماع.";
  const visibleAttendance = attendance.slice(0, 8);

  return `
    <section class="template-page template-page-one" aria-label="الصفحة الأولى من محضر الاجتماع">
      <div class="meeting-field field-type">${escapeHtml(meeting.type || "—")}</div>
      <div class="meeting-field field-number">${escapeHtml(meetingNumber)}</div>
      <div class="meeting-field field-date">${escapeHtml(`${fmtDate(meeting.date)}${meeting.startTime ? ` — ${meeting.startTime}${meeting.endTime ? ` إلى ${meeting.endTime}` : ""}` : ""}`)}</div>
      <div class="meeting-field field-title">${escapeHtml(meeting.title)}</div>
      <div class="meeting-field field-secretary">${escapeHtml(meeting.secretary || "—")}</div>

      <div class="template-content agenda-content">${buildRows(agendaText, "لا توجد محاور مسجلة.")}</div>
      <div class="template-content results-content">${buildRows(recommendationsText, "لا توجد توصيات مسجلة.")}</div>
      <div class="template-content notes-content">${escapeHtml(notes)}</div>
    </section>

    <section class="template-page template-page-two" aria-label="الصفحة الثانية من محضر الاجتماع">
      <div class="attendance-table">
        ${visibleAttendance.length > 0 ? visibleAttendance.map((attendee, index) => `
          <div class="attendance-row">
            <span class="attendance-index">${index + 1}</span>
            <span class="attendance-name">${escapeHtml(attendee.memberName)}</span>
            <span class="attendance-role">${escapeHtml(attendee.role || `حالة الحضور: ${attendee.status}`)}</span>
            <span class="attendance-signature"></span>
          </div>
        `).join("") : `<div class="attendance-empty">لا يوجد حضور مسجل</div>`}
      </div>
      ${attendance.length > visibleAttendance.length ? `<div class="attendance-overflow">يتابع سجل الحضور: ${attendance.slice(visibleAttendance.length).map((attendee) => escapeHtml(attendee.memberName)).join("، ")}</div>` : ""}
    </section>
  `;
}

function minutesDocumentStyles(pageOneUrl = TEMPLATE_PAGE_ONE, pageTwoUrl = TEMPLATE_PAGE_TWO) {
  return `
    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&display=swap');
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; direction: rtl; }
    body { font-family: "Cairo", Tahoma, Arial, sans-serif; color: #262626; }
    .template-page {
      position: relative;
      width: 794px;
      height: 1123px;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
      background-color: #fff;
      background-repeat: no-repeat;
      background-position: center;
      background-size: 100% 100%;
    }
    .template-page-one { background-image: url('${pageOneUrl}'); }
    .template-page-two { background-image: url('${pageTwoUrl}'); page-break-after: auto; break-after: auto; }
    .meeting-field, .template-content, .attendance-table, .attendance-overflow {
      position: absolute;
      direction: rtl;
      text-align: right;
      background: rgba(255, 255, 255, 0.97);
    }
    .meeting-field {
      right: 190px;
      width: 565px;
      height: 28px;
      padding: 2px 10px;
      font-size: 11px;
      line-height: 23px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .field-type { top: 206px; }
    .field-number { top: 239px; }
    .field-date { top: 272px; }
    .field-title { top: 305px; }
    .field-secretary { top: 338px; }
    .template-content { right: 36px; left: 36px; font-size: 11px; line-height: 1.9; }
    .template-content ol { margin: 0; padding: 0 25px 0 0; }
    .template-content li { margin: 0 0 3px; }
    .template-empty { color: #6b7280; text-align: center; padding-top: 5px; }
    .agenda-content { top: 385px; height: 96px; padding: 3px 12px; }
    .results-content { top: 535px; height: 150px; padding: 3px 12px; }
    .notes-content { top: 763px; height: 80px; padding: 7px 14px; white-space: pre-wrap; }
    .attendance-table { top: 208px; right: 36px; left: 36px; min-height: 130px; background: rgba(255, 255, 255, 0.98); }
    .attendance-row { display: grid; grid-template-columns: 50px 255px 240px 1fr; min-height: 29px; border-bottom: 1px solid #c9c9c9; font-size: 10px; }
    .attendance-row > span { display: flex; align-items: center; padding: 3px 7px; border-left: 1px solid #c9c9c9; }
    .attendance-index { justify-content: center; }
    .attendance-signature { border-left: 0 !important; }
    .attendance-empty { padding: 22px; text-align: center; font-size: 11px; color: #6b7280; }
    .attendance-overflow { top: 360px; right: 44px; left: 44px; font-size: 9px; color: ${TEMPLATE_GOLD}; padding: 4px 8px; }
    @page { size: A4; margin: 0; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  `;
}

export function buildMinutesPrintableDocument(data: MinutesData, pageOneUrl = TEMPLATE_PAGE_ONE, pageTwoUrl = TEMPLATE_PAGE_TWO) {
  return `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8" /><title>محضر-${escapeHtml(data.meeting.title)}</title><style>${minutesDocumentStyles(pageOneUrl, pageTwoUrl)}</style></head><body>${buildMinutesTemplateHTML(data)}</body></html>`;
}

async function assetToArrayBuffer(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("تعذر تحميل خلفية الكليشة");
  return response.arrayBuffer();
}

async function assetToDataUrl(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("تعذر تحميل خلفية الكليشة");
  const blob = await response.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("تعذر تجهيز خلفية الكليشة"));
    reader.readAsDataURL(blob);
  });
}

export async function exportToPDF(data: MinutesData) {
  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) throw new Error("يرجى السماح بالنوافذ المنبثقة لتصدير PDF");

  printWindow.document.write(buildMinutesPrintableDocument(data));
  printWindow.document.close();
  await new Promise((resolve) => setTimeout(resolve, 900));
  await printWindow.document.fonts?.ready;
  printWindow.focus();
  printWindow.print();
}

/** ينشئ ملف DOCX أصلياً مع الكليشة كصورة خلفية وخط Cairo ومحتوى قابل للتعديل. */
export async function buildMinutesWordBlob(data: MinutesData, pageOne: ArrayBuffer, pageTwo: ArrayBuffer) {
  const {
    AlignmentType, Document, Header, HorizontalPositionAlign, HorizontalPositionRelativeFrom,
    ImageRun, Packer, Paragraph, SectionType, Table, TableCell, TableRow, TextRun,
    TextWrappingType, VerticalPositionAlign, VerticalPositionRelativeFrom, WidthType,
  } = await import("docx");

  const pageWidth = 11906;
  const pageHeight = 16838;
  const noBorder = { style: "nil" as any, size: 0, color: "FFFFFF" };
  const paragraph = (text = "", options: { bold?: boolean; size?: number; before?: number; after?: number; alignment?: typeof AlignmentType[keyof typeof AlignmentType] } = {}) => new Paragraph({
    children: text ? [new TextRun({ text, bold: options.bold, size: options.size ?? 18, font: "Cairo" })] : [],
    alignment: options.alignment ?? AlignmentType.RIGHT,
    spacing: { before: options.before ?? 0, after: options.after ?? 50 },
  });
  const transparentCell = (text: string, width: number, bold = false) => new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
    children: [paragraph(text, { bold, size: 17, after: 0 })],
  });
  const templateHeader = (image: ArrayBuffer) => new Header({
    children: [new Paragraph({
      children: [new ImageRun({
        data: image,
        type: "png" as any,
        transformation: { width: 595, height: 842 },
        floating: {
          horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, align: HorizontalPositionAlign.LEFT },
          verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, align: VerticalPositionAlign.TOP },
          behindDocument: true,
          allowOverlap: true,
          wrap: { type: TextWrappingType.NONE },
        },
      })],
      spacing: { after: 0 },
    })],
  });

  const { meeting, attendance, agenda, recommendations } = data;
  const meetingRows = [
    ["نوع الاجتماع", meeting.type || "—"],
    ["رقم الاجتماع", meeting.id ? String(meeting.id) : "—"],
    ["تاريخ الاجتماع", `${fmtDate(meeting.date)}${meeting.startTime ? ` — ${meeting.startTime}${meeting.endTime ? ` إلى ${meeting.endTime}` : ""}` : ""}`],
    ["عنوان الاجتماع", meeting.title],
    ["مقرر الاجتماع", meeting.secretary || "—"],
  ];
  const meetingTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder },
    rows: meetingRows.map(([label, value]) => new TableRow({ children: [transparentCell(label, 2100, true), transparentCell(value, 7800)] })),
  });
  const numbered = (items: string[]) => items.length ? items.map((item, index) => paragraph(`${index + 1}. ${item}`, { size: 17, after: 30 })) : [paragraph("لا توجد بيانات مسجلة.", { size: 17 })];
  const agendaText = agenda.map((item) => [withoutListMarker(item.title), item.description].filter(Boolean).join(" — "));
  const recommendationText = recommendations.map(formatRecommendation);

  const attendanceRows = attendance.length ? attendance.map((attendee, index) => new TableRow({ children: [
    transparentCell(String(index + 1), 500),
    transparentCell(attendee.memberName, 3900),
    transparentCell(attendee.role || `حالة الحضور: ${attendee.status}`, 3400),
    transparentCell("", 2100),
  ] })) : [new TableRow({ children: [transparentCell("", 500), transparentCell("لا يوجد حضور مسجل", 3900), transparentCell("", 3400), transparentCell("", 2100)] })];
  const attendanceTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder },
    rows: attendanceRows,
  });

  const wordDocument = new Document({
    sections: [
      {
        properties: { page: { size: { width: pageWidth, height: pageHeight }, margin: { top: 0, bottom: 0, left: 540, right: 540 } } },
        headers: { default: templateHeader(pageOne) },
        children: [
          paragraph("", { before: 2000, after: 0 }),
          meetingTable,
          paragraph("", { before: 550, after: 0 }),
          ...numbered(agendaText),
          paragraph("", { before: 550, after: 0 }),
          ...numbered(recommendationText),
          paragraph("", { before: 520, after: 0 }),
          paragraph(meeting.summary?.trim() || "لا توجد ملاحظات مسجلة لهذا الاجتماع.", { size: 17 }),
        ],
      },
      {
        properties: { type: SectionType.NEXT_PAGE, page: { size: { width: pageWidth, height: pageHeight }, margin: { top: 0, bottom: 0, left: 540, right: 540 } } },
        headers: { default: templateHeader(pageTwo) },
        children: [paragraph("", { before: 1700, after: 0 }), attendanceTable],
      },
    ],
  });

  return Packer.toBlob(wordDocument);
}

export async function buildMinutesVisualWordBlob(pageOneImage: ArrayBuffer, pageTwoImage: ArrayBuffer) {
  const { AlignmentType, Document, ImageRun, Packer, Paragraph, SectionType } = await import("docx");
  const page = (image: ArrayBuffer, nextPage = false) => ({
    properties: {
      ...(nextPage ? { type: SectionType.NEXT_PAGE } : {}),
      page: { size: { width: 11906, height: 16838 }, margin: { top: 0, bottom: 0, left: 0, right: 0 } },
    },
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 0 },
      children: [new ImageRun({ data: image, type: "png" as any, transformation: { width: 794, height: 1123 } })],
    })],
  });
  const wordDocument = new Document({ sections: [page(pageOneImage), page(pageTwoImage, true)] });
  return Packer.toBlob(wordDocument);
}

/** يحفظ DOCX أصلياً مع الكليشة كصورة خلفية وخط Cairo ومحتوى قابل للتعديل. */
export async function exportToWord(data: MinutesData) {
  const [pageOneDataUrl, pageTwoDataUrl] = await Promise.all([
    assetToDataUrl(TEMPLATE_PAGE_ONE),
    assetToDataUrl(TEMPLATE_PAGE_TWO),
  ]);
  const [pageOneImage, pageTwoImage] = await renderMinutesTemplatePages(data, pageOneDataUrl, pageTwoDataUrl);
  const blob = await buildMinutesVisualWordBlob(pageOneImage, pageTwoImage);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `محضر-${data.meeting.title}-${new Date(data.meeting.date).toLocaleDateString("ar-SA").replace(/\//g, "-")}.docx`;
  link.click();
  URL.revokeObjectURL(url);
}
