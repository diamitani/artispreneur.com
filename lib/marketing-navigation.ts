/** Public product map. Existing destinations stay intact; no app navigation changes. */
export interface MarketingLink { label: string; href: string; note: string }
export interface MarketingGroup { label: string; links: MarketingLink[] }
export const MARKETING_GROUPS: MarketingGroup[] = [
  { label: "Platform", links: [
    { label: "Your music business OS", href: "/", note: "One place for the business around your music" },
    { label: "Your AI artist manager", href: "/agents", note: "Meet Artie and explore your specialist team" },
    { label: "Your AI label team", href: "/label-os", note: "Role playbooks and the planned roster workspace" },
    { label: "Music catalog", href: "/catalog", note: "Songs, metadata and ownership, kept together" },
    { label: "Music contracts", href: "/contracts", note: "Understand terms and prepare your paperwork" },
  ]},
  { label: "Artist Shop", links: [
    { label: "Tools and skills", href: "/services", note: "Choose a job and see what you get" },
    { label: "Build your team", href: "/artist-shop", note: "Explore agents for your workspace" },
    { label: "Hire music pros", href: "/marketplace", note: "Find people for the work you need" },
    { label: "Download agents and tools", href: "/marketplace?tab=downloads", note: "Take a packaged playbook into your own AI tool" },
  ]},
  { label: "Resources", links: [
    { label: "Industry contacts", href: "/directory", note: "Find venues, press, radio and more" },
    { label: "Free artist resources", href: "/directory/resources", note: "Tools and services for independent artists" },
    { label: "Playbuild playlists", href: "/playbuild", note: "Browse Spotify playlist links, free" },
    { label: "Get Official", href: "/official", note: "Business registration and royalty setup, guided" },
    { label: "Royalty Health Check", href: "/royalty-check", note: "Check the registration work around your songs" },
    { label: "Prompt library", href: "/prompts", note: "Prompts to use with your AI tools" },
    { label: "For developers", href: "/developers", note: "Connections, plugins and technical guides" },
  ]},
  { label: "Academy", links: [
    { label: "Music business courses", href: "/academy", note: "Learn the job, then put it to work" },
    { label: "Articles and tutorials", href: "/academy/articles", note: "Practical music-business reading" },
    { label: "Free AI key guide", href: "/free-ai-key", note: "Set up your own AI key" },
    { label: "News and updates", href: "/press", note: "The latest from Artispreneur" },
  ]},
];
export const PLATFORM_DOORS = [
  { title: "Your AI artist manager", body: "Artie helps turn your next goal into work you can use.", href: "/agents", label: "Meet your manager" },
  { title: "Music catalog", body: "Keep songs, metadata and ownership details connected.", href: "/catalog", label: "Explore your catalog" },
  { title: "Contracts", body: "Understand the terms. Prepare the paperwork.", href: "/contracts", label: "Explore contracts" },
  { title: "Industry directory", body: "Find people and places for your next release.", href: "/directory", label: "Find contacts" },
  { title: "Artist Shop", body: "Run a tool, build your team, or take a playbook with you.", href: "/services", label: "Find your next tool" },
  { title: "Academy", body: "Learn the business, then take the next step.", href: "/academy", label: "Browse courses" },
  { title: "Marketplace", body: "Find music pros for the work you want a person to handle.", href: "/marketplace", label: "Explore the marketplace" },
  { title: "Playbuild", body: "Browse Spotify playlist links, free and without a signup gate.", href: "/playbuild", label: "Explore playlists" },
];
