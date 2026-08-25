import type { MinutesData } from "./exportMinutes";

const PAGE_WIDTH = 794;
const PAGE_HEIGHT = 1123;
const FONT = "Cairo, Arial, sans-serif";

function escapeXml(value: string | number | null | undefined) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDate(value: Date | string) {
  return new Date(value).toLocaleDateString("ar-SA", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

function removeListMarker(value: string) {
  return value.replace(/^\s*[\d٠-٩]+\s*[.،\-–—)]+\s*/, "").trim();
}

function svgBox(x: number, y: number, width: number, height: number, value: string, options: { size?: number; weight?: number; lineHeight?: number } = {}) {
  return `<foreignObject x="${x}" y="${y}" width="${width}" height="${height}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;overflow:hidden;direction:rtl;text-align:right;padding:4px 7px 0;box-sizing:border-box;font-family:${FONT};font-size:${options.size ?? 11}px;font-weight:${options.weight ?? 400};line-height:${options.lineHeight ?? 1.45};color:#202020;">${escapeXml(value)}</div></foreignObject>`;
}

function svgList(x: number, y: number, width: number, height: number, items: string[]) {
  const rows = (items.length ? items : ["لا توجد بيانات مسجلة."]).map((item, index) => `<li>${escapeXml(`${index + 1}. ${item}`)}</li>`).join("");
  return `<foreignObject x="${x}" y="${y}" width="${width}" height="${height}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;overflow:hidden;direction:rtl;text-align:right;font-family:${FONT};font-size:10.5px;line-height:1.72;color:#202020;"><ol style="margin:0;padding:0 22px 0 0;">${rows}</ol></div></foreignObject>`;
}

export function buildMinutesTemplateSvg(data: MinutesData, pageOneDataUrl: string, pageTwoDataUrl: string) {
  const { meeting, attendance, agenda, recommendations } = data;
  const time = meeting.startTime ? `${meeting.startTime}${meeting.endTime ? ` إلى ${meeting.endTime}` : ""}` : "";
  const agendaText = agenda.map((item) => [removeListMarker(item.title), item.description].filter(Boolean).join(" — "));
  const recommendationText = recommendations.map((item) => [item.title, item.assignee ? `المسؤول: ${item.assignee}` : "", item.dueDate ? `تاريخ التسليم: ${new Date(item.dueDate).toLocaleDateString("ar-SA")}` : ""].filter(Boolean).join(" — "));
  const notes = meeting.summary?.trim() || "لا توجد ملاحظات مسجلة لهذا الاجتماع.";
  const fieldRows = [
    [meeting.type || "—", 196],
    [meeting.id ? String(meeting.id) : "—", 229],
    [`${formatDate(meeting.date)}${time ? ` — ${time}` : ""}`, 262],
    [meeting.title, 295],
    [meeting.secretary || "—", 328],
  ] as const;

  const pageOne = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" viewBox="0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}">
      <image href="${pageOneDataUrl}" x="0" y="0" width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" />
      ${fieldRows.map(([, y]) => `<rect x="32" y="${y}" width="530" height="28" fill="#ffffff" opacity="0.98" />`).join("")}
      ${fieldRows.map(([value, y]) => svgBox(32, y, 530, 28, value, { size: 10.5 })).join("")}
      <rect x="36" y="388" width="722" height="91" fill="#ffffff" opacity="0.98" />
      ${svgList(36, 390, 722, 87, agendaText)}
      <rect x="36" y="539" width="722" height="140" fill="#ffffff" opacity="0.98" />
      ${svgList(36, 541, 722, 136, recommendationText)}
      <rect x="36" y="765" width="722" height="76" fill="#ffffff" opacity="0.98" />
      ${svgBox(36, 765, 722, 76, notes, { size: 10.5, lineHeight: 1.55 })}
    </svg>`;

  const attendanceRows = attendance.slice(0, 7).map((attendee, index) => {
    const y = 226 + index * 29;
    return `
      <rect x="36" y="${y - 17}" width="722" height="28" fill="#ffffff" opacity="0.98" />
      <line x1="36" x2="758" y1="${y + 11}" y2="${y + 11}" stroke="#c9c9c9" stroke-width="1" />
      <line x1="141" x2="141" y1="${y - 17}" y2="${y + 11}" stroke="#c9c9c9" stroke-width="1" />
      <line x1="321" x2="321" y1="${y - 17}" y2="${y + 11}" stroke="#c9c9c9" stroke-width="1" />
      <line x1="566" x2="566" y1="${y - 17}" y2="${y + 11}" stroke="#c9c9c9" stroke-width="1" />
      ${svgBox(566, y - 17, 192, 28, String(index + 1), { size: 10 })}
      ${svgBox(321, y - 17, 245, 28, attendee.memberName, { size: 10 })}
      ${svgBox(141, y - 17, 180, 28, attendee.role || `حالة الحضور: ${attendee.status}`, { size: 9.5 })}`;
  }).join("");
  const pageTwo = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" viewBox="0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}">
      <image href="${pageTwoDataUrl}" x="0" y="0" width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" />
      ${attendanceRows || `<rect x="36" y="209" width="722" height="42" fill="#ffffff" opacity="0.98" />${svgBox(321, 209, 245, 42, "لا يوجد حضور مسجل", { size: 10 })}`}
    </svg>`;

  return { pageOne, pageTwo };
}

async function svgToPng(svg: string) {
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const nextImage = new Image();
      nextImage.onload = () => resolve(nextImage);
      nextImage.onerror = () => reject(new Error("تعذر تجهيز صفحة المحضر"));
      nextImage.src = svgUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = PAGE_WIDTH * 2;
    canvas.height = PAGE_HEIGHT * 2;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("تعذر تجهيز صفحة المحضر");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pngBlob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("تعذر تجهيز صفحة المحضر")), "image/png"));
    return pngBlob.arrayBuffer();
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

export async function renderMinutesTemplatePages(data: MinutesData, pageOneDataUrl: string, pageTwoDataUrl: string) {
  const { pageOne, pageTwo } = buildMinutesTemplateSvg(data, pageOneDataUrl, pageTwoDataUrl);
  return Promise.all([svgToPng(pageOne), svgToPng(pageTwo)]);
}
