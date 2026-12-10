/* A search to run when the Search tab opens next, e.g. a place tapped on Home or in Your locations */
let pending = "";
export const searchFor = (q: string) => { pending = q; };
export const takeSearch = () => { const q = pending; pending = ""; return q; };
