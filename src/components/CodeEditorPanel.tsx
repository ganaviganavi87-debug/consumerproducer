import React, { useRef } from "react";
import { PresetType } from "../lib/cSimulation";

interface CodeEditorPanelProps {
  code: string;
  onChangeCode: (nextCode: string) => void;
  onLoadPreset: (preset: PresetType) => void;
  activePreset: PresetType | null;
  editorStatus: string;
  producerCount: number;
  consumerCount: number;
}

export const CodeEditorPanel: React.FC<CodeEditorPanelProps> = ({
  code,
  onChangeCode,
  onLoadPreset,
  activePreset,
  editorStatus,
  producerCount,
  consumerCount,
}) => {
  const lineNumRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const lineCount = Math.max(1, code.split("\n").length);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = code.slice(0, start) + "  " + code.slice(end);
      onChangeCode(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  const presetButtonClass = (preset: PresetType) =>
    `px-2.5 py-1 rounded-[6px] font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium border transition-colors duration-100 cursor-pointer whitespace-nowrap ${
      activePreset === preset
        ? "bg-light-surface-container border-light-primary text-light-primary"
        : "bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface border-light-outline-variant"
    }`;

  return (
    <section className="lg:col-span-4 flex flex-col">
      <article className="h-full rounded-[8px] bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
        <header className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-headline text-[18px] leading-[24px] tracking-[-0.1px] font-semibold text-light-on-surface">
              C Code Editor
            </h2>
            <p className="font-body text-[12px] leading-[18px] text-light-on-surface-variant">
              Edit your C program
            </p>
          </div>
          <div className="flex items-center gap-1">
            <span
              role="status"
              className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface border border-light-outline-variant"
            >
              <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium">
                Editable
              </span>
            </span>
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium text-light-on-surface-variant mr-0.5">
            Load:
          </span>
          <button
            type="button"
            onClick={() => onLoadPreset("valid")}
            className={presetButtonClass("valid")}
          >
            Synced Mutex
          </button>
          <button
            type="button"
            onClick={() => onLoadPreset("race")}
            className={presetButtonClass("race")}
          >
            Missing Mutex
          </button>
          <button
            type="button"
            onClick={() => onLoadPreset("deadlock")}
            className={presetButtonClass("deadlock")}
          >
            Deadlock Order
          </button>
        </div>

        <div className="flex-1 flex flex-col rounded-[8px] bg-code-surface border border-light-outline-variant overflow-hidden min-h-[380px]">
          <div className="flex items-center justify-between px-3 py-2 bg-code-surface-elevated border-b border-light-outline">
            <span className="font-code text-[12px] leading-[18px] text-on-code-surface">
              producer_consumer.c
            </span>
            <span className="font-code text-[12px] leading-[18px] text-code-muted">
              GCC · -pthread
            </span>
          </div>
          <div className="flex flex-1 overflow-auto max-h-[540px]">
            <div
              ref={lineNumRef}
              aria-hidden="true"
              className="py-3 px-2.5 text-right select-none font-code text-[12px] leading-[18px] text-code-muted bg-code-surface-elevated border-r border-light-outline tabular-nums shrink-0"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx + 1}>{idx + 1}</div>
              ))}
            </div>
            <textarea
              ref={textareaRef}
              id="c-editor"
              aria-label="C source code editor"
              spellCheck={false}
              value={code}
              onChange={(e) => onChangeCode(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={lineCount}
              className="flex-1 w-full p-3 bg-code-surface text-on-code-surface font-code text-[12px] leading-[18px] border-0 focus:ring-0 min-h-full overflow-x-auto whitespace-pre"
            />
          </div>
        </div>

        <footer className="flex items-center justify-between gap-2 pt-1">
          <span className="font-body text-[12px] leading-[18px] text-light-on-surface-variant truncate">
            {editorStatus}
          </span>
          <span className="font-code text-[12px] leading-[18px] text-light-on-surface-variant tabular-nums shrink-0">
            {producerCount} prod · {consumerCount} cons
          </span>
        </footer>
      </article>
    </section>
  );
};
