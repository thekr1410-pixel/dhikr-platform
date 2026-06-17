import jsPDF from "jspdf";
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, HeadingLevel, ImageRun,
} from "docx";

// ─── shared data shape ───────────────────────────────────────────────────────
export interface MinutesData {
  meeting: {
    title: string;
    date: Date | string;
    startTime?: string | null;
    endTime?: string | null;
    secretary?: string | null;
    type: string;
    status: string;
    summary?: string | null;
  };
  attendance: { memberName: string; status: string }[];
  agenda: { title: string; description?: string | null }[];
  recommendations: {
    title: string;
    assignee?: string | null;
    dueDate?: Date | string | null;
    status: string;
  }[];
}

// ─── helpers ─────────────────────────────────────────────────────────────────
function fmtDate(d: Date | string) {
  return new Date(d).toLocaleDateString("ar-SA", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
}

// Fetch image as base64 ArrayBuffer
async function fetchImageAsBuffer(url: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

// ─── PDF export ──────────────────────────────────────────────────────────────
export async function exportToPDF(data: MinutesData) {
  const { meeting, attendance, agenda, recommendations } = data;

  // Use landscape A4 for more width
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 20;
  let y = margin;

  // ── Header background ──
  doc.setFillColor(15, 80, 60); // dark teal
  doc.rect(0, 0, pageW, 42, "F");

  // ── Logos ──
  const logoUrl = "/manus-storage/dhikr-platform-logo_38b47890.webp";
  const jamiaUrl = "/manus-storage/dhikr-logo_8a42e3e4.webp";

  const [logoBuf, jamiaBuf] = await Promise.all([
    fetchImageAsBuffer(logoUrl),
    fetchImageAsBuffer(jamiaUrl),
  ]);

  if (logoBuf) {
    try {
      doc.addImage(new Uint8Array(logoBuf), "WEBP", pageW - 48, 4, 34, 34);
    } catch { /* skip if format unsupported */ }
  }
  if (jamiaBuf) {
    try {
      doc.addImage(new Uint8Array(jamiaBuf), "WEBP", 14, 4, 34, 34);
    } catch { /* skip */ }
  }

  // ── Header text ──
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("محضر اجتماع", pageW / 2, 16, { align: "center" });
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text("مدوّنة ذِكر — منظومة متكاملة لصناعة الإنجاز المؤسسي", pageW / 2, 25, { align: "center" });
  doc.setFontSize(9);
  doc.text("جمعية ذِكر لتحفيظ القرآن الكريم", pageW / 2, 33, { align: "center" });

  y = 52;
  doc.setTextColor(30, 30, 30);

  // ── Section helper ──
  const section = (title: string) => {
    if (y > pageH - 30) { doc.addPage(); y = margin; }
    doc.setFillColor(15, 80, 60);
    doc.roundedRect(margin, y, pageW - margin * 2, 8, 2, 2, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(title, pageW - margin - 3, y + 5.5, { align: "right" });
    doc.setTextColor(30, 30, 30);
    doc.setFont("helvetica", "normal");
    y += 12;
  };

  const line = (text: string, indent = 0) => {
    if (y > pageH - 15) { doc.addPage(); y = margin; }
    doc.setFontSize(9);
    doc.text(text, pageW - margin - indent, y, { align: "right" });
    y += 6;
  };

  // ── Meeting info ──
  section("بيانات الاجتماع");
  line(`الاجتماع: ${meeting.title}`);
  line(`التاريخ: ${fmtDate(meeting.date)}`);
  if (meeting.startTime) line(`الوقت: ${meeting.startTime}${meeting.endTime ? ` - ${meeting.endTime}` : ""}`);
  if (meeting.secretary) line(`المقرر: ${meeting.secretary}`);
  line(`النوع: ${meeting.type}   |   الحالة: ${meeting.status}`);
  y += 3;

  // ── Attendance ──
  section(`الحضور (${attendance.filter(a => a.status === "حاضر").length}/${attendance.length})`);
  attendance.forEach((a) => {
    const dot = a.status === "حاضر" ? "●" : "○";
    line(`${dot}  ${a.memberName}  —  ${a.status}`, 0);
  });
  y += 3;

  // ── Agenda ──
  if (agenda.length > 0) {
    section("محاور الاجتماع");
    agenda.forEach((item, i) => {
      line(`${i + 1}. ${item.title}`);
      if (item.description) line(`    ${item.description}`, 4);
    });
    y += 3;
  }

  // ── Recommendations ──
  if (recommendations.length > 0) {
    section("التوصيات");
    recommendations.forEach((r, i) => {
      line(`${i + 1}. ${r.title}`);
      if (r.assignee) line(`    المسؤول: ${r.assignee}`, 4);
      if (r.dueDate) line(`    الاستحقاق: ${new Date(r.dueDate).toLocaleDateString("ar-SA")}`, 4);
      line(`    الحالة: ${r.status}`, 4);
      y += 1;
    });
    y += 3;
  }

  // ── Summary ──
  if (meeting.summary) {
    section("ملخص الاجتماع");
    const lines = meeting.summary.split("\n");
    lines.forEach((l) => line(l));
  }

  // ── Footer on each page ──
  const totalPages = (doc.internal as any).getNumberOfPages?.() ?? 1;
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFillColor(240, 245, 243);
    doc.rect(0, pageH - 10, pageW, 10, "F");
    doc.setFontSize(7);
    doc.setTextColor(100, 100, 100);
    doc.text(`صفحة ${p} من ${totalPages}`, pageW / 2, pageH - 3.5, { align: "center" });
    doc.text("مدوّنة ذِكر — dhikrplat.xyz", margin, pageH - 3.5);
    doc.text(new Date().toLocaleDateString("ar-SA"), pageW - margin, pageH - 3.5, { align: "right" });
  }

  const fileName = `محضر-${meeting.title}-${new Date(meeting.date).toLocaleDateString("ar-SA").replace(/\//g, "-")}.pdf`;
  doc.save(fileName);
}

// ─── Word export ─────────────────────────────────────────────────────────────
export async function exportToWord(data: MinutesData) {
  const { meeting, attendance, agenda, recommendations } = data;

  // Fetch logos as buffers for embedding
  const [logoBuf, jamiaBuf] = await Promise.all([
    fetchImageAsBuffer("/manus-storage/dhikr-platform-logo_38b47890.webp"),
    fetchImageAsBuffer("/manus-storage/dhikr-logo_8a42e3e4.webp"),
  ]);

  const tealColor = "0F503C";
  const lightGray = "F0F5F3";

  const heading = (text: string) =>
    new Paragraph({
      children: [new TextRun({ text, bold: true, color: "FFFFFF", size: 22 })],
      shading: { fill: tealColor, type: "clear" as any },
      alignment: AlignmentType.RIGHT,
      spacing: { before: 200, after: 100 },
    });

  const body = (text: string, bold = false) =>
    new Paragraph({
      children: [new TextRun({ text, bold, size: 20 })],
      alignment: AlignmentType.RIGHT,
      spacing: { after: 60 },
    });

  const divider = () =>
    new Paragraph({
      border: { bottom: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" } },
      spacing: { before: 100, after: 100 },
      children: [],
    });

  const children: any[] = [];

  // ── Header logos row ──
  const logoImages: any[] = [];
  if (logoBuf) {
    logoImages.push(new ImageRun({ data: logoBuf, transformation: { width: 100, height: 50 }, type: "webp" as any }));
  }
  if (jamiaBuf) {
    logoImages.push(new ImageRun({ data: jamiaBuf, transformation: { width: 50, height: 50 }, type: "webp" as any }));
  }

  if (logoImages.length > 0) {
    children.push(new Paragraph({
      children: logoImages,
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
    }));
  }

  // ── Title block ──
  children.push(new Paragraph({
    children: [new TextRun({ text: "محضر اجتماع", bold: true, size: 32, color: tealColor })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 80 },
  }));
  children.push(new Paragraph({
    children: [new TextRun({ text: "مدوّنة ذِكر — منظومة متكاملة لصناعة الإنجاز المؤسسي ومتابعته وتوثيقه", size: 18, color: "555555" })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 40 },
  }));
  children.push(new Paragraph({
    children: [new TextRun({ text: "جمعية ذِكر لتحفيظ القرآن الكريم", size: 16, color: "888888" })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 200 },
  }));

  // ── Meeting info ──
  children.push(heading("بيانات الاجتماع"));
  children.push(body(`الاجتماع: ${meeting.title}`, true));
  children.push(body(`التاريخ: ${fmtDate(meeting.date)}`));
  if (meeting.startTime) children.push(body(`الوقت: ${meeting.startTime}${meeting.endTime ? ` - ${meeting.endTime}` : ""}`));
  if (meeting.secretary) children.push(body(`المقرر: ${meeting.secretary}`));
  children.push(body(`النوع: ${meeting.type}   |   الحالة: ${meeting.status}`));
  children.push(divider());

  // ── Attendance table ──
  children.push(heading(`الحضور (${attendance.filter(a => a.status === "حاضر").length}/${attendance.length})`));
  if (attendance.length > 0) {
    children.push(new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "الحالة", bold: true, size: 18 })], alignment: AlignmentType.CENTER })], shading: { fill: lightGray, type: "clear" as any } }),
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "الاسم", bold: true, size: 18 })], alignment: AlignmentType.RIGHT })], shading: { fill: lightGray, type: "clear" as any } }),
          ],
        }),
        ...attendance.map((a) => new TableRow({
          children: [
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: a.status, size: 18 })], alignment: AlignmentType.CENTER })] }),
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: a.memberName, size: 18 })], alignment: AlignmentType.RIGHT })] }),
          ],
        })),
      ],
    }));
  }
  children.push(divider());

  // ── Agenda ──
  if (agenda.length > 0) {
    children.push(heading("محاور الاجتماع"));
    agenda.forEach((item, i) => {
      children.push(body(`${i + 1}. ${item.title}`, true));
      if (item.description) children.push(body(`    ${item.description}`));
    });
    children.push(divider());
  }

  // ── Recommendations ──
  if (recommendations.length > 0) {
    children.push(heading("التوصيات"));
    recommendations.forEach((r, i) => {
      children.push(body(`${i + 1}. ${r.title}`, true));
      if (r.assignee) children.push(body(`    المسؤول: ${r.assignee}`));
      if (r.dueDate) children.push(body(`    الاستحقاق: ${new Date(r.dueDate).toLocaleDateString("ar-SA")}`));
      children.push(body(`    الحالة: ${r.status}`));
    });
    children.push(divider());
  }

  // ── Summary ──
  if (meeting.summary) {
    children.push(heading("ملخص الاجتماع"));
    meeting.summary.split("\n").forEach((l) => children.push(body(l)));
    children.push(divider());
  }

  // ── Footer ──
  children.push(new Paragraph({
    children: [new TextRun({ text: `تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}   |   مدوّنة ذِكر — dhikrplat.xyz`, size: 16, color: "888888" })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 300 },
  }));

  const doc = new Document({
    sections: [{
      properties: { page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } } },
      children,
    }],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `محضر-${meeting.title}-${new Date(meeting.date).toLocaleDateString("ar-SA").replace(/\//g, "-")}.docx`;
  a.click();
  URL.revokeObjectURL(url);
}
