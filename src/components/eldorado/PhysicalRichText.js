import { physicalRichHtml } from "../../lib/physical-rich-text";

export default function PhysicalRichText({ text, className = "" }) {
  const html = physicalRichHtml(text);
  if (!html) return null;
  return (
    <div
      className={`physical-rich-text mb-4 w-full max-w-[42rem] overflow-hidden break-words text-[15px] font-medium leading-[1.9] text-secondary [&_b]:font-bold [&_strong]:font-bold [&_strong]:text-ink [&_p]:mb-4 [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:text-[18px] [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-[16px] [&_h3]:font-bold [&_h3]:text-ink [&_ul]:my-3 [&_ul]:list-disc [&_ul]:ps-5 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:ps-5 [&_li]:my-1.5 [&_a]:font-semibold [&_a]:text-empower [&_a]:underline [&_a]:underline-offset-2 [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_table]:text-start [&_th]:border [&_th]:border-cardborder [&_th]:bg-badgebg [&_th]:px-3 [&_th]:py-2 [&_th]:text-sm [&_th]:font-bold [&_th]:text-ink [&_td]:border [&_td]:border-cardborder [&_td]:px-3 [&_td]:py-2 [&_td]:text-sm [&_nav]:mb-6 [&_nav]:flex [&_nav]:flex-wrap [&_nav]:gap-x-3 [&_nav]:gap-y-2 [&_nav]:text-sm [&_details]:my-3 [&_details]:rounded-lg [&_details]:border [&_details]:border-cardborder [&_details]:px-4 [&_details]:py-2 [&_summary]:cursor-pointer [&_summary]:py-1 [&_summary]:font-bold [&_summary]:text-ink [&_.info-note]:my-4 [&_.info-note]:rounded-lg [&_.info-note]:border [&_.info-note]:border-guarantee [&_.info-note]:bg-guarantee/40 [&_.info-note]:px-4 [&_.info-note]:py-3 [&_.info-warn]:my-4 [&_.info-warn]:rounded-lg [&_.info-warn]:border [&_.info-warn]:border-[#f1c40f] [&_.info-warn]:bg-[#ffb600]/15 [&_.info-warn]:px-4 [&_.info-warn]:py-3 [&_.info-guide]:my-4 [&_.info-guide]:rounded-lg [&_.info-guide]:border [&_.info-guide]:border-cardborder [&_.info-guide]:bg-badgebg [&_.info-guide]:px-4 [&_.info-guide]:py-3 [&_.step-title]:font-bold [&_.step-title]:text-ink ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
