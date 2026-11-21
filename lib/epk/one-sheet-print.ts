/** One-sheet is a compact contact handout, not the three-page general kit. */
export const ONE_SHEET_PRINT_CSS = `
@media print {
 body[data-epk-template="one_sheeter"] .gallery-intro {display:block!important;padding-top:0!important;min-height:0!important}
 body[data-epk-template="one_sheeter"] .gallery-copy {max-width:75%!important}
 body[data-epk-template="one_sheeter"] .gallery-portrait {position:absolute!important;right:24px!important;top:0!important;width:120px!important;height:150px!important;min-height:0!important;aspect-ratio:auto!important}
 body[data-epk-template="one_sheeter"] .gallery-portrait .hero__img {position:static!important;width:100%!important;height:100%!important;min-height:0!important;aspect-ratio:auto!important}
 body[data-epk-template="one_sheeter"] .poster-stage .hero__img {position:absolute!important;min-height:0!important;border:0!important}
 body[data-epk-template="one_sheeter"] .gallery-empty,body[data-epk-template="one_sheeter"] .gallery-portrait:has(.gallery-empty) {display:none!important}
 body[data-epk-template="one_sheeter"] .poster-stage {position:static!important;height:auto!important;min-height:0!important;display:block!important;background:#fff!important;color:#171717!important}
 body[data-epk-template="one_sheeter"] .poster-copy {position:static!important;padding:0 48px!important;background:#fff!important;color:#171717!important}
 body[data-epk-template="one_sheeter"] .poster-empty {display:none!important}
 body[data-epk-template="one_sheeter"] .poster-copy .hero__tag {color:#333!important}

 body[data-epk-template="one_sheeter"] {background:#fff!important;color:#171717!important;font-size:11px!important;line-height:1.4!important}
 body[data-epk-template="one_sheeter"] .page-1 {page-break-after:auto!important}
 body[data-epk-template="one_sheeter"] .page-break {page-break-before:auto!important;padding-top:0!important}
 body[data-epk-template="one_sheeter"] .hero {height:190px!important;min-height:0!important;padding:16px 0!important;background:#fff!important;color:#171717!important}
 body[data-epk-template="one_sheeter"] .hero:before,body[data-epk-template="one_sheeter"] .hero:after {background:none!important}
 body[data-epk-template="one_sheeter"] .hero__img {left:auto!important;right:24px!important;top:16px!important;width:120px!important;height:150px!important;filter:none!important}
 body[data-epk-template="one_sheeter"] .hero .wrap {padding-bottom:0!important}
 body[data-epk-template="one_sheeter"] .hero__name {font-size:52px!important;line-height:1!important;margin:10px 0!important}
 body[data-epk-template="one_sheeter"] .hero__tag {font-size:13px!important;line-height:1.4!important;max-width:75%!important}
 body[data-epk-template="one_sheeter"] .hero__meta b {color:#444!important}
 body[data-epk-template="one_sheeter"] .hero__meta {color:#444!important;font-size:9px!important;margin-top:12px!important}
 body[data-epk-template="one_sheeter"] .hero__mark,body[data-epk-template="one_sheeter"] .hero .btn-row {display:none!important}
 body[data-epk-template="one_sheeter"] .section {padding:12px 0!important}
 body[data-epk-template="one_sheeter"] .kicker {color:#9f1239!important;font-size:9px!important;letter-spacing:.18em!important}
 body[data-epk-template="one_sheeter"] .hero__name em {color:#9f1239!important}
 body[data-epk-template="one_sheeter"] .stats {margin:0!important;gap:8px!important}
 body[data-epk-template="one_sheeter"] .stat {padding:10px!important}
 body[data-epk-template="one_sheeter"] .stat__value {font-size:25px!important;color:#9f1239!important}
 body[data-epk-template="one_sheeter"] .stat__label {font-size:8px!important;color:#444!important}
 body[data-epk-template="one_sheeter"] .bio {gap:16px!important;grid-template-columns:130px 1fr!important}
 body[data-epk-template="one_sheeter"] .bio--solo,body[data-epk-template="one_sheeter"] .bio--facts {grid-template-columns:1fr!important}
 body[data-epk-template="one_sheeter"] .bio__img {height:130px!important;min-height:0!important;max-width:130px!important}
 body[data-epk-template="one_sheeter"] .facts,body[data-epk-template="one_sheeter"] .chips,body[data-epk-template="one_sheeter"] .credits {display:none!important}
 body[data-epk-template="one_sheeter"] .bio__pull {font-size:16px!important;line-height:1.3!important;margin:6px 0!important}
 body[data-epk-template="one_sheeter"] .bio p {font-size:11px!important;color:#333!important;margin-bottom:6px!important}
 body[data-epk-template="one_sheeter"] .cards {grid-template-columns:1fr!important}
 body[data-epk-template="one_sheeter"] .card {display:grid!important;grid-template-columns:90px 1fr!important}
 body[data-epk-template="one_sheeter"] .card__art {height:90px!important;aspect-ratio:auto!important;font-size:28px!important}
 body[data-epk-template="one_sheeter"] .card__body {padding:8px 12px!important}
 body[data-epk-template="one_sheeter"] .card__title {font-size:15px!important;line-height:1.2!important}
 body[data-epk-template="one_sheeter"] .card__meta,body[data-epk-template="one_sheeter"] .card__link {font-size:9px!important;color:#9f1239!important}
 body[data-epk-template="one_sheeter"] .card__text {font-size:10px!important;color:#444!important}
 body[data-epk-template="one_sheeter"] .section__title {margin-bottom:8px!important}
 body[data-epk-template="one_sheeter"] .tile {padding:8px!important;font-size:11px!important}
 body[data-epk-template="one_sheeter"] .tile span {font-size:9px!important;color:#444!important}
 body[data-epk-template="one_sheeter"] .stat,body[data-epk-template="one_sheeter"] .card,body[data-epk-template="one_sheeter"] .tile {background:#fafafa!important;color:#171717!important;border-color:#ddd!important}
 body[data-epk-template="one_sheeter"] .booking {padding:14px 0!important;background:#fce7ef!important;color:#171717!important}
 body[data-epk-template="one_sheeter"] .booking__title {font-size:25px!important;line-height:1.2!important;margin:5px 0!important}
 body[data-epk-template="one_sheeter"] .booking__text {font-size:10px!important;margin:6px 0!important}
 body[data-epk-template="one_sheeter"] .btn {padding:8px 12px!important;font-size:10px!important}
 body[data-epk-template="one_sheeter"] .btn--dark {background:#171717!important;color:#fff!important}
 body[data-epk-template="one_sheeter"] .footer {padding:8px 0!important;font-size:9px!important;color:#444!important}
}
`;
