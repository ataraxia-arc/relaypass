import { _ as require_jsx_runtime } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/logos-C7rwixfH.js
var import_jsx_runtime = require_jsx_runtime();
var SOURCES = {
	base: "/brands/base.svg",
	ethereum: "/brands/ethereum.svg",
	reactive: "/brands/reactive.png",
	metamask: "/brands/metamask.svg",
	ens: "/brands/ens.svg",
	rabby: "/brands/rabby.svg",
	coinbase: "/brands/coinbase-wallet.svg",
	rainbow: "/brands/rainbow.svg",
	trust: "/brands/trust.svg",
	walletconnect: "/brands/walletconnect.svg"
};
function BrandLogo({ name, label, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: SOURCES[name],
		title: label,
		alt: "",
		className: cn("size-8 object-contain", name === "metamask" && "rounded-md bg-white", className),
		draggable: false
	});
}
//#endregion
export { BrandLogo as t };
