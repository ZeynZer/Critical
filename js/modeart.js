// Symboles du carrousel de jeu.
const paths = {
  problem:'<path d="M11 73L39 49M60 49L89 73" fill="none" stroke-width="6"/><circle cx="50" cy="27" r="13"/><circle cx="25" cy="43" r="6"/><circle cx="75" cy="43" r="6"/><path d="M50 54l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z"/>',
  daily:'<g fill="none" stroke-width="5"><circle cx="50" cy="50" r="35" stroke-dasharray="48 7" transform="rotate(6 50 50)"/><path d="M50 6V21M50 79V94M6 50H21M79 50H94"/></g><path d="M50 22Q54 46 77 50Q54 54 50 78Q46 54 23 50Q46 46 50 22Z"/>',
  blitz:'<path d="M58 6 22 55 46 54 37 94 79 41 54 43 70 6Z"/>',
  bowl:'<path d="M9 45C18 51 82 51 91 45A41 41 0 0 1 9 45Z" fill-opacity=".26" stroke-width="5"/><path d="M28 66Q32 72 41 75" stroke-width="4" fill="none"/><circle cx="31" cy="33" r="9"/><circle cx="53" cy="19" r="6"/><circle cx="66" cy="34" r="10"/>'
};
export function modeLogo(id) {
  const ink = 'url(#ink-'+id+')';
  const detail = `<defs>
    <linearGradient id="ink-${id}" x2=".32" y2="1">
      <stop stop-color="#fff"/><stop offset=".45" stop-color="currentColor"/><stop offset=".52" stop-color="#fff"/><stop offset="1" stop-color="currentColor"/>
    </linearGradient></defs>
    <g fill="none" stroke="currentColor" opacity=".48" transform="rotate(-34 50 50)">
      <circle cx="50" cy="50" r="46" stroke-dasharray="58 16 1 3 2 72" stroke-width=".6"/>
      <circle cx="50" cy="50" r="43" stroke-dasharray="1 3" stroke-width=".4"/>
    </g>`;
  return `<svg aria-hidden="true" viewBox="0 0 100 100">${detail}<g fill="${ink}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${paths[id]}</g></svg>`;
}
