/**
 * Bento studio frame: soft rounded tiles on a warm grey page. The hero is a
 * bento grid (photo, name, story, details). Modeled on the bento-grid layout
 * archetype common on Framer; no third-party code or assets. Cobalt accent
 * #2F45E0 clears 4.5:1 on white and on the page tone.
 */
export const bentoStudioCss = `
:root{--c-ink:#ecebe7;--c-ink-2:#ffffff;--c-paper:#16161a;--c-body:#3a3a40;--c-muted:#5d5d66;--c-line:#dcdbd6;--c-accent:#2f45e0;--c-on-accent:#ffffff;--c-nav:rgba(236,235,231,.94);--font:'Helvetica Neue',Helvetica,Arial,sans-serif;--c-art-bg:#f4f3ef;--c-hero-empty:#f4f3ef;--r-sm:999px;--r-md:22px}
.nav{position:relative;background:var(--c-ink);padding:18px 0}.nav__logo{text-transform:none;letter-spacing:-.01em;font-size:17px}.nav__links a{opacity:1;color:var(--c-muted);text-transform:none;letter-spacing:0;font-size:14px}
.hero{min-height:0;display:block;background:var(--c-ink);padding:8px 0 0}.hero:after,.hero__mark{display:none}.hero .wrap{padding-bottom:0}
.bento{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px}.bento__tile{background:var(--c-ink-2);border-radius:var(--r-md);padding:32px;min-width:0;overflow:hidden;position:relative}
.bento__photo{grid-column:1/8;grid-row:1/4;padding:0;min-height:580px}.bento__photo .hero__img{position:absolute;inset:0;filter:none;background-position:center 22%}
.bento__name{grid-column:8/13;background:var(--c-paper);color:#ffffff;display:flex;flex-direction:column;justify-content:space-between;min-height:250px}.bento__name .kicker{color:#c3c9ff}
.bento__story{grid-column:8/13}.bento__meta{grid-column:8/13;background:var(--c-accent);color:#ffffff;padding:22px 32px}
.bento--noimg .bento__name,.bento--noimg .bento__story,.bento--noimg .bento__meta{grid-column:1/-1}.bento--noimg .bento__name{min-height:300px}
.hero__name{text-transform:none;letter-spacing:-.045em;font-weight:800;font-size:clamp(46px,5.2vw,82px);line-height:.95;margin:28px 0 0}.hero__name--long{font-size:clamp(34px,3.6vw,54px)}.hero__name em{color:#aab3ff;font-style:normal}
.hero__tag{font-size:19px;font-weight:400;color:var(--c-body);line-height:1.45}.bento__story .btn-row{margin-top:22px}
.bento__meta .hero__meta{margin:0;color:rgba(255,255,255,.8);letter-spacing:.1em}.bento__meta .hero__meta b{color:#ffffff}
.btn{border-radius:999px;letter-spacing:0;text-transform:none;font-size:15px;font-weight:700;padding:14px 24px}.btn--outline{color:var(--c-paper);border-color:var(--c-line)}.btn--outline:hover{border-color:var(--c-accent);color:var(--c-accent)}
.ticker{background:var(--c-paper);color:#ffffff;margin-top:12px}
.kicker{color:var(--c-muted);letter-spacing:.16em}.section__title{color:var(--c-muted)}
.stat{background:var(--c-ink-2);border:0;border-radius:var(--r-md)}.stat__value{color:var(--c-paper);letter-spacing:-.045em}
.bio__img{filter:none;border-radius:var(--r-md)}.bio .bio__pull{letter-spacing:-.02em}.chip{background:var(--c-ink-2);border-color:transparent;color:var(--c-body)}
.facts{background:var(--c-ink-2);border:0;border-radius:var(--r-md)}
.card{background:var(--c-ink-2)!important;border:0!important;border-radius:var(--r-md)!important;transition:transform var(--t-fast),box-shadow var(--t-fast)}.card:hover,.card:focus-within{transform:translateY(-2px);box-shadow:0 10px 30px rgba(22,22,26,.08)}.card__img,.card__art--mono{filter:none}.card__body{padding:22px!important}.card__title{letter-spacing:-.02em}
.disco{border-top:0;background:var(--c-ink-2);border-radius:var(--r-md);padding:6px 24px}.disco__row:last-child{border-bottom:0}
.gallery{gap:12px}.gallery__img{border:0}
.quote{background:var(--c-ink-2);border:0;border-radius:var(--r-md);padding:28px}.credit{border-left:0;background:var(--c-ink-2);border-radius:16px;padding:16px}
.rider__item{border:0}.tile{background:var(--c-ink-2);border:0}.tile:hover,.tile:focus-visible{transform:translateY(-2px);box-shadow:0 10px 30px rgba(22,22,26,.08)}
.booking{background:var(--c-ink);color:#ffffff}.booking .wrap{background:var(--c-accent);border-radius:28px;padding-top:56px;padding-bottom:56px}.booking .kicker{color:#ffffff}.booking__title{text-transform:none;letter-spacing:-.045em}.booking .btn--dark{background:#ffffff;color:var(--c-accent)}.booking .btn:focus-visible{box-shadow:0 0 0 3px #ffffff}
.views{background:var(--c-ink-2)!important;border-color:var(--c-line)!important}
@media screen and (max-width:820px){.bento{grid-template-columns:1fr}.bento__tile{grid-column:1/-1!important;grid-row:auto!important;padding:24px}.bento__photo{min-height:440px;padding:0}.bento__name{min-height:200px}.bento__meta{padding:18px 24px}.hero__name{font-size:clamp(44px,12vw,72px)}.hero__name--long{font-size:clamp(32px,8.6vw,48px)}.booking .wrap{border-radius:22px;padding-top:40px;padding-bottom:40px}}
@media print{.hero{padding:.18in 0 0;height:auto}.bento{gap:8px}.bento__tile{padding:14px;border-radius:14px}.bento__photo{min-height:0;height:3.2in;padding:0}.section{padding:14px 0}.stat{padding:10px 14px}.facts{padding:12px}.quote{padding:14px}.credit{padding:10px}.disco{padding:2px 14px}.bento__name{min-height:0}.hero__name{font-size:44px;margin-top:12px}.hero__name--long{font-size:32px}.hero__tag{font-size:13px}.bento__meta{padding:10px 16px}.bento__meta .hero__meta{font-size:8.5px}.btn{font-size:10px;padding:8px 14px}.booking .wrap{padding-top:20px;padding-bottom:20px;border-radius:16px}.booking__title{font-size:32px}.card__body{padding:10px!important}}
`;
