/**
 * Gold editorial - the default EPK look (Dec 2026 standing direction from
 * Patrick: the Meriwether-style kit is how EPKs should always run). Dark
 * charcoal and gold, serif display type, a real photo gallery grid, stats
 * banded in panels. An override layer on the shared buildCss base.
 */
export const goldEditorialCss = `
:root{--c-ink:#121212;--c-ink-2:#1b1b1b;--c-paper:#f2ece0;--c-body:#e6dfd0;--c-muted:#a79f8f;--c-line:#3a3328;--c-nav:rgba(18,18,18,.94);--c-hero-fade:linear-gradient(180deg,rgba(18,18,18,.15) 0%,rgba(18,18,18,0) 35%,rgba(18,18,18,.88) 72%,#121212 100%)}
.hero__name,.card__title,.stat__value,.quote__text,.bio__pull,.booking__title,.section__head,.glance__value,.tile__value{font-family:Georgia,'Times New Roman',serif}
.hero__name{font-weight:700;letter-spacing:-.02em}
.hero__mark{display:none}
.hero__tag{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-weight:400}
.kicker{color:var(--c-accent)}
.stat{background:var(--c-ink-2);border:1px solid var(--c-line);border-radius:2px}
.stat__value{color:color-mix(in srgb,var(--c-accent) 72%,white)}
.card{background:var(--c-ink-2);border:1px solid var(--c-line)!important;border-radius:2px}
.card__title{font-weight:700}
.card__meta{color:var(--c-accent)}
.quote{background:var(--c-ink-2);border-left:3px solid var(--c-accent);border-radius:0}
.quote__text{font-style:italic;font-weight:400}
.bio__pull{color:color-mix(in srgb,var(--c-accent) 72%,white)}
.chip{border-color:var(--c-line)}
.disco__row{font-size:15.5px}
.btn--primary{background:var(--c-accent);color:var(--c-on-accent)}
.booking{background:var(--c-ink-2);border-top:1px solid var(--c-line);color:var(--c-body)}.booking .kicker{color:var(--c-accent)}.booking__title{color:var(--c-body)}.booking__meta{color:var(--c-muted)}.booking .btn--dark{background:var(--c-accent);color:var(--c-on-accent)}
.gallery__img{border-color:var(--c-line);border-radius:2px}
`;
