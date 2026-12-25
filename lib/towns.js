// Town and place-type helpers shared by the "things to do" pages and the sitemap.
export const TOWN_NAMES = { 'pigeon-forge': 'Pigeon Forge', gatlinburg: 'Gatlinburg', sevierville: 'Sevierville' };
export const typeSlug = (sub) => String(sub || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
