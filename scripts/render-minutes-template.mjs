import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { buildMinutesPrintableDocument } from "../client/src/lib/exportMinutes.ts";
import { buildMinutesTemplateSvg } from "../client/src/lib/minutesTemplatePages.ts";

const pageOnePath = "/home/ubuntu/webdev-static-assets/minutes-template/minutes-template-1.png";
const pageTwoPath = "/home/ubuntu/webdev-static-assets/minutes-template/minutes-template-2.png";
const pageOne = pathToFileURL(pageOnePath).href;
const pageTwo = pathToFileURL(pageTwoPath).href;

const minutes = {
  meeting: {
    id: 60001,
    title: "مبادرات الصيف",
    date: "2026-06-09 00:00:00",
    startTime: "16:39",
    endTime: "18:33",
    secretary: "عبدالله ناصر",
    type: "دوري",
    status: "مجدول",
    summary: null,
  },
  attendance: [
    { memberName: "عبدالرحمن سعد الشهري", status: "حاضر" },
    { memberName: "فارس سعد العمري", status: "حاضر" },
    { memberName: "حمود عبدالله الشهري", status: "حاضر" },
    { memberName: "محمد قاسم العمري", status: "غائب" },
    { memberName: "سلطان علي الشهري", status: "حاضر" },
    { memberName: "عبدالله زاهر الشهري", status: "معتذر" },
    { memberName: "عبدالله ناصر الشهري", status: "حاضر" },
  ],
  agenda: [
    { title: "1. مناقشة مبادرات صيف ذِكر 1448هـ." },
    { title: "2. اعتماد المبادرات الصيفية." },
    { title: "3. تحديد المسؤولين عن التنفيذ والمتابعة." },
  ],
  recommendations: [
    { title: "إعداد الخطط التنفيذية والجدول الزمني للمبادرات الصيفية وبدء أعمال الإعلان والتسويق لها.", assignee: "الشؤون التعليمية", dueDate: "2026-06-25 00:00:00", status: "منجزة" },
    { title: "إعداد ملف لمبادرة القرآن والقيم لإنتاج أربع حلقات إعلامية قصيرة ونشرها عبر منصات الجمعية.", assignee: "عبدالله ناصر", dueDate: "2026-06-16 00:00:00", status: "منجزة" },
    { title: "إعداد ملف لمبادرة تيجان كحلقة نوعية للطلاب المتميزين بمنهج وبرنامج تحفيزي خاص.", assignee: "عبدالله زاهر", dueDate: "2026-06-10 00:00:00", status: "منجزة" },
  ],
};

const previewHtml = buildMinutesPrintableDocument(minutes, pageOne, pageTwo);
const svgPageOne = `data:image/png;base64,${(await (await import("node:fs/promises")).readFile(pageOnePath)).toString("base64")}`;
const svgPageTwo = `data:image/png;base64,${(await (await import("node:fs/promises")).readFile(pageTwoPath)).toString("base64")}`;
const wordPages = buildMinutesTemplateSvg(minutes, svgPageOne, svgPageTwo);

await writeFile("/home/ubuntu/minutes-template-preview.html", previewHtml, "utf8");
await writeFile("/home/ubuntu/minutes-word-page-1.svg", wordPages.pageOne, "utf8");
await writeFile("/home/ubuntu/minutes-word-page-2.svg", wordPages.pageTwo, "utf8");
