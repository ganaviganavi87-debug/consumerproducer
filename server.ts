import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

interface AnalyzeRequestBody {
  code?: unknown;
  bufferSize?: unknown;
  producerCount?: unknown;
  consumerCount?: unknown;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY is not configured in environment secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "256kb" }));

  app.post("/api/analyze", async (req, res) => {
    try {
      const body = req.body as AnalyzeRequestBody;
      if (typeof body?.code !== "string" || body.code.trim().length === 0) {
        return res.status(400).json({ error: "C source code is required for analysis." });
      }
      if (body.code.length > 30000) {
        return res.status(400).json({ error: "C source code exceeds maximum allowed length." });
      }

      const bufferSize =
        typeof body.bufferSize === "number" && Number.isFinite(body.bufferSize)
          ? body.bufferSize
          : 4;
      const producerCount =
        typeof body.producerCount === "number" && Number.isFinite(body.producerCount)
          ? body.producerCount
          : 6;
      const consumerCount =
        typeof body.consumerCount === "number" && Number.isFinite(body.consumerCount)
          ? body.consumerCount
          : 6;

      let ai: GoogleGenAI;
      try {
        ai = getGeminiClient();
      } catch (err) {
        return res.status(503).json({
          error:
            err instanceof Error
              ? err.message
              : "Gemini API key is unavailable. Configure GEMINI_API_KEY in Settings > Secrets.",
        });
      }

      const prompt = [
        "Analyze the following C Producer-Consumer POSIX threads (pthread + semaphore) program.",
        `Detected BUFFER_SIZE: ${bufferSize}. Detected producer iterations: ${producerCount}. Detected consumer iterations: ${consumerCount}.`,
        "Evaluate:",
        "1. Producer & consumer data flow (loop bounds, circular indexing, buffer access).",
        "2. Mutex lock protection (pthread_mutex_lock / pthread_mutex_unlock around critical sections, missing locks, or unmatched locks).",
        "3. Semaphore slot counting (sem_init values for empty and full, sem_wait / sem_post pairing).",
        "4. Lock ordering & blocking behavior (deadlock risk if pthread_mutex_lock is acquired before sem_wait, buffer capacity <= 0, missing main(), compilation syntax errors).",
        "If any concurrency bug, deadlock risk, or invalid buffer capacity exists, return concrete items in `issues` and provide a complete, compilable corrected C program in `fixedCode` that preserves the user's intent and valid positive buffer size (default to 4 if current bufferSize <= 0).",
        "Keep every summary field concise (1-2 clear sentences, plain text, no markdown fences or code-comment prefixes).",
        "",
        "C Source Code:",
        body.code,
      ].join("\n");

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "You are an expert C systems programming and POSIX concurrency analyzer. Return crisp, accurate technical explanations and diagnostics strictly matching the JSON schema.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              flowSummary: {
                type: Type.STRING,
                description: "1-2 sentence summary of producer() and consumer() item flow and circular indexing.",
              },
              mutexAnalysis: {
                type: Type.STRING,
                description: "1-2 sentence analysis of mutex lock/unlock protection around the shared buffer.",
              },
              semaphoreAnalysis: {
                type: Type.STRING,
                description: "1-2 sentence analysis of empty and full semaphore initialization and wait/post usage.",
              },
              blockingBehavior: {
                type: Type.STRING,
                description: "1-2 sentence explanation of full-buffer and empty-buffer blocking behavior.",
              },
              summaryFooter: {
                type: Type.STRING,
                description: "Short footer status such as 'Synchronization verified · 0 issues' or '1 synchronization issue detected'.",
              },
              issues: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    severity: {
                      type: Type.STRING,
                      description: "Either 'error' or 'warning'.",
                    },
                    title: {
                      type: Type.STRING,
                      description: "Short diagnostic title.",
                    },
                    detail: {
                      type: Type.STRING,
                      description: "Clear 1-2 sentence explanation of the bug or synchronization hazard and how to fix it.",
                    },
                    fixedCode: {
                      type: Type.STRING,
                      description: "Optional complete corrected C source code resolving this issue.",
                    },
                  },
                  required: ["severity", "title", "detail"],
                },
              },
            },
            required: [
              "flowSummary",
              "mutexAnalysis",
              "semaphoreAnalysis",
              "blockingBehavior",
              "summaryFooter",
              "issues",
            ],
          },
        },
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        return res.status(502).json({ error: "Received empty analysis response from Gemini." });
      }

      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to analyze C synchronization program.";
      const status =
        message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED")
          ? 403
          : message.includes("RESOURCE_EXHAUSTED")
            ? 429
            : 500;
      return res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
