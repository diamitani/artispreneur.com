/**
 * Free artist resources — the curated half of the Directory.
 *
 * Source: "Music Industry Resources List" (2026-10-07 import). The original list
 * was a chat export with dead links and a few hijacked domains, so every entry
 * here was re-checked against the live site: the page loaded and matched its
 * description (sites behind bot walls were confirmed through a rendering service).
 *
 * Removed after checking (do not re-add without re-verifying):
 *   The Business Side of Music (domain now a sportsbook spam site), PledgeMusic and
 *   FanFunded (parked / casino spam), Sound Advice (unrelated IT company), Blend.io
 *   (closed), Brown Paper Tickets (being retired), Teespring (domain sold),
 *   Eventful, Next Big Sound, SyncTank, The Dotted Line, Music Entrepreneur Club,
 *   FindMySong (no DNS / domain for sale), Split Sheet and CreativeLive (404),
 *   Melboss (now an unrelated B2B tool). Duplicates folded: Indaba Music → Splice,
 *   Ticketfly → Eventbrite.
 *
 * `access` is only "free" or "free-tier" when the site's own pages say so
 * (see `note`). Anything we could not confirm is "varies" — never guessed.
 * Pricing changes; the UI tells people to confirm on the site.
 */

export type ResourceAccess = "free" | "free-tier" | "paid" | "varies";

export type ResourceCategoryId =
  | "distribution"
  | "platforms"
  | "marketing"
  | "licensing"
  | "publishing"
  | "education"
  | "networking"
  | "legal"
  | "funding"
  | "production"
  | "analytics"
  | "events"
  | "merch";

export interface ArtistResource {
  id: string;
  name: string;
  url: string;
  category: ResourceCategoryId;
  blurb: string;
  access: ResourceAccess;
  /** What is actually free (or the catch). Shown on the card. */
  note?: string;
}

export const RESOURCES_VERIFIED_ON = "October 7, 2026";

export const RESOURCE_CATEGORIES: { id: ResourceCategoryId; label: string; blurb: string }[] = [
  { id: "distribution", label: "Distribution & Streaming", blurb: "Get your music onto the platforms" },
  { id: "platforms", label: "Platform Artist Tools", blurb: "Dashboards from the streaming platforms themselves" },
  { id: "marketing", label: "Marketing & Promotion", blurb: "Pitch, promote and grow a fanbase" },
  { id: "licensing", label: "Licensing & Sync", blurb: "Place music in film, TV, ads and games" },
  { id: "publishing", label: "Publishing & Royalties", blurb: "Collect the money your songs earn" },
  { id: "education", label: "Education & News", blurb: "Learn the business, follow the industry" },
  { id: "networking", label: "Networking & Collaboration", blurb: "Find collaborators, hires and gigs" },
  { id: "legal", label: "Legal & Business", blurb: "Contracts, e-signatures and protection" },
  { id: "funding", label: "Funding & Crowdfunding", blurb: "Fund releases and tours" },
  { id: "production", label: "Production & Recording", blurb: "DAWs, plug-ins and studio gear" },
  { id: "analytics", label: "Data & Analytics", blurb: "Track streams, audiences and shows" },
  { id: "events", label: "Events & Ticketing", blurb: "Sell tickets and list your shows" },
  { id: "merch", label: "Merch & Websites", blurb: "Sell merch and run your own site" },
];

export const ACCESS_LABEL: Record<ResourceAccess, string> = {
  free: "Free",
  "free-tier": "Free to start",
  paid: "Paid",
  varies: "Check pricing",
};

type Row = Omit<ArtistResource, "id">;

