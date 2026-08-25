import { describe, expect, it, vi } from "vitest";
import { buildMinutesIdentityHTML, exportToWord } from "./exportMinutes";

describe("هوية محضر مدوّنة ذِكر الأولى", () => {
  const sampleData = {
    meeting: { id: 60001, title: "مبادرات الصيف", date: "2026-06-09", startTime: "16:39", endTime: "18:33", secretary: "عبدالله ناصر", type: "دوري", status: "مجدول", summary: "اعتماد خطة المبادرات." },
    attendance: [{ memberName: "فارس سعد العمري", status: "حاضر" }],
    agenda: [{ title: "اعتماد المبادرات الصيفية", description: "مناقشة خطة التنفيذ" }],
    recommendations: [{ title: "متابعة التنفيذ", assignee: "عبدالله زاهر", dueDate: "2026-06-20", status: "جاري التنفيذ" }],
  };

  it("uses the original Modawwanat Dhikr heading and logos", () => {
    const html = buildMinutesIdentityHTML(sampleData);

    expect(html).toContain("مدوّنة ذِكر — منظومة متكاملة لصناعة الإنجاز المؤسسي ومتابعته وتوثيقه");
    expect(html).toContain("dhikr-platform-logo_38b47890.webp");
    expect(html).toContain("dhikr-logo_8a42e3e4.webp");
    expect(html).toContain("بيانات الاجتماع");
  });

  it("maps meeting, attendance, agenda, recommendations, and summary to the original identity", () => {
    const html = buildMinutesIdentityHTML(sampleData);

    expect(html).toContain("مبادرات الصيف");
    expect(html).toContain("فارس سعد العمري");
    expect(html).toContain("اعتماد المبادرات الصيفية — مناقشة خطة التنفيذ");
    expect(html).toContain("متابعة التنفيذ. المسؤول: عبدالله زاهر");
    expect(html).toContain("اعتماد خطة المبادرات.");
  });

  it("escapes dynamic meeting content before adding it to the minutes", () => {
    const html = buildMinutesIdentityHTML({ ...sampleData, meeting: { ...sampleData.meeting, title: "<script>alert(1)</script>" } });

    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>alert(1)</script>");
  });

  it("creates an original Word document carrying the first identity", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new Uint8Array([82, 73, 70, 70]).buffer });
    const objectUrl = vi.fn((blob: Blob) => {
      expect(blob.size).toBeGreaterThan(0);
      return "blob:minutes";
    });
    const revokeUrl = vi.fn();
    const clickMock = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("URL", { createObjectURL: objectUrl, revokeObjectURL: revokeUrl });

    try {
      await exportToWord(sampleData);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(objectUrl).toHaveBeenCalledTimes(1);
      expect(revokeUrl).toHaveBeenCalledWith("blob:minutes");
    } finally {
      vi.unstubAllGlobals();
      clickMock.mockRestore();
    }
  });
});
