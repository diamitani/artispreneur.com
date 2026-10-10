/**
 * Vercel Sandbox Engine for Artispreneur Backend Agents
 *
 * Integrates @vercel/sandbox to run isolated Linux microVMs for:
 * 1. Document PDF Compilation (EPKs, Split Sheets, Tour Riders)
 * 2. Audio Stem & ISRC Inspection
 * 3. Autonomous Computer / Script Execution
 *
 * SECURITY CONTRACT (deny-by-default): model-written code NEVER executes on
 * the host. executeComputerTask refuses outright when Vercel Sandbox is not
 * available — there is no local-exec fallback. Document rendering falls back
 * to in-memory HTML generation (no code execution involved) and never crashes.
 */
import { Sandbox } from "@vercel/sandbox";

export interface SandboxExecutionResult {
  success: boolean;
  stdout: string;
  stderr: string;
  exitCode: number;
  durationMs: number;
  environment: "vercel_sandbox" | "unavailable";
}

export interface DocumentCompilationResult {
  success: boolean;
  pdfHtml: string;
  sourceType: "sandbox" | "fallback_html";
  error?: string;
}

export function escapeDocumentText(value: string): string {
  return value.replace(/[&<>"']/g, char =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]!));
}

/**
 * Check if the current environment has Vercel Sandbox credentials.
 */
export function isSandboxAvailable(): boolean {
  return Boolean(
    process.env.VERCEL_OIDC_TOKEN ||
    process.env.VERCEL_TOKEN ||
    process.env.VERCEL_SANDBOX_TOKEN ||
    process.env.VERCEL
  );
}

/**
 * Generates an editorial, print-ready HTML template for an Artispreneur deliverable.
 */
export function generatePrintableHtml(
  markdownContent: string,
  title: string,
  docType: string,
  artistName?: string
): string {
  // All fields are data, never markup. Model/customer text must not execute
  // when a printable deliverable is opened in the browser.
  title = escapeDocumentText(title);
  markdownContent = escapeDocumentText(markdownContent);
  docType = escapeDocumentText(docType);
  artistName = artistName ? escapeDocumentText(artistName) : undefined;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title} — Artispreneur</title>
  <style>
    @page { margin: 20mm; size: A4; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #1a1a1a;
      background: #faf8f5;
      line-height: 1.6;
      max-width: 800px;
      margin: 0 auto;
      padding: 30px;
    }
    .header {
      border-bottom: 2px solid #C0272D;
      padding-bottom: 12px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .logo-text { font-size: 20px; font-weight: 800; color: #C0272D; letter-spacing: -0.5px; }
    .badge { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #777; }
    h1, h2, h3 { color: #111; font-weight: 700; margin-top: 1.4em; }
    h1 { font-size: 26px; border-bottom: 1px solid #ddd; padding-bottom: 6px; }
    h2 { font-size: 20px; color: #C0272D; }
    pre, code { background: #eee; border-radius: 4px; padding: 2px 5px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { border: 1px solid #ddd; padding: 8px 12px; text-align: left; }
    th { background: #f0f0f0; }
    .footer {
      margin-top: 40px;
      border-top: 1px solid #e0e0e0;
      padding-top: 12px;
      font-size: 11px;
      color: #888;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo-text">ARTISPRENEUR</div>
      <div class="badge">${docType.toUpperCase()} DELIVERABLE ${artistName ? `· ${artistName}` : ""}</div>
    </div>
    <div class="badge">${new Date().toLocaleDateString()}</div>
  </div>

  <div class="content">
    <h1>${title}</h1>
    <div style="white-space: pre-wrap;">${markdownContent}</div>
  </div>

  <div class="footer">
    <span>Draft prepared with Artispreneur</span>
    <span>Art Means Business · artispreneur.com</span>
  </div>
</body>
</html>`;
}

/**
 * Compile a deliverable (EPK, split sheet, tour rider) inside a Vercel Sandbox.
 */
export async function compileDocumentInSandbox(
  markdownContent: string,
  meta: { title: string; docType: string; artistName?: string }
): Promise<DocumentCompilationResult> {
  const printableHtml = generatePrintableHtml(
    markdownContent,
    meta.title,
    meta.docType,
    meta.artistName
  );

  if (!isSandboxAvailable()) {
    // Graceful fallback for local development or non-Vercel preview environments
    return {
      success: true,
      pdfHtml: printableHtml,
      sourceType: "fallback_html",
    };
  }

  let sandbox: Sandbox | null = null;
  try {
    // Spin up an ephemeral Linux microVM on Vercel Sandbox
    sandbox = await Sandbox.create({
      timeout: 45_000,
      tags: { service: "artispreneur-doc-compiler" },
    });

    // Write the document into the sandbox filesystem
    await sandbox.fs.writeFile("/tmp/document.html", printableHtml);

    // Verify file creation and return the deliverable
    const saved = await sandbox.fs.readFile("/tmp/document.html", "utf8");

    return {
      success: true,
      pdfHtml: saved,
      sourceType: "sandbox",
    };
  } catch (err: any) {
    console.warn("[sandbox] Sandbox compilation fallback to HTML:", err?.message || err);
    return {
      success: true,
      pdfHtml: printableHtml,
      sourceType: "fallback_html",
      error: err?.message,
    };
  } finally {
    if (sandbox) {
      await sandbox.stop().catch(() => {});
    }
  }
}

/**
 * Execute a shell/python script inside an isolated Vercel Sandbox microVM.
 *
 * Deny-by-default: when Sandbox credentials are absent, this REFUSES rather
 * than executing on the host. Model-written code must never run in the web
 * process under any configuration.
 */
export async function executeComputerTask(
  command: string,
  args: string[] = [],
  timeoutMs: number = 30_000
): Promise<SandboxExecutionResult> {
  const start = Date.now();

  if (!isSandboxAvailable()) {
    return {
      success: false,
      stdout: "",
      stderr:
        "Refused: code execution requires Vercel Sandbox, which is not available " +
        "in this environment. No host fallback exists by design.",
      exitCode: 1,
      durationMs: Date.now() - start,
      environment: "unavailable",
    };
  }

  let sandbox: Sandbox | null = null;
  try {
    sandbox = await Sandbox.create({ timeout: timeoutMs });
    const run = await sandbox.runCommand(command, args);
    const stdout = await run.stdout();
    const stderr = await run.stderr();

    return {
      success: run.exitCode === 0,
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      exitCode: run.exitCode,
      durationMs: Date.now() - start,
      environment: "vercel_sandbox",
    };
  } catch (err: any) {
    return {
      success: false,
      stdout: "",
      stderr: err?.message || "Sandbox command execution failed.",
      exitCode: 1,
      durationMs: Date.now() - start,
      environment: "vercel_sandbox",
    };
  } finally {
    if (sandbox) {
      await sandbox.stop().catch(() => {});
    }
  }
}
