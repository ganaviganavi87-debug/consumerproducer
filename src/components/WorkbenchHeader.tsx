import React from "react";

interface WorkbenchHeaderProps {
  bufferSize: number;
  onSelectBufferSize: (size: number) => void;
  onResetCode: () => void;
  onCompileAndRun: () => void;
}

const PRESET_SIZES = [4, 5, 6, 8, 10];

export const WorkbenchHeader: React.FC<WorkbenchHeaderProps> = ({
  bufferSize,
  onSelectBufferSize,
  onResetCode,
  onCompileAndRun,
}) => {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "" || raw === "-") return;
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      onSelectBufferSize(parsed);
    }
  };

  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const parsed = parseInt(e.target.value, 10);
    onSelectBufferSize(Number.isNaN(parsed) ? 0 : parsed);
  };

  return (
    <header className="rounded-[8px] bg-light-surface-container-lowest border border-light-outline-variant px-6 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div className="flex items-start sm:items-center gap-4">
        <div className="w-10 h-10 rounded-[8px] bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            memory
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-headline text-[24px] leading-[32px] tracking-[-0.25px] font-semibold text-light-on-surface text-balance">
              Smart Data Processing System
            </h1>
            <span
              role="status"
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container shrink-0"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                auto_awesome
              </span>
              <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium">
                AI Integrated
              </span>
            </span>
          </div>
          <p className="font-body text-[12px] leading-[18px] text-light-on-surface-variant">
            C-Based Producer–Consumer Synchronization Model · POSIX Threads, Mutex &amp; Semaphores
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 bg-light-surface-container-low border border-light-outline-variant rounded-[6px] px-2.5 py-1.5">
          <label
            htmlFor="buffer-size-input"
            className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium text-light-on-surface-variant mr-1 whitespace-nowrap"
          >
            Buffer size:
          </label>
          <input
            id="buffer-size-input"
            type="number"
            value={Number.isNaN(bufferSize) ? "" : bufferSize}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            aria-label="Buffer capacity"
            className="w-14 px-1.5 py-0.5 rounded-[6px] font-code text-[12px] leading-[18px] bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant tabular-nums focus:outline-none focus:ring-1 focus:ring-light-primary"
          />
          {PRESET_SIZES.map((sizeOption) => {
            const isActive = bufferSize === sizeOption;
            return (
              <button
                key={sizeOption}
                type="button"
                onClick={() => onSelectBufferSize(sizeOption)}
                className={`px-2 py-0.5 rounded-[6px] font-code text-[12px] leading-[18px] transition-colors duration-100 cursor-pointer tabular-nums ${
                  isActive
                    ? "bg-light-primary text-light-on-primary"
                    : "text-light-on-surface-variant hover:bg-light-surface-container"
                }`}
              >
                {sizeOption}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onResetCode}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[6px] bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-100 ease-out cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            restart_alt
          </span>
          <span className="font-label text-[14px] leading-[20px] font-medium">Reset Code</span>
        </button>

        <button
          type="button"
          onClick={onCompileAndRun}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[6px] bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-100 ease-out cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            play_arrow
          </span>
          <span className="font-label text-[14px] leading-[20px] font-medium">Compile &amp; Run</span>
        </button>
      </div>
    </header>
  );
};
