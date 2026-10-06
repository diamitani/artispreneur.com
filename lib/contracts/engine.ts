/**
 * Contracts Engine with TypeSafe Jev System One validation
 */
import { getContractBySlug, CONTRACT_TEMPLATES, ContractTemplate } from "@/data/contracts";
import { evaluateSkillIntent } from "@/lib/agent/jev";

export interface ContractAuditResult {
  template: ContractTemplate;
  isComplete: boolean;
  validationScore: number;
  warnings: string[];
  markdown: string;
}

export function buildContract(slug: string, customVars: Record<string, string>): ContractAuditResult | null {
  const template = getContractBySlug(slug);
  if (!template) return null;

  const merged = { ...template.defaultVariables, ...customVars };
  const warnings: string[] = [];

  // Check required fields
  for (const [key, val] of Object.entries(merged)) {
    if (!val || val.trim().length === 0 || val.includes("[") || val.includes("...")) {
      warnings.push(`Variable '${key}' has placeholder or empty content: "${val}"`);
    }
  }

  // Split sheet verification
  if (slug === "split-sheet-agreement") {
    const pMaster = parseFloat(merged.producerMasterShare || "0");
    const aMaster = parseFloat(merged.artistMasterShare || "0");
    if (Math.abs(pMaster + aMaster - 100) > 0.01) {
      warnings.push(`Master shares must total 100.00% (currently ${pMaster + aMaster}%)`);
    }

    const pPub = parseFloat(merged.producerPubShare || "0");
    const aPub = parseFloat(merged.artistPubShare || "0");
    if (Math.abs(pPub + aPub - 100) > 0.01) {
      warnings.push(`Composition/Publishing shares must total 100.00% (currently ${pPub + aPub}%)`);
    }
  }

  const markdown = template.generateMarkdown(merged);
  const isComplete = warnings.length === 0;
  const validationScore = Math.max(0, 100 - warnings.length * 20);

  return {
    template,
    isComplete,
    validationScore,
    warnings,
    markdown,
  };
}

export { CONTRACT_TEMPLATES, getContractBySlug };
