import React, { useState } from "react";
import { DiagnosticIssue, SyncAnalysis } from "../lib/cSimulation";

interface AiAssistantPanelProps {
  analysis: SyncAnalysis;
  bufferSize: number;
  isAnalyzingAi: boolean;
  aiError: string | null;
  onRunAiAnalysis: () => void;
  onApplyFix: (issue: DiagnosticIssue) => void;
}

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({
  analysis,
  bufferSize,
  isAnalyzingAi,
  aiError,
  onRunAiAnalysis,
  onApplyFix,
}) => {
  const [activeTab, setActiveTab] = useState<"sync" | "errors">("sync");

  const issueCount = analysis.issues.length;
  const safeSize = Number.isNaN(bufferSize) ? 0 : bufferSize;

  return (
    <section className="lg:col-span-4 flex flex-col">
      <article className="h-full rounded-[8px] bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
        <header className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-headline text-[18px] leading-[24px] tracking-[-0.1px] font-semibold text-light-on-surface">
              AI Smart Assistant
            </h2>
            <p className="font-body text-[12px] leading-[18px] text-light-on-surface-variant">
              Code analysis &amp; synchronization guide
            </p>
          </div>
          <span
            role="status"
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container shrink-0 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              psychology
            </span>
            <span className="font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium">
              {analysis.source === "gemini" ? "Gemini Verified" : "AI Analysis"}
            </span>
          </span>
        </header>

        <div className="flex-1 flex flex-col min-h-0">
          <div
            role="tablist"
            aria-label="AI Analysis sections"
            className="flex items-center gap-2 border-b border-light-outline-variant"
          >
            <button
              type="button"
              role="tab"
              id="tab-sync"
              aria-selected={activeTab === "sync"}
              aria-controls="panel-sync"
              tabIndex={activeTab === "sync" ? 0 : -1}
              onClick={() => setActiveTab("sync")}
              className={`px-3 py-2 border-b-2 font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium transition-colors duration-100 cursor-pointer whitespace-nowrap ${
                activeTab === "sync"
                  ? "border-light-primary text-light-primary"
                  : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              Sync Model
            </button>
            <button
              type="button"
              role="tab"
              id="tab-errors"
              aria-selected={activeTab === "errors"}
              aria-controls="panel-errors"
              tabIndex={activeTab === "errors" ? 0 : -1}
              onClick={() => setActiveTab("errors")}
              className={`px-3 py-2 border-b-2 font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium transition-colors duration-100 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "errors"
                  ? "border-light-primary text-light-primary"
                  : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              <span>Diagnostics</span>
              <span
                className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full font-label text-[12px] leading-[16px] font-medium tabular-nums ${
                  issueCount === 0
                    ? "bg-success-container text-on-success-container"
                    : "bg-light-error-container text-light-on-error-container"
                }`}
              >
                {issueCount}
              </span>
            </button>
          </div>

          {aiError && (
            <div
              role="alert"
              className="mt-3 rounded-[6px] bg-light-error-container border border-light-error text-light-on-error-container px-3 py-2 flex items-start gap-2"
            >
              <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5" aria-hidden="true">
                error
              </span>
              <span className="font-body text-[12px] leading-[18px]">{aiError}</span>
            </div>
          )}

          {activeTab === "sync" ? (
            <div
              role="tabpanel"
              id="panel-sync"
              aria-labelledby="tab-sync"
              tabIndex={0}
              className="pt-4 flex flex-col gap-2 overflow-y-auto"
            >
              <article className="rounded-[8px] bg-light-surface-container-low p-4 flex flex-col gap-1">
                <header className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                    upload
                  </span>
                  <h3 className="font-title text-[15px] leading-[22px] font-semibold text-light-on-surface">
                    Producer &amp; Consumer Flow
                  </h3>
                </header>
                <p className="font-body text-[12px] leading-[18px] text-light-on-surface-variant text-pretty">
                  {analysis.flowSummary}
                </p>
              </article>

              <article className="rounded-[8px] bg-light-surface-container-low p-4 flex flex-col gap-1">
                <header className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-light-secondary" aria-hidden="true">
                    lock
                  </span>
                  <h3 className="font-title text-[15px] leading-[22px] font-semibold text-light-on-surface">
                    Mutex Lock Protection
                  </h3>
                </header>
                <p
                  className={`font-body text-[12px] leading-[18px] text-pretty ${
                    analysis.hasMutexWarning ? "text-light-error font-medium" : "text-light-on-surface-variant"
                  }`}
                >
                  {analysis.mutexAnalysis}
                </p>
              </article>

              <article className="rounded-[8px] bg-light-surface-container-low p-4 flex flex-col gap-1">
                <header className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                    traffic
                  </span>
                  <h3 className="font-title text-[15px] leading-[22px] font-semibold text-light-on-surface">
                    Semaphore Slot Counting
                  </h3>
                </header>
                <p className="font-body text-[12px] leading-[18px] text-light-on-surface-variant text-pretty">
                  {analysis.semaphoreAnalysis}
                </p>
              </article>

              <article className="rounded-[8px] bg-light-surface-container-low p-4 flex flex-col gap-1">
                <header className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-light-secondary" aria-hidden="true">
                    hourglass_empty
                  </span>
                  <h3 className="font-title text-[15px] leading-[22px] font-semibold text-light-on-surface">
                    Full &amp; Empty Blocking
                  </h3>
                </header>
                <p className="font-body text-[12px] leading-[18px] text-light-on-surface-variant text-pretty">
                  {analysis.blockingBehavior}
                </p>
              </article>
            </div>
          ) : (
            <div
              role="tabpanel"
              id="panel-errors"
              aria-labelledby="tab-errors"
              tabIndex={0}
              className="pt-4 flex flex-col gap-2 overflow-y-auto"
            >
              {issueCount === 0 ? (
                <article className="rounded-[8px] bg-success-container p-4 flex flex-col gap-1">
                  <header className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-on-success-container" aria-hidden="true">
                      check_circle
                    </span>
                    <h3 className="font-title text-[15px] leading-[22px] font-semibold text-on-success-container">
                      No Synchronization Errors
                    </h3>
                  </header>
                  <p className="font-body text-[12px] leading-[18px] text-on-success-container">
                    Mutex lock ordering and empty/full semaphores are properly balanced for a{" "}
                    {safeSize}-slot bounded buffer.
                  </p>
                </article>
              ) : (
                analysis.issues.map((issue, index) => {
                  const isError = issue.severity === "error";
                  return (
                    <article
                      key={`${issue.title}-${index}`}
                      className={`rounded-[8px] border p-4 flex flex-col gap-2 ${
                        isError
                          ? "bg-light-error-container border-light-error text-light-on-error-container"
                          : "bg-warning-container border-warning text-on-warning-container"
                      }`}
                    >
                      <header className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                          {isError ? "error" : "warning"}
                        </span>
                        <h3 className="font-title text-[15px] leading-[22px] font-semibold">
                          {issue.title}
                        </h3>
                      </header>
                      <p className="font-body text-[12px] leading-[18px]">{issue.detail}</p>
                      <footer className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => onApplyFix(issue)}
                          className="px-3 py-1 rounded-[6px] bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[12px] leading-[16px] font-medium cursor-pointer transition-colors duration-100"
                        >
                          Apply Fix
                        </button>
                      </footer>
                    </article>
                  );
                })
              )}
            </div>
          )}
        </div>

        <footer className="pt-2 border-t border-light-outline-variant flex items-center justify-between gap-2">
          <span className="font-body text-[12px] leading-[18px] text-light-on-surface-variant truncate">
            {isAnalyzingAi ? "Analyzing C program with Gemini..." : analysis.summaryFooter}
          </span>
          <button
            type="button"
            disabled={isAnalyzingAi}
            onClick={onRunAiAnalysis}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-light-primary hover:bg-light-surface-container-low disabled:opacity-60 font-label text-[12px] leading-[16px] tracking-[0.1px] font-medium transition-colors duration-100 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span
              className={`material-symbols-outlined text-[16px] ${isAnalyzingAi ? "animate-spin" : ""}`}
              aria-hidden="true"
            >
              refresh
            </span>
            <span>{isAnalyzingAi ? "Analyzing" : "Analyze"}</span>
          </button>
        </footer>
      </article>
    </section>
  );
};
