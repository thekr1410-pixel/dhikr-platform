import jsPDF from "jspdf";
import html2canvas from "html2canvas";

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

function fmtDate(d: Date | string) {
  return new Date(d).toLocaleDateString("ar-SA", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
}

const statusColor: Record<string, string> = {
  "حاضر": "#16a34a",
  "معتذر": "#d97706",
  "غائب": "#dc2626",
  "منجزة": "#16a34a",
  "جاري التنفيذ": "#2563eb",
  "لم يبدأ": "#6b7280",
  "متأخرة": "#dc2626",
  "في الانتظار": "#7c3aed",
  "ملغاة": "#6b7280",
};

// Convert image URL to base64 dataURL to avoid CORS/canvas tainting
async function imageToDataURL(url: string): Promise<string> {
  try {
    const res = await fetch(url);
    if (!res.ok) return "";
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve("");
      reader.readAsDataURL(blob);
    });
  } catch {
    return "";
  }
}

// Build the HTML string for the minutes
function buildMinutesHTML(data: MinutesData, logoDataURL: string, jamiaDataURL: string): string {
  const { meeting, attendance, agenda, recommendations } = data;
  const presentCount = attendance.filter(a => a.status === "حاضر").length;

  const logoUrl = logoDataURL || "";
  const jamiaUrl = jamiaDataURL || "";

  const attendanceRows = attendance.map(a => `
    <tr>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${a.memberName}</td>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e7eb;text-align:center;">
        <span style="color:${statusColor[a.status] ?? "#374151"};font-weight:600;">${a.status}</span>
      </td>
    </tr>
  `).join("");

  const agendaItems = agenda.map((item, i) => `
    <div style="margin-bottom:10px;padding:10px 14px;background:#f9fafb;border-radius:8px;border-right:3px solid #0f503c;">
      <div style="font-weight:700;color:#0f503c;">${i + 1}. ${item.title}</div>
      ${item.description ? `<div style="color:#6b7280;font-size:13px;margin-top:4px;">${item.description}</div>` : ""}
    </div>
  `).join("");

  const recItems = recommendations.map((r, i) => `
    <div style="margin-bottom:10px;padding:10px 14px;background:#f9fafb;border-radius:8px;border-right:3px solid #2563eb;">
      <div style="font-weight:700;color:#1e3a8a;">${i + 1}. ${r.title}</div>
      <div style="display:flex;gap:16px;margin-top:6px;flex-wrap:wrap;">
        ${r.assignee ? `<span style="font-size:12px;color:#374151;">👤 ${r.assignee}</span>` : ""}
        ${r.dueDate ? `<span style="font-size:12px;color:#374151;">📅 ${new Date(r.dueDate).toLocaleDateString("ar-SA")}</span>` : ""}
        <span style="font-size:12px;font-weight:600;color:${statusColor[r.status] ?? "#374151"};">● ${r.status}</span>
      </div>
    </div>
  `).join("");

  return `
    <div id="minutes-print" style="
      font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
      direction: rtl;
      width: 794px;
      background: #ffffff;
      color: #1f2937;
      font-size: 14px;
      line-height: 1.6;
    ">
      <!-- Header -->
      <div style="background:linear-gradient(135deg,#0f503c,#1a7a5e);padding:24px 32px;display:flex;align-items:center;justify-content:space-between;">
        <img src="${jamiaUrl}" style="height:70px;width:auto;object-fit:contain;" crossorigin="anonymous" />
        <div style="text-align:center;flex:1;">
          <div style="color:#ffffff;font-size:22px;font-weight:800;margin-bottom:4px;">محضر اجتماع</div>
          <div style="color:#a7f3d0;font-size:13px;">مدوّنة ذِكر — منظومة متكاملة لصناعة الإنجاز المؤسسي ومتابعته وتوثيقه</div>
          <div style="color:#6ee7b7;font-size:12px;margin-top:2px;">جمعية ذِكر لتحفيظ القرآن الكريم</div>
        </div>
        <img src="${logoUrl}" style="height:70px;width:auto;object-fit:contain;" crossorigin="anonymous" />
      </div>

      <div style="padding:28px 32px;">

        <!-- Meeting Info -->
        <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:16px 20px;margin-bottom:20px;">
          <div style="font-size:16px;font-weight:800;color:#0f503c;margin-bottom:12px;border-bottom:2px solid #bbf7d0;padding-bottom:8px;">بيانات الاجتماع</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div><span style="color:#6b7280;font-size:12px;">اسم الاجتماع</span><div style="font-weight:700;">${meeting.title}</div></div>
            <div><span style="color:#6b7280;font-size:12px;">التاريخ</span><div style="font-weight:700;">${fmtDate(meeting.date)}</div></div>
            ${meeting.startTime ? `<div><span style="color:#6b7280;font-size:12px;">الوقت</span><div style="font-weight:700;">${meeting.startTime}${meeting.endTime ? ` - ${meeting.endTime}` : ""}</div></div>` : ""}
            ${meeting.secretary ? `<div><span style="color:#6b7280;font-size:12px;">المقرر</span><div style="font-weight:700;">${meeting.secretary}</div></div>` : ""}
            <div><span style="color:#6b7280;font-size:12px;">النوع</span><div style="font-weight:700;">${meeting.type}</div></div>
            <div><span style="color:#6b7280;font-size:12px;">الحالة</span><div style="font-weight:700;">${meeting.status}</div></div>
          </div>
        </div>

        <!-- Attendance -->
        <div style="margin-bottom:20px;">
          <div style="font-size:15px;font-weight:800;color:#0f503c;margin-bottom:10px;display:flex;align-items:center;gap:8px;">
            <span style="background:#0f503c;color:#fff;border-radius:6px;padding:2px 10px;font-size:13px;">الحضور</span>
            <span style="font-size:12px;color:#6b7280;">${presentCount} حاضر من ${attendance.length}</span>
          </div>
          <table style="width:100%;border-collapse:collapse;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
            <thead>
              <tr style="background:#f3f4f6;">
                <th style="padding:8px 12px;text-align:right;font-size:13px;color:#374151;">الاسم</th>
                <th style="padding:8px 12px;text-align:center;font-size:13px;color:#374151;width:100px;">الحالة</th>
              </tr>
            </thead>
            <tbody>${attendanceRows}</tbody>
          </table>
        </div>

        <!-- Agenda -->
        ${agenda.length > 0 ? `
        <div style="margin-bottom:20px;">
          <div style="font-size:15px;font-weight:800;color:#0f503c;margin-bottom:10px;">
            <span style="background:#0f503c;color:#fff;border-radius:6px;padding:2px 10px;font-size:13px;">محاور الاجتماع</span>
          </div>
          ${agendaItems}
        </div>` : ""}

        <!-- Recommendations -->
        ${recommendations.length > 0 ? `
        <div style="margin-bottom:20px;">
          <div style="font-size:15px;font-weight:800;color:#1e3a8a;margin-bottom:10px;">
            <span style="background:#1e3a8a;color:#fff;border-radius:6px;padding:2px 10px;font-size:13px;">التوصيات (${recommendations.length})</span>
          </div>
          ${recItems}
        </div>` : ""}

        <!-- Summary -->
        ${meeting.summary ? `
        <div style="margin-bottom:20px;">
          <div style="font-size:15px;font-weight:800;color:#0f503c;margin-bottom:10px;">
            <span style="background:#0f503c;color:#fff;border-radius:6px;padding:2px 10px;font-size:13px;">ملخص الاجتماع</span>
          </div>
          <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:14px;white-space:pre-wrap;">${meeting.summary}</div>
        </div>` : ""}

        <!-- Footer -->
        <div style="border-top:2px solid #e5e7eb;padding-top:12px;display:flex;justify-content:space-between;align-items:center;color:#9ca3af;font-size:11px;">
          <span>مدوّنة ذِكر — dhikrplat.xyz</span>
          <span>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}</span>
        </div>

      </div>
    </div>
  `;
}

