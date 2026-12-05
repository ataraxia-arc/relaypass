import { i as __toESM } from "../_runtime.mjs";
import { _ as require_jsx_runtime, v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { i as Canvas, n as Environment, o as useFrame, r as RoundedBox, t as Lightformer } from "../_libs/@react-three/drei+[...].mjs";
import { F as SRGBColorSpace, l as CanvasTexture } from "../_libs/monogrid__gainmap-js+three.mjs";
import { n as EffectComposer, t as Bloom } from "../_libs/@react-three/postprocessing+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ether-pass-scene-DRx799R8.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function FacePlate({ quiet }) {
	const texture = (0, import_react.useMemo)(() => {
		const canvas = document.createElement("canvas");
		canvas.width = 1280;
		canvas.height = 800;
		const context = canvas.getContext("2d");
		if (!context) return null;
		context.clearRect(0, 0, 1280, 800);
		context.fillStyle = quiet ? "rgba(232,234,240,0.72)" : "rgba(245,247,250,0.92)";
		context.font = "600 92px Inter Tight, Inter, sans-serif";
		context.fillText("relaypass.", 88, 390);
		context.fillStyle = quiet ? "rgba(167,170,183,0.8)" : "rgba(3,242,216,0.95)";
		context.font = "500 28px Inter, sans-serif";
		context.fillText("ORIGIN", 90, 470);
		context.fillStyle = quiet ? "rgba(167,170,183,0.55)" : "rgba(63,102,237,0.95)";
		context.fillText("REACTIVE", 280, 470);
		context.fillStyle = quiet ? "rgba(167,170,183,0.4)" : "rgba(225,92,194,0.95)";
		context.fillText("DESTINATION", 520, 470);
		const map = new CanvasTexture(canvas);
		map.colorSpace = SRGBColorSpace;
		map.anisotropy = 8;
		return map;
	}, [quiet]);
	if (!texture) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
		position: [
			0,
			0,
			.045
		],
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("planeGeometry", { args: [1.92, 1.2] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshBasicMaterial", {
			map: texture,
			transparent: true,
			toneMapped: false
		})]
	});
}
function Sheet({ color, position, quiet, face }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("group", {
		position,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoundedBox, {
				args: [
					2.28,
					1.42,
					.055
				],
				radius: .09,
				smoothness: 6,
				castShadow: true,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshPhysicalMaterial", {
					color: quiet ? "#9aa1b2" : color,
					emissive: quiet ? "#1c1f28" : color,
					emissiveIntensity: quiet ? .05 : face ? .22 : .55,
					metalness: .22,
					roughness: .14,
					transmission: quiet ? .08 : face ? .42 : .5,
					thickness: .45,
					ior: 1.45,
					iridescence: quiet ? 0 : 1,
					iridescenceIOR: 1.35,
					iridescenceThicknessRange: quiet ? [0, 0] : [80, 420],
					clearcoat: 1,
					clearcoatRoughness: .08,
					transparent: true,
					opacity: .96
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
				position: [
					0,
					0,
					0
				],
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("boxGeometry", { args: [
					2.3,
					1.44,
					.008
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshStandardMaterial", {
					color: quiet ? "#6d7382" : "#e7ebf3",
					metalness: .92,
					roughness: .22
				})]
			}),
			face ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FacePlate, { quiet }) : null
		]
	});
}
function RelayPassObject({ visual, reduced }) {
	const group = (0, import_react.useRef)(null);
	const pointer = (0, import_react.useRef)({
		x: 0,
		y: 0
	});
	const quiet = visual === "expired" || visual === "revoked";
	const live = visual === "active" || visual === "activating";
	(0, import_react.useEffect)(() => {
		if (reduced) return;
		const onMove = (event) => {
			pointer.current.y = (event.clientX / window.innerWidth - .5) * .34;
			pointer.current.x = (event.clientY / window.innerHeight - .5) * .16;
		};
		window.addEventListener("pointermove", onMove, { passive: true });
		return () => window.removeEventListener("pointermove", onMove);
	}, [reduced]);
	useFrame(({ clock }) => {
		const node = group.current;
		if (!node) return;
		const t = clock.elapsedTime;
		const breathe = reduced ? 0 : Math.sin(t * .7) * .045;
		const split = reduced ? 0 : live ? .06 + Math.sin(t * 1.2) * .02 : Math.sin(t * .55) * .02;
		const targetX = reduced ? -.18 : -.2 + pointer.current.x;
		const targetY = reduced ? .42 : .48 + pointer.current.y;
		node.rotation.x += (targetX - node.rotation.x) * .07;
		node.rotation.y += (targetY - node.rotation.y) * .07;
		node.position.y += (breathe - node.position.y) * .08;
		const sheets = node.children;
		const offsets = [
			[
				-.28,
				.12,
				-.42 - split
			],
			[
				-.04,
				.02,
				-.02
			],
			[
				.22,
				-.08,
				.4 + split
			]
		];
		sheets.forEach((sheet, index) => {
			const next = offsets[index];
			if (!next) return;
			sheet.position.x += (next[0] - sheet.position.x) * .08;
			sheet.position.y += (next[1] - sheet.position.y) * .08;
			sheet.position.z += (next[2] - sheet.position.z) * .08;
		});
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("group", {
		ref: group,
		rotation: [
			-.18,
			.46,
			.02
		],
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
				color: "#E15CC2",
				position: [
					-.28,
					.12,
					-.42
				],
				quiet
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
				color: "#7A61E9",
				position: [
					-.04,
					.02,
					-.02
				],
				quiet
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
				color: "#03F2D8",
				position: [
					.22,
					-.08,
					.4
				],
				quiet,
				face: true
			})
		]
	});
}
function RelayPassScene({ visual = "available", paused = false }) {
	const [mobile, setMobile] = (0, import_react.useState)(false);
	const [reduced, setReduced] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
		const width = window.matchMedia("(max-width: 768px)");
		const apply = () => {
			const stored = window.localStorage.getItem("etherpass-motion") === "reduce";
			setReduced(motion.matches || stored);
			setMobile(width.matches);
		};
		apply();
		motion.addEventListener("change", apply);
		width.addEventListener("change", apply);
		window.addEventListener("etherpass-motion", apply);
		return () => {
			motion.removeEventListener("change", apply);
			width.removeEventListener("change", apply);
			window.removeEventListener("etherpass-motion", apply);
		};
	}, []);
	const quiet = visual === "expired" || visual === "revoked";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Canvas, {
		dpr: mobile ? [1, 1.25] : [1, 1.5],
		camera: {
			position: [
				0,
				.05,
				5.7
			],
			fov: 30
		},
		gl: {
			antialias: true,
			alpha: true,
			powerPreference: "high-performance"
		},
		frameloop: paused || reduced ? "demand" : "always",
		style: {
			width: "100%",
			height: "100%",
			background: "transparent"
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ambientLight", { intensity: .55 }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("directionalLight", {
				position: [
					4.2,
					5.4,
					6
				],
				intensity: 2.1,
				color: "#f7f8fb"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("directionalLight", {
				position: [
					-4.5,
					1.2,
					2.4
				],
				intensity: quiet ? .05 : 1.15,
				color: "#02CFEC"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("directionalLight", {
				position: [
					3.2,
					-1.4,
					3.2
				],
				intensity: quiet ? .05 : .85,
				color: "#B05ED9"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("spotLight", {
				position: [
					0,
					3.2,
					2.4
				],
				angle: .55,
				penumbra: .8,
				intensity: quiet ? .2 : 1.4,
				color: "#F5F7FA"
			}),
			!mobile && !reduced ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Environment, {
				resolution: 128,
				environmentIntensity: .65,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lightformer, {
						form: "rect",
						intensity: 2,
						position: [
							0,
							2.4,
							2
						],
						scale: [
							5,
							2,
							1
						],
						color: "#f5f7fa"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lightformer, {
						form: "rect",
						intensity: 1.4,
						position: [
							-3.2,
							.6,
							1
						],
						scale: [
							2,
							3,
							1
						],
						color: "#02CFEC"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lightformer, {
						form: "rect",
						intensity: 1.1,
						position: [
							3.2,
							-.2,
							1
						],
						scale: [
							2,
							3,
							1
						],
						color: "#E15CC2"
					})
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RelayPassObject, {
				visual,
				reduced
			}),
			!mobile && !reduced ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EffectComposer, {
				enableNormalPass: false,
				multisampling: 0,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bloom, {
					intensity: .18,
					luminanceThreshold: .82,
					mipmapBlur: true
				})
			}) : null
		]
	});
}
//#endregion
export { RelayPassScene };
