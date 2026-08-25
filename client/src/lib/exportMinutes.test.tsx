import { describe, expect, it, vi } from "vitest";
import { buildMinutesTemplateHTML, buildMinutesVisualWordBlob } from "./exportMinutes";
import { buildMinutesTemplateSvg } from "./minutesTemplatePages";

describe("minutes template export", () => {
  it("maps meeting data to the fixed minutes template sections without altering the labels", () => {
    const html = buildMinutesTemplateHTML({
      meeting: { id: 60001, title: "اجتماع اللجنة التعليمية", date: "2026-06-09", startTime: "16:39", endTime: "18:33", secretary: "عبدالله ناصر", type: "دوري", status: "مجدول", summary: "اعتماد خطة الفصل الدراسي." },
      attendance: [{ memberName: "فارس العمري", status: "حاضر" }],
      agenda: [{ title: "اعتماد المبادرات الصيفية", description: "مناقشة التنفيذ" }],
      recommendations: [{ title: "متابعة التنفيذ", assignee: "عبدالله زاهر", dueDate: "2026-06-20", status: "جاري التنفيذ" }],
    });

    expect(html).toContain("template-page-one");
    expect(html).toContain("template-page-two");
    expect(html).toContain("اجتماع اللجنة التعليمية");
    expect(html).toContain("اعتماد المبادرات الصيفية — مناقشة التنفيذ");
    expect(html).toContain("متابعة التنفيذ. المسؤول: عبدالله زاهر");
    expect(html).toContain("فارس العمري");
    expect(html).toContain("اعتماد خطة الفصل الدراسي.");
  });

  it("escapes meeting content before placing it inside the template", () => {
    const html = buildMinutesTemplateHTML({
      meeting: { title: "<script>alert(1)</script>", date: "2026-06-09", type: "عادي", status: "مجدول" },
      attendance: [], agenda: [], recommendations: [],
    });

    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>alert(1)</script>");
  });

  it("places meeting, agenda, recommendations, and attendance inside both Word template pages", () => {
    const pages = buildMinutesTemplateSvg({
      meeting: { id: 60001, title: "مبادرات الصيف", date: "2026-06-09", startTime: "16:39", endTime: "18:33", secretary: "عبدالله ناصر", type: "دوري", status: "مجدول", summary: "متابعة التنفيذ." },
      attendance: [{ memberName: "فارس سعد العمري", status: "حاضر" }],
      agenda: [{ title: "1. اعتماد المبادرات الصيفية" }],
      recommendations: [{ title: "متابعة التنفيذ", assignee: "عبدالله زاهر", status: "جاري التنفيذ" }],
    }, "data:image/png;base64,page1", "data:image/png;base64,page2");

    expect(pages.pageOne).toContain("data:image/png;base64,page1");
    expect(pages.pageOne).toContain("مبادرات الصيف");
    expect(pages.pageOne).toContain("اعتماد المبادرات الصيفية");
    expect(pages.pageOne).toContain("متابعة التنفيذ");
    expect(pages.pageTwo).toContain("data:image/png;base64,page2");
    expect(pages.pageTwo).toContain("فارس سعد العمري");
  });

  it("embeds both rendered template pages in an original DOCX file", async () => {
    const pngPage = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]).buffer;
    const generatedWordBlob = await buildMinutesVisualWordBlob(pngPage, pngPage);

    expect(generatedWordBlob.size).toBeGreaterThan(0);
  });
});
