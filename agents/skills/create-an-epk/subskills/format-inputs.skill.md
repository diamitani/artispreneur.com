# Skill — Format Inputs

**Purpose:** Compile submission inputs into master .md file (formatted by section) using EPK questions field map.

**Trigger:** Artist provides raw inputs via intake form or manual entry.

**Inputs:** Raw artist data (name, genre, links, social, bio, contact info, etc.)

**Procedure:**
1. Map raw inputs to `epk-intake-questions.md` field structure
2. Organize into master .md sections: Identity, Genre, Career, Press, Social, Contact, Riders
3. Mark any missing required fields with `[MISSING: field_name]` markers
4. Preserve PII only if explicitly opted-in (DOB, phone, email)
5. Output `master.md` with consistent formatting

**Output:** `master.md` - structured Markdown file ready for metadata extraction

**Guardrails:** Preserve original artist voice. Never fabricate values. Use `[MISSING]` markers for incomplete fields.
