# Retrieval source controls

This is a scoped safety fix, not completion of the course registry or Knowledge Artifacts workspace.

- Skill playbook retrieval resolves against the current code catalog. Removed skills are omitted. Updating a skill no longer requires regenerating the entire corpus to retire old instructions.
- Each retrieved body has a SHA-256 version. Embedding cache keys include that version so revised text cannot reuse its prior vector. Version is not verification, approval, legal clearance or freshness.
- Source verification date remains unknown unless actual evidence supplies it. Corpus/export dates are not source dates.
- Existing Academy lessons remain educational excerpts. They are not relabeled as verified video transcripts, rights-cleared canonical modules or current legal/policy evidence.
- `content/rag/source-controls.json` can revoke chunk IDs or all chunks with an exact source URL. Both lexical and hybrid paths load this filtered corpus. Invalid control arrays fail the corpus load closed. Ship and deploy a control change to apply it; this is not a live admin revoke screen or a database reindex workflow.
- Private Drive files and research notes have not been copied into the shared corpus.

Still open: canonical course/version matching, rights/access registry, actual transcript-to-module validation, source-date/jurisdiction review cadence, cross-user private Knowledge Artifacts persistence/reuse/correction/revocation and the full ART14/15 acceptance matrix.
