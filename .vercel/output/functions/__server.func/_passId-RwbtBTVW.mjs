import { _ as require_jsx_runtime } from "./_libs/@radix-ui/react-accordion+[...].mjs";
import { r as Route$4 } from "./_ssr/router-Bw4K4Nzq.mjs";
import { t as ManagePassPage } from "./_ssr/my-passes-BNwVksfO.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_passId-RwbtBTVW.js
var import_jsx_runtime = require_jsx_runtime();
var SplitComponent = function ManageRoute() {
	const { passId } = Route$4.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ManagePassPage, { passId });
};
//#endregion
export { SplitComponent as component };
