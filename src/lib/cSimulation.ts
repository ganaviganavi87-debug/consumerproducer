export type PresetType = "valid" | "race" | "deadlock";

export interface DiagnosticIssue {
  severity: "error" | "warning";
  title: string;
  detail: string;
  fixedCode?: string;
}

export interface SyncAnalysis {
  flowSummary: string;
  mutexAnalysis: string;
  semaphoreAnalysis: string;
  blockingBehavior: string;
  summaryFooter: string;
  issues: DiagnosticIssue[];
  hasMutexWarning?: boolean;
  source: "static" | "gemini";
}

export interface SimulationStep {
  type: "produce" | "consume";
  item: number;
}

export interface ConsoleLine {
  id: string;
  text: string;
  tone: "muted" | "normal" | "error";
}

export function getPresetCode(preset: PresetType, size: number): string {
  const validCode = [
    "#include <stdio.h>",
    "#include <pthread.h>",
    "#include <semaphore.h>",
    "",
    `#define BUFFER_SIZE ${size}`,
    "int buffer[BUFFER_SIZE];",
    "int in = 0, out = 0;",
    "",
    "pthread_mutex_t mutex;",
    "sem_t empty, full;",
    "",
    "void* producer(void* arg) {",
    "  for (int i = 1; i <= 6; i++) {",
    "    sem_wait(&empty);",
    "    pthread_mutex_lock(&mutex);",
    "    buffer[in] = i;",
    '    printf("Producer: Item %d\\n", i);',
    "    in = (in + 1) % BUFFER_SIZE;",
    "    pthread_mutex_unlock(&mutex);",
    "    sem_post(&full);",
    "  }",
    "  return NULL;",
    "}",
    "",
    "void* consumer(void* arg) {",
    "  for (int i = 1; i <= 6; i++) {",
    "    sem_wait(&full);",
    "    pthread_mutex_lock(&mutex);",
    "    int item = buffer[out];",
    '    printf("Consumer: Item %d\\n", item);',
    "    out = (out + 1) % BUFFER_SIZE;",
    "    pthread_mutex_unlock(&mutex);",
    "    sem_post(&empty);",
    "  }",
    "  return NULL;",
    "}",
    "",
    "int main() {",
    "  pthread_mutex_init(&mutex, NULL);",
    "  sem_init(&empty, 0, BUFFER_SIZE);",
    "  sem_init(&full, 0, 0);",
    "  producer(NULL);",
    "  consumer(NULL);",
    "  return 0;",
    "}",
  ].join("\n");

  if (preset === "race") {
    return validCode
      .replace("    pthread_mutex_lock(&mutex);\n", "    // WARNING: mutex lock removed!\n")
      .replace("    pthread_mutex_unlock(&mutex);\n", "");
  }

  if (preset === "deadlock") {
    return validCode.replace(
      "    sem_wait(&empty);\n    pthread_mutex_lock(&mutex);",
      "    pthread_mutex_lock(&mutex);\n    sem_wait(&empty); // Deadlock risk!"
    );
  }

  return validCode;
}

