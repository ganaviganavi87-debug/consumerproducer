import React from "react";

interface BufferVisualizerPanelProps {
  capacity: number;
  produced: number;
  consumed: number;
  emptySlots: number;
  fullSlots: number;
  slots: Array<number | null>;
  inIdx: number;
  outIdx: number;
  mutexStatus: string;
  validationError: string | null;
  deadlockError: string | null;
  operationBannerText: string;
}

export const BufferVisualizerPanel: React.FC<BufferVisualizerPanelProps> = ({
  capacity,
  produced,
  consumed,
  emptySlots,
  fullSlots,
  slots,
  inIdx,
  outIdx,
  mutexStatus,
  validationError,
  deadlockError,
  operationBannerText,
}) => {
  const isInvalidSize = Number.isNaN(capacity) || capacity <= 0;
  const isDeadlocked = Boolean(deadlockError);
  const isCompact = capacity >= 8;
  const slotBadgeLabel = `${capacity} ${capacity === 1 ? "slot" : "slots"}`;

  return (
    <article className="rounded-[8px] bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-headline text-[18px] leading-[24px] tracking-[-0.1px] font-semibold text-light-on-surface">
            Buffer Visualization
          </h2>
          <p className="font-body text-[12px] leading-[18px] text-light-on-surface-variant">
            Items enter and leave during execution
          </p>
        </div>
        <span
          role="status"
          className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface border border-light-outline-variant tabular-nums shrink-0"
        >
          <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium">
            {slotBadgeLabel}
          </span>
        </span>
      </header>

      {/* Synchronization Dashboard (6 live metrics) */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-[6px] bg-light-surface-container-low border border-light-outline-variant px-2.5 py-1.5 flex flex-col">
          <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium text-light-on-surface-variant">
            Capacity
          </span>
          <span className="font-code text-[13px] leading-[20px] text-light-on-surface tabular-nums">
            {Number.isNaN(capacity) ? 0 : capacity}
          </span>
        </div>
        <div className="rounded-[6px] bg-light-surface-container-low border border-light-outline-variant px-2.5 py-1.5 flex flex-col">
          <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium text-light-on-surface-variant">
            Produced
          </span>
          <span className="font-code text-[13px] leading-[20px] text-light-primary tabular-nums">
            {produced}
          </span>
        </div>
        <div className="rounded-[6px] bg-light-surface-container-low border border-light-outline-variant px-2.5 py-1.5 flex flex-col">
          <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium text-light-on-surface-variant">
            Consumed
          </span>
          <span className="font-code text-[13px] leading-[20px] text-light-secondary tabular-nums">
            {consumed}
          </span>
        </div>
        <div className="rounded-[6px] bg-light-surface-container-low border border-light-outline-variant px-2.5 py-1.5 flex flex-col">
          <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium text-light-on-surface-variant">
            Occupancy
          </span>
          <span className="font-code text-[13px] leading-[20px] text-light-on-surface tabular-nums">
            {fullSlots}/{Number.isNaN(capacity) ? 0 : capacity}
          </span>
        </div>
        <div className="rounded-[6px] bg-light-surface-container-low border border-light-outline-variant px-2.5 py-1.5 flex flex-col">
          <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium text-light-on-surface-variant">
            Empty Slots
          </span>
          <span className="font-code text-[13px] leading-[20px] text-light-primary tabular-nums">
            {emptySlots}
          </span>
        </div>
        <div className="rounded-[6px] bg-light-surface-container-low border border-light-outline-variant px-2.5 py-1.5 flex flex-col">
          <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium text-light-on-surface-variant">
            Full Slots
          </span>
          <span className="font-code text-[13px] leading-[20px] text-light-secondary tabular-nums">
            {fullSlots}
          </span>
        </div>
      </div>

      {/* Producer, Mutex & Consumer Side Indicators */}
      <div className="flex items-center justify-between gap-1">
        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant text-light-primary">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            upload
          </span>
          <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium whitespace-nowrap">
            Producer (IN)
          </span>
        </div>
        <div
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-[6px] border ${
            mutexStatus === "DEADLOCK"
              ? "bg-light-error-container border-light-error text-light-on-error-container"
              : mutexStatus === "No Mutex"
                ? "bg-warning-container border-warning text-on-warning-container"
                : "bg-light-surface-container-low border-light-outline-variant text-light-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            {mutexStatus === "DEADLOCK" || mutexStatus === "No Mutex" ? "lock_open" : "lock"}
          </span>
          <span className="font-code text-[12px] leading-[18px] whitespace-nowrap">{mutexStatus}</span>
        </div>
        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant text-light-secondary">
          <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium whitespace-nowrap">
            Consumer (OUT)
          </span>
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            download
          </span>
        </div>
      </div>

      {/* Single Fixed-Width Buffer Container */}
      <div
        aria-live="polite"
        className={`w-full h-24 rounded-[8px] border-2 overflow-hidden flex items-stretch divide-x ${
          isDeadlocked
            ? "bg-light-error-container border-light-error divide-light-error"
            : "bg-light-surface-container-low border-light-outline-variant divide-light-outline-variant"
        }`}
      >
        {isInvalidSize ? (
          <div className="w-full h-full flex items-center justify-center font-body text-[12px] leading-[18px] text-light-on-surface-variant px-3 text-center">
            Invalid capacity ({Number.isNaN(capacity) ? 0 : capacity}): buffer must have at least 1 slot.
          </div>
        ) : (
          slots.map((item, idx) => {
            const isFilled = item !== null && item !== undefined;
            const showIn = idx === inIdx;
            const showOut = idx === outIdx;
            const ptrLabel =
              showIn && showOut
                ? isCompact
                  ? "*"
                  : "I/O"
                : showIn
                  ? isCompact
                    ? "I"
                    : "IN"
                  : isCompact
                    ? "O"
                    : "OUT";

            return (
              <div
                key={idx}
                className={`flex-1 min-w-0 flex flex-col items-center justify-between ${
                  isCompact ? "p-1" : "p-2"
                } transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)] ${
                  isFilled
                    ? "bg-light-secondary-container text-light-on-secondary-container"
                    : "bg-light-surface-container-low text-light-on-surface-variant"
                }`}
              >
                <div className="w-full flex items-center justify-between gap-0.5">
                  <span className="font-code text-[12px] leading-[18px] tabular-nums">
                    {isCompact ? String(idx) : `[${idx}]`}
                  </span>
                  {(showIn || showOut) && (
                    <span className="font-code text-[11px] leading-[14px] px-1 rounded-[4px] bg-light-surface-container-lowest text-light-primary border border-light-outline-variant">
                      {ptrLabel}
                    </span>
                  )}
                </div>

                <div
                  className={`${
                    isCompact
                      ? "font-code text-[12px] leading-[18px]"
                      : "font-title text-[15px] leading-[22px] font-semibold"
                  } truncate text-center w-full tabular-nums`}
                >
                  {isFilled ? (isCompact ? `#${item}` : `Item ${item}`) : isCompact ? "—" : "Empty"}
                </div>

                <div className="font-label text-[11px] leading-[14px] font-medium">
                  {isCompact ? (isFilled ? "Full" : "Free") : isFilled ? "Occupied" : "Free"}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Validation Alert for Invalid Buffer Size (<= 0) */}
      {validationError && (
        <div
          role="alert"
          className="rounded-[6px] bg-warning-container border border-warning text-on-warning-container px-3 py-2 flex items-start gap-2"
        >
          <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
            warning
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="font-title text-[15px] leading-[22px] font-semibold">
              Invalid Buffer Capacity
            </span>
            <span className="font-body text-[12px] leading-[18px]">{validationError}</span>
          </div>
        </div>
      )}

      {/* Distinct Deadlock Visual Alert */}
      {deadlockError && (
        <div
          role="alert"
          className="rounded-[6px] bg-light-error-container border border-light-error text-light-on-error-container px-3 py-2 flex items-start gap-2"
        >
          <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
            gpp_maybe
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="font-title text-[15px] leading-[22px] font-semibold">
              Deadlock Detected
            </span>
            <span className="font-body text-[12px] leading-[18px]">{deadlockError}</span>
          </div>
        </div>
      )}

      {/* Execution Step Banner */}
      <div className="rounded-[6px] bg-light-surface-container-low border border-light-outline-variant px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-[18px] text-light-primary shrink-0" aria-hidden="true">
            sync_alt
          </span>
          <span className="font-body text-[12px] leading-[18px] text-light-on-surface">
            {operationBannerText}
          </span>
        </div>
      </div>
    </article>
  );
};
