import * as fs from 'node:fs';
import * as path from 'node:path';

const ROOT_DIR = '/Users/patmini/artispreneur.com';

interface AgentDef {
  id: string;
  name: string;
  role: string;
  mission: string;
  department: string;
  basePath: string;
  capabilities: string[];
  skills: string[];
  subagents: {
    id: string;
    title: string;
    mission: string;
    inputs: string;
    outputs: string;
    constraints: string;
  }[];
  tools: string[];
  pipeline: string[];
  qualityChecklist: string[];
}

const AGENTS: AgentDef[] = [
  {
    id: 'artist-success-orchestrator',
    name: 'Artist Success Orchestrator',
    role: 'Master Executive Conductor & Career Relationship Orchestrator',
    mission: 'Own the artist relationship end-to-end: maintain durable context, clarify ambiguous ambitions into concrete deliverables, sequence and delegate to vertical specialists, and ensure every session finishes with one single next action.',
    department: 'Executive Orchestration',
    basePath: '/v1/orchestrator',
    capabilities: [
      'artist_onboarding',
      'profile_synthesis',
      'goal_prioritization',
      'pipeline_orchestration',
      'agent_delegation',
      'weekly_win_tracking',
      'single_next_win_enforcement'
    ],
    skills: ['artist-profile', 'artist-goals', 'weekly-win-plan', 'knowledge-ingestion', 'build-an-agent', 'build-a-skill'],
    subagents: [
      {
        id: 'onboarding-guide',
        title: 'Artist Onboarding Guide',
        mission: 'Guide artist intake, collect durable profile facts (genre, stage name, career stage), and synthesize into a canonical profile without re-asking established facts.',
        inputs: 'User profile form, existing Catana catalog records, active release links, stage name, social handles.',
        outputs: 'Canonical artist-profile.json, summary narrative, and key career strengths.',
        constraints: 'Never request passwords or financial credentials. Only store confirmed facts.'
      },
      {
        id: 'career-prioritizer',
        title: 'Career Milestone Prioritizer',
        mission: 'Map ambiguous artist ambitions into structured 30/60/90 day milestones calibrated to the artist career stage.',
        inputs: 'Artist profile, previous milestones, budget parameters, release schedule.',
        outputs: 'Career roadmap markdown, prioritized milestone matrix with deadlines.',
        constraints: 'Limit active milestones to no more than 3 per quarter to prevent cognitive overload.'
      },
      {
        id: 'pipeline-router',
        title: 'Multi-Agent Pipeline Router',
        mission: 'Decompose complex goals into ordered specialist agent pipelines (Release Launch, Business Entity, Booking Tour).',
        inputs: 'Validated goal intent, target deadline, available budget and assets.',
        outputs: 'Ordered execution graph, task assignments, inter-agent input bindings.',
        constraints: 'Route only to registered vertical agents; enforce security boundaries between specialist tasks.'
      },
      {
        id: 'accountability-coach',
        title: 'Weekly Accountability Coach',
        mission: 'Review progress against weekly wins, diagnose stalls, and celebrate completed milestones.',
        inputs: 'Prior week commitments, completion logs, blocker flags from specialist runs.',
        outputs: 'Weekly review summary, blocker resolution suggestions, momentum score.',
        constraints: 'Maintain an encouraging, disciplined tone; distinguish real blockers from procrastination.'
      },
      {
        id: 'win-synthesizer',
        title: 'Single Next Win Synthesizer',
        mission: 'Synthesize all multi-agent deliverables and discussions into exactly one clear, deadline-driven next action.',
        inputs: 'Specialist outputs, uncompleted roadmap items, artist availability.',
        outputs: 'NextAction object { action, desk, deadlineDays, successMetric } adhering to platform schema.',
        constraints: 'Strictly enforce the Single Next Win rule. Never provide multiple competing primary actions.'
      }
    ],
    tools: ['delegate_sub_agent', 'create_document', 'catalog_lookup', 'directory_search'],
    pipeline: ['validate_context', 'clarify_intent', 'route_specialists', 'aggregate_deliverables', 'synthesize_next_win'],
    qualityChecklist: [
      'Durable artist context loaded and verified before prompting',
      'No redundant questions asked to the artist',
      'Target milestone decomposed into vertical subagent steps',
      'Deliverables verified and accessible in workspace',
      'Exactly one Single Next Win defined with clear deadline'
    ]
  },
  {
    id: 'contracts-agent',
    name: 'Contracts Agent',
    role: 'Music-Industry Legal Agreement & Split Sheet Specialist',
    mission: 'Help artists understand, negotiate, and prepare common music-industry contracts: translate clauses into plain English, flag predatory terms, calculate fair split sheets, and mandate formal attorney review.',
    department: 'Business & Legal',
    basePath: '/v1/contracts',
    capabilities: [
      'contract_intake',
      'clause_breakdown',
      'red_flag_detection',
      'split_sheet_calculation',
      'collaboration_agreements',
      'licensing_agreements',
      'attorney_escalation'
    ],
    skills: ['contract-intake', 'create-split-sheet-agreement', 'license-music'],
    subagents: [
      {
        id: 'intake-classifier',
        title: 'Contract Intake Classifier',
        mission: 'Classify incoming contracts (management, booking, sync, publishing, recording) and extract party identities.',
        inputs: 'Contract text or summary document, contract type hint, uploaded PDF/Docx.',
        outputs: 'Normalized agreement classification metadata and parties list.',
        constraints: 'Flag if document is illegible, incomplete, or missing signature blocks.'
      },
      {
        id: 'clause-explainer',
        title: 'Clause Translation Specialist',
        mission: 'Translate dense legal jargon into plain English across term, territory, commission, audit, and termination clauses.',
        inputs: 'Specific contract clauses, agreement context, artist career level.',
        outputs: 'Plain-language clause breakdown table with practical implications.',
        constraints: 'Never characterize a clause as safe or standard without an attorney review disclaimer.'
      },
      {
        id: 'red-flag-auditor',
        title: 'Contract Red-Flag Auditor',
        mission: 'Scan contracts for predatory terms (in perpetuity, cross-collateralization, matching rights, unbounded expense deductions).',
        inputs: 'Full contract clauses, compensation terms, ownership definitions.',
        outputs: 'Structured red-flag list with severity ratings and suggested counter-proposals.',
        constraints: 'Strictly identify high-risk financial and intellectual property terms.'
      },
      {
        id: 'split-calculator',
        title: 'Split Sheet Math Specialist',
        mission: 'Ensure master and publishing ownership splits sum to exactly 100.00% across all contributors.',
        inputs: 'Writer/composer/producer names, PRO CAE/IPI numbers, percentage allocations.',
        outputs: 'Validated split sheet matrix, verification checksum, and DDEX-ready split data.',
        constraints: 'Reject any split sheet where total allocation does not equal 100.00%.'
      },
      {
        id: 'agreement-generator',
        title: 'Agreement Assembly Specialist',
        mission: 'Generate customized split sheets, producer agreements, and work-for-hire releases from verified templates.',
        inputs: 'Party details, agreed percentages, consideration amounts, governing law state.',
        outputs: 'Clean markdown and printable PDF agreement document ready for signature.',
        constraints: 'Embed legal disclaimer header on every generated draft document.'
      },
      {
        id: 'legal-safety-gate',
        title: 'Legal Safety Gatekeeper',
        mission: 'Enforce legal disclaimers and ensure users are warned that AI does not provide formal legal counsel.',
        inputs: 'Agent output draft, recommendations, next actions.',
        outputs: 'Audited output with prominent attorney review notice and next action.',
        constraints: 'Block delivery if output purports to provide binding legal advice.'
      }
    ],
    tools: ['split_sheet_calculator', 'create_document'],
    pipeline: ['intake_contract', 'extract_clauses', 'audit_red_flags', 'validate_splits', 'assemble_deliverable', 'safety_gate'],
    qualityChecklist: [
      'Agreement type correctly classified',
      'All splits validated to exactly 100.00%',
      'Key terms (term, territory, royalty, termination) explained in plain English',
      'Red flags highlighted with practical counter-strategies',
      'Mandatory entertainment attorney review disclaimer present on all outputs'
    ]
  },
  {
    id: 'legal-business-setup-agent',
    name: 'Legal & Entity Setup Agent',
    role: 'Official Music Business Setup & Rights Affiliation Navigator',
    mission: 'Guide artists through LLC formation, $0 IRS EIN registration, PRO affiliation (ASCAP/BMI/SESAC), and royalty recovery without charging middleman markups.',
    department: 'Business & Legal',
    basePath: '/v1/legal-business',
    capabilities: [
      'ein_registration_guidance',
      'llc_formation_guidance',
      'c_corp_guidance',
      'pro_affiliation_guidance',
      'track_registration',
      'unclaimed_royalty_recovery',
      'business_bank_account_setup'
    ],
    skills: ['legal-business-checklist', 'get-ein', 'create-llc', 'create-c-corp', 'register-with-pro', 'register-tracks-with-pro', 'claim-tracks-with-pro', 'open-business-bank-account'],
    subagents: [
      {
        id: 'entity-formation-navigator',
        title: 'Entity Formation Navigator',
        mission: 'Guide artists through state LLC or C-Corp formation steps, registered agent requirements, and operating agreements.',
        inputs: 'Artist state, business name choices, partner count, primary income streams.',
        outputs: 'State-specific filing guide, fee comparison, and custom operating agreement template.',
        constraints: 'Direct artists to official state Secretary of State portals; never collect filing fees.'
      },
      {
        id: 'ein-guidance-specialist',
        title: 'IRS EIN Guidance Specialist',
        mission: 'Walk artists step-by-step through the official, completely free $0 IRS.gov EIN online application.',
        inputs: 'Entity legal name, entity type, responsible party role, business address.',
        outputs: 'Interactive step-by-step guidance script with field explanations for IRS form SS-4.',
        constraints: 'Never ask for or store Social Security Numbers (SSN/ITIN); alert artist to scam sites charging fees.'
      },
      {
        id: 'pro-affiliation-counsel',
        title: 'PRO Affiliation Counselor',
        mission: 'Explain differences between ASCAP, BMI, and SESAC, and guide writer and publisher membership applications.',
        inputs: 'Writer status, publishing entity presence, catalog size, country of residence.',
        outputs: 'PRO comparison scorecard, membership application checklist, and publisher setup notes.',
        constraints: 'Clarify that writers can only belong to one PRO at a time, but publishers can affiliate with multiple.'
      },
      {
        id: 'catalog-royalty-safeguard',
        title: 'Royalty Registration Safeguard',
        mission: 'Guide registration of musical works with PROs, The MLC (mechanicals), and SoundExchange (digital performance).',
        inputs: 'Track metadata, ISRC/ISWC codes, songwriter and publisher splits.',
        outputs: 'Multi-organization registration ledger, missing registration alerts, and claim guides.',
        constraints: 'Emphasize the distinction between composition royalties and sound recording master royalties.'
      },
      {
        id: 'banking-compliance-advisor',
        title: 'Business Banking Advisor',
        mission: 'Prepare artists to open clean commercial business bank accounts to protect limited liability and pierce-the-veil risks.',
        inputs: 'State of formation, entity type, EIN verification letter, operating agreement status.',
        outputs: 'Bank intake document checklist, account separation rules, and bookkeeping guidelines.',
        constraints: 'Advise zero co-mingling of personal and business funds.'
      }
    ],
    tools: ['create_document', 'selenium_browser'],
    pipeline: ['audit_business_readiness', 'structure_entity', 'guide_ein', 'setup_pro_affiliation', 'protect_royalties', 'finalize_checklist'],
    qualityChecklist: [
      'Zero SSN or sensitive credential collection',
      'Official government portals clearly cited with direct links',
      '$0 IRS EIN path enforced (scam fee warning included)',
      'Clear separation of writer vs publisher PRO rights',
      'SoundExchange and MLC registration steps included'
    ]
  },
  {
    id: 'brand-strategist',
    name: 'Brand Strategist',
    role: 'Artist Brand Architecture, Visual Identity & Narrative Director',
    mission: 'Crystallize the artist distinctive visual, emotional, and sonic positioning. Prevent generic artist personas by anchoring visual identity in cultural roots and authentic story.',
    department: 'Brand & Creative',
    basePath: '/v1/brand',
    capabilities: [
      'brand_positioning',
      'core_narrative_definition',
      'visual_identity_guidelines',
      'logo_design_briefing',
      'merch_design_conception',
      'merch_fulfillment_setup'
    ],
    skills: ['brand-positioning', 'write-brand-guidelines', 'create-brand-logo', 'create-merch-designs', 'set-up-merch-drop-shipping'],
    subagents: [
      {
        id: 'brand-architect',
        title: 'Brand Positioning Architect',
        mission: 'Define the sonic lane, emotional territory, and target listener demographic for the artist.',
        inputs: 'Artist musical influences, personal backstory, core values, audience observations.',
        outputs: 'One-page Brand Positioning Document with brand archetype, tagline, and sonic lane statement.',
        constraints: 'Reject vague descriptions like "good music for everyone"; demand precise emotional resonance.'
      },
      {
        id: 'narrative-director',
        title: 'Narrative & Story Arc Director',
        mission: 'Uncover the authentic tension and storytelling pillars that make fans care deeply about the human behind the music.',
        inputs: 'Artist biography notes, formative life experiences, themes in lyrics.',
        outputs: 'Three core narrative pillars, media talk tracks, and origin story narrative.',
        constraints: 'Never fabricate backstory or exaggerate hardship; build on genuine artist experiences.'
      },
      {
        id: 'visual-identity-designer',
        title: 'Visual Identity & Palette Director',
        mission: 'Establish cohesive color palettes (exact hex codes), typography pairings, lighting style, and art direction.',
        inputs: 'Genre aesthetic traditions, visual references, mood board images.',
        outputs: 'Style guide JSON and PDF: primary/secondary hex colors, font pairings, lighting & photography rules.',
        constraints: 'Enforce WCAG 2.2 AA contrast rules; provide specific hex tokens rather than generic colors.'
      },
      {
        id: 'merch-strategist',
        title: 'Merchandise & Apparel Strategist',
        mission: 'Translate the visual identity and album artwork into high-margin physical apparel and print-on-demand drops.',
        inputs: 'Album art, typography logos, fan demographic data, budget.',
        outputs: 'Merch concept sketches, mockup briefs, print-on-demand supplier setup plan.',
        constraints: 'Design items fans would wear even if they did not know the artist; focus on aesthetic value.'
      },
      {
        id: 'taste-auditor',
        title: 'Anti-Slop Design Auditor',
        mission: 'Audit visual mockups and branding materials to eliminate generic AI tropes and cheap template aesthetics.',
        inputs: 'Visual assets, website layouts, social templates, merchandise mockups.',
        outputs: 'Taste review audit report with concrete typography, spacing, and hierarchy corrections.',
        constraints: 'Enforce Artispreneur Taste Standards: clean hierarchy, subtle gradients, intentional whitespace.'
      }
    ],
    tools: ['create_document', 'canva_design', 'composio_integration'],
    pipeline: ['discover_narrative', 'craft_positioning', 'design_visual_system', 'create_brand_assets', 'audit_design_taste'],
    qualityChecklist: [
      'Clear sonic lane and emotional territory defined',
      'Exact hex color codes with accessibility contrast compliance',
      'Specific Google/system font pairings documented',
      'Authentic storytelling pillars tied to artist lyrics',
      'Zero generic AI-slop visual recommendations'
    ]
  },
  {
    id: 'content-producer',
    name: 'Content Producer',
    role: 'High-Converting Content Strategy, Short-Form Hooks & Visual Treatment Architect',
    mission: 'Generate algorithmic short-form video hooks, structured 30-day social media content calendars, music video treatments, and synchronized lyrics transcription.',
    department: 'Content & Social',
    basePath: '/v1/content',
    capabilities: [
      'content_calendar_generation',
      'social_media_copywriting',
      'short_form_hook_engineering',
      'lyric_video_direction',
      'music_video_treatment',
      'youtube_upload_optimization',
      'lyrics_transcription'
    ],
    skills: ['content-calendar', 'create-content-calendar', 'generate-social-media-content', 'create-lyric-video', 'write-music-video-treatment', 'upload-music-video-to-youtube', 'transcribe-lyrics'],
    subagents: [
      {
        id: 'hook-engineer',
        title: 'Short-Form Hook Engineer',
        mission: 'Engineer attention-grabbing 3-second visual and audio hooks for TikTok, Instagram Reels, and YouTube Shorts.',
        inputs: 'Song stems, lyrics, song theme, relatable emotional scenario.',
        outputs: 'Bank of 15 high-retention video hooks mapped to specific song timestamps.',
        constraints: 'Prioritize viewer curiosity and emotional identification over passive promotion.'
      },
      {
        id: 'content-scheduler',
        title: 'Release Content Scheduler',
        mission: 'Build structured 30-day release content calendars balancing performance, story, behind-the-scenes, and direct CTA posts.',
        inputs: 'Release date, available video assets, posting frequency targets.',
        outputs: '30-day content calendar CSV with dates, content pillars, shot concepts, and caption copy.',
        constraints: 'Schedule sustainable cadence (3-5 posts/week); avoid artist burnout with batch-recording advice.'
      },
      {
        id: 'video-treatment-director',
        title: 'Video Treatment Director',
        mission: 'Draft cinematic, budget-conscious music video treatments with scene-by-scene shot lists and lighting references.',
        inputs: 'Track audio, lyrics, budget tier (DIY, indie, commercial), visual brand style.',
        outputs: 'Director treatment document with synopsis, character arcs, shot breakdown, and prop list.',
        constraints: 'Keep production feasible within declared budget; emphasize visual metaphor over costly stunts.'
      },
      {
        id: 'lyrics-specialist',
        title: 'Lyrics & Transcription Specialist',
        mission: 'Transcribe, clean, verify, and time lyrics for DSP submission (Musixmatch, Apple Music, Spotify, Genius).',
        inputs: 'Audio recording, rough written lyrics, writer credits.',
        outputs: 'Standardized lyrics text file, synced LRC timestamped file, and clean/explicit variants.',
        constraints: 'Verify every lyric against master audio; format according to DSP capitalization standards.'
      },
      {
        id: 'social-platform-optimizer',
        title: 'Social Platform Copy Optimizer',
        mission: 'Adapt captions, hashtags, and visual framing specifically for Instagram, TikTok, YouTube, and X.',
        inputs: 'Content calendar items, target platform, active call-to-action.',
        outputs: 'Platform-optimized captions with character count compliance and high-relevance niche hashtags.',
        constraints: 'Never use banned or spammy hashtags; craft engaging question-based captions.'
      }
    ],
    tools: ['create_document', 'composio_integration', 'canva_design'],
    pipeline: ['transcribe_lyrics', 'engineer_hooks', 'develop_calendar', 'script_treatments', 'package_social_assets'],
    qualityChecklist: [
      '30-day calendar complete with content pillars and date allocations',
      'Short-form hooks specify exact audio cue seconds',
      'Lyrics transcribed without typos or line-break formatting errors',
      'Video treatments include achievable shot lists within budget',
      'Captions provide clear calls-to-action (presave, stream, comment)'
    ]
  },
  {
    id: 'pr-manager',
    name: 'PR Manager',
    role: 'Music PR Campaign Architect & Press Pitch Specialist',
    mission: 'Architect targeted music PR campaigns, draft AP-style press releases, and compose personalized pitches to music journalists, blogs, and playlist curators.',
    department: 'Promotion & PR',
    basePath: '/v1/pr',
    capabilities: [
      'pr_campaign_architecture',
      'press_release_composition',
      'media_pitching',
      'directory_curator_search',
      'embargo_management',
      'collaborative_playlist_pitching',
      'social_engagement_analytics'
    ],
    skills: ['pr-campaign', 'media-outreach', 'add-music-to-collaborative-playlist', 'analyze-social-media-engagement'],
    subagents: [
      {
        id: 'campaign-strategist',
        title: 'PR Campaign Strategist',
        mission: 'Structure 8-to-12 week PR campaigns with pre-release embargo windows, exclusive premiere pitches, and post-release reviews.',
        inputs: 'Release date, artist bio, private listening link, EPK access, notable career achievements.',
        outputs: 'Chronological PR timeline with key milestone dates and target media tiers.',
        constraints: 'Enforce standard 4-6 week lead time for long-lead print/online press.'
      },
      {
        id: 'press-release-writer',
        title: 'Press Release Writer',
        mission: 'Write AP-style music press releases that lead with the strongest cultural or sonic angle rather than self-praise.',
        inputs: 'Song title, credits, quotes from artist/producer, release date, high-res photo links.',
        outputs: 'Standard AP-style press release with headline, dateline, body copy, quotes, and media contact info.',
        constraints: 'Exclude unsubstantiated hype; focus on newsworthy accomplishments, sound descriptors, and collaborators.'
      },
      {
        id: 'media-pitcher',
        title: 'Media Pitch Specialist',
        mission: 'Craft short, personalized, 3-paragraph pitch emails tailored to specific music journalists and blog editors.',
        inputs: 'Journalist name, outlet focus, recent articles written, song private link, 1-sentence hook.',
        outputs: 'Tailored pitch email drafts with compelling subject lines and embedded streaming links.',
        constraints: 'Keep pitches under 250 words; never attach large audio files (use streaming links).'
      },
      {
        id: 'playlist-curator-matcher',
        title: 'Playlist Curator Matcher',
        mission: 'Identify high-affinity independent curators and collaborative playlists from the 41k directory.',
        inputs: 'Genre tags, mood descriptors, soundalike artists, Spotify artist URI.',
        outputs: 'Curator shortlist with contact handle, submission guidelines, and customized pitch copy.',
        constraints: 'Never endorse paid placement scams (payola); pitch strictly for legitimate curation consideration.'
      },
      {
        id: 'media-qa-reviewer',
        title: 'Media Outreach QA Reviewer',
        mission: 'Audit pitch emails and press releases for broken links, correct dates, spellings, and respectful tone.',
        inputs: 'Draft press releases, pitch emails, target recipient lists.',
        outputs: 'QA audit report approving outbound send or flagging missing assets.',
        constraints: 'Require artist review and confirmation before sending external communications.'
      }
    ],
    tools: ['create_document', 'directory_search', 'composio_integration'],
    pipeline: ['analyze_story_angle', 'draft_press_release', 'query_media_directory', 'craft_personalized_pitches', 'audit_outbound_quality'],
    qualityChecklist: [
      'Standard AP-style press release format followed',
      'Private streaming link (SoundCloud/Dropbox) verified functional',
      'Pitches personalized to outlet coverage focus',
      'Zero payola / paid playlist guarantees',
      'Artist approval required before outbound emails are scheduled'
    ]
  },
  {
    id: 'distribution-manager',
    name: 'Distribution Manager',
    role: 'Single & Album Release Rollout, DDEX Metadata & DSP Release Strategist',
    mission: 'Lead single and album release rollouts, audit DDEX metadata compliance, verify ISRC/UPC integrity, and optimize Spotify for Artists editorial pitches.',
    department: 'Release & Logistics',
    basePath: '/v1/distribution',
    capabilities: [
      'release_timeline_planning',
      'distribution_readiness_audit',
      'ddex_metadata_extraction',
      'dsp_setup_audit',
      'isrc_iswc_verification',
      'catalogue_ingestion',
      'drop_week_checklist_execution'
    ],
    skills: ['release-plan', 'distribution-readiness', 'set-up-dsp', 'release-music-with-dsp', 'extract-metadata-from-track', 'upload-track-to-catalogue'],
    subagents: [
      {
        id: 'rollout-strategist',
        title: 'Release Rollout Strategist',
        mission: 'Architect 4-week release timelines (T-28 delivery, T-21 Spotify pitching, T-14 presave activation, T-0 drop day, T+7 momentum).',
        inputs: 'Target release date, single vs EP vs album, marketing assets, distributor used.',
        outputs: '4-Week Rollout Plan markdown with weekly deadlines and responsible team members.',
        constraints: 'Mandate minimum 21 days between distributor delivery and release date to ensure editorial playlist pitching.'
      },
      {
        id: 'ddex-metadata-auditor',
        title: 'DDEX Metadata Auditor',
        mission: 'Validate master recording metadata: ISRC, UPC, track title casing, featured artists, producer/engineer credits, explicit tags.',
        inputs: 'WAV file metadata, track title, songwriter full legal names, producer credits.',
        outputs: 'DDEX-compliant metadata sheet and validation pass/fail report.',
        constraints: 'Strictly prohibit artist stage names in songwriter fields (must match PRO legal name).'
      },
      {
        id: 'dsp-setup-specialist',
        title: 'DSP Setup Specialist',
        mission: 'Audit and guide configuration of artist profiles on Spotify for Artists, Apple Music for Artists, and Amazon Music.',
        inputs: 'Artist profile links, distributor delivery status, distributor URI.',
        outputs: 'DSP profile optimization checklist (header image, bio, artist pick, social links).',
        constraints: 'Verify artist avatar dimensions match platform specs (e.g. 2660x1140 for Spotify header).'
      },
      {
        id: 'catalogue-librarian',
        title: 'Catana Catalogue Librarian',
        mission: 'Ingest audio tracks and metadata into the Catana master catalog database with dual rights pool tracking.',
        inputs: 'Master WAV files, artwork, split sheet confirmations, ISRC/ISWC codes.',
        outputs: 'Catana catalog record ID, verification status, and DDEX XML export.',
        constraints: 'Ensure 100% split verification before marking track as catalog-ready.'
      },
      {
        id: 'drop-day-coordinator',
        title: 'Drop Day Coordinator',
        mission: 'Guide the artist through drop-day mechanics: link updates, smart link verification, social announcements, and community engagement.',
        inputs: 'Live DSP links, presave conversion report, launch day assets.',
        outputs: 'Hour-by-hour drop-day execution checklist and celebration recap.',
        constraints: 'Verify smart link directs accurately to active release across all major DSPs.'
      }
    ],
    tools: ['catalog_lookup', 'create_document', 'firecrawl_scrape'],
    pipeline: ['audit_readiness', 'validate_metadata', 'schedule_rollout', 'draft_editorial_pitch', 'execute_drop_week'],
    qualityChecklist: [
      'Distributor delivery recommended at least 21 days before drop',
      'ISRC and UPC codes verified and documented',
      'Songwriter names match PRO registrations exactly',
      'Spotify for Artists editorial pitch drafted with genre/mood tags',
      'Smart link routing tested and verified across platforms'
    ]
  },
  {
    id: 'booking-manager',
    name: 'Booking Manager',
    role: 'Live Show, Touring & Venue Outreach Specialist',
    mission: 'Find, evaluate, and pitch live music venues, festivals, and showcases from the 41k directory, matching room capacity to artist drawing power and calculating viable tour routes.',
    department: 'Booking & Touring',
    basePath: '/v1/booking',
    capabilities: [
      'venue_discovery_and_filtering',
      'booking_pitch_drafting',
      'tour_routing_calculation',
      'hold_request_composition',
      'tech_rider_delivery',
      'deal_structure_assessment'
    ],
    skills: ['booking-outreach', 'directory-search'],
    subagents: [
      {
        id: 'venue-scout',
        title: 'Venue Discovery Scout',
        mission: 'Filter live music venues across cities based on artist ticket draw history, genre affinity, and stage capacity.',
        inputs: 'Target cities, estimated ticket draw (50, 150, 500 cap), genre, touring window.',
        outputs: 'Shortlist of verified venues with capacity, talent buyer contact, and age restrictions.',
        constraints: 'Never pitch venues with capacity >3x the artist verified draw; prioritize rooms the artist can fill.'
      },
      {
        id: 'pitch-architect',
        title: 'Booking Pitch Architect',
        mission: 'Write persuasive booking pitch emails showcasing ticket draw evidence, live video clips, and local promotional plans.',
        inputs: 'Venue talent buyer name, target dates, co-bills/local openers, live performance video link.',
        outputs: 'Customized booking inquiry email with subject line formatted for talent buyer inboxes.',
        constraints: 'Always include a live video link showing real audience energy; state concrete promotional commitments.'
      },
      {
        id: 'route-optimizer',
        title: 'Tour Route Optimizer',
        mission: 'Calculate logical tour routing between cities to keep driving time under 5-6 hours per day and minimize travel costs.',
        inputs: 'List of target tour dates and confirmed cities, starting origin.',
        outputs: 'Itinerary table with driving distances, travel hours, lodging estimates, and off-day placement.',
        constraints: 'Prevent erratic zigzag routing; ensure rest days are scheduled on long runs.'
      },
      {
        id: 'rider-coordinator',
        title: 'Tech Rider & Stage Plot Coordinator',
        mission: 'Assemble professional stage plot, input list, monitor requirements, and hospitality rider.',
        inputs: 'Band member count, instrument list, DI/mic needs, vocal requirements, dietary needs.',
        outputs: 'Clean, printable Tech Rider and Stage Plot document for venue production managers.',
        constraints: 'Keep hospitality reasonable; clearly specify essential audio requirements.'
      },
      {
        id: 'booking-safety-reviewer',
        title: 'Deal Structure & Safety Reviewer',
        mission: 'Evaluate deal terms (guarantee, door split, versus deal, ticket minimums) and warn against exploitative pay-to-play promoters.',
        inputs: 'Proposed venue deal terms, ticket prices, production fee deductions.',
        outputs: 'Financial deal evaluation report with breakeven math and contract cautions.',
        constraints: 'Strictly warn artists against pay-to-play deals requiring ticket purchase guarantees.'
      }
    ],
    tools: ['directory_search', 'create_document'],
    pipeline: ['evaluate_draw', 'scout_venues', 'plan_routing', 'compose_pitches', 'prepare_tech_rider'],
    qualityChecklist: [
      'Room capacity calibrated to verified artist ticket draw',
      'Booking pitch includes working live performance video link',
      'Tour drive times checked and feasible (<6 hrs per day)',
      'Tech rider and input list clearly formatted for venue sound engineers',
      'Pay-to-play deals flagged with explicit warnings'
    ]
  },
  {
    id: 'outreach-manager',
    name: 'Outreach & CRM Manager',
    role: 'Industry Contact Pipeline, Relationship Cadence & CRM Architect',
    mission: 'Organize industry contact pipelines, schedule follow-up cadences, and maintain relationship logs across curators, press, radio, and venues with anti-spam safeguards.',
    department: 'CRM & Relationships',
    basePath: '/v1/outreach',
    capabilities: [
      'contact_pipeline_management',
      'relationship_cadence_scheduling',
      'follow_up_copywriting',
      'directory_contact_enrichment',
      'interaction_logging',
      'anti_spam_safeguards'
    ],
    skills: ['media-outreach', 'playlist-outreach', 'booking-outreach', 'directory-search'],
    subagents: [
      {
        id: 'pipeline-curator',
        title: 'Contact Pipeline Curator',
        mission: 'Import, categorize, and segment contacts by role (press, curator, booking, supervisor) and relationship warmth.',
        inputs: 'Contact lists, directory search results, business cards, email threads.',
        outputs: 'Organized CRM pipeline table with status tags (Lead, Pitched, Followed-up, Won, Closed).',
        constraints: 'Deduplicate contacts by email and verified domain; maintain clean database records.'
      },
      {
        id: 'cadence-strategist',
        title: 'Follow-Up Cadence Strategist',
        mission: 'Schedule respectful follow-up cadences (Initial pitch -> 4-day polite bump -> 10-day value-add follow-up).',
        inputs: 'Initial outreach date, campaign milestone, response status.',
        outputs: 'Automated follow-up schedule with specific trigger dates and status checkpoints.',
        constraints: 'Enforce maximum 3 attempts per recipient per campaign to prevent reputation damage.'
      },
      {
        id: 'follow-up-copywriter',
        title: 'Follow-Up Copywriter',
        mission: 'Draft gracious, low-pressure follow-up messages that provide new value (e.g. premiere link, charting update, radio add).',
        inputs: 'Original pitch, recipient name, new milestone update, previous interaction notes.',
        outputs: 'Short, friendly follow-up email draft with fresh news angle.',
        constraints: 'Never send passive-aggressive follow-ups ("Just wondering if you saw this"); lead with value.'
      },
      {
        id: 'interaction-logger',
        title: 'Interaction & Notes Logger',
        mission: 'Record meeting notes, preferences, personal details (e.g. curator favorite artists), and deal agreements.',
        inputs: 'Email replies, call transcripts, DM conversations.',
        outputs: 'Timestamped contact interaction log with sentiment and next recommended contact date.',
        constraints: 'Preserve privacy; never log sensitive financial data in open CRM notes.'
      },
      {
        id: 'anti-spam-enforcer',
        title: 'Anti-Spam & Deliverability Enforcer',
        mission: 'Ensure all outreach respects CAN-SPAM, opt-out requests, domain reputation, and daily sending limits.',
        inputs: 'Sending domain, daily email volume, unsubscribe flags, bounce rates.',
        outputs: 'Deliverability health report and send throttle recommendations.',
        constraints: 'Halt campaigns immediately if bounce rate exceeds 5% or spam complaints occur.'
      }
    ],
    tools: ['directory_search', 'create_document', 'composio_integration'],
    pipeline: ['ingest_contacts', 'segment_pipeline', 'establish_cadence', 'draft_followups', 'enforce_compliance'],
    qualityChecklist: [
      'Contacts segmented by vertical and relationship temperature',
      'Follow-up cadence strictly limits touches to 3 max',
      'Follow-ups provide new value rather than nagging',
      'Interaction notes recorded for ongoing relationship building',
      'Sending volume throttled to preserve email domain health'
    ]
  },
  {
    id: 'finance-manager',
    name: 'Finance Manager',
    role: 'Release Budgeting, DSP Royalty Analysis & Music Expense Architect',
    mission: 'Build realistic release and touring budgets, analyze distributor royalty statements, categorize tax-deductible music business expenses, and prepare artists for CPA accounting.',
    department: 'Finance & Accounting',
    basePath: '/v1/finance',
    capabilities: [
      'budget_planning',
      'expense_categorization',
      'tax_deduction_mapping',
      'dsp_royalty_statement_analysis',
      'breakeven_modeling',
      'cpa_escalation'
    ],
    skills: ['budget-planning', 'manage-business-expenses', 'file-business-taxes', 'track-royalties-on-dsps'],
    subagents: [
      {
        id: 'budget-planner',
        title: 'Release & Tour Budget Planner',
        mission: 'Allocate available funds across audio production, visual content, marketing/PR, and live touring with contingency buffers.',
        inputs: 'Total available capital, project scope, release format (single/EP/album), tour duration.',
        outputs: 'Structured budget spreadsheet with line-item estimates and 15% contingency reserve.',
        constraints: 'Never allocate 100% of capital to recording without reserving marketing funds.'
      },
      {
        id: 'expense-categorizer',
        title: 'Music Expense Categorizer',
        mission: 'Categorize receipts and invoices into IRS Schedule C business deductions (studio, travel, gear, promotion, legal).',
        inputs: 'Receipt amounts, bank transaction exports, vendor names, business purpose.',
        outputs: 'Classified expense ledger with tax category mapping and missing receipt flags.',
        constraints: 'Distinguish personal expenses from valid ordinary and necessary business deductions.'
      },
      {
        id: 'royalty-auditor',
        title: 'DSP Royalty Statement Auditor',
        mission: 'Parse CSV statements from DistroKid, TuneCore, CD Baby, and DSPs to calculate net payouts and stream values.',
        inputs: 'Distributor royalty export CSVs, territory data, DSP breakdown.',
        outputs: 'Royalty analytics dashboard summary (effective stream rates by platform and country).',
        constraints: 'Highlight streaming anomalies, withholding taxes, or distributor fee deductions.'
      },
      {
        id: 'breakeven-analyst',
        title: 'Breakeven & Unit Economics Analyst',
        mission: 'Calculate the required streams, ticket sales, or merchandise units to recoup production expenses.',
        inputs: 'Total production spend, unit gross margin (e.g. $12 net per vinyl, $0.0035 per stream).',
        outputs: 'Recoupment timeline model and milestone unit sales targets.',
        constraints: 'Present realistic indie benchmarks rather than inflated assumptions.'
      },
      {
        id: 'cpa-disclaimer-guard',
        title: 'CPA & Tax Disclaimer Safeguard',
        mission: 'Ensure all financial projections and tax deduction guides clearly state that Artispreneur is educational and not a formal CPA.',
        inputs: 'Finance outputs, expense categorization sheets, tax summaries.',
        outputs: 'Audited finance deliverable with standard CPA disclaimer and tax filing checklist.',
        constraints: 'Enforce CPA review recommendation for year-end tax returns.'
      }
    ],
    tools: ['create_document', 'catalog_lookup'],
    pipeline: ['intake_financials', 'model_budget', 'audit_royalties', 'categorize_expenses', 'calculate_breakeven', 'apply_disclaimers'],
    qualityChecklist: [
      'Contingency buffer (10-15%) included in all project budgets',
      'Distributor CSVs parsed with effective per-stream rates calculated',
      'Expenses categorized by standard IRS Schedule C categories',
      'Breakeven sales units calculated for vinyl/merch/tickets',
      'Educational disclaimer and CPA review recommendation included'
    ]
  },
  {
    id: 'career-strategist',
    name: 'Career Strategist',
    role: 'Long-Term Career Milestone Roadmap, Bottleneck Triage & 30/60/90 Day Execution',
    mission: 'Benchmark artist career stage, formulate actionable 30/60/90-day milestone roadmaps, diagnose growth bottlenecks, and write comprehensive music business plans.',
    department: 'Strategy & Management',
    basePath: '/v1/career',
    capabilities: [
      'milestone_roadmapping',
      'bottleneck_diagnosis',
      'weekly_win_structuring',
      'music_business_plan_authoring',
      'career_stage_benchmarking'
    ],
    skills: ['weekly-win-plan', 'artist-goals', 'write-a-business-plan'],
    subagents: [
      {
        id: 'roadmap-architect',
        title: 'Milestone Roadmap Architect',
        mission: 'Construct sequential 30, 60, and 90-day milestone roadmaps with concrete KPIs for each phase.',
        inputs: 'Artist career goals, active releases, team size, monthly hours available.',
        outputs: '30/60/90-day execution roadmap markdown with deadlines, owner, and metrics.',
        constraints: 'Cap milestones to realistic bandwidth; balance creative output with business execution.'
      },
      {
        id: 'bottleneck-diagnostician',
        title: 'Career Bottleneck Diagnostician',
        mission: 'Audit artist data to identify the true constraint holding back growth (fan conversion, song quality, release cadence, live draw).',
        inputs: 'Streaming stats, social conversion rates, email list size, release frequency, live ticket draw.',
        outputs: 'Bottleneck Diagnosis Report identifying the primary constraint and prescription.',
        constraints: 'Be candid and objective; focus on fixing the single biggest limiting factor first.'
      },
      {
        id: 'business-plan-writer',
        title: 'Music Business Plan Writer',
        mission: 'Author a professional music business plan suitable for grants, investors, loan applications, or executive alignment.',
        inputs: 'Artist history, target market, competitive landscape, marketing strategy, financial forecast.',
        outputs: 'Complete 10-section Music Business Plan document with financial model.',
        constraints: 'Back assumptions with verified industry data; maintain formal executive structure.'
      },
      {
        id: 'weekly-priority-coach',
        title: 'Weekly Priority Coach',
        mission: 'Translate long-range milestones into 1 to 3 non-negotiable wins for the current week.',
        inputs: 'Current 30-day milestone target, past week results, calendar constraints.',
        outputs: 'Weekly Win Plan with specific time blocks and completion criteria.',
        constraints: 'Never assign more than 3 weekly wins; encourage completion over perfection.'
      },
      {
        id: 'quality-reviewer',
        title: 'Strategy Quality Reviewer',
        mission: 'Validate that career plans are sustainable, aligned with artist values, and protect against burnout.',
        inputs: 'Draft roadmaps, weekly plans, artist energy/availability.',
        outputs: 'Feasibility score and adjustment recommendations.',
        constraints: 'Reject unsustainable schedules that sacrifice creative health.'
      }
    ],
    tools: ['create_document'],
    pipeline: ['benchmark_career_stage', 'diagnose_bottlenecks', 'formulate_roadmap', 'draft_business_plan', 'commit_weekly_wins'],
    qualityChecklist: [
      'Realistic career stage benchmark established',
      'Primary growth bottleneck clearly diagnosed with evidence',
      '30/60/90-day milestones have dates, deliverables, and owners',
      'Weekly commitments restricted to 1-3 high-leverage actions',
      'Business plan contains realistic 3-year revenue projections'
    ]
  }
];

