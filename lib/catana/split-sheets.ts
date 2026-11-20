import crypto from "crypto";

export interface PublishingSplitEntry {
  id?: string;
  contributor_name: string;
  legal_name?: string;
  email?: string;
  role: string; // "Songwriter", "Composer", "Lyricist", "Producer", "Co-Producer", etc.
  writer_share_percent: number; // 0-100
  publisher_share_percent: number; // 0-100
  total_composition_share_percent: number; // writer + publisher or declared total, 0-100
  pro_affiliation?: string; // ASCAP, BMI, SESAC, SOCAN, PRS, GEMA, etc.
  pro_cae_ipi?: string;
  publisher_name?: string;
  publisher_ipi?: string;
  admin_publisher?: string;
  status?: "draft" | "pending_signature" | "signed" | "rejected";
}

export interface MasterSplitEntry {
  id?: string;
  contributor_name: string;
  legal_name?: string;
  email?: string;
  role: string; // "Primary Artist", "Featured Artist", "Producer", "Label", "Mixer", etc.
  ownership_percent: number; // 0-100
  revenue_share_percent: number; // 0-100
  label_or_master_owner?: string;
  recoupment_terms?: string;
  status?: "draft" | "pending_signature" | "signed" | "rejected";
}

export interface TrackAgreementEntry {
  id: string;
  agreement_type:
    | "production"
    | "work_for_hire"
    | "songwriter"
    | "label"
    | "split_sheet"
    | "sample_clearance"
    | "featured_artist_release";
  title: string;
  parties: string[];
  effective_date?: string;
  status: "draft" | "pending_review" | "signed" | "active";
  file_url?: string;
  notes?: string;
}

export interface SplitSheetDraft {
  id: string;
  track_id: string;
  composition_title: string;
  recording_title: string;
  artist_name: string;
  isrc?: string | null;
  upc?: string | null;
  iswc?: string | null;
  created_at: string;
  governing_jurisdiction: string;
  publishing_splits: PublishingSplitEntry[];
  master_splits: MasterSplitEntry[];
  agreements: TrackAgreementEntry[];
  validation: {
    publishing_total: number;
    master_total: number;
    is_publishing_valid: boolean;
    is_master_valid: boolean;
    is_complete: boolean;
    errors: string[];
  };
}

/**
 * Validate that shares sum up to exactly 100.00% using fixed-decimal math.
 */
export function validateSplits(
  publishing: PublishingSplitEntry[],
  master: MasterSplitEntry[]
): {
  publishing_total: number;
  master_total: number;
  is_publishing_valid: boolean;
  is_master_valid: boolean;
  is_complete: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Round to 2 decimals to prevent floating point imprecision
  const pubTotal = Math.round(
    publishing.reduce((acc, p) => acc + (p.total_composition_share_percent || 0), 0) * 100
  ) / 100;

  const masterTotal = Math.round(
    master.reduce((acc, m) => acc + (m.ownership_percent || 0), 0) * 100
  ) / 100;

  const validPercent = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
  const publishingSharesValid = publishing.every(p => validPercent(p.total_composition_share_percent));
  const masterSharesValid = master.every(m => validPercent(m.ownership_percent));
  const isPublishingValid = publishingSharesValid && Math.round(pubTotal * 100) === 10000;
  const isMasterValid = masterSharesValid && Math.round(masterTotal * 100) === 10000;
  if (!publishingSharesValid) errors.push("Every composition share must be a finite percentage between 0 and 100.");
  if (!masterSharesValid) errors.push("Every master share must be a finite percentage between 0 and 100.");

  if (publishing.length === 0) errors.push("Publishing ownership has not been supplied.");
  if (master.length === 0) errors.push("Master ownership has not been supplied.");
  if (!isPublishingValid && publishing.length > 0) {
    errors.push(
      `Publishing / Composition ownership must equal 100.00% (currently ${pubTotal.toFixed(2)}%).`
    );
  }

  if (!isMasterValid && master.length > 0) {
    errors.push(
      `Sound Recording / Master ownership must equal 100.00% (currently ${masterTotal.toFixed(2)}%).`
    );
  }

  return {
    publishing_total: pubTotal,
    master_total: masterTotal,
    is_publishing_valid: isPublishingValid,
    is_master_valid: isMasterValid,
    is_complete: publishing.length > 0 && master.length > 0 && isPublishingValid && isMasterValid,
    errors,
  };
}

/**
 * Generate a complete, beautifully styled HTML split sheet document
 * that can be downloaded, printed to PDF, or viewed in the browser.
 */
