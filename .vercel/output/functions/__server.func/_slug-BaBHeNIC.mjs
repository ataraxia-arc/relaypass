import { _ as require_jsx_runtime } from "./_libs/@radix-ui/react-accordion+[...].mjs";
import { a as Route$17 } from "./_ssr/router-Bw4K4Nzq.mjs";
import { n as DocArticle } from "./_ssr/docs-article-CIm6_wsk.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_slug-BaBHeNIC.js
var import_jsx_runtime = require_jsx_runtime();
var SplitComponent = function DocSlug() {
	const { slug } = Route$17.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocArticle, { slug });
};
//#endregion
export { SplitComponent as component };
