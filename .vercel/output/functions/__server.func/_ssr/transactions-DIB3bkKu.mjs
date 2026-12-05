//#region node_modules/.nitro/vite/services/ssr/assets/transactions-DIB3bkKu.js
var STORAGE_KEY = "etherpass-live-ops-v1";
function operationKey(record) {
	return `${record.deploymentId}:${record.chainId}:${record.account.toLowerCase()}:${record.hash.toLowerCase()}`;
}
function parseOperations(raw) {
	if (!raw) return [];
	try {
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(isStoredOperation);
	} catch {
		return [];
	}
}
function isStoredOperation(value) {
	if (!value || typeof value !== "object") return false;
	const record = value;
	return typeof record.id === "string" && typeof record.kind === "string" && typeof record.chainId === "number" && typeof record.account === "string" && typeof record.contractAddress === "string" && typeof record.deploymentId === "string" && typeof record.passId === "string" && typeof record.hash === "string" && /^0x[0-9a-fA-F]{64}$/.test(record.hash) && typeof record.submittedAt === "number" && typeof record.phase === "string";
}
function loadOperations(storage, account, deploymentId) {
	return parseOperations(storage.getItem(STORAGE_KEY)).filter((item) => item.account.toLowerCase() === account.toLowerCase() && item.deploymentId === deploymentId);
}
function saveOperation(storage, record) {
	const existing = parseOperations(storage.getItem(STORAGE_KEY)).filter((item) => operationKey(item) !== operationKey(record));
	storage.setItem(STORAGE_KEY, JSON.stringify([...existing, record]));
}
//#endregion
export { saveOperation as n, loadOperations as t };
