/**
 * Unified Meta-Agent Compiler Interfaces
 * Integrates One Must Act (W=1.00), Jev Intent, PAL Manifest, and ROSTR State.
 */

export interface UniversalAgentSpec {
  name: string;
  industry: string;
  role: string;
  requiredFoundationFields: string[]; // Fields required for W = 1.00
  multipliers: string[];              // Connected tools / automations
  proFeature: boolean;
}