// ─── PDF export via HTML→Canvas→PDF ─────────────────────────────────────────
export async function exportToPDF(data: MinutesData) {
  // Pre-load images as base64 to avoid CORS issues
  const [logoDataURL, jamiaDataURL] = await Promise.all([
    imageToDataURL("/manus-storage/dhikr-platform-logo_38b47890.webp"),
    imageToDataURL("/manus-storage/dhikr-logo_8a42e3e4.webp"),
  ]);
  const html = buildMinutesHTML(data, logoDataURL, jamiaDataURL);

  // Mount hidden container
  const container = document.createElement("div");
  container.style.cssText = "position:fixed;top:-9999px;left:-9999px;z-index:-1;";
  container.innerHTML = html;
  document.body.appendChild(container);

  const el = container.querySelector("#minutes-print") as HTMLElement;

  // Images are already base64 dataURLs — no CORS issue
  const canvas = await html2canvas(el, {
    scale: 2,
    useCORS: false,
    allowTaint: false,
    backgroundColor: "#ffffff",
    logging: false,
  });

  document.body.removeChild(container);

  const imgData = canvas.toDataURL("image/jpeg", 0.95);
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgW = pageW;
  const imgH = (canvas.height * imgW) / canvas.width;

  let yPos = 0;
  let remaining = imgH;

  while (remaining > 0) {
    const sliceH = Math.min(remaining, pageH);
    const srcY = yPos * (canvas.height / imgH);
    const srcH = sliceH * (canvas.height / imgH);

    // Crop canvas slice
    const sliceCanvas = document.createElement("canvas");
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = srcH;
    const sliceCtx = sliceCanvas.getContext("2d")!;
    sliceCtx.drawImage(canvas, 0, srcY, canvas.width, srcH, 0, 0, canvas.width, srcH);
    const sliceData = sliceCanvas.toDataURL("image/jpeg", 0.95);

    if (yPos > 0) pdf.addPage();
    pdf.addImage(sliceData, "JPEG", 0, 0, imgW, sliceH);

    yPos += sliceH;
    remaining -= sliceH;
  }

  const fileName = `محضر-${data.meeting.title}-${new Date(data.meeting.date).toLocaleDateString("ar-SA").replace(/\//g, "-")}.pdf`;
  pdf.save(fileName);
}

