export function catalogReadFile(text: string): string | null {
  if (!/\b(catalog|catalogue)\b/i.test(text) || !/\b(read|inspect|analysis|analyze|infer)\b/i.test(text)) return null;
  return text.match(/\b([a-z0-9][a-z0-9._-]*\.(?:wav|mp3|flac|aiff|m4a))\b/i)?.[1] ?? null;
}
const normalized=(s:string)=>s.toLowerCase().replace(/\.[^.]+$/," ").replace(/[^a-z0-9]+/g," ").trim();
export function selectedCatalogRecords(rows:Record<string,any>[],file:string) {
  return rows.filter(r=>String(r.audio_file_url??"").toLowerCase().endsWith(file.toLowerCase()) || normalized(String(r.title??""))===normalized(file));
}
export function sourceBoundCatalogRead(rows:Record<string,any>[],file:string) {
  const selected=selectedCatalogRecords(rows,file);
  if (!selected.length) return `No saved catalog record could be matched to ${file}. No audio was read or metadata changed. Open the intended track and provide its exact title or record ID.`;
  return `# Saved catalog evidence: ${file}\n\nRead ${selected.length} matching saved record(s). This is a read of stored metadata, not a fresh audio analysis or rights search. Nothing was uploaded, changed, sent or registered.\n\n`+selected.map(r=>{
    const m=r.metadata??{},analysis=m.extraction?.analysis??{};
    const hash=m.hash_scope==="full-file-sha256" && typeof m.source_hash==="string"&&/^[a-f0-9]{64}$/.test(m.source_hash)?m.source_hash:null;
    return `## ${r.title}\n\n- Record ID: ${r.id}\n- Saved duration: ${r.duration_seconds??"unknown"} seconds\n- Saved file size: ${r.audio_file_size??"unknown"} bytes\n- Full-file SHA-256: ${hash??"not recorded; byte identity cannot be established"}\n- Stored BPM field: ${r.bpm??"unknown"}\n- Stored key field: ${r.musical_key??"unknown"}\n- Stored analysis (historical, not rerun): ${JSON.stringify(analysis)}\n- Rights status: ${m.rights?.status??"unknown"}. No independent clearance was checked.\n- Saved composition splits: ${m.publishing_splits?.length?"present, not verified":"not supplied/unknown"}\n- Saved master splits: ${m.master_splits?.length?"present, not verified":"not supplied/unknown"}`;
  }).join("\n\n")+`\n\n## Evidence limits\n\nMatching file size, duration, title or analysis numbers do not establish identical bytes. A recorded full-file SHA-256 match establishes byte identity only, never authorship or ownership. Without rights evidence, no master percentage, composition applicability or signed status can be assigned.\n\nBPM and key algorithms can return misleading values for short, silent or steady-tone signals. One pitch does not establish major/minor mode and a steady tone does not establish musical tempo. No genre, mood, lyrics or arrangement can be inferred from a filename or catalog completeness score. RMS/dBFS is not automatically LUFS loudness. Unconfirmed fields remain unknown. Review the original audio and source evidence before reusing legacy estimates.`;
}