export function parseBufferSizeFromCode(code: string, fallback: number): number {
  const defineMatch = code.match(/#define\s+BUFFER_SIZE\s+(-?\d+)/);
  if (defineMatch) {
    return parseInt(defineMatch[1], 10);
  }
  const arrMatch = code.match(/int\s+buffer\s*\[\s*(-?\d+)\s*\]/);
  if (arrMatch) {
    return parseInt(arrMatch[1], 10);
  }
  return fallback;
}

export function parseProducerConsumerCounts(code: string): {
  producer: number;
  consumer: number;
} {
  let prodCount = 6;
  let consCount = 6;

  const prodBlock = code.match(/producer\s*\([^)]*\)\s*\{[\s\S]*?\}/);
  if (prodBlock) {
    const pm = prodBlock[0].match(/for\s*\([^;]*;\s*[a-zA-Z_]\w*\s*(<=|<)\s*(\d+)/);
    if (pm) {
      const pVal = parseInt(pm[2], 10);
      prodCount = pm[1] === "<" ? Math.max(0, pVal) : pVal;
    }
  }

  const consBlock = code.match(/consumer\s*\([^)]*\)\s*\{[\s\S]*?\}/);
  if (consBlock) {
    const cm = consBlock[0].match(/for\s*\([^;]*;\s*[a-zA-Z_]\w*\s*(<=|<)\s*(\d+)/);
    if (cm) {
      const cVal = parseInt(cm[2], 10);
      consCount = cm[1] === "<" ? Math.max(0, cVal) : cVal;
    }
  }

  return {
    producer: Math.max(0, Math.min(32, prodCount)),
    consumer: Math.max(0, Math.min(32, consCount)),
  };
}

export function replaceBufferSizeInCode(code: string, newSize: number): string {
  if (/#define\s+BUFFER_SIZE\s+-?\d+/.test(code)) {
    return code.replace(/#define\s+BUFFER_SIZE\s+-?\d+/, `#define BUFFER_SIZE ${newSize}`);
  }
  if (/int\s+buffer\s*\[\s*-?\d+\s*\]/.test(code)) {
    return code.replace(/int\s+buffer\s*\[\s*-?\d+\s*\]/, `int buffer[${newSize}]`);
  }
  return code;
}

export function analyzeStaticSynchronization(
  code: string,
  size: number,
  counts: { producer: number; consumer: number }
): SyncAnalysis {
  const issues: DiagnosticIssue[] = [];
  const hasMutexLock = /pthread_mutex_lock\s*\(/.test(code);
  const hasMutexUnlock = /pthread_mutex_unlock\s*\(/.test(code);
  const hasSemEmpty = /sem_wait\s*\(\s*&?\s*empty\s*\)/.test(code);
  const hasSemFull = /sem_wait\s*\(\s*&?\s*full\s*\)/.test(code);
  const hasMain = /int\s+main\s*\(/.test(code);
  const hasDeadlockOrder = /pthread_mutex_lock[\s\S]{0,60}sem_wait/.test(code);

  const safeFixedSize = size > 0 && !Number.isNaN(size) ? Math.min(24, size) : 4;
  const fixedTemplate = getPresetCode("valid", safeFixedSize);

  if (Number.isNaN(size) || size <= 0) {
    issues.push({
      severity: "error",
      title: `Invalid Buffer Capacity (${size})`,
      detail: "Buffer capacity must be greater than 0. Set #define BUFFER_SIZE to a positive integer.",
      fixedCode: fixedTemplate,
    });
  }

  if (!hasMain) {
    issues.push({
      severity: "error",
      title: "Missing main() entry point",
      detail: "GCC requires an int main() function to compile and launch producer/consumer threads.",
      fixedCode: fixedTemplate,
    });
  }

  if (!hasMutexLock || !hasMutexUnlock) {
    issues.push({
      severity: "error",
      title: "Unprotected Critical Section (Race Condition)",
      detail: "Missing pthread_mutex_lock/unlock around shared buffer[in] or buffer[out] writes.",
      fixedCode: fixedTemplate,
    });
  }

  if (hasDeadlockOrder) {
    issues.push({
      severity: "warning",
      title: "Inverted Lock Order (Deadlock Risk)",
      detail: "Acquiring pthread_mutex_lock before sem_wait can deadlock when the buffer becomes full or empty.",
      fixedCode: fixedTemplate,
    });
  }

  if (!hasSemEmpty || !hasSemFull) {
    issues.push({
      severity: "warning",
      title: "Incomplete Semaphore Guards",
      detail: "Both sem_wait(&empty) and sem_wait(&full) are needed to prevent buffer overflow and underflow.",
      fixedCode: fixedTemplate,
    });
  }

  const safeSize = Math.max(1, Number.isNaN(size) ? 1 : size);

  const flowSummary = `producer() generates ${counts.producer} items into buffer[${size}], while consumer() processes ${counts.consumer} items using circular indexing.`;
  const mutexAnalysis =
    hasMutexLock && hasMutexUnlock
      ? "pthread_mutex_lock(&mutex) protects the critical section so producer and consumer never corrupt shared indices simultaneously."
      : "Warning: Mutex protection is missing. Concurrent threads may overwrite shared buffer slots.";
  const semaphoreAnalysis = `empty starts at ${safeSize} (available slots) and full starts at 0. Producer waits on empty and posts full; consumer does the reverse.`;
  const blockingBehavior = `When all ${safeSize} slots fill, sem_wait(&empty) blocks the producer until a slot is consumed. When 0 items remain, sem_wait(&full) blocks the consumer.`;

  const summaryFooter =
    issues.length === 0
      ? "Synchronization verified · 0 issues"
      : `${issues.length} synchronization ${issues.length === 1 ? "issue" : "issues"} detected`;

  return {
    flowSummary,
    mutexAnalysis,
    semaphoreAnalysis,
    blockingBehavior,
    summaryFooter,
    issues,
    hasMutexWarning: !hasMutexLock || !hasMutexUnlock,
    source: "static",
  };
}

export function buildBoundedBufferTrace(
  parsedSize: number,
  counts: { producer: number; consumer: number }
): {
  steps: SimulationStep[];
  waitingState: "producer_full" | "consumer_empty" | null;
} {
  const steps: SimulationStep[] = [];
  let p = 0;
  let c = 0;
  let occ = 0;
  let waitingState: "producer_full" | "consumer_empty" | null = null;

  while (p < counts.producer || c < counts.consumer) {
    let progressed = false;

    if (p < counts.producer && occ < parsedSize) {
      p++;
      occ++;
      steps.push({ type: "produce", item: p });
      progressed = true;
    }

    if (c < counts.consumer && occ > 0) {
      c++;
      occ--;
      steps.push({ type: "consume", item: c });
      progressed = true;
    }

    if (!progressed) {
      if (p < counts.producer && occ === parsedSize) {
        waitingState = "producer_full";
      } else if (c < counts.consumer && occ === 0) {
        waitingState = "consumer_empty";
      }
      break;
    }
  }

  return { steps, waitingState };
}
