import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WorkbenchHeader } from "./components/WorkbenchHeader";
import { CodeEditorPanel } from "./components/CodeEditorPanel";
import { BufferVisualizerPanel } from "./components/BufferVisualizerPanel";
import { OutputBadgeVariant, ProgramOutputPanel } from "./components/ProgramOutputPanel";
import { AiAssistantPanel } from "./components/AiAssistantPanel";
import {
  analyzeStaticSynchronization,
  buildBoundedBufferTrace,
  ConsoleLine,
  DiagnosticIssue,
  getPresetCode,
  parseBufferSizeFromCode,
  parseProducerConsumerCounts,
  PresetType,
  replaceBufferSizeInCode,
  SyncAnalysis,
} from "./lib/cSimulation";

const INITIAL_CONSOLE_LINES: ConsoleLine[] = [
  { id: "init-0", text: "$ gcc producer_consumer.c -pthread -o app && ./app", tone: "muted" },
  { id: "init-1", text: "Producer: Item 1", tone: "normal" },
  { id: "init-2", text: "Producer: Item 2", tone: "normal" },
  { id: "init-3", text: "Consumer: Item 1", tone: "normal" },
  { id: "init-4", text: "Producer: Item 3", tone: "normal" },
  { id: "init-5", text: "Consumer: Item 2", tone: "normal" },
  { id: "init-6", text: "Consumer: Item 3", tone: "normal" },
];

