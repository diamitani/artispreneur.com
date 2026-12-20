/**
 * Swiss grid frame: white page, strict 12-column grid, numbered sections,
 * hairline rules and one red accent. Modeled on the minimal Swiss/International
 * portfolio archetype common on Framer; no third-party code or assets.
 * Accent #C8321A clears 4.5:1 on the #F6F5F1 page for small uppercase labels.
 */
export const swissGridCss = `
:root{--c-ink:#f6f5f1;--c-ink-2:#ffffff;--c-paper:#111111;--c-body:#2b2b2b;--c-muted:#5f5f5a;--c-line:#d6d4cc;--c-accent:#c8321a;--c-on-accent:#ffffff;--c-nav:rgba(246,245,241,.96);--font:'Helvetica Neue',Helvetica,Arial,sans-serif;--c-art-bg:#ebe9e3;--c-hero-empty:#ebe9e3;--r-sm:0;--r-md:0}
.nav{position:relative;background:var(--c-ink);border-bottom:2px solid var(--c-paper);padding:16px 0}.nav__logo{text-transform:none;letter-spacing:-.01em;font-size:17px;font-weight:700}.nav__logo b{color:var(--c-accent)}.nav__links a{opacity:1;color:var(--c-muted)}
.hero{min-height:0;display:block;background:var(--c-ink);padding:56px 0 0}.hero:after,.hero__mark{display:none}.hero .wrap{padding-bottom:0}
.swiss-hero{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:24px}.swiss-copy{grid-column:1/8;align-self:end;padding-bottom:36px;min-width:0}.swiss-figure{grid-column:8/13;min-width:0}.swiss-hero--noimg .swiss-copy{grid-column:1/13}
.swiss-figure .hero__img{position:relative;inset:auto;display:block;aspect-ratio:4/5;height:auto;filter:none;background-position:center 20%}
.swiss-meta{grid-column:1/13;border-top:2px solid var(--c-paper);margin-top:32px;padding:14px 0 44px}.swiss-meta .hero__meta{margin:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;color:var(--c-muted)}.hero__meta b{color:var(--c-paper)}
.hero__name{text-transform:none;font-weight:700;letter-spacing:-.05em;line-height:.92;font-size:clamp(56px,8.2vw,124px);margin:20px 0 22px}.hero__name--long{font-size:clamp(42px,5.8vw,84px)}.hero__name em{color:var(--c-accent);font-style:normal}
.hero__tag{font-size:clamp(18px,1.8vw,22px);font-weight:400;color:var(--c-body);max-width:34ch;line-height:1.45}
.btn{border-radius:0;letter-spacing:.1em}.btn--outline{color:var(--c-paper);border-color:var(--c-paper)}.btn--outline:hover{background:var(--c-paper);color:var(--c-ink);border-color:var(--c-paper)}
.ticker{background:var(--c-paper);color:var(--c-ink)}
main{counter-reset:sec}.section{border-top:1px solid var(--c-line)}.booking{border-top:0}
.kicker{color:var(--c-paper);letter-spacing:.16em}#about h2.kicker::before,.section__title::before{counter-increment:sec;content:counter(sec,decimal-leading-zero) "\\2003";color:var(--c-accent)}
.stats{gap:24px}.stat{background:none;border:0;border-top:2px solid var(--c-paper);border-radius:0;padding:16px 0 0}.stat__value{color:var(--c-paper);font-weight:700;letter-spacing:-.05em}
.bio__img{filter:none}.bio .bio__pull{font-weight:500;letter-spacing:-.02em;color:var(--c-paper)}.chip{border-radius:0;border-color:var(--c-paper);color:var(--c-paper)}.chip--solid{background:var(--c-ink-2)}
.facts{background:var(--c-ink-2);border:1px solid var(--c-line);border-top:2px solid var(--c-paper)}.facts__mono{border-radius:0}
.card{background:none!important;border:0!important;border-top:2px solid var(--c-paper)!important;border-radius:0}.card:hover,.card:focus-within{border-top-color:var(--c-accent)!important}.card__body{padding:16px 0}.card__img,.card__art--mono{filter:none}.card__title{font-weight:700;letter-spacing:-.02em}.card__text{color:var(--c-body)}
.disco{border-top:2px solid var(--c-paper)}.gallery{gap:12px}.gallery__img{border:0}
.quote{border-left:0;border-top:2px solid var(--c-accent);padding:16px 0 0}.quote__text{font-weight:500;letter-spacing:-.02em}
.credit{border-left-color:var(--c-paper)}.rider__item{background:var(--c-ink-2)}
.tile{background:none;border:1px solid var(--c-line)}.tile:hover,.tile:focus-visible{border-color:var(--c-paper)}
.booking{background:var(--c-paper);color:var(--c-ink);text-align:left}.booking .kicker{color:var(--c-ink)}.booking__title{text-transform:none;font-weight:700;letter-spacing:-.05em}.booking__text,.booking__asks{margin-left:0}.booking .btn--dark{background:var(--c-accent);color:var(--c-on-accent)}.booking__meta{color:#cfcdc6}.booking .btn:focus-visible{box-shadow:0 0 0 3px var(--c-ink)}
.views{background:var(--c-ink)!important;border-color:var(--c-paper)!important}
@media screen and (max-width:820px){.hero{padding-top:32px}.swiss-hero{grid-template-columns:1fr}.swiss-copy,.swiss-figure,.swiss-meta{grid-column:1/-1}.swiss-copy{padding-bottom:28px}.swiss-meta .hero__meta{grid-template-columns:1fr 1fr;gap:12px 20px}.hero__name{font-size:clamp(48px,13vw,80px)}.hero__name--long{font-size:clamp(36px,9.5vw,56px)}.stats{gap:16px}}
@media print{.hero{padding:22px 0 0;height:auto}.swiss-copy{padding-bottom:14px}.swiss-figure .hero__img{aspect-ratio:auto;height:3.3in}.hero__name{font-size:66px}.hero__name--long{font-size:46px}.hero__tag{font-size:14px}.swiss-meta{margin-top:14px;padding:8px 0 12px}.swiss-meta .hero__meta{font-size:9px}.stats{gap:14px}.stat{padding:8px 0 0}.booking__title{font-size:36px}}
`;