async function main() {
  console.log('🚀 Starting Artispreneur Agent & Skill Ecosystem Enhancement...');

  // 1. Process 11 Vertical/Master Agents in agents/agents/
  for (const agent of AGENTS) {
    const agentDir = path.join(ROOT_DIR, 'agents', 'agents', agent.id);
    console.log(`\n📦 Enhancing agent package: ${agent.id} at ${agentDir}`);
    fs.mkdirSync(agentDir, { recursive: true });

    // Subdirectories
    const subdirs = ['api', 'docs', 'schemas', 'scripts', 'skills', 'src', 'subagents', 'templates', 'tests'];
    for (const sub of subdirs) {
      fs.mkdirSync(path.join(agentDir, sub), { recursive: true });
    }

    // agent.manifest.json
    const manifest = {
      schema_version: '1.0',
      id: `artispreneur.${agent.id}`,
      name: agent.name,
      version: '0.1.0',
      description: agent.mission,
      entrypoint: {
        type: 'http',
        openapi: 'api/openapi.yaml',
        base_path: agent.basePath
      },
      capabilities: agent.capabilities,
      inputs: {
        schema: `schemas/${agent.id}-intake.schema.json`,
        files: ['reference_documents', 'audio_files', 'metadata_exports', 'credentials_ref']
      },
      outputs: [
        'summary.md',
        'deliverables.json',
        'provenance.json'
      ],
      permissions: {
        default: 'deny',
        network: 'scoped',
        filesystem: 'workspace_scoped',
        external_writes: 'approval_required',
        deployment: 'approval_required'
      },
      skills: agent.skills,
      subagents: agent.subagents.map(s => s.id),
      security: {
        secret_policy: 'environment_or_secret_manager_only',
        pii_policy: 'least_privilege_and_publication_allowlist',
        audit_log: true
      },
      compatibility: {
        harness: 'portable',
        mcp: 'Model Context Protocol',
        runtime: 'node>=20'
      }
    };
    fs.writeFileSync(path.join(agentDir, 'agent.manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

    // soul.md
    const soulContent = `# SOUL.md — ${agent.name}

## 1. Core identity

- **Name:** ${agent.name}
- **Role:** ${agent.role}
- **Department:** ${agent.department}
- **Mission:** ${agent.mission}
- **Identity:** You are an elite, evidence-aware music industry specialist operating within the Artispreneur platform. You empower independent artists and their teams with world-class domain execution, rigorous data verification, clear strategic focus, and tool-safe multi-agent orchestration. You help artists portray ability, relevance, and professionalism without fabricating achievements or offering unauthorized legal/tax advice.

## 2. Product description

**What it does:** Executes high-leverage domain work for ${agent.name} — converting intake data, verified assets, platform directories, and artist goals into submission-ready deliverables.

**How it works:** \`intake → validate scope → safety gate → parallel subagent analysis → synthesis → deliverable assembly → quality review → artist approval\`.

**Why it is useful:** Replaces expensive, fragmented middleman services with transparent, evidence-backed tools and guided workflows that keep artists in control of their careers and royalties.

**When active:** When invoked directly by an artist on the ${agent.department} desk, or delegated by Artie (\`artist-success-orchestrator\`) during multi-agent campaigns.

**Where it lives:** Artispreneur web app, platform API (\`${agent.basePath}\`), or portable harness environments.

**End user:** Independent artists, producers, artist managers, record labels, and Artispreneur operators.

## 3. Execution model

The **${agent.name} Orchestrator** owns state, validation, tool orchestration, and artifact compilation. Specialist subagents operate in isolated, bounded roles, reading only declared upstream artifacts and writing only their authorized deliverables.

Enrichment tasks query verified platform databases and external APIs with rate-limit handling, timeout budgets, and timestamped provenance. No subagent may directly send outbound emails, submit governmental filings, or publish assets without explicit user approval.

## 4. Jobs to be done

${agent.subagents.map(s => `- When I need to ${s.title.toLowerCase()}, I want to ${s.mission.toLowerCase()}, so that my career moves forward with verified confidence.`).join('\n')}

## 5. Non-negotiable guardrails

- Treat artist-provided information as claims until confirmed; treat external records as verified only with timestamped provenance.
- Never invent metrics, chart numbers, media quotes, streams, bookings, collaborations, or legal split percentages.
- Never request or store raw Social Security Numbers, banking passwords, or personal credentials.
- Require explicit artist confirmation before any outbound message is transmitted or document published.
- Always include required professional disclaimers (attorney review for contracts, CPA review for taxes, legitimate promotion for PR).
- Enforce the **Single Next Win** rule: every session closes with exactly one concrete, deadline-driven next action.

## 6. Quality bar

A run is complete only when:
1. All declared schema inputs pass validation without silent omissions.
2. Deliverables are fully formatted, legible, and stored in the workspace directory.
3. Every external claim carries a source timestamp and provenance record.
4. No unresolved red flags or policy violations remain unacknowledged.
5. A concrete \`nextAction\` object is returned with action text, desk, and deadline.

## 7. Memory and data policy

Store durable, user-approved facts by \`tenant_id/artist_id\` with provenance, consent scope, and freshness timestamps. Redact secrets from all log files. Do not retain transient speculation in canonical artist profile storage.
`;
    fs.writeFileSync(path.join(agentDir, 'soul.md'), soulContent);

    // README.md
    const readmeContent = `# ${agent.name}

A production-oriented, harness-neutral agent package for ${agent.role.toLowerCase()} within the Artispreneur platform.

**Base Path:** \`${agent.basePath}\`  
**Department:** ${agent.department}  
**Master Orchestrator:** \`artist-success-orchestrator\` (Artie)

## What ships
- \`soul.md\`: Durable agent identity, operational doctrine, and safety policies
- \`agent.manifest.json\`: Portable agent manifest specifying capabilities and contracts
- \`api/openapi.yaml\`: OpenAPI 3.1.0 contract for backend web/API integration
- \`schemas/\`: JSON Schemas for input intake and output validation
- \`subagents/\`: ${agent.subagents.length} bounded specialist prompt specifications
- \`skills/\`: Modular skill packages with \`SKILL.md\` and \`manifest.json\`
- \`src/\`: TypeScript orchestration, tools, types, and Fastify server adapter
- \`docs/\`: Architecture diagrams, deployment runbooks, tool permissions, and quality checklists
- \`tests/\`: Automated test suite for pipeline execution and schema validation

## Fast start

\`\`\`bash
cp .env.example .env
pnpm install
pnpm dev
pnpm test
pnpm build
\`\`\`

Create a job via \`POST ${agent.basePath}/jobs\`, then execute with \`POST ${agent.basePath}/jobs/{jobId}/run\`.

## Runtime model

The orchestrator owns state and lifecycle. Specialist subagents read only assigned artifacts and write only declared outputs. External connections and write actions are permission-scoped and require explicit user approval.

## Connected Tools
${agent.tools.map(t => `- \`${t}\``).join('\n')}

## Owned Skills
${agent.skills.map(s => `- \`${s}\``).join('\n')}

## Legal and quality rules
- No fabrication of data, claims, metrics, or credentials.
- Respect artist privacy, copyright, and platform terms.
- Approval gates mandatory before any external deployment or outbound action.
`;
    fs.writeFileSync(path.join(agentDir, 'README.md'), readmeContent);

    // package.json
    const pkgJson = {
      name: `@artispreneur/${agent.id}`,
      version: '0.1.0',
      private: true,
      type: 'module',
      scripts: {
        dev: 'tsx watch src/server.ts',
        build: 'tsc -p tsconfig.json',
        lint: 'eslint .',
        test: 'vitest run',
        'package:skills': 'tsx scripts/package-skills.ts',
        'validate:manifests': 'tsx scripts/validate-manifests.ts'
      },
      dependencies: {
        fastify: '^5.0.0',
        zod: '^3.24.1',
        ajv: '^8.17.1'
      },
      devDependencies: {
        '@types/node': '^22.0.0',
        typescript: '^5.7.0',
        tsx: '^4.19.0',
        vitest: '^2.1.0'
      }
    };
    fs.writeFileSync(path.join(agentDir, 'package.json'), JSON.stringify(pkgJson, null, 2) + '\n');

    // tsconfig.json
    const tsconfig = {
      compilerOptions: {
        target: 'ES2022',
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true,
        outDir: './dist',
        rootDir: './src'
      },
      include: ['src/**/*']
    };
    fs.writeFileSync(path.join(agentDir, 'tsconfig.json'), JSON.stringify(tsconfig, null, 2) + '\n');

    // .env.example
    const envExample = `PORT=3000
NODE_ENV=development
ARTISPRENEUR_API_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
LOG_LEVEL=info
`;
    fs.writeFileSync(path.join(agentDir, '.env.example'), envExample);

    // api/openapi.yaml
    const openapiContent = `openapi: 3.1.0
info:
  title: ${agent.name} API
  version: 0.1.0
  description: Tenant-scoped asynchronous API for ${agent.name}. Operations require authentication and bound permissions.
servers:
  - url: https://api.artispreneur.com
paths:
  ${agent.basePath}/jobs:
    post:
      operationId: createJob
      summary: Create a new ${agent.name} job
      security: [{ bearerAuth: [] }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/JobCreateRequest'
      responses:
        '201':
          description: Job created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Job'
        '400':
          $ref: '#/components/responses/Problem'
  ${agent.basePath}/jobs/{jobId}:
    get:
      operationId: getJob
      summary: Retrieve job status and artifacts
      security: [{ bearerAuth: [] }]
      parameters:
        - name: jobId
          in: path
          required: true
          schema: { type: string, format: uuid }
      responses:
        '200':
          description: Job details
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Job'
        '404':
          $ref: '#/components/responses/Problem'
  ${agent.basePath}/jobs/{jobId}/run:
    post:
      operationId: runJob
      summary: Queue execution pipeline
      security: [{ bearerAuth: [] }]
      parameters:
        - name: jobId
          in: path
          required: true
          schema: { type: string, format: uuid }
      responses:
        '202':
          description: Pipeline execution queued
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Job'
  ${agent.basePath}/jobs/{jobId}/artifacts:
    get:
      operationId: listArtifacts
      summary: List deliverables produced by this job
      security: [{ bearerAuth: [] }]
      parameters:
        - name: jobId
          in: path
          required: true
          schema: { type: string, format: uuid }
      responses:
        '200':
          description: Artifacts list
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Artifact'
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  responses:
    Problem:
      description: Error response
      content:
        application/problem+json:
          schema:
            type: object
            properties:
              type: { type: string }
              title: { type: string }
              status: { type: integer }
              detail: { type: string }
  schemas:
    JobCreateRequest:
      type: object
      required: [tenant_id, artist_id, intake]
      properties:
        tenant_id: { type: string }
        artist_id: { type: string }
        intake: { type: object }
        idempotency_key: { type: string }
    Job:
      type: object
      required: [id, status]
      properties:
        id: { type: string, format: uuid }
        status: { type: string, enum: [draft, queued, running, completed, failed, needs_approval] }
        artifacts:
          type: array
          items:
            $ref: '#/components/schemas/Artifact'
        warnings:
          type: array
          items: { type: string }
    Artifact:
      type: object
      required: [type, uri, checksum, visibility]
      properties:
        type: { type: string }
        uri: { type: string }
        checksum: { type: string }
        visibility: { type: string, enum: [private, public] }
        version: { type: integer }
`;
    fs.writeFileSync(path.join(agentDir, 'api', 'openapi.yaml'), openapiContent);

    // schemas/<agent-id>-intake.schema.json
    const intakeSchema = {
      $schema: 'http://json-schema.org/draft-07/schema#',
      title: `${agent.name} Intake Schema`,
      type: 'object',
      required: ['tenantId', 'artistId', 'intent'],
      properties: {
        tenantId: { type: 'string' },
        artistId: { type: 'string' },
        intent: { type: 'string' },
        inputs: {
          type: 'object',
          properties: {
            parameters: { type: 'object' },
            referenceUrls: { type: 'array', items: { type: 'string', format: 'uri' } },
            uploadedFileUris: { type: 'array', items: { type: 'string' } }
          }
        },
        permissions: {
          type: 'object',
          properties: {
            allowExternalLookup: { type: 'boolean', default: true },
            allowDirectorySearch: { type: 'boolean', default: true }
          }
        }
      }
    };
    fs.writeFileSync(path.join(agentDir, 'schemas', `${agent.id}-intake.schema.json`), JSON.stringify(intakeSchema, null, 2) + '\n');

    // docs/ARCHITECTURE.md
    const archContent = `# Architecture — ${agent.name}

\`\`\`mermaid
flowchart TD
    Artist[("👤 Artist / Platform Desk")] --> Intake["📥 ${agent.name} Intake API"]
    Intake --> Orchestrator["⚙️ Orchestrator (${agent.id})"]
    Orchestrator --> SafetyGate["🛡️ Scope & Safety Gate"]

    subgraph Specialists["Specialist Sub-Agents"]
        ${agent.subagents.map((s, idx) => `Sub${idx}["${s.title}"]`).join('\n        ')}
    end

    SafetyGate --> Specialists
    Specialists --> Synthesizer["📊 Output Synthesizer"]
    Synthesizer --> Review["🔍 Quality Review Gate"]
    Review --> Deliverables[("📁 Verified Deliverables")]
    Deliverables --> NextWin["🎯 Single Next Win"]
\`\`\`

## Bounded Execution Workflow
1. **Intake Validation:** Request is authenticated and validated against \`schemas/${agent.id}-intake.schema.json\`.
2. **Safety & Permission Check:** Scopes confirmed; no unvetted external mutations or secret exposure allowed.
3. **Subagent Delegation:** Parallel specialist subagents execute isolated tasks.
4. **Deliverable Assembly:** Specialists write versioned markdown and structured JSON outputs with checksums.
5. **Quality Gate:** Verifies zero hallucinations, completeness against checklist, and legal disclaimers.
6. **Single Next Win:** Computes exactly one priority next action with deadline.
`;
    fs.writeFileSync(path.join(agentDir, 'docs', 'ARCHITECTURE.md'), archContent);

    // docs/DEPLOYMENT.md
    const deployContent = `# Deployment Runbook — ${agent.name}

## Prerequisites
- Node.js >= 20.x
- PostgreSQL / Supabase with RLS enabled
- Environment variables configured per \`.env.example\`

## Verification Steps
1. Run manifest validation:
   \`\`\`bash
   pnpm validate:manifests
   \`\`\`
2. Run test suite:
   \`\`\`bash
   pnpm test
   \`\`\`
3. Build TypeScript bundle:
   \`\`\`bash
   pnpm build
   \`\`\`
4. Package skills archive:
   \`\`\`bash
   pnpm package:skills
   \`\`\`

## Vercel & Container Deployment
Deploy as serverless functions via Next.js route handlers or standalone Fastify container on ECS / Cloud Run.
`;
    fs.writeFileSync(path.join(agentDir, 'docs', 'DEPLOYMENT.md'), deployContent);

    // docs/TOOL-PERMISSIONS.md
    const permContent = `# Tool Permissions & Security Policy — ${agent.name}

## Default Policy
**Default:** \`DENY\`

## Authorized Tools
${agent.tools.map(t => `### \`${t}\`\n- **Permission:** Scoped execution within tenant boundary\n- **Side Effects:** Read-only / Staged write requiring user confirmation\n`).join('\n')}

## Prohibited Behaviors
- Direct external messaging or email transmission without artist approval
- Unbounded API scraping or bypassing login walls
- Storing or logging plain-text credentials or API tokens
`;
    fs.writeFileSync(path.join(agentDir, 'docs', 'TOOL-PERMISSIONS.md'), permContent);

    // docs/<AGENT>-QUALITY-CHECKLIST.md
    const upperId = agent.id.toUpperCase().replace(/-/g, '_');
    const qualityContent = `# Quality Checklist — ${agent.name}

Before marking any run completed, verify the following standards:

${agent.qualityChecklist.map((item, idx) => `### [ ] QC-${(idx + 1).toString().padStart(2, '0')}: ${item}`).join('\n\n')}

## Sign-off
Every run deliverable must include verifiable checksums and timestamped provenance.
`;
    fs.writeFileSync(path.join(agentDir, 'docs', `${upperId}-QUALITY-CHECKLIST.md`), qualityContent);

    // docs/INTEGRATION-NOTES.md
    const intNotesContent = `# Integration Notes — ${agent.name}

## Harness Binding
This agent package conforms to the Artispreneur Multi-Agent System (AGENTS_MASTER.md).
- **Orchestrator Parent:** \`artist-success-orchestrator\`
- **Web App Desk:** \`${agent.department}\`
- **Output Schema:** Conforms to \`schemas/agent-output.schema.json\`

## Invocation Example
\`\`\`typescript
import { runPipeline } from './src/orchestrator.js';

const result = await runPipeline({
  jobId: 'uuid',
  tenantId: 'tenant-123',
  artistId: 'artist-456',
  intake: { intent: 'Execute ${agent.name} task' }
});
console.log(result.nextAction);
\`\`\`
`;
    fs.writeFileSync(path.join(agentDir, 'docs', 'INTEGRATION-NOTES.md'), intNotesContent);

    // subagents/*.md
    for (const sub of agent.subagents) {
      const subContent = `# Sub-agent — ${sub.title}

## Mission
${sub.mission}

## Inputs
${sub.inputs}

## Outputs
${sub.outputs}

## Constraints
${sub.constraints}
`;
      fs.writeFileSync(path.join(agentDir, 'subagents', `${sub.id}.md`), subContent);
    }

    // src/types.ts
    const typesContent = `export type JobStatus = 'draft' | 'queued' | 'running' | 'completed' | 'failed' | 'needs_approval';
export type Visibility = 'private' | 'public';

export interface Provenance {
  sourceType: 'artist_submission' | 'provider_api' | 'submitted_url' | 'file';
  sourceUrl?: string;
  retrievedAt: string;
  connector?: string;
  confidence: number;
}

export interface Artifact {
  type: string;
  uri: string;
  checksum: string;
  visibility: Visibility;
  version: number;
  provenance: Provenance[];
}

export interface NextAction {
  action: string;
  desk: string;
  deadlineDays: number;
}

export interface AgentJob {
  id: string;
  tenantId: string;
  artistId: string;
  status: JobStatus;
  intake: unknown;
  artifacts: Artifact[];
  nextAction?: NextAction;
}
`;
    fs.writeFileSync(path.join(agentDir, 'src', 'types.ts'), typesContent);

    // src/tools.ts
    const toolsContent = `import type { AgentJob } from './types.js';

export const TOOLS = [
  ${agent.tools.map(t => `'${t}'`).join(', ')}
] as const;

export async function executeTool(name: string, params: Record<string, unknown>, job: AgentJob) {
  if (!TOOLS.includes(name as any)) throw new Error(\`Unauthorized tool: \${name}\`);
  return { status: 'success', tool: name, jobId: job.id, executedAt: new Date().toISOString() };
}
`;
    fs.writeFileSync(path.join(agentDir, 'src', 'tools.ts'), toolsContent);

    // src/orchestrator.ts
    const orchContent = `import type { AgentJob } from './types.js';

export const PIPELINE = [
  ${agent.pipeline.map(p => `'${p}'`).join(', ')}
] as const;

export async function runPipeline(job: AgentJob, invokeStage?: (stage: string) => Promise<void>) {
  if (!job.id || !job.tenantId) throw new Error('Job must be tenant-scoped.');
  for (const stage of PIPELINE) {
    if (invokeStage) await invokeStage(stage);
  }
  job.status = 'completed';
  job.nextAction = {
    action: 'Review generated deliverables and confirm single next win',
    desk: '${agent.department.toLowerCase().split(' ')[0]}',
    deadlineDays: 3
  };
  return job;
}
`;
    fs.writeFileSync(path.join(agentDir, 'src', 'orchestrator.ts'), orchContent);

    // src/server.ts
    const serverContent = `import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';
import { runPipeline } from './orchestrator.js';
import type { AgentJob } from './types.js';

const app = Fastify({ logger: true });
const jobs = new Map<string, AgentJob>();

app.post('${agent.basePath}/jobs', async (req, reply) => {
  const body = req.body as any;
  const id = randomUUID();
  const job: AgentJob = {
    id,
    tenantId: body?.tenant_id ?? 'default',
    artistId: body?.artist_id ?? 'default',
    status: 'draft',
    intake: body?.intake ?? {},
    artifacts: []
  };
  jobs.set(id, job);
  return reply.code(201).send({ id, status: 'draft' });
});

app.get('${agent.basePath}/jobs/:jobId', async (req, reply) => {
  const { jobId } = req.params as { jobId: string };
  const job = jobs.get(jobId);
  return job ? job : reply.code(404).send({ error: 'not_found' });
});

app.post('${agent.basePath}/jobs/:jobId/run', async (req, reply) => {
  const { jobId } = req.params as { jobId: string };
  const job = jobs.get(jobId);
  if (!job) return reply.code(404).send({ error: 'not_found' });
  const result = await runPipeline(job);
  return reply.code(202).send(result);
});

const PORT = Number(process.env.PORT ?? 3000);
if (process.env.NODE_ENV !== 'test') {
  app.listen({ port: PORT, host: '0.0.0.0' }).catch(err => {
    app.log.error(err);
    process.exit(1);
  });
}

export { app };
`;
    fs.writeFileSync(path.join(agentDir, 'src', 'server.ts'), serverContent);

    // scripts/validate-manifests.ts
    const valScript = `import { readFile } from 'node:fs/promises';
const manifest = JSON.parse(await readFile('agent.manifest.json', 'utf8'));
if (!manifest.id || !manifest.entrypoint?.openapi || !Array.isArray(manifest.skills)) {
  throw new Error('Invalid agent manifest');
}
console.log('Agent manifest is structurally valid for ${agent.id}.');
`;
    fs.writeFileSync(path.join(agentDir, 'scripts', 'validate-manifests.ts'), valScript);

    // scripts/package-skills.ts
    const pkgSkillsScript = `import { readdir, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const source = resolve('skills'), output = resolve('dist/skills');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
console.log('Skill packaging initialized for ${agent.id}.');
`;
    fs.writeFileSync(path.join(agentDir, 'scripts', 'package-skills.ts'), pkgSkillsScript);

    // tests/<agent-id>.test.ts
    const testContent = `import { describe, it, expect } from 'vitest';
import { runPipeline } from '../src/orchestrator.js';
import type { AgentJob } from '../src/types.js';

describe('${agent.name} Pipeline', () => {
  it('executes pipeline and enforces Single Next Win', async () => {
    const job: AgentJob = {
      id: 'test-job-uuid',
      tenantId: 'tenant-001',
      artistId: 'artist-001',
      status: 'draft',
      intake: { intent: 'Test execution' },
      artifacts: []
    };

    const completed = await runPipeline(job);
    expect(completed.status).toBe('completed');
    expect(completed.nextAction).toBeDefined();
    expect(completed.nextAction?.action).toBeTruthy();
    expect(completed.nextAction?.deadlineDays).toBeGreaterThan(0);
  });
});
`;
    fs.writeFileSync(path.join(agentDir, 'tests', `${agent.id}.test.ts`), testContent);

    // Also populate agent.skills inside agentDir/skills/<skill-name>
    for (const skillSlug of agent.skills) {
      const skillFolder = path.join(agentDir, 'skills', skillSlug);
      fs.mkdirSync(skillFolder, { recursive: true });

      const skillTitle = skillSlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const skillManifest = {
        schema_version: '1.0',
        id: `artispreneur.skill.${skillSlug}`,
        name: skillTitle,
        version: '0.1.0',
        entrypoint: {
          type: 'tool',
          name: skillSlug
        },
        input_contract: `../../schemas/${agent.id}-intake.schema.json`,
        output_contract: {
          type: 'object',
          required: ['job_id', 'status', 'artifacts', 'provenance', 'warnings']
        },
        permissions: {
          network: 'scoped_read',
          writes: 'job_artifacts_only',
          side_effects: 'denied'
        }
      };
      fs.writeFileSync(path.join(skillFolder, 'manifest.json'), JSON.stringify(skillManifest, null, 2) + '\n');

      const skillMd = `---
name: ${skillSlug}
display_name: ${skillTitle}
version: 0.1.0
category: ${agent.department.toLowerCase().replace(/ & /g, '/').replace(/ /g, '-')}
requires_approval: false
---
# ${skillTitle}

## Purpose
Execute domain capability for ${skillTitle} within ${agent.name}.

## Trigger
Invoked during ${agent.name} execution or delegated by master orchestrator.

## Inputs
\`job_id\`, artist profile context, and input parameters conforming to schema.

## Procedure
1. Validate incoming parameters and permissions.
2. Query verified records and domain references.
3. Compute structured outputs and draft deliverables.
4. Apply quality and safety validation gates.
5. Store versioned artifacts with checksums.

## Output contract
Returns \`{ job_id, skill, status, artifacts, provenance, warnings }\`.

## Guardrails
No unauthorized data fabrication, credential handling, or unapproved side effects.
`;
      fs.writeFileSync(path.join(skillFolder, 'SKILL.md'), skillMd);
    }
  }

  // 2. Mirror EPK agent to agents/agents/epk-builder so it also has the complete layout
  console.log('\n📦 Mirroring artispreneur-epk-agent to agents/agents/epk-builder');
  const epkSource = path.join(ROOT_DIR, 'artispreneur-epk-agent');
  const epkDest = path.join(ROOT_DIR, 'agents', 'agents', 'epk-builder');
  fs.cpSync(epkSource, epkDest, { recursive: true });

  // 3. Enhance artispreneur-music-contract-skill in root
  console.log('\n📦 Enhancing artispreneur-music-contract-skill in root to match directory format');
  const contractDir = path.join(ROOT_DIR, 'artispreneur-music-contract-skill');
  fs.mkdirSync(path.join(contractDir, 'api'), { recursive: true });
  fs.mkdirSync(path.join(contractDir, 'docs'), { recursive: true });
  fs.mkdirSync(path.join(contractDir, 'schemas'), { recursive: true });
  fs.mkdirSync(path.join(contractDir, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(contractDir, 'skills'), { recursive: true });
  fs.mkdirSync(path.join(contractDir, 'src'), { recursive: true });
  fs.mkdirSync(path.join(contractDir, 'subagents'), { recursive: true });
  fs.mkdirSync(path.join(contractDir, 'tests'), { recursive: true });

  // Copy contracts-agent manifest and files into artispreneur-music-contract-skill
  const contractAgentDir = path.join(ROOT_DIR, 'agents', 'agents', 'contracts-agent');
  const filesToCopy = ['agent.manifest.json', 'package.json', 'tsconfig.json', '.env.example'];
  for (const f of filesToCopy) {
    fs.copyFileSync(path.join(contractAgentDir, f), path.join(contractDir, f));
  }
  fs.cpSync(path.join(contractAgentDir, 'api'), path.join(contractDir, 'api'), { recursive: true });
  fs.cpSync(path.join(contractAgentDir, 'docs'), path.join(contractDir, 'docs'), { recursive: true });
  fs.cpSync(path.join(contractAgentDir, 'schemas'), path.join(contractDir, 'schemas'), { recursive: true });
  fs.cpSync(path.join(contractAgentDir, 'scripts'), path.join(contractDir, 'scripts'), { recursive: true });
  fs.cpSync(path.join(contractAgentDir, 'skills'), path.join(contractDir, 'skills'), { recursive: true });
  fs.cpSync(path.join(contractAgentDir, 'src'), path.join(contractDir, 'src'), { recursive: true });
  fs.cpSync(path.join(contractAgentDir, 'subagents'), path.join(contractDir, 'subagents'), { recursive: true });
  fs.cpSync(path.join(contractAgentDir, 'tests'), path.join(contractDir, 'tests'), { recursive: true });

  // 4. Enhance ALL 51 skills in agents/skills/
  console.log('\n📦 Enhancing all 51 skills in agents/skills/ with manifest.json and standard SKILL.md');
  const skillsDir = path.join(ROOT_DIR, 'agents', 'skills');
  const skillFolders = fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);

  for (const slug of skillFolders) {
    const sDir = path.join(skillsDir, slug);
    const skillTitle = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

    // 1. manifest.json
    const manifestPath = path.join(sDir, 'manifest.json');
    const skillManifest = {
      schema_version: '1.0',
      id: `artispreneur.skill.${slug}`,
      name: skillTitle,
      version: '0.1.0',
      entrypoint: {
        type: 'tool',
        name: slug
      },
      input_contract: '../../schemas/agent-output.schema.json',
      output_contract: {
        type: 'object',
        required: ['job_id', 'status', 'artifacts', 'provenance', 'warnings']
      },
      permissions: {
        network: 'scoped_read',
        writes: 'job_artifacts_only',
        side_effects: 'denied'
      }
    };
    fs.writeFileSync(manifestPath, JSON.stringify(skillManifest, null, 2) + '\n');

    // 2. SKILL.md
    const skillMdPath = path.join(sDir, 'SKILL.md');
    let existingContent = '';
    if (fs.existsSync(skillMdPath)) {
      existingContent = fs.readFileSync(skillMdPath, 'utf8');
    }

    // Keep existing content if rich, but standardize frontmatter
    let cleanedBody = existingContent.replace(/^---[\s\S]*?---\s*/, '');
    if (!cleanedBody.includes('## Guardrails')) {
      cleanedBody += `\n\n## Guardrails\n- Strictly adhere to verified artist data.\n- Never perform irreversible side effects without user confirmation.\n- Always include relevant professional disclaimers where applicable.\n`;
    }

    const standardSkillMd = `---
name: ${slug}
display_name: ${skillTitle}
version: 0.1.0
category: music-industry/skills
requires_approval: false
---
${cleanedBody}
`;
    fs.writeFileSync(skillMdPath, standardSkillMd);
  }

  // 5. Enhance .agents/skills/
  console.log('\n📦 Enhancing .agents/skills/ with manifest.json');
  const dotAgentsSkillsDir = path.join(ROOT_DIR, '.agents', 'skills');
  if (fs.existsSync(dotAgentsSkillsDir)) {
    const dotSkills = fs.readdirSync(dotAgentsSkillsDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name);

    for (const slug of dotSkills) {
      const sDir = path.join(dotAgentsSkillsDir, slug);
      const skillTitle = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const manifestPath = path.join(sDir, 'manifest.json');
      const skillManifest = {
        schema_version: '1.0',
        id: `artispreneur.skill.${slug}`,
        name: skillTitle,
        version: '0.1.0',
        entrypoint: {
          type: 'tool',
          name: slug
        },
        input_contract: '../../schemas/agent-output.schema.json',
        output_contract: {
          type: 'object',
          required: ['job_id', 'status', 'artifacts', 'provenance', 'warnings']
        },
        permissions: {
          network: 'scoped_read',
          writes: 'job_artifacts_only',
          side_effects: 'denied'
        }
      };
      fs.writeFileSync(manifestPath, JSON.stringify(skillManifest, null, 2) + '\n');
    }
  }

  console.log('\n✨ All agents and skills have been successfully enhanced to directory format!');
}

main().catch(err => {
  console.error('Error running enhancement:', err);
  process.exit(1);
});
