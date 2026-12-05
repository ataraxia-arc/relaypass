//#region node_modules/.nitro/vite/services/ssr/assets/validity-CMbKN2nB.js
function originStanding(membership, nowMs) {
	if (!membership) return "none";
	if (!membership.active) return "revoked";
	if (membership.expiresAtMs <= nowMs) return "expired";
	return "active";
}
/** `expiresAtMs` is already milliseconds. Do not multiply by 1000 again. */
function formatExpiryIso(expiresAtMs) {
	return new Date(expiresAtMs).toISOString();
}
//#endregion
export { originStanding as n, formatExpiryIso as t };