function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const ROWS: Row[] = [
  // ---- Distribution & Streaming ----
  { name: "DistroKid", url: "https://distrokid.com", category: "distribution", blurb: "Upload once and reach Spotify, Apple Music, TikTok and 150+ platforms.", access: "varies" },
  { name: "TuneCore", url: "https://www.tunecore.com", category: "distribution", blurb: "Distribution plus publishing administration for independent artists.", access: "varies" },
  { name: "CD Baby", url: "https://cdbaby.com", category: "distribution", blurb: "Digital and physical distribution, plus sync licensing.", access: "paid", note: "Per-release fee (from $9.99 on its homepage)." },
  { name: "Ditto Music", url: "https://dittomusic.com", category: "distribution", blurb: "Distribution and label services with free pre-save links.", access: "varies" },
  { name: "AWAL", url: "https://www.awal.com", category: "distribution", blurb: "Distribution and label-style services for independent artists.", access: "varies" },
  { name: "ReverbNation", url: "https://www.reverbnation.com", category: "distribution", blurb: "Artist profiles, distribution, promotion and fan-engagement tools.", access: "free-tier", note: "Join for free; paid plans add features." },
  { name: "SoundCloud", url: "https://soundcloud.com", category: "distribution", blurb: "Share your music, build a following and monetize.", access: "varies" },
  { name: "Bandcamp", url: "https://bandcamp.com", category: "distribution", blurb: "Sell music and merch direct to fans.", access: "free-tier", note: "No upfront cost; Bandcamp keeps a revenue share of sales." },
  { name: "Symphonic", url: "https://symphonic.com", category: "distribution", blurb: "Distribution, rights management and marketing support.", access: "varies" },
  { name: "LANDR", url: "https://www.landr.com", category: "distribution", blurb: "Mastering, distribution and a sample library in one place.", access: "free-tier", note: "Free tools and sign-up; distribution and mastering are paid." },
  { name: "RouteNote", url: "https://routenote.com/", category: "distribution", blurb: "Distribution to the major streaming services with a free plan.", access: "free-tier", note: "Free distribution plan; RouteNote keeps 15% of earnings." },

  // ---- Platform Artist Tools ----
  { name: "Spotify for Artists", url: "https://artists.spotify.com/", category: "platforms", blurb: "Stats, playlist pitching and profile tools from Spotify.", access: "free", note: "Free to join with a Spotify account." },
  { name: "Apple Music for Artists", url: "https://artists.apple.com/", category: "platforms", blurb: "Analytics on how listeners discover and stream your music on Apple Music.", access: "varies" },
  { name: "Amazon Music for Artists", url: "https://artists.amazonmusic.com/", category: "platforms", blurb: "Real-time data and tools to manage your presence on Amazon Music.", access: "varies" },
  { name: "YouTube for Artists", url: "https://artists.youtube/", category: "platforms", blurb: "Official Artist Channel tools and guidance for growing on YouTube.", access: "varies" },
  { name: "Deezer for Creators", url: "https://creators.deezer.com/", category: "platforms", blurb: "Customize your Deezer profile and track your audience.", access: "varies" },
  { name: "Audiomack for Creators", url: "https://creators.audiomack.com/", category: "platforms", blurb: "Upload and promote your music on Audiomack.", access: "free", note: "Upload your music for free." },
  { name: "Pandora AMP", url: "https://amp.pandora.com/", category: "platforms", blurb: "DIY tools to boost spins, explore your data and speak to listeners.", access: "free", note: "Free tools for creators." },

  // ---- Marketing & Promotion ----
  { name: "SubmitHub", url: "https://www.submithub.com", category: "marketing", blurb: "Send songs to blogs, playlist curators and creators.", access: "free-tier", note: "Free tools on the site; premium submissions cost credits." },
  { name: "Playlist Push", url: "https://playlistpush.com", category: "marketing", blurb: "Paid playlist and TikTok pitching campaigns.", access: "paid", note: "Campaigns start around $280." },
  { name: "Hypeddit", url: "https://hypeddit.com", category: "marketing", blurb: "Download gates and promo tools; trade free promotion with other artists.", access: "free-tier", note: "Free promo trading between artists." },
  { name: "Feature.fm", url: "https://www.feature.fm", category: "marketing", blurb: "Smart links, pre-saves and ad tools for artists.", access: "free-tier", note: "Start for free." },
  { name: "ToneDen", url: "https://www.toneden.io", category: "marketing", blurb: "Automated social ad and campaign tools.", access: "varies" },
  { name: "Show.co", url: "https://www.show.co", category: "marketing", blurb: "Spotify pre-save campaigns, audio ads and marketing tools.", access: "free-tier", note: "Free pre-save campaigns, no card needed." },
  { name: "Fiverr", url: "https://www.fiverr.com", category: "marketing", blurb: "Hire freelancers for promotion, design, mixing and more.", access: "varies" },
  { name: "Groover", url: "https://groover.co/en/", category: "marketing", blurb: "Pitch to blogs, radios, labels and playlisters for feedback.", access: "varies" },
  { name: "Social Media Examiner", url: "https://www.socialmediaexaminer.com", category: "marketing", blurb: "Social media marketing articles, podcast and newsletter.", access: "free", note: "Free articles and newsletter." },
  { name: "Mailchimp", url: "https://mailchimp.com", category: "marketing", blurb: "Email marketing to own your audience.", access: "paid", note: "14-day free trial." },
  { name: "Linktree", url: "https://linktr.ee/", category: "marketing", blurb: "One link in bio for all your music, shows and merch.", access: "free-tier", note: "Free plan available; paid tiers add features." },
  { name: "Music Crowns", url: "https://www.musiccrowns.org", category: "marketing", blurb: "Music magazine and discovery platform for unsigned and independent artists.", access: "varies" },

  // ---- Licensing & Sync ----
  { name: "Songtradr", url: "https://www.songtradr.com", category: "licensing", blurb: "Music licensing platform with opportunities for independent artists.", access: "varies" },
  { name: "Music Gateway", url: "https://www.musicgateway.com", category: "licensing", blurb: "Sync representation for independent artists; keep your rights.", access: "varies" },
  { name: "AudioSparx", url: "https://www.audiosparx.com", category: "licensing", blurb: "Music licensing marketplace where artists earn from their catalog.", access: "varies" },
  { name: "Pond5", url: "https://www.pond5.com", category: "licensing", blurb: "Marketplace licensing music, video and sound effects to creators.", access: "varies" },
  { name: "Artlist", url: "https://artlist.io", category: "licensing", blurb: "Subscription licensing of curated music for filmmakers and creators.", access: "paid", note: "Subscription plans." },
  { name: "Music Vine", url: "https://musicvine.com", category: "licensing", blurb: "Curated, handpicked music licensing from independent musicians.", access: "varies" },
  { name: "Marmoset", url: "https://www.marmosetmusic.com", category: "licensing", blurb: "Curated music licensing agency for up-and-coming bands.", access: "varies" },
  { name: "Jingle Punks", url: "https://www.jinglepunks.com", category: "licensing", blurb: "Music licensing for TV, film and advertising.", access: "varies" },
  { name: "PremiumBeat", url: "https://www.premiumbeat.com", category: "licensing", blurb: "Royalty-free music and sound effects with simple licenses.", access: "paid", note: "Paid library." },
  { name: "Audiosocket", url: "https://www.audiosocket.com", category: "licensing", blurb: "Find and license music; artists can submit to the catalog.", access: "varies" },
  { name: "BeatStars", url: "https://www.beatstars.com/", category: "licensing", blurb: "Sell beats and licenses online to artists and creators.", access: "free-tier", note: "Free plan available." },

  // ---- Publishing & Royalties ----
  { name: "BMI", url: "https://www.bmi.com", category: "publishing", blurb: "U.S. performing rights organization that collects performance royalties.", access: "free", note: "Free to join for songwriters and composers." },
  { name: "ASCAP", url: "https://www.ascap.com", category: "publishing", blurb: "U.S. performing rights organization for songwriters and publishers.", access: "free", note: "Free to join as a writer." },
  { name: "SoundExchange", url: "https://www.soundexchange.com", category: "publishing", blurb: "Collects digital performance royalties for artists and rights owners.", access: "free", note: "Free service available to all creators." },
  { name: "The MLC", url: "https://www.themlc.com", category: "publishing", blurb: "Collects and pays U.S. digital mechanical royalties to songwriters.", access: "free", note: "Free to connect and register." },
  { name: "SESAC", url: "https://www.sesac.com", category: "publishing", blurb: "U.S. performing rights organization.", access: "varies" },
  { name: "Songtrust", url: "https://www.songtrust.com", category: "publishing", blurb: "Global publishing administration for songwriters.", access: "varies" },
  { name: "Harry Fox Agency", url: "https://www.harryfox.com", category: "publishing", blurb: "Mechanical licensing and rights management.", access: "varies" },
  { name: "Audiam", url: "https://www.audiam.com", category: "publishing", blurb: "Collects hard-to-find digital royalties, including YouTube.", access: "varies" },
  { name: "Royalty Exchange", url: "https://royaltyexchange.com", category: "publishing", blurb: "Marketplace for buying and selling music royalties; get catalog estimates.", access: "free-tier", note: "Free sign-up and estimates." },

  // ---- Education & News ----
  { name: "Music Industry How To", url: "https://www.musicindustryhowto.com", category: "education", blurb: "Free how-to guides on the music business, written by working musicians.", access: "free", note: "Guides are free." },
  { name: "DIY Musician", url: "https://diymusician.cdbaby.com/", category: "education", blurb: "CD Baby's blog and podcast for independent artists.", access: "free", note: "Free articles and podcast." },
  { name: "Hypebot", url: "https://www.hypebot.com", category: "education", blurb: "Music business, technology and culture news.", access: "free", note: "Free to read; free newsletter." },
  { name: "Music Business Worldwide", url: "https://www.musicbusinessworldwide.com", category: "education", blurb: "News, jobs and analysis for the global music industry.", access: "free-tier", note: "Free daily email newsletter." },
  { name: "Berklee Online", url: "https://online.berklee.edu", category: "education", blurb: "Music business courses and certificates from Berklee.", access: "free-tier", note: "Free music resources and sample lessons; courses are paid." },
  { name: "Coursera: Music Business", url: "https://www.coursera.org/specializations/music-business", category: "education", blurb: "Berklee's Music Business Specialization.", access: "free-tier", note: "Free enrollment option; certificate costs extra." },
  { name: "Ari's Take Academy", url: "https://aristakeacademy.com/", category: "education", blurb: "Courses on building and running a music career.", access: "varies" },

  // ---- Networking & Collaboration ----
  { name: "Stage32", url: "https://www.stage32.com", category: "networking", blurb: "Network and learn alongside creatives in film, TV and music.", access: "free", note: "Free to join." },
  { name: "Musician's Contact", url: "https://www.musicianscontact.com", category: "networking", blurb: "Musician classifieds for bands, players and gigs.", access: "free", note: "Free to post an ad and contact players." },
  { name: "SoundBetter", url: "https://www.soundbetter.com", category: "networking", blurb: "Hire producers, mixers, engineers and session players.", access: "free-tier", note: "Free to post a job and get proposals; you pay the pro you hire." },
  { name: "ProCollabs", url: "https://www.procollabs.com", category: "networking", blurb: "Collaborate with songwriters, musicians and engineers online.", access: "free-tier", note: "Free sign-up." },
  { name: "Skio Music", url: "https://skiomusic.com", category: "networking", blurb: "Producer community with contests and A&R feedback.", access: "free-tier", note: "Free contests." },
  { name: "Kompoz", url: "https://www.kompoz.com", category: "networking", blurb: "Online collaboration workspaces for making music with others.", access: "varies" },
  { name: "HITRECORD", url: "https://hitrecord.org", category: "networking", blurb: "Open creative collaboration community founded by Joseph Gordon-Levitt.", access: "varies" },
  { name: "Splice", url: "https://splice.com", category: "networking", blurb: "Royalty-free samples, presets and collaboration tools.", access: "varies" },
  { name: "Vampr", url: "https://www.vampr.me", category: "networking", blurb: "Social network for finding collaborators and industry contacts.", access: "varies" },
  { name: "Trackd", url: "https://trackdmusic.com", category: "networking", blurb: "Mobile social music and collaboration app.", access: "varies" },
  { name: "LinkedIn", url: "https://www.linkedin.com", category: "networking", blurb: "Professional network for industry connections.", access: "varies" },
  { name: "Meetup", url: "https://www.meetup.com", category: "networking", blurb: "Find local groups and music-industry events.", access: "varies" },

  // ---- Legal & Business ----
  { name: "MusicLawContracts", url: "https://www.musiclawcontracts.com", category: "legal", blurb: "Lawyer-written music contract templates with fill-in guidance.", access: "varies" },
  { name: "Indie Artist Resource", url: "https://indieartistresource.com/", category: "legal", blurb: "Legal and business protection resources for independent musicians.", access: "varies" },
  { name: "LegalZoom", url: "https://www.legalzoom.com", category: "legal", blurb: "Business formation, trademarks and legal documents.", access: "varies", note: "Free trademark search tool." },
  { name: "LawDepot", url: "https://www.lawdepot.com", category: "legal", blurb: "Customizable legal document templates.", access: "varies" },
  { name: "DocuSign", url: "https://www.docusign.com", category: "legal", blurb: "E-signature and agreement management.", access: "varies" },
  { name: "Foxit eSign", url: "https://www.foxit.com/esign-pdf/", category: "legal", blurb: "E-signatures for contracts (formerly eSign Genie).", access: "varies" },
  { name: "Volunteer Lawyers for the Arts (NY)", url: "https://vlany.org/", category: "legal", blurb: "Legal help for artists of all disciplines in New York State.", access: "free-tier", note: "Facilitates free legal services for artists in New York State." },

  // ---- Funding & Crowdfunding ----
  { name: "Patreon", url: "https://www.patreon.com", category: "funding", blurb: "Memberships so fans support you every month.", access: "free-tier", note: "Free to start; 10% fee on income plus processing." },
  { name: "Kickstarter", url: "https://www.kickstarter.com", category: "funding", blurb: "All-or-nothing crowdfunding for albums, tours and projects.", access: "free-tier", note: "Free to start; 5% fee on funds raised plus processing." },
  { name: "Indiegogo", url: "https://www.indiegogo.com", category: "funding", blurb: "Crowdfunding for music and creative projects.", access: "free-tier", note: "Free account; 5% platform fee on funds collected." },
  { name: "GoFundMe", url: "https://www.gofundme.com", category: "funding", blurb: "Personal fundraising for musicians and their projects.", access: "free-tier", note: "No fee to start fundraising." },
  { name: "Seed&Spark", url: "https://www.seedandspark.com", category: "funding", blurb: "Crowdfunding focused on film and storytelling projects.", access: "varies" },
  { name: "SongVest", url: "https://www.songvest.com", category: "funding", blurb: "Marketplace for investing in song royalties.", access: "varies" },
  { name: "Sweet Relief Musicians Fund", url: "https://www.sweetrelief.org/", category: "funding", blurb: "Financial assistance for career musicians and music workers in hardship.", access: "free", note: "Grants for illness, disability or age-related hardship; eligibility applies." },

  // ---- Production & Recording ----
  { name: "GarageBand", url: "https://www.apple.com/mac/garageband/", category: "production", blurb: "Apple's music-making app for recording, mixing and sharing.", access: "free", note: "Free on Apple devices." },
  { name: "BandLab", url: "https://www.bandlab.com", category: "production", blurb: "Browser and mobile studio with collaboration and free cloud storage.", access: "free", note: "Its studio is described as 100% free." },
  { name: "Soundation", url: "https://www.soundation.com", category: "production", blurb: "Browser-based studio with loops and online collaboration.", access: "free-tier", note: "Free online studio." },
  { name: "Reason Studios", url: "https://www.reasonstudios.com", category: "production", blurb: "Music software and instruments; Reason Rack Plugin.", access: "free-tier", note: "Free edition with 15 synths and effects." },
  { name: "Native Instruments", url: "https://www.native-instruments.com", category: "production", blurb: "Software and hardware for production and DJing.", access: "free-tier", note: "Free VSTs and Kontakt instruments." },
  { name: "iZotope", url: "https://www.izotope.com", category: "production", blurb: "Mixing, mastering and restoration plug-ins.", access: "free-tier", note: "Free plug-ins available." },
  { name: "Logic Pro", url: "https://www.apple.com/logic-pro/", category: "production", blurb: "Apple's professional DAW for Mac and iPad.", access: "paid", note: "Free trial offered." },
  { name: "Ableton Live", url: "https://www.ableton.com", category: "production", blurb: "DAW for production and live performance.", access: "paid", note: "Free trial offered." },
  { name: "FL Studio", url: "https://www.image-line.com", category: "production", blurb: "Popular DAW with lifetime free updates.", access: "paid", note: "Free trial; paid editions from $99." },
  { name: "Pro Tools", url: "https://www.avid.com/pro-tools", category: "production", blurb: "Industry-standard recording and mixing software.", access: "varies" },
  { name: "Focusrite", url: "https://focusrite.com/", category: "production", blurb: "Audio interfaces and recording equipment.", access: "varies" },
  { name: "Waves Audio", url: "https://www.waves.com", category: "production", blurb: "Plug-ins for mixing and mastering.", access: "varies" },
  { name: "Audacity", url: "https://www.audacityteam.org/", category: "production", blurb: "Open-source audio recorder and editor for Windows, Mac and Linux.", access: "free", note: "Always free." },
  { name: "Spitfire Audio LABS", url: "https://www.spitfireaudio.com/pages/discover", category: "production", blurb: "Professional orchestral and experimental instrument libraries.", access: "free-tier", note: "Free instrument libraries available." },
  { name: "Freesound", url: "https://freesound.org/", category: "production", blurb: "Collaborative database of Creative Commons–licensed sounds.", access: "free", note: "Free sounds; check each sound's license before use." },

  // ---- Data & Analytics ----
  { name: "Muso.AI", url: "https://muso.ai", category: "analytics", blurb: "Music credits database and analytics; claim your profile.", access: "free", note: "Muso.AI Lite is $0, free forever." },
  { name: "Bandsintown for Artists", url: "https://www.artist.bandsintown.com/", category: "analytics", blurb: "Promote shows, sell tickets and grow your fanbase.", access: "free", note: "Free sign-up for artists." },
  { name: "Chartmetric", url: "https://chartmetric.com/", category: "analytics", blurb: "Streaming, social, playlist and audience data across 40+ platforms.", access: "free-tier", note: "Free tools; paid plans for full data." },
  { name: "Soundcharts", url: "https://www.soundcharts.com/en/", category: "analytics", blurb: "Real-time music analytics across streaming, radio and social.", access: "free-tier", note: "Free tools; paid plans for full data." },
  { name: "Viberate", url: "https://www.viberate.com", category: "analytics", blurb: "Analytics for Spotify, TikTok, airplay and live events.", access: "free-tier", note: "Free to get started." },
  { name: "Artist Growth", url: "https://www.artistgrowth.com", category: "analytics", blurb: "Business management software for artists and teams.", access: "free-tier", note: "Start for free." },
  { name: "Spotontrack", url: "https://www.spotontrack.com", category: "analytics", blurb: "Playlist and streaming analytics.", access: "paid", note: "14-day free trial." },
  { name: "HypeAuditor", url: "https://hypeauditor.com/", category: "analytics", blurb: "Influencer analytics for campaigns.", access: "free-tier", note: "Free tools offered." },

  // ---- Events & Ticketing ----
  { name: "Eventbrite", url: "https://www.eventbrite.com", category: "events", blurb: "Event pages and ticketing.", access: "varies" },
  { name: "Songkick", url: "https://www.songkick.com", category: "events", blurb: "Concert discovery and tour listings.", access: "varies" },
  { name: "TicketWeb", url: "https://www.ticketweb.com", category: "events", blurb: "Ticketing for independent venues, clubs and festivals.", access: "varies" },
  { name: "Ticketmaster", url: "https://www.ticketmaster.com", category: "events", blurb: "Major ticketing platform for concerts and events.", access: "varies" },
  { name: "Bandsintown", url: "https://www.bandsintown.com", category: "events", blurb: "Fan-facing concert discovery and alerts.", access: "varies" },
  { name: "See Tickets", url: "https://www.seetickets.com", category: "events", blurb: "Global ticketing for live events.", access: "varies" },
  { name: "Tixr", url: "https://www.tixr.com", category: "events", blurb: "Ticketing for clubs, festivals and premium live events.", access: "varies" },

  // ---- Merch & Websites ----
  { name: "Big Cartel", url: "https://www.bigcartel.com", category: "merch", blurb: "Online stores built for artists and small businesses.", access: "free-tier", note: "Plans start at $0." },
  { name: "Printful", url: "https://www.printful.com", category: "merch", blurb: "Print-on-demand merch with no inventory.", access: "free-tier", note: "Free to sign up; you pay per order." },
  { name: "Bonfire", url: "https://www.bonfire.com", category: "merch", blurb: "Design and sell custom merch with no upfront cost.", access: "free-tier", note: "Free to start." },
  { name: "Bandzoogle", url: "https://bandzoogle.com/", category: "merch", blurb: "Band website and store builder, commission-free.", access: "paid", note: "14-day free trial, no card." },
  { name: "Shopify", url: "https://www.shopify.com", category: "merch", blurb: "Full e-commerce platform for merch and digital products.", access: "paid", note: "Free trial offered." },
  { name: "Gooten", url: "https://www.gooten.com", category: "merch", blurb: "Print-on-demand fulfillment for 525+ products.", access: "varies" },
  { name: "Merchbar", url: "https://www.merchbar.com", category: "merch", blurb: "Marketplace for band merchandise and vinyl.", access: "varies" },
  { name: "Spreadshirt", url: "https://www.spreadshirt.com", category: "merch", blurb: "Custom clothing and print-on-demand merch.", access: "varies" },
  { name: "Threadless", url: "https://www.threadless.com", category: "merch", blurb: "Artist shops for selling designs on apparel.", access: "free-tier", note: "Free to start; no upfront costs or monthly fees." },
];

export const ARTIST_RESOURCES: ArtistResource[] = ROWS.map((r) => ({ id: slug(r.name), ...r }));

export function isFreeResource(r: Pick<ArtistResource, "access">): boolean {
  return r.access === "free" || r.access === "free-tier";
}

export const FREE_RESOURCES = ARTIST_RESOURCES.filter(isFreeResource);

export function resourceHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function resourceInitials(name: string): string {
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "•";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** Starred picks for the "free right now" strip on the contacts page. */
export const FEATURED_FREE_IDS = ["spotify-for-artists", "ascap", "bmi", "the-mlc", "soundexchange", "bandlab", "audacity", "muso-ai"];
