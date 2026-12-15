/**
 * "Pied Piper" Action Compressor (Middle-Out Execution Engine)
 * 
 * First-Principles Latency Collapse & Boolean Short-Circuiting Engine
 * Designed to prevent serverless execution timeouts and compress complex
 * agent dependency graphs into ultra-low-latency execution paths.
 * 
 * Core Mechanisms:
 * 1. Boolean Short-Circuiting: If downstream conditions are already satisfied
 *    by the foundation data (W = 1.00), deterministic shortcuts bypass multi-turn LLM reasoning.
 * 2. DAG Action Folding: Collapses sequential multi-turn round-trips into atomic,
 *    parallel execution waves.
 * 3. Latency Budget Watchdog: If execution approaches the serverless ceiling (>8000ms),
 *    the watchdog seamlessly hands off execution state to the Cloudflare durable job runtime (cloudflare/src/jobs).
 */

export interface ActionNode {
  id: string;
  name: string;
  dependencies: string[]; // IDs of prerequisite steps
  booleanPrecondition?: (context: Record<string, unknown>) => boolean;
  execute: (context: Record<string, unknown>) => Promise<unknown>;
  estimatedDurationMs: number;
}

export interface CompressionPlan {
  totalOriginalSteps: number;
  compressedWaves: string[][]; // Array of parallel execution waves
  skippedSteps: string[];      // Steps eliminated via boolean short-circuiting
  estimatedCompressedLatencyMs: number;
  compressionRatio: number;    // e.g. 4.5x faster
}

export interface ExecutionResult {
  completedSteps: string[];
  skippedSteps: string[];
  context: Record<string, unknown>;
  elapsedMs: number;
  handedOffToDurable: boolean;
  durableHandoffReason?: string;
}

export class ActionCompressor {
  private latencyBudgetMs: number;

  constructor(latencyBudgetMs = 8500) {
    this.latencyBudgetMs = latencyBudgetMs;
  }

  /**
   * Compresses an array of dependent action nodes into optimal parallel execution waves.
   * Identifies boolean shortcuts that can be completely eliminated.
   */
  public analyzeAndCompress(
    nodes: ActionNode[],
    initialContext: Record<string, unknown>
  ): CompressionPlan {
    const skippedSteps: string[] = [];
    const activeNodes: ActionNode[] = [];

    // 1. Boolean Short-Circuiting: Eliminate steps whose outcomes are already proven or unnecessary
    for (const node of nodes) {
      if (node.booleanPrecondition && !node.booleanPrecondition(initialContext)) {
        skippedSteps.push(node.id);
      } else {
        activeNodes.push(node);
      }
    }

    // 2. DAG Dependency Resolution: Group independent nodes into parallel execution waves
    const waves: string[][] = [];
    const resolvedIds = new Set<string>(skippedSteps);
    let remaining = [...activeNodes];

    while (remaining.length > 0) {
      // Find all nodes whose dependencies have already been satisfied
      const readyNodes = remaining.filter((node) =>
        node.dependencies.every((dep) => resolvedIds.has(dep))
      );

      if (readyNodes.length === 0) {
        // Fallback for circular dependencies: force resolution of remaining nodes
        waves.push(remaining.map((r) => r.id));
        break;
      }

      const waveIds = readyNodes.map((n) => n.id);
      waves.push(waveIds);
      waveIds.forEach((id) => resolvedIds.add(id));
      remaining = remaining.filter((n) => !waveIds.includes(n.id));
    }

    // 3. Compute Theoretical Latency Compression
    const originalDurationMs = nodes.reduce((sum, n) => sum + n.estimatedDurationMs, 0);
    const compressedDurationMs = waves.reduce((sum, waveIds) => {
      const waveDurations = waveIds.map(
        (id) => nodes.find((n) => n.id === id)?.estimatedDurationMs || 0
      );
      return sum + Math.max(...waveDurations, 0);
    }, 0);

    const compressionRatio =
      originalDurationMs > 0 && compressedDurationMs > 0
        ? Number((originalDurationMs / compressedDurationMs).toFixed(2))
        : 1.0;

    return {
      totalOriginalSteps: nodes.length,
      compressedWaves: waves,
      skippedSteps,
      estimatedCompressedLatencyMs: compressedDurationMs,
      compressionRatio,
    };
  }

  /**
   * Executes a compressed workflow with active Latency Watchdog monitoring.
   * If latency crosses 85% of budget, it safely interrupts and yields to the Cloudflare durable job runtime.
   */
  public async executeCompressedWorkflow(
    nodes: ActionNode[],
    context: Record<string, unknown> = {},
    onDurableHandoff?: (remainingNodes: ActionNode[], currentContext: Record<string, unknown>) => Promise<void>
  ): Promise<ExecutionResult> {
    const startTime = Date.now();
    const plan = this.analyzeAndCompress(nodes, context);
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const completedSteps: string[] = [];

    for (const wave of plan.compressedWaves) {
      const elapsed = Date.now() - startTime;

      // Watchdog Check: If nearing serverless timeout, trigger seamless handoff
      if (elapsed >= this.latencyBudgetMs * 0.85) {
        const remainingNodes = nodes.filter(
          (n) => !completedSteps.includes(n.id) && !plan.skippedSteps.includes(n.id)
        );

        if (onDurableHandoff) {
          await onDurableHandoff(remainingNodes, context);
        }

        return {
          completedSteps,
          skippedSteps: plan.skippedSteps,
          context,
          elapsedMs: Date.now() - startTime,
          handedOffToDurable: true,
          durableHandoffReason: `Latency threshold exceeded (${elapsed}ms >= ${this.latencyBudgetMs * 0.85}ms). Handed off to the Cloudflare durable job runtime.`,
        };
      }

      // Execute all nodes in the current wave concurrently
      const wavePromises = wave.map(async (nodeId) => {
        const node = nodeMap.get(nodeId);
        if (!node) return;
        const result = await node.execute(context);
        context[node.id] = result;
        if (result && typeof result === "object" && !Array.isArray(result)) {
          Object.assign(context, result);
        }
        completedSteps.push(node.id);
      });

      await Promise.all(wavePromises);
    }

    return {
      completedSteps,
      skippedSteps: plan.skippedSteps,
      context,
      elapsedMs: Date.now() - startTime,
      handedOffToDurable: false,
    };
  }
}

export const actionCompressor = new ActionCompressor();