export function generateSplitSheetHtml(draft: SplitSheetDraft): string {
  const dateStr = new Date(draft.created_at).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const checksum = crypto
    .createHash("sha256")
    .update(JSON.stringify({ id: draft.id, p: draft.publishing_splits, m: draft.master_splits }))
    .digest("hex")
    .slice(0, 16);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <title>Split Sheet — ${escapeHtml(draft.composition_title)}</title>
  <style>
    @page { margin: 20mm; size: letter; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1a1a1a;
      line-height: 1.5;
      padding: 30px;
      max-width: 800px;
      margin: 0 auto;
    }
    .header {
      border-bottom: 2px solid #000;
      padding-bottom: 15px;
      margin-bottom: 25px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .title { font-size: 24px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
    .subtitle { font-size: 13px; color: #555; margin-top: 4px; }
    .doc-meta { font-size: 11px; text-align: right; color: #666; font-family: monospace; }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      background: #f8f9fa;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 15px;
      margin-bottom: 25px;
      font-size: 12px;
    }
    .info-item strong { display: inline-block; width: 130px; color: #4a5568; }
    h2 {
      font-size: 14px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-top: 25px;
      margin-bottom: 8px;
      padding-bottom: 4px;
      border-bottom: 1px solid #cbd5e0;
      color: #1a202c;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
      margin-bottom: 20px;
    }
    th, td {
      border: 1px solid #cbd5e0;
      padding: 8px 10px;
      text-align: left;
    }
    th {
      background: #edf2f7;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 10px;
      color: #2d3748;
    }
    .text-right { text-align: right; }
    .total-row { font-weight: bold; background: #f7fafc; }
    .legal-notice {
      font-size: 10px;
      color: #718096;
      border-top: 1px solid #e2e8f0;
      padding-top: 15px;
      margin-top: 30px;
      line-height: 1.6;
    }
    .signatures {
      margin-top: 35px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 25px;
    }
    .sig-block {
      border-top: 1px solid #000;
      padding-top: 6px;
      font-size: 11px;
    }
    .sig-block p { margin: 2px 0; }
    .badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: bold;
      text-transform: uppercase;
    }
    .badge-valid { background: #c6f6d5; color: #22543d; }
    .badge-warn { background: #feebc8; color: #744210; }
  </style>
</head>
<body>

  <div class="header">
    <div>
      <div class="title">Musical Work & Master Split Sheet</div>
      <div class="subtitle">Artispreneur | Unsigned ownership review draft</div>
    </div>
    <div class="doc-meta">
      <div>Ref ID: ${escapeHtml(draft.id)}</div>
      <div>Date: ${dateStr}</div>
      <div>Hash: ${checksum}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-item"><strong>Song Title:</strong> ${escapeHtml(draft.composition_title)}</div>
    <div class="info-item"><strong>Primary Artist:</strong> ${escapeHtml(draft.artist_name)}</div>
    <div class="info-item"><strong>ISRC:</strong> ${draft.isrc ? escapeHtml(draft.isrc) : "Not Assigned"}</div>
    <div class="info-item"><strong>ISWC:</strong> ${draft.iswc ? escapeHtml(draft.iswc) : "Not Assigned"}</div>
    <div class="info-item"><strong>UPC / EAN:</strong> ${draft.upc ? escapeHtml(draft.upc) : "Not Assigned"}</div>
    <div class="info-item"><strong>Governing Law:</strong> ${escapeHtml(draft.governing_jurisdiction)}</div>
  </div>

  <div class="legal-notice"><strong>Unsigned review draft.</strong> These are declared details, not verified ownership, signatures, clearance or registration.
    ${draft.validation.errors.length ? `<ul>${draft.validation.errors.map(error => `<li>${escapeHtml(error)}</li>`).join("")}</ul>` : "Both declared ownership totals equal 100%. Every party still needs to review and agree."}
  </div>

  <h2>1. Underlying Composition / Publishing Ownership (Musical Work)</h2>
  <p style="font-size:11px; color:#4a5568; margin-bottom:8px;">
    Proposed composition ownership for review by every listed writer, lyricist and composer:
  </p>
  <table>
    <thead>
      <tr>
        <th>Collaborator / Legal Name</th>
        <th>Role</th>
        <th>PRO</th>
        <th>CAE / IPI</th>
        <th>Publisher</th>
        <th class="text-right">Writer %</th>
        <th class="text-right">Publisher %</th>
        <th class="text-right">Total %</th>
      </tr>
    </thead>
    <tbody>
      ${draft.publishing_splits
        .map(
          (p) => `<tr>
        <td><strong>${escapeHtml(p.contributor_name)}</strong>${p.legal_name ? `<br><small style="color:#718096">Legal: ${escapeHtml(p.legal_name)}</small>` : ""}</td>
        <td>${escapeHtml(p.role)}</td>
        <td>${escapeHtml(p.pro_affiliation || "Not supplied")}</td>
        <td>${escapeHtml(p.pro_cae_ipi || "--")}</td>
        <td>${escapeHtml(p.publisher_name || "Not supplied")}</td>
        <td class="text-right">${p.writer_share_percent.toFixed(2)}%</td>
        <td class="text-right">${p.publisher_share_percent.toFixed(2)}%</td>
        <td class="text-right"><strong>${p.total_composition_share_percent.toFixed(2)}%</strong></td>
      </tr>`
        )
        .join("")}
      <tr class="total-row">
        <td colspan="7" class="text-right">Total Composition Ownership:</td>
        <td class="text-right">
          ${draft.validation.publishing_total.toFixed(2)}%
          <span class="badge ${draft.validation.is_publishing_valid ? "badge-valid" : "badge-warn"}">
            ${draft.validation.is_publishing_valid ? "Totals 100.00%" : "Incomplete"}
          </span>
        </td>
      </tr>
    </tbody>
  </table>

  <h2>2. Sound Recording / Master Ownership (Master Recording)</h2>
  <p style="font-size:11px; color:#4a5568; margin-bottom:8px;">
    The sound recording and master rights are held and revenue shared as defined below:
  </p>
  <table>
    <thead>
      <tr>
        <th>Party / Contributor</th>
        <th>Role</th>
        <th>Label / Master Owner</th>
        <th>Recoupment Terms</th>
        <th class="text-right">Master Ownership %</th>
        <th class="text-right">Revenue Share %</th>
      </tr>
    </thead>
    <tbody>
      ${draft.master_splits
        .map(
          (m) => `<tr>
        <td><strong>${escapeHtml(m.contributor_name)}</strong>${m.legal_name ? `<br><small style="color:#718096">Legal: ${escapeHtml(m.legal_name)}</small>` : ""}</td>
        <td>${escapeHtml(m.role)}</td>
        <td>${escapeHtml(m.label_or_master_owner || "Not supplied")}</td>
        <td>${escapeHtml(m.recoupment_terms || "Not supplied")}</td>
        <td class="text-right"><strong>${m.ownership_percent.toFixed(2)}%</strong></td>
        <td class="text-right">${m.revenue_share_percent.toFixed(2)}%</td>
      </tr>`
        )
        .join("")}
      <tr class="total-row">
        <td colspan="4" class="text-right">Total Master Ownership:</td>
        <td class="text-right">
          ${draft.validation.master_total.toFixed(2)}%
          <span class="badge ${draft.validation.is_master_valid ? "badge-valid" : "badge-warn"}">
            ${draft.validation.is_master_valid ? "Totals 100.00%" : "Incomplete"}
          </span>
        </td>
        <td></td>
      </tr>
    </tbody>
  </table>

  ${
    draft.agreements.length > 0
      ? `<h2>3. Associated Agreements & Contracts</h2>
  <table>
    <thead>
      <tr>
        <th>Agreement Type</th>
        <th>Title</th>
        <th>Parties</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${draft.agreements
        .map(
          (a) => `<tr>
        <td><strong>${escapeHtml(a.agreement_type.replace(/_/g, " ").toUpperCase())}</strong></td>
        <td>${escapeHtml(a.title)}</td>
        <td>${escapeHtml(a.parties.join(", "))}</td>
        <td>${escapeHtml(a.status)}</td>
      </tr>`
        )
        .join("")}
    </tbody>
  </table>`
      : ""
  }

  <div class="legal-notice">
    <strong>Review required:</strong> Before signing, each party should confirm their contribution, sample clearances, authority and declared percentages. This unsigned review draft does not record signatures or prove agreement. Arrange signatures separately after review. Numerical totals do not verify ownership, clearance or registration.
  </div>

  <h2>Signatures & Execution</h2>
  <div class="signatures">
    ${[
      ...draft.publishing_splits.map((p) => ({ name: p.legal_name || p.contributor_name, role: p.role, email: p.email })),
      ...draft.master_splits.filter((m) => !draft.publishing_splits.some((p) => p.contributor_name === m.contributor_name)).map((m) => ({ name: m.legal_name || m.contributor_name, role: m.role, email: m.email })),
    ]
      .map(
        (party) => `<div class="sig-block">
        <p><strong>${escapeHtml(party.name)}</strong> (${escapeHtml(party.role)})</p>
        <p style="color:#718096">Email: ${party.email ? escapeHtml(party.email) : "Not supplied"}</p>
        <div style="height:35px"></div>
        <p style="border-top:1px dashed #a0aec0; padding-top:4px;">Signature / Date</p>
      </div>`
      )
      .join("")}
  </div>

</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
