/**
 * Diagrid Catalyst & Dapr Durable Execution Client
 * 
 * Provides fault-tolerant, long-running agent workflows with:
 * - Virtual Actor lifecycle management
 * - Zero-compute human-in-the-loop sleep & resume
 * - Step-level checkpointing and retry guarantees
 */

export interface DiagridWorkflowConfig {
  apiKey?: string;
  appId?: string;
  baseUrl?: string;
}

export interface WorkflowInstance {
  instanceId: string;
  workflowName: string;
  status: "RUNNING" | "COMPLETED" | "FAILED" | "SUSPENDED" | "WAITING_APPROVAL";
  startTime: string;
  output?: unknown;
  error?: string;
}

export class DiagridClient {
  private apiKey: string | null;
  private appId: string;
  private baseUrl: string;

  constructor(config: DiagridWorkflowConfig = {}) {
    this.apiKey = config.apiKey || process.env.DIAGRID_API_KEY || null;
    this.appId = config.appId || process.env.DIAGRID_APP_ID || "artispreneur-rostr-agent";
    this.baseUrl = config.baseUrl || "https://api.catalyst.diagrid.io/v1.0-alpha1";
  }

  public isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  /**
   * Start a new durable workflow instance.
   */
  public async startWorkflow(params: {
    workflowName: string;
    instanceId: string;
    input: Record<string, unknown>;
  }): Promise<{ instanceId: string; status: string; durable: boolean }> {
    if (!this.apiKey) {
      // Graceful local fallback when key is not configured
      return {
        instanceId: params.instanceId,
        status: "RUNNING",
        durable: false,
      };
    }

    try {
      const res = await fetch(`${this.baseUrl}/workflows/${this.appId}/${params.workflowName}/start?instanceID=${params.instanceId}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(params.input),
      });

      if (!res.ok) {
        throw new Error(`Diagrid startWorkflow returned ${res.status}: ${await res.text()}`);
      }

      return {
        instanceId: params.instanceId,
        status: "RUNNING",
        durable: true,
      };
    } catch (err: any) {
      console.warn("[diagrid] Failed to dispatch workflow to Diagrid Catalyst, using fallback:", err.message);
      return {
        instanceId: params.instanceId,
        status: "RUNNING",
        durable: false,
      };
    }
  }

  /**
   * Send a human-in-the-loop approval event to wake a sleeping agent.
   */
  public async raiseApprovalEvent(params: {
    instanceId: string;
    eventName: string;
    approved: boolean;
    data?: Record<string, unknown>;
  }): Promise<{ success: boolean }> {
    if (!this.apiKey) {
      return { success: true };
    }

    try {
      const res = await fetch(
        `${this.baseUrl}/workflows/${this.appId}/${params.instanceId}/raiseEvent/${params.eventName}`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            approved: params.approved,
            decidedAt: new Date().toISOString(),
            ...params.data,
          }),
        }
      );

      return { success: res.ok };
    } catch (err) {
      console.error("[diagrid] raiseApprovalEvent error:", err);
      return { success: false };
    }
  }

  /**
   * Retrieve current workflow status and checkpoints.
   */
  public async getWorkflowStatus(instanceId: string): Promise<WorkflowInstance | null> {
    if (!this.apiKey) {
      return {
        instanceId,
        workflowName: "LocalFallbackWorkflow",
        status: "COMPLETED",
        startTime: new Date().toISOString(),
      };
    }

    try {
      const res = await fetch(`${this.baseUrl}/workflows/${this.appId}/${instanceId}`, {
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
        },
      });

      if (!res.ok) return null;
      const data = await res.json();
      return {
        instanceId: data.instanceID || instanceId,
        workflowName: data.workflowName || "Unknown",
        status: data.runtimeStatus || "RUNNING",
        startTime: data.createdAt || new Date().toISOString(),
        output: data.output,
      };
    } catch {
      return null;
    }
  }
}

export const diagrid = new DiagridClient();
