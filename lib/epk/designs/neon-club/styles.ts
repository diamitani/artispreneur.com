/**
 * Neon club frame: black page, acid-lime accent, monospace details and a
 * full-bleed duotone portrait (grayscale photo multiplied by the accent).
 * Modeled on the club-night / DJ site archetype common on Framer; no
 * third-party code or assets. Lime on black and black on lime both clear 12:1.
 */
export const neonClubCss = `
:root{--c-ink:#07070a;--c-ink-2:#111116;--c-paper:#f2f2ec;--c-body:#d4d4cb;--c-muted:#9a9a92;--c-line:rgba(198,255,61,.24);--c-accent:#c6ff3d;--c-on-accent:#07070a;--c-nav:rgba(7,7,10,.9);--font:'Helvetica Neue',Helvetica,Arial,sans-serif;--mono:ui-monospace,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace;--c-hero-empty:radial-gradient(90% 70% at 72% 18%,rgba(198,255,61,.2),transparent 60%),#07070a;--c-hero-fade:linear-gradient(90deg,rgba(7,7,10,.82) 0%,rgba(7,7,10,.4) 48%,rgba(7,7,10,0) 72%),linear-gradient(180deg,rgba(7,7,10,.6) 0%,rgba(7,7,10,0) 24%,rgba(7,7,10,.9) 82%,#07070a 100%)}
.kicker,.hero__meta,.stat__label,.card__meta,.card__link,.credit__label,.quote__src,.tile__handle,.disco__row span:last-child,.facts dt,.nav__links,.btn,.footer,.ticker,.chip,.views a{font-family:var(--mono)}
.kicker{letter-spacing:.2em}.section__title::before{content:"// ";color:var(--c-muted)}
.nav__logo{letter-spacing:.24em}
.hero__mark{display:none}.hero__img{filter:grayscale(1) contrast(1.3) brightness(1.05)}
.neon-tint{position:absolute;inset:0;z-index:1;background:var(--c-accent);mix-blend-mode:multiply;opacity:.5;pointer-events:none}
.neon-scan{position:absolute;inset:0;z-index:1;pointer-events:none;background:repeating-linear-gradient(180deg,rgba(7,7,10,.16) 0 1px,transparent 1px 4px)}
.hero__name{font-family:'Arial Narrow','Helvetica Neue Condensed','Liberation Sans Narrow','Roboto Condensed',Impact,Arial,sans-serif;font-stretch:condensed;font-weight:900;letter-spacing:-.015em;line-height:.84}.hero__name em{color:var(--c-accent)}
.hero__tag{font-weight:400;color:var(--c-body)}.hero__meta{color:var(--c-muted)}.hero__meta b{color:var(--c-accent)}
.btn{border-radius:0;letter-spacing:.14em}.btn--outline{border-color:var(--c-accent);color:var(--c-accent)}.btn--outline:hover{background:var(--c-accent);color:var(--c-on-accent)}
.stat{background:transparent;border:1px solid var(--c-line);border-radius:0}.stat__value{color:var(--c-accent)}
.bio__img{border-radius:0}.card{border-radius:0;background:var(--c-ink-2)}.card:hover,.card:focus-within{border-color:var(--c-accent)}
.gallery__img{border-radius:0;filter:grayscale(1) contrast(1.15);transition:filter var(--t-base)}.gallery__img:hover{filter:none}
.facts{border-radius:0}.facts__mono{border-radius:0}.quote{border-left-color:var(--c-accent)}.quote__text{font-family:'Arial Narrow','Liberation Sans Narrow',Impact,Arial,sans-serif;font-stretch:condensed;text-transform:uppercase;letter-spacing:-.005em}
.tile{border-radius:0;background:transparent}.tile:hover,.tile:focus-visible{background:var(--c-accent);color:var(--c-on-accent);border-color:var(--c-accent)}.tile:hover .tile__handle,.tile:focus-visible .tile__handle{color:var(--c-on-accent)}
.rider__item{border-radius:0}.chip{border-radius:0;border-color:var(--c-line)}
.booking__title{font-family:'Arial Narrow','Liberation Sans Narrow',Impact,Arial,sans-serif;font-stretch:condensed}
@media print{.neon-scan{display:none}.neon-tint{opacity:.55}}
`;
