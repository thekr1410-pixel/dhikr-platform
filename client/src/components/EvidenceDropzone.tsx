import { Clipboard, Loader2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { EVIDENCE_MAX_SIZE_MB, partitionEvidenceFiles } from "@/lib/evidenceFileInput";

type EvidenceDropzoneProps = {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
  mode?: "auto" | "queue";
  compact?: boolean;
  className?: string;
};

export function EvidenceDropzone({ onFiles, disabled = false, mode = "auto", compact = false, className }: EvidenceDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const receiveFiles = (files: File[]) => {
    const { accepted, rejected } = partitionEvidenceFiles(files);
    if (rejected.length > 0) toast.error(`تم تجاهل ${rejected.length} ملف: الحد الأقصى ${EVIDENCE_MAX_SIZE_MB}MB لكل ملف`);
    if (accepted.length > 0) onFiles(accepted);
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label="إضافة ملفات الشواهد"
      onClick={() => { if (!disabled) inputRef.current?.click(); }}
      onKeyDown={(event) => {
        if (disabled || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        inputRef.current?.click();
      }}
      onDragEnter={(event) => { event.preventDefault(); if (!disabled) setIsDragging(true); }}
      onDragOver={(event) => { event.preventDefault(); if (!disabled) event.dataTransfer.dropEffect = "copy"; }}
      onDragLeave={(event) => { event.preventDefault(); setIsDragging(false); }}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        if (!disabled) receiveFiles(Array.from(event.dataTransfer.files));
      }}
      onPaste={(event) => {
        const pastedFiles = Array.from(event.clipboardData.files);
        if (pastedFiles.length === 0 || disabled) return;
        event.preventDefault();
        receiveFiles(pastedFiles);
      }}
      className={cn(
        "border-2 border-dashed rounded-xl text-center transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        compact ? "p-3" : "p-5",
        disabled ? "cursor-wait opacity-70 border-primary/30" : "cursor-pointer border-primary/30 hover:border-primary/60 hover:bg-primary/5",
        isDragging && !disabled && "border-primary bg-primary/10 scale-[1.01]",
        className,
      )}
    >
      {disabled ? <Loader2 size={compact ? 16 : 26} className="mx-auto mb-1.5 text-primary animate-spin" /> : <Upload size={compact ? 16 : 26} className="mx-auto mb-1.5 text-primary/60" />}
      <p className={cn("font-medium", compact ? "text-xs" : "text-sm")}>
        {disabled ? "جاري رفع الملفات..." : isDragging ? "أفلت الملفات هنا" : "اسحب الملفات وأفلتها هنا أو اضغط للاختيار"}
      </p>
      {!disabled && (
        <p className={cn("text-muted-foreground mt-1 flex items-center justify-center gap-1", compact ? "text-[11px]" : "text-xs")}>
          <Clipboard size={compact ? 11 : 12} />
          {mode === "auto" ? "يمكنك أيضاً لصق صورة هنا — يبدأ الرفع تلقائياً" : "يمكنك أيضاً لصق صورة هنا — تُرفع عند حفظ المهمة"}
        </p>
      )}
      <p className={cn("text-muted-foreground", compact ? "text-[10px] mt-1" : "text-xs mt-1.5")}>PDF، Word، صور، فيديو — حد أقصى {EVIDENCE_MAX_SIZE_MB}MB لكل ملف</p>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        multiple
        disabled={disabled}
        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp,.bmp,.tiff,.mp4,.mov,.webm,.avi,.mkv,.m4v,video/*"
        onChange={(event) => {
          receiveFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
    </div>
  );
}