// ─── Word export — keep existing docx approach ──────────────────────────────
export async function exportToWord(data: MinutesData) {
  const { meeting, attendance, agenda, recommendations } = data;

  const {
    Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
    WidthType, AlignmentType, BorderStyle, ImageRun,
  } = await import("docx");

  const tealColor = "0F503C";
  const lightGray = "F3F4F6";

  async function fetchBuf(url: string): Promise<ArrayBuffer | null> {
    try { const r = await fetch(url); return r.ok ? r.arrayBuffer() : null; } catch { return null; }
  }

  const [logoBuf, jamiaBuf] = await Promise.all([
    fetchBuf("/manus-storage/dhikr-platform-logo_38b47890.webp"),
    fetchBuf("/manus-storage/dhikr-logo_8a42e3e4.webp"),
  ]);

  const heading = (text: string) => new Paragraph({
    children: [new TextRun({ text, bold: true, color: "FFFFFF", size: 22 })],
    shading: { fill: tealColor, type: "clear" as any },
    alignment: AlignmentType.RIGHT,
    spacing: { before: 200, after: 100 },
  });

  const body = (text: string, bold = false) => new Paragraph({
    children: [new TextRun({ text, bold, size: 20 })],
    alignment: AlignmentType.RIGHT,
    spacing: { after: 60 },
  });

  const divider = () => new Paragraph({
    border: { bottom: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" } },
    spacing: { before: 100, after: 100 },
    children: [],
  });

  const children: any[] = [];

  // Logos
  const logoImages: any[] = [];
  if (logoBuf) logoImages.push(new ImageRun({ data: logoBuf, transformation: { width: 100, height: 50 }, type: "webp" as any }));
  if (jamiaBuf) logoImages.push(new ImageRun({ data: jamiaBuf, transformation: { width: 50, height: 50 }, type: "webp" as any }));
  if (logoImages.length > 0) children.push(new Paragraph({ children: logoImages, alignment: AlignmentType.CENTER, spacing: { after: 100 } }));

  children.push(new Paragraph({ children: [new TextRun({ text: "محضر اجتماع", bold: true, size: 32, color: tealColor })], alignment: AlignmentType.CENTER, spacing: { after: 80 } }));
  children.push(new Paragraph({ children: [new TextRun({ text: "مدوّنة ذِكر — منظومة متكاملة لصناعة الإنجاز المؤسسي ومتابعته وتوثيقه", size: 18, color: "555555" })], alignment: AlignmentType.CENTER, spacing: { after: 40 } }));
  children.push(new Paragraph({ children: [new TextRun({ text: "جمعية ذِكر لتحفيظ القرآن الكريم", size: 16, color: "888888" })], alignment: AlignmentType.CENTER, spacing: { after: 200 } }));

  children.push(heading("بيانات الاجتماع"));
  children.push(body(`الاجتماع: ${meeting.title}`, true));
  children.push(body(`التاريخ: ${fmtDate(meeting.date)}`));
  if (meeting.startTime) children.push(body(`الوقت: ${meeting.startTime}${meeting.endTime ? ` - ${meeting.endTime}` : ""}`));
  if (meeting.secretary) children.push(body(`المقرر: ${meeting.secretary}`));
  children.push(body(`النوع: ${meeting.type}   |   الحالة: ${meeting.status}`));
  children.push(divider());

  children.push(heading(`الحضور (${attendance.filter(a => a.status === "حاضر").length}/${attendance.length})`));
  if (attendance.length > 0) {
    children.push(new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ children: [
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "الحالة", bold: true, size: 18 })], alignment: AlignmentType.CENTER })], shading: { fill: lightGray, type: "clear" as any } }),
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "الاسم", bold: true, size: 18 })], alignment: AlignmentType.RIGHT })], shading: { fill: lightGray, type: "clear" as any } }),
        ]}),
        ...attendance.map(a => new TableRow({ children: [
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: a.status, size: 18 })], alignment: AlignmentType.CENTER })] }),
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: a.memberName, size: 18 })], alignment: AlignmentType.RIGHT })] }),
        ]})),
      ],
    }));
  }
  children.push(divider());

  if (agenda.length > 0) {
    children.push(heading("محاور الاجتماع"));
    agenda.forEach((item, i) => {
      children.push(body(`${i + 1}. ${item.title}`, true));
      if (item.description) children.push(body(`    ${item.description}`));
    });
    children.push(divider());
  }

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

  if (meeting.summary) {
    children.push(heading("ملخص الاجتماع"));
    meeting.summary.split("\n").forEach(l => children.push(body(l)));
    children.push(divider());
  }

  children.push(new Paragraph({ children: [new TextRun({ text: `تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}   |   مدوّنة ذِكر — dhikrplat.xyz`, size: 16, color: "888888" })], alignment: AlignmentType.CENTER, spacing: { before: 300 } }));

  const doc = new Document({
    sections: [{ properties: { page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } } }, children }],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `محضر-${meeting.title}-${new Date(meeting.date).toLocaleDateString("ar-SA").replace(/\//g, "-")}.docx`;
  a.click();
  URL.revokeObjectURL(url);
}
