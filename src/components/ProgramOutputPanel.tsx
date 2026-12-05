import React, { useEffect, useRef } from "react";
import { ConsoleLine } from "../lib/cSimulation";

export type OutputBadgeVariant = "success" | "warning" | "error";

interface ProgramOutputPanelProps {
  lines: ConsoleLine[];
  statusLabel: string;
  statusVariant: OutputBadgeVariant;
  onClearOutput: () => void;
}

export const ProgramOutputPanel: React.FC<ProgramOutputPanelProps> = ({
  lines,
  statusLabel,
  statusVariant,
  onClearOutput,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const badgeClasses =
    statusVariant === "error"
      ? "bg-light-error-container text-light-on-error-container"
      : statusVariant === "warning"
        ? "bg-warning-container text-on-warning-container"
        : "bg-success-container text-on-success-container";

  return (
    <article className="flex-1 rounded-[8px] bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-headline text-[18px] leading-[24px] tracking-[-0.1px] font-semibold text-light-on-surface">
            Program Output
          </h2>
          <p className="font-body text-[12px] leading-[18px] text-light-on-surface-variant">
            Live execution results
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            role="status"
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full whitespace-nowrap ${badgeClasses}`}
          >
            <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium">
              {statusLabel}
            </span>
          </span>
          <button
            type="button"
            onClick={onClearOutput}
            aria-label="Clear console output"
            className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-100 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              delete_sweep
            </span>
          </button>
        </div>
      </header>

      <div
        ref={scrollRef}
        aria-live="polite"
        className="flex-1 rounded-[8px] bg-code-surface text-on-code-surface font-code text-[12px] leading-[18px] p-3 overflow-y-auto min-h-[180px] max-h-[260px] flex flex-col gap-1 tabular-nums"
      >
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.tone === "muted"
                ? "text-code-muted"
                : line.tone === "error"
                  ? "text-light-error"
                  : ""
            }
          >
            {line.text}
          </div>
        ))}
      </div>
    </article>
  );
};