export default function App() {
  const initialCode = useMemo(() => getPresetCode("valid", 4), []);
  const [code, setCode] = useState<string>(initialCode);
  const [activePreset, setActivePreset] = useState<PresetType | null>("valid");
  const [bufferSize, setBufferSize] = useState<number>(4);

  // Buffer visualizer state (initial snapshot matches Stitch design)
  const [slots, setSlots] = useState<Array<number | null>>([1, 2, null, null]);
  const [inIdx, setInIdx] = useState<number>(2);
  const [outIdx, setOutIdx] = useState<number>(0);
  const [produced, setProduced] = useState<number>(2);
  const [consumed, setConsumed] = useState<number>(0);
  const [emptySlots, setEmptySlots] = useState<number>(2);
  const [fullSlots, setFullSlots] = useState<number>(2);
  const [mutexStatus, setMutexStatus] = useState<string>("Unlocked");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [deadlockError, setDeadlockError] = useState<string | null>(null);
  const [operationBannerText, setOperationBannerText] = useState<string>(
    "Click Compile & Run to watch items enter and leave."
  );

  // Editor & Console state
  const [editorStatus, setEditorStatus] = useState<string>("Ready to compile with GCC");
  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>(INITIAL_CONSOLE_LINES);
  const [outputStatusLabel, setOutputStatusLabel] = useState<string>("Output");
  const [outputStatusVariant, setOutputStatusVariant] = useState<OutputBadgeVariant>("success");

  // AI Assistant state
  const [analysis, setAnalysis] = useState<SyncAnalysis>(() =>
    analyzeStaticSynchronization(initialCode, 4, { producer: 6, consumer: 6 })
  );
  const [isAnalyzingAi, setIsAnalyzingAi] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const lineIdRef = useRef<number>(100);

  const nextLineId = () => {
    lineIdRef.current += 1;
    return `line-${lineIdRef.current}`;
  };

  const stopRunningSimulation = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopRunningSimulation();
  }, [stopRunningSimulation]);

  const counts = useMemo(() => parseProducerConsumerCounts(code), [code]);

  const runSimulation = useCallback(
    (sourceCode: string) => {
      stopRunningSimulation();
      setValidationError(null);
      setDeadlockError(null);
      setAiError(null);

      let parsedSize = parseBufferSizeFromCode(sourceCode, bufferSize);
      const parsedCounts = parseProducerConsumerCounts(sourceCode);
      setBufferSize(parsedSize);
      setAnalysis(analyzeStaticSynchronization(sourceCode, parsedSize, parsedCounts));

      if (Number.isNaN(parsedSize) || parsedSize <= 0) {
        const displaySize = Number.isNaN(parsedSize) ? 0 : parsedSize;
        setSlots([]);
        setInIdx(0);
        setOutIdx(0);
        setProduced(0);
        setConsumed(0);
        setEmptySlots(0);
        setFullSlots(0);
        setMutexStatus("Invalid");
        setValidationError(
          `Buffer capacity (${displaySize}) cannot be zero or negative. Enter a value >= 1.`
        );
        setConsoleLines([
          { id: nextLineId(), text: "$ gcc producer_consumer.c -pthread -o app", tone: "muted" },
          {
            id: nextLineId(),
            text: `validation error: BUFFER_SIZE must be > 0 (got ${displaySize})`,
            tone: "error",
          },
        ]);
        setOutputStatusLabel("Invalid Size");
        setOutputStatusVariant("error");
        setEditorStatus("Validation failed");
        setOperationBannerText("Execution blocked: buffer size must be greater than 0.");
        return;
      }

      if (parsedSize > 24) {
        parsedSize = 24;
        setBufferSize(24);
      }

      const hasMain = /int\s+main\s*\(/.test(sourceCode);
      if (!hasMain) {
        setConsoleLines([
          { id: nextLineId(), text: "$ gcc producer_consumer.c -pthread -o app", tone: "muted" },
          { id: nextLineId(), text: "error: undefined reference to `main'", tone: "error" },
        ]);
        setOutputStatusLabel("Compile Error");
        setOutputStatusVariant("error");
        setEditorStatus("Compilation failed");
        setOperationBannerText("Compilation failed: missing int main() entry point.");
        return;
      }

      const hasDeadlockOrder = /pthread_mutex_lock[\s\S]{0,60}sem_wait/.test(sourceCode);
      if (hasDeadlockOrder) {
        setSlots(new Array<number | null>(parsedSize).fill(null));
        setInIdx(0);
        setOutIdx(0);
        setProduced(0);
        setConsumed(0);
        setEmptySlots(parsedSize);
        setFullSlots(0);
        setMutexStatus("DEADLOCK");
        setDeadlockError(
          "Inverted lock order: Producer holds pthread_mutex_lock(&mutex) while waiting on sem_wait(&empty), blocking Consumer."
        );
        setConsoleLines([
          {
            id: nextLineId(),
            text: "$ gcc producer_consumer.c -pthread -o app && ./app",
            tone: "muted",
          },
          {
            id: nextLineId(),
            text: "[DEADLOCK] Thread holds mutex before sem_wait(); circular wait detected.",
            tone: "error",
          },
        ]);
        setOutputStatusLabel("Deadlock");
        setOutputStatusVariant("error");
        setEditorStatus("Execution halted (Deadlock)");
        setOperationBannerText("Deadlock: Producer & Consumer blocked on mutex/semaphore.");
        return;
      }

      const hasMutex =
        /pthread_mutex_lock\s*\(/.test(sourceCode) && /pthread_mutex_unlock\s*\(/.test(sourceCode);

      setOutputStatusLabel("Running");
      setOutputStatusVariant("success");
      setEditorStatus("Compiled with GCC · Executing...");
      setMutexStatus(hasMutex ? "Unlocked" : "No Mutex");

      let currentSlots = new Array<number | null>(parsedSize).fill(null);
      let curIn = 0;
      let curOut = 0;
      let curEmpty = parsedSize;
      let curFull = 0;
      let curProduced = 0;
      let curConsumed = 0;

      setSlots([...currentSlots]);
      setInIdx(0);
      setOutIdx(0);
      setProduced(0);
      setConsumed(0);
      setEmptySlots(curEmpty);
      setFullSlots(curFull);
      setConsoleLines([
        {
          id: nextLineId(),
          text: "$ gcc producer_consumer.c -pthread -o app && ./app",
          tone: "muted",
        },
      ]);

      const { steps, waitingState } = buildBoundedBufferTrace(parsedSize, parsedCounts);
      let stepIdx = 0;

      timerRef.current = window.setInterval(() => {
        if (stepIdx >= steps.length) {
          stopRunningSimulation();
          setMutexStatus(hasMutex ? "Unlocked" : "No Mutex");

          if (waitingState === "producer_full") {
            setOutputStatusLabel("Producer Waiting");
            setOutputStatusVariant("warning");
            setEditorStatus("Buffer full · Producer waiting on sem_wait(&empty)");
            setOperationBannerText(
              `Buffer Full (${curFull}/${parsedSize}): Producer waiting for consumer to free a slot.`
            );
            setConsoleLines((prev) => [
              ...prev,
              {
                id: nextLineId(),
                text: `[WAIT] Buffer full (${parsedSize}/${parsedSize}); producer blocked on sem_wait(&empty).`,
                tone: "muted",
              },
            ]);
          } else if (waitingState === "consumer_empty") {
            setOutputStatusLabel("Consumer Waiting");
            setOutputStatusVariant("warning");
            setEditorStatus("Buffer empty · Consumer waiting on sem_wait(&full)");
            setOperationBannerText(
              `Buffer Empty (0/${parsedSize}): Consumer waiting for producer to insert an item.`
            );
            setConsoleLines((prev) => [
              ...prev,
              {
                id: nextLineId(),
                text: `[WAIT] Buffer empty (0/${parsedSize}); consumer blocked on sem_wait(&full).`,
                tone: "muted",
              },
            ]);
          } else {
            setOutputStatusLabel("Exit 0");
            setOutputStatusVariant("success");
            setEditorStatus("Execution complete (Exit 0)");
            setOperationBannerText(
              `Done: ${curProduced} produced, ${curConsumed} consumed (${curFull}/${parsedSize} in buffer).`
            );
          }
          return;
        }

        const step = steps[stepIdx++];
        if (step.type === "produce") {
          currentSlots = [...currentSlots];
          currentSlots[curIn] = step.item;
          curIn = (curIn + 1) % parsedSize;
          curEmpty -= 1;
          curFull += 1;
          curProduced += 1;

          setMutexStatus(hasMutex ? "Producer" : "No Mutex");
          setOperationBannerText(
            `Producer inserted Item ${step.item} (${curFull}/${parsedSize} occupied)`
          );
          setConsoleLines((prev) => [
            ...prev,
            { id: nextLineId(), text: `Producer: Item ${step.item}`, tone: "normal" },
          ]);
        } else {
          const removed = currentSlots[curOut];
          currentSlots = [...currentSlots];
          currentSlots[curOut] = null;
          curOut = (curOut + 1) % parsedSize;
          curEmpty += 1;
          curFull -= 1;
          curConsumed += 1;

          setMutexStatus(hasMutex ? "Consumer" : "No Mutex");
          setOperationBannerText(
            `Consumer removed Item ${removed} (${curFull}/${parsedSize} occupied)`
          );
          setConsoleLines((prev) => [
            ...prev,
            { id: nextLineId(), text: `Consumer: Item ${removed}`, tone: "normal" },
          ]);
        }

        setSlots(currentSlots);
        setInIdx(curIn);
        setOutIdx(curOut);
        setProduced(curProduced);
        setConsumed(curConsumed);
        setEmptySlots(curEmpty);
        setFullSlots(curFull);
      }, 320);
    },
    [bufferSize, stopRunningSimulation]
  );

  const handleSelectBufferSize = (newSize: number) => {
    const updatedCode = replaceBufferSizeInCode(code, newSize);
    setCode(updatedCode);
    setBufferSize(newSize);
    runSimulation(updatedCode);
  };

  const handleLoadPreset = (preset: PresetType) => {
    const targetSize = bufferSize > 0 ? Math.min(24, bufferSize) : 4;
    const presetCode = getPresetCode(preset, targetSize);
    setActivePreset(preset);
    setCode(presetCode);
    runSimulation(presetCode);
  };

  const handleResetCode = () => {
    const resetCode = getPresetCode("valid", 4);
    setActivePreset("valid");
    setBufferSize(4);
    setCode(resetCode);
    runSimulation(resetCode);
  };

  const handleCodeChange = (nextCode: string) => {
    setActivePreset(null);
    setCode(nextCode);
  };

  const handleRunAiAnalysis = async () => {
    const parsedSize = parseBufferSizeFromCode(code, bufferSize);
    const parsedCounts = parseProducerConsumerCounts(code);

    setIsAnalyzingAi(true);
    setAiError(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          bufferSize: Number.isNaN(parsedSize) ? 0 : parsedSize,
          producerCount: parsedCounts.producer,
          consumerCount: parsedCounts.consumer,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || `Analysis failed with status ${response.status}`);
      }

      const issues: DiagnosticIssue[] = Array.isArray(payload.issues)
        ? payload.issues.map((item: Partial<DiagnosticIssue>) => ({
            severity: item.severity === "warning" ? "warning" : "error",
            title: String(item.title ?? "Synchronization Issue"),
            detail: String(item.detail ?? "Review lock and semaphore usage."),
            fixedCode: typeof item.fixedCode === "string" ? item.fixedCode : undefined,
          }))
        : [];

      const hasMutexWarning = issues.some((iss) =>
        /mutex|race|critical/i.test(`${iss.title} ${iss.detail}`)
      );

      setAnalysis({
        flowSummary: String(payload.flowSummary ?? analysis.flowSummary),
        mutexAnalysis: String(payload.mutexAnalysis ?? analysis.mutexAnalysis),
        semaphoreAnalysis: String(payload.semaphoreAnalysis ?? analysis.semaphoreAnalysis),
        blockingBehavior: String(payload.blockingBehavior ?? analysis.blockingBehavior),
        summaryFooter: String(
          payload.summaryFooter ??
            (issues.length === 0
              ? "Synchronization verified · 0 issues"
              : `${issues.length} synchronization issue(s) detected`)
        ),
        issues,
        hasMutexWarning,
        source: "gemini",
      });
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "Unable to complete Gemini analysis. Check your connection or API key."
      );
    } finally {
      setIsAnalyzingAi(false);
    }
  };

  const handleApplyFix = (issue: DiagnosticIssue) => {
    const fallbackSize = bufferSize > 0 ? Math.min(24, bufferSize) : 4;
    const nextCode =
      issue.fixedCode && issue.fixedCode.trim().length > 0
        ? issue.fixedCode
        : getPresetCode("valid", fallbackSize);
    setActivePreset(issue.fixedCode ? null : "valid");
    setCode(nextCode);
    runSimulation(nextCode);
  };

  const handleClearOutput = () => {
    setConsoleLines([{ id: nextLineId(), text: "$ ready", tone: "muted" }]);
  };

  return (
    <div className="min-h-screen flex flex-col max-w-[1440px] mx-auto px-4 lg:px-6 py-6 gap-6">
      <WorkbenchHeader
        bufferSize={bufferSize}
        onSelectBufferSize={handleSelectBufferSize}
        onResetCode={handleResetCode}
        onCompileAndRun={() => runSimulation(code)}
      />

      <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
        <CodeEditorPanel
          code={code}
          onChangeCode={handleCodeChange}
          onLoadPreset={handleLoadPreset}
          activePreset={activePreset}
          editorStatus={editorStatus}
          producerCount={counts.producer}
          consumerCount={counts.consumer}
        />

        <section className="lg:col-span-4 flex flex-col gap-6">
          <BufferVisualizerPanel
            capacity={bufferSize}
            produced={produced}
            consumed={consumed}
            emptySlots={emptySlots}
            fullSlots={fullSlots}
            slots={slots}
            inIdx={inIdx}
            outIdx={outIdx}
            mutexStatus={mutexStatus}
            validationError={validationError}
            deadlockError={deadlockError}
            operationBannerText={operationBannerText}
          />

          <ProgramOutputPanel
            lines={consoleLines}
            statusLabel={outputStatusLabel}
            statusVariant={outputStatusVariant}
            onClearOutput={handleClearOutput}
          />
        </section>

        <AiAssistantPanel
          analysis={analysis}
          bufferSize={bufferSize}
          isAnalyzingAi={isAnalyzingAi}
          aiError={aiError}
          onRunAiAnalysis={handleRunAiAnalysis}
          onApplyFix={handleApplyFix}
        />
      </main>
    </div>
  );
}
