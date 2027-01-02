import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { flushSync } from "react-dom";
// src/theme/theme.ts
var tokenNames = [
	"bg",
	"surface",
	"raised",
	"ink",
	"muted",
	"line",
	"accent",
	"accentInk",
	"selected",
	"selectedInk",
	"offTrack",
	"offKnob",
	"onTrack",
	"onKnob",
	"warn",
	"bad",
	"good",
	"shadow",
	"font",
	"fontDisplay",
	"fontMono",
	"fontMonoDisplay",
	"fontSize",
	"radius",
	"radiusSmall",
	"gapXs",
	"gapS",
	"gapM",
	"gapL",
	"controlHeight"
];
function defineTheme(theme) {
	return theme;
}
function cssVariableName(token) {
	return `--lv-${token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}
function hasEveryToken(record) {
	return tokenNames.every((name) => record[name] !== void 0);
}
function mapTokens(value) {
	const record = Object.fromEntries(tokenNames.map((name) => [name, value(name)]));
	if (!hasEveryToken(record)) throw new Error("mapTokens missed a token");
	return record;
}
// src/theme/theme-css.ts
var unsafeInCss = /[;{}<>\\]|\/\*|\*\//;
function declarations(tokens, scheme, indent) {
	const lines = tokenNames.map((name) => {
		const value = tokens[name];
		if (value.trim() === "" || unsafeInCss.test(value)) throw new Error(`Theme token "${name}" (${scheme}) has a value CSS can't hold: "${value}"`);
		return `${indent}${cssVariableName(name)}: ${value};`;
	});
	return [`${indent}color-scheme: ${scheme};`, ...lines].join("\n");
}
function themeCss(theme) {
	return [
		`:root,\n[data-theme="light"] {\n${declarations(theme.light, "light", "  ")}\n}`,
		`@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n${declarations(theme.dark, "dark", "    ")}\n  }\n}`,
		`[data-theme="dark"] {\n${declarations(theme.dark, "dark", "  ")}\n}`
	].join("\n\n");
}
// src/theme/vars.ts
var varNames = mapTokens(cssVariableName);
var vars = mapTokens((token) => `var(${cssVariableName(token)})`);
var Button_module_default = {
	button: "lv-Button-button",
	normal: "lv-Button-normal",
	primary: "lv-Button-primary",
	link: "lv-Button-link",
	icon: "lv-Button-icon"
};
// src/components/cx.ts
function cx(...names) {
	return names.filter(Boolean).join(" ");
}
// src/components/is-external-href.ts
var webUrl = /^(?:https?:)?\/\//i;
function isExternalHref(href) {
	return webUrl.test(href);
}
var Tooltip_module_default = {
	wrap: "lv-Tooltip-wrap",
	tip: "lv-Tooltip-tip",
	label: "lv-Tooltip-label",
	shown: "lv-Tooltip-shown",
	reason: "lv-Tooltip-reason"
};
// src/components/Tooltip.tsx
var windowMarginPx$1 = 16;
var gapPx$1 = 6;
function placeTip(anchor, tip, view) {
	const centredLeftPx = anchor.left + anchor.width / 2 - tip.widthPx / 2;
	const leftPx = Math.max(windowMarginPx$1, Math.min(centredLeftPx, view.widthPx - windowMarginPx$1 - tip.widthPx));
	const belowPx = anchor.bottom + gapPx$1;
	const fitsBelow = belowPx + tip.heightPx <= view.heightPx - windowMarginPx$1;
	const abovePx = Math.max(windowMarginPx$1, anchor.top - gapPx$1 - tip.heightPx);
	return {
		topPx: fitsBelow ? belowPx : abovePx,
		leftPx
	};
}
var subscribeToNothing = () => () => void 0;
function useHydrated$2() {
	return useSyncExternalStore(subscribeToNothing, () => true, () => false);
}
function checkReason(component, disabledReason) {
	if (disabledReason === "" && process.env.NODE_ENV !== "production") throw new Error(`${component}: disabledReason is an empty string. Say why the control is disabled, or leave disabledReason out.`);
}
var useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
var canUsePopover$1 = () => Object.hasOwn(HTMLElement.prototype, "showPopover");
var isFocusVisible = (element) => !CSS.supports("selector(:focus-visible)") || element.matches(":focus-visible");
function Tooltip({ label, reason, reasonId, children }) {
	const [hovered, setHovered] = useState(false);
	const [focused, setFocused] = useState(false);
	const [tapped, setTapped] = useState(false);
	const [dismissed, setDismissed] = useState(false);
	const hydrated = useHydrated$2();
	const wrapRef = useRef(null);
	const tipRef = useRef(null);
	const hasTip = label !== void 0 || reason !== void 0;
	const shown = hasTip && (hovered || focused || tapped && reason !== void 0) && !dismissed;
	useEffect(() => {
		if (!shown) return;
		const dismissOnEscape = (event) => {
			if (event.key === "Escape") setDismissed(true);
		};
		document.addEventListener("keydown", dismissOnEscape, true);
		return () => {
			document.removeEventListener("keydown", dismissOnEscape, true);
		};
	}, [shown]);
	useEffect(() => {
		if (!tapped) return;
		const dismissOnOutsideTap = (event) => {
			if (event.target instanceof Node && wrapRef.current?.contains(event.target)) return;
			setTapped(false);
		};
		document.addEventListener("pointerdown", dismissOnOutsideTap, true);
		return () => {
			document.removeEventListener("pointerdown", dismissOnOutsideTap, true);
		};
	}, [tapped]);
	useClientLayoutEffect(() => {
		const control = wrapRef.current?.firstElementChild;
		const tip = tipRef.current;
		if (!shown || !control || !tip) return;
		const inTopLayer = canUsePopover$1();
		if (inTopLayer) tip.showPopover();
		const place = () => {
			const { topPx, leftPx } = placeTip(control.getBoundingClientRect(), {
				widthPx: tip.offsetWidth,
				heightPx: tip.offsetHeight
			}, {
				widthPx: document.documentElement.clientWidth,
				heightPx: window.innerHeight
			});
			tip.style.top = `${String(topPx)}px`;
			tip.style.left = `${String(leftPx)}px`;
		};
		place();
		window.addEventListener("resize", place);
		window.addEventListener("scroll", place, true);
		return () => {
			window.removeEventListener("resize", place);
			window.removeEventListener("scroll", place, true);
			if (inTopLayer && tip.matches(":popover-open")) tip.hidePopover();
		};
	}, [
		shown,
		label,
		reason
	]);
	return /* @__PURE__ */ jsxs("span", {
		ref: wrapRef,
		className: Tooltip_module_default.wrap,
		onPointerEnter: (event) => {
			if (event.pointerType === "mouse") setHovered(true);
		},
		onPointerDown: (event) => {
			if (reason !== void 0 && event.pointerType !== "mouse") {
				setTapped(true);
				setDismissed(false);
			}
		},
		onPointerLeave: () => {
			setHovered(false);
			setDismissed(false);
		},
		onFocus: (event) => {
			setFocused(isFocusVisible(event.target));
		},
		onBlur: () => {
			setFocused(false);
			setTapped(false);
			setDismissed(false);
		},
		children: [
			children,
			reason !== void 0 && /* @__PURE__ */ jsx("span", {
				id: reasonId,
				className: Tooltip_module_default.reason,
				children: reason
			}),
			hasTip && /* @__PURE__ */ jsxs("span", {
				ref: tipRef,
				popover: hydrated ? "manual" : void 0,
				className: cx(Tooltip_module_default.tip, shown && Tooltip_module_default.shown),
				children: [label !== void 0 && /* @__PURE__ */ jsx("span", {
					"aria-hidden": "true",
					className: Tooltip_module_default.label,
					children: label
				}), reason !== void 0 && /* @__PURE__ */ jsx("span", {
					"aria-hidden": "true",
					children: reason
				})]
			})
		]
	});
}
// src/components/Button.tsx
var variantClass$1 = {
	primary: Button_module_default.primary,
	normal: Button_module_default.normal,
	link: Button_module_default.link,
	icon: Button_module_default.icon
};
function lookOf({ variant, label, reason, className, ariaLabel, describedBy }, reasonId) {
	return {
		className: cx(Button_module_default.button, variantClass$1[variant], className),
		"aria-label": label ?? ariaLabel,
		"aria-describedby": cx(describedBy, reason !== void 0 && reasonId) || void 0
	};
}
function Button(props) {
	const reasonId = useId();
	const hydrated = useHydrated$2();
	checkReason("Button", props.disabledReason);
	if (props.href !== void 0) {
		const { variant = "normal", label, disabled = false, disabledReason, href, children, className, "aria-label": ariaLabel, "aria-describedby": describedBy, ...rest } = props;
		const reason = disabled && disabledReason ? disabledReason : void 0;
		const look = lookOf({
			variant,
			label,
			reason,
			className,
			ariaLabel,
			describedBy
		}, reasonId);
		const control = /* @__PURE__ */ jsx("a", {
			...disabled ? {
				role: "link",
				"aria-disabled": true,
				tabIndex: reason === void 0 ? void 0 : 0,
				id: rest.id,
				title: rest.title
			} : {
				href,
				...isExternalHref(href) ? {
					target: "_blank",
					rel: "noreferrer"
				} : {},
				...rest
			},
			...look,
			children
		});
		return /* @__PURE__ */ jsx(Tooltip, {
			label,
			reason,
			reasonId,
			children: control
		});
	}
	const { variant = "normal", label, disabled = false, disabledReason, children, className, onClick, "aria-label": ariaLabel, "aria-describedby": describedBy, ...rest } = props;
	const reason = disabled && disabledReason ? disabledReason : void 0;
	const focusable = reason !== void 0 && hydrated;
	const look = lookOf({
		variant,
		label,
		reason,
		className,
		ariaLabel,
		describedBy
	}, reasonId);
	const control = /* @__PURE__ */ jsx("button", {
		type: "button",
		...rest,
		...look,
		disabled: disabled && !focusable,
		"aria-disabled": focusable ? true : void 0,
		onClick: (event) => {
			if (disabled) {
				event.preventDefault();
				return;
			}
			onClick?.(event);
		},
		children
	});
	return /* @__PURE__ */ jsx(Tooltip, {
		label,
		reason,
		reasonId,
		children: control
	});
}
var Card_module_default = {
	card: "lv-Card-card",
	media: "lv-Card-media",
	body: "lv-Card-body",
	head: "lv-Card-head",
	footer: "lv-Card-footer",
	eyebrow: "lv-Card-eyebrow",
	heading: "lv-Card-heading",
	description: "lv-Card-description"
};
// src/components/has-content.ts
function hasContent(node) {
	return node !== void 0 && node !== null && node !== false && node !== "";
}
var text_module_default = { text: "lv-text-text" };
// src/components/Card.tsx
var headingTags = {
	1: "h1",
	2: "h2",
	3: "h3"
};
function Card({ media, eyebrow, heading, headingLevel = 2, description, actions, footer, className, children }) {
	const Heading = headingTags[headingLevel];
	const hasHead = hasContent(heading) || hasContent(eyebrow) || hasContent(description) || hasContent(actions);
	return /* @__PURE__ */ jsxs("section", {
		className: cx(text_module_default.text, Card_module_default.card, className),
		children: [
			hasContent(media) && /* @__PURE__ */ jsx("div", {
				className: Card_module_default.media,
				children: media
			}),
			/* @__PURE__ */ jsxs("div", {
				className: Card_module_default.body,
				children: [hasHead && /* @__PURE__ */ jsxs("div", {
					className: Card_module_default.head,
					children: [/* @__PURE__ */ jsxs("div", { children: [
						hasContent(eyebrow) && /* @__PURE__ */ jsx("p", {
							className: Card_module_default.eyebrow,
							children: eyebrow
						}),
						hasContent(heading) && /* @__PURE__ */ jsx(Heading, {
							className: Card_module_default.heading,
							children: heading
						}),
						hasContent(description) && /* @__PURE__ */ jsx("p", {
							className: Card_module_default.description,
							children: description
						})
					] }), actions]
				}), children]
			}),
			hasContent(footer) && /* @__PURE__ */ jsx("div", {
				className: Card_module_default.footer,
				children: footer
			})
		]
	});
}
var Code_module_default = { code: "lv-Code-code" };
// src/components/Code.tsx
function Code({ children }) {
	return /* @__PURE__ */ jsx("code", {
		className: Code_module_default.code,
		children
	});
}
var Columns_module_default = { columns: "lv-Columns-columns" };
// src/components/Columns.tsx
function Columns({ min = "260px", className, children }) {
	const style = { "--columns-min": min };
	return /* @__PURE__ */ jsx("div", {
		className: cx(text_module_default.text, Columns_module_default.columns, className),
		style,
		children
	});
}
var Details_module_default = {
	details: "lv-Details-details",
	summary: "lv-Details-summary"
};
var Link_module_default = {
	link: "lv-Link-link",
	quiet: "lv-Link-quiet"
};
// src/components/Link.tsx
var linkClassName = Link_module_default.link ?? "";
var quietLinkClassName = Link_module_default.quiet ?? "";
var variantClass = {
	normal: linkClassName,
	quiet: quietLinkClassName
};
function Link({ href, variant = "normal", className, children, ...rest }) {
	const external = isExternalHref(href);
	return /* @__PURE__ */ jsx("a", {
		href,
		className: cx(variantClass[variant], className),
		...external ? {
			target: "_blank",
			rel: "noreferrer"
		} : {},
		...rest,
		children
	});
}
// src/components/Details.tsx
function Details({ summary, children }) {
	return /* @__PURE__ */ jsxs("details", {
		className: cx(text_module_default.text, Details_module_default.details),
		children: [/* @__PURE__ */ jsx("summary", {
			className: cx(linkClassName, Details_module_default.summary),
			children: summary
		}), children]
	});
}
var Facts_module_default = {
	facts: "lv-Facts-facts",
	pair: "lv-Facts-pair",
	name: "lv-Facts-name",
	value: "lv-Facts-value"
};
// src/components/Facts.tsx
function Facts({ facts, className }) {
	return /* @__PURE__ */ jsx("dl", {
		className: cx(text_module_default.text, Facts_module_default.facts, className),
		children: facts.map((fact, index) => /* @__PURE__ */ jsxs("div", {
			className: Facts_module_default.pair,
			hidden: fact.hidden,
			children: [/* @__PURE__ */ jsx("dt", {
				className: Facts_module_default.name,
				children: fact.name
			}), /* @__PURE__ */ jsx("dd", {
				className: Facts_module_default.value,
				children: fact.value
			})]
		}, index))
	});
}
// src/components/field-control.ts
var FieldControlContext = createContext(void 0);
function joinIds(...lists) {
	const ids = new Set(lists.flatMap((list) => list?.split(/\s+/).filter(Boolean) ?? []));
	return ids.size > 0 ? [...ids].join(" ") : void 0;
}
function useFieldControlIds({ id, "aria-describedby": describedBy }) {
	const field = useContext(FieldControlContext);
	return {
		id: field?.id ?? id,
		"aria-describedby": joinIds(field?.describedBy, describedBy)
	};
}
var Field_module_default = {
	field: "lv-Field-field",
	label: "lv-Field-label",
	hint: "lv-Field-hint",
	error: "lv-Field-error"
};
// src/components/Field.tsx
function Field({ id: givenId, label, hint, error, className, children }) {
	const generatedId = useId();
	const id = givenId ?? generatedId;
	const hintId = `${id}-hint`;
	const errorId = `${id}-error`;
	const hasHint = hasContent(hint);
	const hasError = hasContent(error);
	const describedBy = cx(hasHint && hintId, hasError && errorId) || void 0;
	const ids = useMemo(() => ({
		id,
		describedBy
	}), [id, describedBy]);
	return /* @__PURE__ */ jsxs("div", {
		className: cx(text_module_default.text, Field_module_default.field, className),
		children: [
			hasContent(label) && /* @__PURE__ */ jsx("label", {
				className: Field_module_default.label,
				htmlFor: id,
				children: label
			}),
			hasHint && /* @__PURE__ */ jsx("span", {
				id: hintId,
				className: Field_module_default.hint,
				children: hint
			}),
			/* @__PURE__ */ jsx(FieldControlContext.Provider, {
				value: ids,
				children: typeof children === "function" ? children(ids) : children
			}),
			hasError && /* @__PURE__ */ jsx("span", {
				id: errorId,
				className: Field_module_default.error,
				role: "alert",
				children: error
			})
		]
	});
}
// src/components/accepts-file.ts
function acceptsFile(accept, file) {
	const patterns = (accept ?? "").split(",").map((pattern) => pattern.trim().toLowerCase()).filter(Boolean);
	if (patterns.length === 0) return true;
	const name = file.name.toLowerCase();
	const type = file.type.toLowerCase();
	return patterns.some((pattern) => {
		if (pattern.startsWith(".")) return name.endsWith(pattern);
		if (pattern.endsWith("/*")) return type.startsWith(pattern.slice(0, -1));
		return type === pattern;
	});
}
var FilePicker_module_default = {
	picker: "lv-FilePicker-picker",
	dragging: "lv-FilePicker-dragging",
	input: "lv-FilePicker-input",
	hint: "lv-FilePicker-hint",
	error: "lv-FilePicker-error",
	file: "lv-FilePicker-file"
};
// src/components/format-file-size.ts
var units = [
	{
		unit: "gigabyte",
		sizeBytes: 1e9
	},
	{
		unit: "megabyte",
		sizeBytes: 1e6
	},
	{
		unit: "kilobyte",
		sizeBytes: 1e3
	}
];
function formatFileSize(sizeBytes, locale) {
	const match = units.find(({ sizeBytes: unitBytes }) => sizeBytes >= unitBytes);
	if (!match) return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(sizeBytes)} B`;
	return new Intl.NumberFormat(locale, {
		style: "unit",
		unit: match.unit,
		unitDisplay: "short",
		maximumFractionDigits: 1
	}).format(sizeBytes / match.sizeBytes);
}
// src/components/FilePicker.tsx
function FilePicker({ file, onChange, accept, buttonText = "Choose a file", variant = "primary", hint }) {
	const inputRef = useRef(null);
	const [dragging, setDragging] = useState(false);
	const [rejection, setRejection] = useState();
	const choose = (chosen) => {
		if (chosen && !acceptsFile(accept, chosen)) {
			setRejection(`${chosen.name} isn't a file this takes. It takes ${accept ?? ""}.`);
			return;
		}
		setRejection(void 0);
		onChange(chosen);
	};
	return /* @__PURE__ */ jsxs("div", {
		role: "group",
		"aria-label": buttonText,
		className: cx(text_module_default.text, FilePicker_module_default.picker, dragging && FilePicker_module_default.dragging),
		onDragOver: (event) => {
			event.preventDefault();
			setDragging(true);
		},
		onDragLeave: (event) => {
			const { relatedTarget } = event;
			if (relatedTarget instanceof Node && event.currentTarget.contains(relatedTarget)) return;
			setDragging(false);
		},
		onDrop: (event) => {
			event.preventDefault();
			setDragging(false);
			const dropped = event.dataTransfer.files[0];
			if (dropped) choose(dropped);
		},
		children: [
			/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx(Button, {
				variant,
				onClick: () => inputRef.current?.click(),
				children: buttonText
			}), /* @__PURE__ */ jsx("input", {
				ref: inputRef,
				className: FilePicker_module_default.input,
				type: "file",
				accept,
				tabIndex: -1,
				"aria-hidden": true,
				onChange: (event) => {
					choose(event.target.files?.[0]);
					event.target.value = "";
				}
			})] }),
			hasContent(hint) && /* @__PURE__ */ jsx("span", {
				className: FilePicker_module_default.hint,
				children: hint
			}),
			rejection !== void 0 && /* @__PURE__ */ jsx("span", {
				className: FilePicker_module_default.error,
				role: "alert",
				children: rejection
			}),
			file && /* @__PURE__ */ jsxs("div", {
				className: FilePicker_module_default.file,
				children: [/* @__PURE__ */ jsxs("span", { children: [
					file.name,
					" ",
					/* @__PURE__ */ jsx("span", {
						className: FilePicker_module_default.hint,
						children: formatFileSize(file.size)
					})
				] }), /* @__PURE__ */ jsx(Button, {
					variant: "icon",
					label: `Remove ${file.name}`,
					onClick: () => {
						choose(void 0);
					},
					children: "×"
				})]
			})
		]
	});
}
var Gallery_module_default = {
	gallery: "lv-Gallery-gallery",
	stage: "lv-Gallery-stage",
	enlarge: "lv-Gallery-enlarge",
	viewer: "lv-Gallery-viewer",
	loading: "lv-Gallery-loading",
	loadingLarger: "lv-Gallery-loadingLarger",
	breathe: "lv-Gallery-breathe",
	arrow: "lv-Gallery-arrow",
	prev: "lv-Gallery-prev",
	next: "lv-Gallery-next",
	captions: "lv-Gallery-captions",
	caption: "lv-Gallery-caption",
	count: "lv-Gallery-count",
	viewerStage: "lv-Gallery-viewerStage",
	viewerPicture: "lv-Gallery-viewerPicture",
	close: "lv-Gallery-close"
};
// src/components/picture-files.ts
var largestInteger = 2 ** 31 - 1;
var widthDescriptor = /^(?!.*h.*h)(?:\d+h\s+)?(\d+)w(?:\s+\d+h)?$/s;
var densityDescriptor = /^(-?\d*\.?\d+(?:[eE][+-]?\d+)?)x$/;
function listedFile(url, descriptors) {
	const width = widthDescriptor.exec(descriptors)?.[1];
	if (width !== void 0) {
		if ((descriptors.match(/\d+/g) ?? []).map(Number).some((length) => length === 0 || length > largestInteger)) return void 0;
		return {
			url,
			srcSet: `${url} ${width}w`,
			widthPx: Number(width),
			size: Number(width)
		};
	}
	const density = densityDescriptor.exec(descriptors || "1x")?.[1];
	const size = Number(density);
	if (density === void 0 || size < 0 || !Number.isFinite(size)) return void 0;
	return {
		url,
		srcSet: `${url} ${density}x`,
		size
	};
}
function listed(srcSet) {
	return [...srcSet.matchAll(/[\s,]*(\S*[^\s,])((?:\([^)]*\)?|[^,(])*)/g)].map(([, url = "", descriptors = ""]) => listedFile(url, descriptors.trim())).filter((file) => file !== void 0);
}
function pictureFiles({ src, srcSet }) {
	const files = listed(srcSet ?? "");
	if (!files.some(({ widthPx, size }) => widthPx !== void 0 || size === 1)) files.push({
		url: src,
		size: 1
	});
	return files.sort((a, b) => a.size - b.size).filter(({ size }, at, sorted) => size !== sorted[at - 1]?.size).map(({ url, srcSet: entry, widthPx }) => ({
		url,
		srcSet: entry,
		widthPx
	}));
}
var Spinner_module_default = {
	spinner: "lv-Spinner-spinner",
	spin: "lv-Spinner-spin"
};
// src/components/Spinner.tsx
function Spinner({ label = "Loading" }) {
	return /* @__PURE__ */ jsx("span", {
		className: Spinner_module_default.spinner,
		role: "status",
		"aria-label": label
	});
}
// src/components/use-large-file.ts
var quietMs = 200;
async function load(url) {
	const image = new Image();
	image.src = url;
	await image.decode();
}
function useLargeFile(url, wanted) {
	const [ready, setReady] = useState(() => /* @__PURE__ */ new Set());
	const [unready, setUnready] = useState();
	const isReady = url !== void 0 && ready.has(url);
	useEffect(() => {
		if (url === void 0 || !wanted || isReady) return;
		let current = true;
		const timer = setTimeout(() => {
			setUnready({
				url,
				state: "slow"
			});
		}, quietMs);
		load(url).then(() => {
			setReady((urls) => new Set(urls).add(url));
		}, () => {
			if (current) setUnready({
				url,
				state: "failed"
			});
		}).finally(() => {
			clearTimeout(timer);
		});
		return () => {
			current = false;
			clearTimeout(timer);
			setUnready(void 0);
		};
	}, [
		url,
		wanted,
		isReady
	]);
	if (isReady) return "ready";
	return unready?.url === url && unready !== void 0 ? unready.state : "loading";
}
// src/components/Gallery.tsx
var zoomMs = 280;
var morphMs = 260;
var longestCloseMs = 600;
var easing = "cubic-bezier(.2,.7,.2,1)";
var edgeShare = .08;
var leastZoom = 1.5;
var chevron = (path) => /* @__PURE__ */ jsx("svg", {
	viewBox: "0 0 14 14",
	"aria-hidden": "true",
	children: /* @__PURE__ */ jsx("path", {
		d: path,
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8"
	})
});
var chevronLeft = chevron("M9 1.5 3.5 7 9 12.5");
var chevronRight = chevron("M5 1.5 10.5 7 5 12.5");
function tryAnimate(element, keyframes, timing) {
	try {
		return [element.animate(keyframes, timing)];
	} catch {
		return [];
	}
}
function prefersReducedMotion() {
	return !Reflect.has(window, "matchMedia") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function moveOnto(target, from) {
	const dx = target.left + target.width / 2 - (from.left + from.width / 2);
	const dy = target.top + target.height / 2 - (from.top + from.height / 2);
	return `translate(${String(dx)}px, ${String(dy)}px) scale(${String(target.width / from.width)})`;
}
async function finish(animations) {
	if (animations.length === 0) return;
	let timer;
	await Promise.race([Promise.allSettled(animations.map((animation) => animation.finished)), new Promise((resolve) => {
		timer = setTimeout(resolve, longestCloseMs);
	})]);
	clearTimeout(timer);
}
function showDialog(dialog) {
	if (Reflect.has(dialog, "showModal")) dialog.showModal();
	else dialog.setAttribute("open", "");
}
function hideDialog(dialog) {
	if (Reflect.has(dialog, "close")) dialog.close();
	else dialog.removeAttribute("open");
}
function commitNow(update) {
	flushSync(update);
}
function resolved(url) {
	const link = document.createElement("a");
	link.href = url;
	return link.href;
}
function fileIn(img, files) {
	return files.find(({ url }) => resolved(url) === img.currentSrc);
}
function zoomedWidthPx(img, file) {
	return Math.max(img.naturalWidth, img.clientWidth * leastZoom, (file?.widthPx ?? 0) / window.devicePixelRatio);
}
function lookAt(clientX, clientY, box) {
	const rect = box.getBoundingClientRect();
	const share = (at, start, size) => Math.min(Math.max((at - start - size * edgeShare) / (size * (1 - 2 * edgeShare)), 0), 1);
	box.scrollLeft = share(clientX, rect.left, rect.width) * (box.scrollWidth - box.clientWidth);
	box.scrollTop = share(clientY, rect.top, rect.height) * (box.scrollHeight - box.clientHeight);
}
function Gallery({ pictures, label, aspectRatio = "4 / 3", className }) {
	const [shownSrc, setShownSrc] = useState();
	const [settled, setSettled] = useState(() => /* @__PURE__ */ new Map());
	const [opened, setOpened] = useState(false);
	const [full, setFull] = useState();
	const atFull = full !== void 0;
	const [enlargedUrl, setEnlargedUrl] = useState();
	const stageRef = useRef(null);
	const enlargeRef = useRef(null);
	const smallRef = useRef(null);
	const viewerRef = useRef(null);
	const bigRef = useRef(null);
	const areaRef = useRef(null);
	const closingRef = useRef(false);
	const pointerTypeRef = useRef("mouse");
	const animationsRef = useRef([]);
	const lastIndex = pictures.length - 1;
	const index = Math.max(pictures.findIndex((each) => each.src === shownSrc), 0);
	const picture = pictures[index];
	const files = picture ? pictureFiles(picture) : [];
	const largest = files[files.length - 1];
	const settledFile = picture && settled.get(picture.src);
	const loadedFile = files.find(({ url }) => url === settledFile?.url) ?? settledFile;
	const isLargest = largest !== void 0 && loadedFile?.url === largest.url;
	const large = useLargeFile(largest?.url, opened && !isLargest);
	useEffect(() => {
		if (!atFull) return;
		const { innerWidth } = window;
		const fitAtNewWidth = () => {
			if (window.innerWidth !== innerWidth) setFull(void 0);
		};
		window.addEventListener("resize", fitAtNewWidth);
		return () => {
			window.removeEventListener("resize", fitAtNewWidth);
		};
	}, [atFull]);
	if (opened && !picture) setOpened(false);
	if (atFull && full.src !== picture?.src) setFull(void 0);
	if (!picture) return null;
	const sharpestFile = large === "failed" ? loadedFile : largest;
	const fallbackFile = large === "failed" && settled.has(picture.src) ? { url: picture.src } : void 0;
	const enlargedFile = large === "ready" ? largest : loadedFile ?? fallbackFile;
	const canFull = loadedFile !== void 0 || large === "ready" || enlargedFile !== void 0 && enlargedFile.url === enlargedUrl;
	const settle = (img) => {
		const file = img.naturalWidth > 0 ? fileIn(img, files) : void 0;
		setSettled((all) => all.has(picture.src) && all.get(picture.src)?.url === file?.url ? all : new Map(all).set(picture.src, file));
	};
	const arrowAt = (at) => {
		if (at === 0) return "prev";
		if (at === lastIndex) return "next";
	};
	const step = (by) => {
		if (closingRef.current) return;
		const to = Math.min(Math.max(index + by, 0), lastIndex);
		const focused = document.activeElement;
		const disablesFocused = focused instanceof HTMLElement && focused.dataset.arrow !== void 0 && focused.dataset.arrow === arrowAt(to);
		commitNow(() => {
			setFull(void 0);
			setShownSrc(pictures[to]?.src);
		});
		if (disablesFocused) {
			const other = focused.dataset.arrow === "prev" ? "next" : "prev";
			focused.parentElement?.querySelector(`[data-arrow="${other}"]`)?.focus();
		}
	};
	const zoom = (closing, fullRect) => {
		const dialog = viewerRef.current;
		const img = bigRef.current;
		const from = smallRef.current?.getBoundingClientRect();
		const to = img?.getBoundingClientRect();
		if (!dialog || !img || !from?.width || !to?.width || prefersReducedMotion()) return [];
		const timing = {
			duration: zoomMs,
			easing,
			fill: closing ? "forwards" : "none"
		};
		const ends = (gallery, enlarged) => closing ? [enlarged, gallery] : [gallery, enlarged];
		const cover = getComputedStyle(dialog).backgroundColor;
		const controls = { opacity: fullRect ? [0, 0] : ends(0, 1) };
		return [
			...tryAnimate(img, { transform: ends(moveOnto(from, to), fullRect ? moveOnto(fullRect, to) : "none") }, timing),
			...tryAnimate(dialog, { backgroundColor: ends("transparent", cover) }, timing),
			...[...dialog.querySelectorAll("button:not(:disabled), [data-fades]")].flatMap((control) => tryAnimate(control, controls, timing))
		];
	};
	const open = () => {
		const dialog = viewerRef.current;
		if (!dialog) return;
		commitNow(() => {
			setOpened(true);
		});
		showDialog(dialog);
		animationsRef.current = zoom(false);
	};
	const close = async () => {
		const dialog = viewerRef.current;
		if (closingRef.current || !dialog?.hasAttribute("open")) return;
		closingRef.current = true;
		for (const animation of animationsRef.current) animation.cancel();
		animationsRef.current = [];
		let moves = [];
		try {
			const fullRect = atFull ? bigRef.current?.getBoundingClientRect() : void 0;
			commitNow(() => {
				setFull(void 0);
			});
			moves = zoom(true, fullRect);
			await finish(moves);
		} finally {
			hideDialog(dialog);
			setOpened(false);
			for (const move of moves) move.cancel();
			closingRef.current = false;
			enlargeRef.current?.focus();
		}
		if (moves.length > 0) for (const arrow of stageRef.current?.querySelectorAll(":scope > [data-arrow]:not(:disabled)") ?? []) tryAnimate(arrow, { opacity: [0, 1] }, { duration: 200 });
	};
	const morph = (change) => {
		const img = bigRef.current;
		const before = img?.getBoundingClientRect();
		change();
		const after = img?.getBoundingClientRect();
		if (!img || !before?.width || !after?.width || prefersReducedMotion()) return;
		const timing = {
			duration: morphMs,
			easing
		};
		animationsRef.current.push(...tryAnimate(img, [{ transform: moveOnto(before, after) }, { transform: "none" }], timing));
		if (!atFull && areaRef.current) {
			const cover = getComputedStyle(areaRef.current).backgroundColor;
			animationsRef.current.push(...tryAnimate(areaRef.current, { backgroundColor: ["transparent", cover] }, timing));
		}
	};
	const toggleFull = (event) => {
		if (closingRef.current) return;
		const box = event.currentTarget;
		const img = bigRef.current;
		if (atFull) {
			morph(() => {
				commitNow(() => {
					setFull(void 0);
				});
			});
			return;
		}
		if (event.target !== img) {
			close();
			return;
		}
		if (!canFull) return;
		const rect = img.getBoundingClientRect();
		const shareX = (event.clientX - rect.left) / rect.width;
		const shareY = (event.clientY - rect.top) / rect.height;
		const { clientX, clientY } = event;
		morph(() => {
			commitNow(() => {
				setFull({
					src: picture.src,
					widthPx: zoomedWidthPx(img, sharpestFile)
				});
			});
			if (pointerTypeRef.current === "mouse") {
				lookAt(clientX, clientY, box);
				return;
			}
			const boxRect = box.getBoundingClientRect();
			box.scrollLeft = shareX * box.scrollWidth - (clientX - boxRect.left);
			box.scrollTop = shareY * box.scrollHeight - (clientY - boxRect.top);
		});
	};
	const spinner = /* @__PURE__ */ jsx("span", {
		className: Gallery_module_default.loading,
		children: /* @__PURE__ */ jsx(Spinner, { label: "Loading picture" })
	});
	const arrows = pictures.length > 1 && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("button", {
		type: "button",
		className: cx(Gallery_module_default.arrow, Gallery_module_default.prev),
		"data-arrow": "prev",
		"aria-label": "Previous picture",
		disabled: index === 0,
		onClick: () => {
			step(-1);
		},
		children: chevronLeft
	}), /* @__PURE__ */ jsx("button", {
		type: "button",
		className: cx(Gallery_module_default.arrow, Gallery_module_default.next),
		"data-arrow": "next",
		"aria-label": "Next picture",
		disabled: index === lastIndex,
		onClick: () => {
			step(1);
		},
		children: chevronRight
	})] });
	const hasCaptions = pictures.some((each) => each.caption !== void 0);
	return /* @__PURE__ */ jsxs("figure", {
		className: cx(Gallery_module_default.gallery, className),
		"aria-label": label,
		children: [
			/* @__PURE__ */ jsxs("div", {
				ref: stageRef,
				className: Gallery_module_default.stage,
				style: { aspectRatio },
				children: [/* @__PURE__ */ jsxs("button", {
					ref: enlargeRef,
					type: "button",
					className: Gallery_module_default.enlarge,
					"aria-label": `Enlarge: ${picture.alt}`,
					onClick: open,
					children: [!settled.has(picture.src) && spinner, /* @__PURE__ */ jsx("img", {
						ref: (img) => {
							smallRef.current = img;
							if (img?.complete && !settled.has(picture.src)) settle(img);
						},
						src: picture.src,
						srcSet: picture.srcSet,
						sizes: picture.sizes,
						width: picture.width,
						height: picture.height,
						alt: picture.alt,
						draggable: false,
						onLoad: (event) => {
							settle(event.currentTarget);
						},
						onError: (event) => {
							settle(event.currentTarget);
						}
					}, picture.src)]
				}), arrows]
			}),
			(hasCaptions || pictures.length > 1) && /* @__PURE__ */ jsxs("figcaption", {
				className: Gallery_module_default.captions,
				children: [hasCaptions && pictures.map((each, eachIndex) => /* @__PURE__ */ jsx("span", {
					className: Gallery_module_default.caption,
					"aria-hidden": eachIndex !== index,
					"data-shown": eachIndex === index,
					children: each.caption
				}, each.src)), pictures.length > 1 && /* @__PURE__ */ jsx("span", {
					className: Gallery_module_default.count,
					children: `${String(index + 1)} / ${String(pictures.length)}`
				})]
			}),
			/* @__PURE__ */ jsxs("dialog", {
				ref: viewerRef,
				tabIndex: -1,
				className: Gallery_module_default.viewer,
				"aria-label": picture.alt,
				onCancel: (event) => {
					event.preventDefault();
					close();
				},
				onClose: () => {
					setFull(void 0);
					setOpened(false);
				},
				onKeyDown: (event) => {
					if (closingRef.current) return;
					if (event.key === "ArrowLeft") step(-1);
					if (event.key === "ArrowRight") step(1);
					if (event.key === "Escape") {
						event.preventDefault();
						close();
					}
				},
				onClick: (event) => {
					if (event.target === event.currentTarget) close();
				},
				children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					className: Gallery_module_default.close,
					"aria-label": "Close",
					onClick: () => {
						close();
					},
					children: "×"
				}), /* @__PURE__ */ jsxs("div", {
					className: Gallery_module_default.viewerStage,
					onClick: (event) => {
						if (event.target === event.currentTarget) close();
					},
					children: [
						/* @__PURE__ */ jsxs("div", {
							ref: areaRef,
							className: Gallery_module_default.viewerPicture,
							"data-full": atFull,
							"data-can-full": canFull,
							onClick: toggleFull,
							onPointerDown: (event) => {
								pointerTypeRef.current = event.pointerType;
							},
							onPointerMove: (event) => {
								if (atFull && event.pointerType === "mouse") lookAt(event.clientX, event.clientY, event.currentTarget);
							},
							children: [enlargedFile === void 0 && spinner, /* @__PURE__ */ jsx("img", {
								ref: bigRef,
								src: enlargedFile?.srcSet === void 0 ? enlargedFile?.url : void 0,
								srcSet: enlargedFile?.srcSet,
								sizes: enlargedFile?.widthPx === void 0 ? void 0 : "100vw",
								style: full && { width: `${String(full.widthPx)}px` },
								alt: picture.alt,
								decoding: "sync",
								draggable: false,
								onLoad: () => {
									setEnlargedUrl(enlargedFile?.url);
								},
								onError: () => {
									setEnlargedUrl(void 0);
								}
							}, picture.src)]
						}),
						/* @__PURE__ */ jsx("span", {
							className: Gallery_module_default.loadingLarger,
							"data-fades": true,
							children: enlargedFile !== void 0 && large === "slow" && /* @__PURE__ */ jsx(Spinner, { label: "Loading a larger picture" })
						}),
						arrows
					]
				})]
			})
		]
	});
}
var KeyLabel_module_default = { key: "lv-KeyLabel-key" };
// src/components/KeyLabel.tsx
function KeyLabel({ children }) {
	return /* @__PURE__ */ jsx("div", {
		className: KeyLabel_module_default.key,
		children
	});
}
var Notice_module_default = {
	notice: "lv-Notice-notice",
	error: "lv-Notice-error"
};
// src/components/Notice.tsx
function Notice({ error = false, children }) {
	return /* @__PURE__ */ jsx("div", {
		className: cx(text_module_default.text, Notice_module_default.notice, error && Notice_module_default.error),
		role: error ? "alert" : "status",
		children
	});
}
var Pagination_module_default = {
	pagination: "lv-Pagination-pagination",
	list: "lv-Pagination-list",
	arrow: "lv-Pagination-arrow",
	page: "lv-Pagination-page",
	tall: "lv-Pagination-tall",
	number: "lv-Pagination-number",
	gap: "lv-Pagination-gap",
	compact: "lv-Pagination-compact",
	more: "lv-Pagination-more",
	loading: "lv-Pagination-loading",
	spin: "lv-Pagination-spin",
	status: "lv-Pagination-status",
	unseen: "lv-Pagination-unseen"
};
// src/components/short-page-numbers.ts
var mostSlots = 9;
var slotsAtAnEnd = 7;
var slotsEachSide = 2;
var range = (first, last) => Array.from({ length: last - first + 1 }, (_, index) => first + index);
function shortPageNumbers(pageCount, currentPage) {
	if (pageCount <= mostSlots) return range(1, pageCount);
	if (currentPage <= 5) return [
		...range(1, slotsAtAnEnd),
		"gap",
		pageCount
	];
	const firstAtEnd = pageCount - slotsAtAnEnd + 1;
	if (currentPage >= firstAtEnd + slotsEachSide) return [
		1,
		"gap",
		...range(firstAtEnd, pageCount)
	];
	return [
		1,
		"gap",
		...range(currentPage - slotsEachSide, currentPage + slotsEachSide),
		"gap",
		pageCount
	];
}
// src/components/Pagination.tsx
var noSubscription$1 = () => () => void 0;
var useHydrated$1 = () => useSyncExternalStore(noSubscription$1, () => true, () => false);
var relFor = (rel, href) => isExternalHref(href) ? `${rel} noreferrer` : rel;
var loadReducer = (state, action) => {
	switch (action.type) {
		case "start": return { loading: action.load };
		case "settled":
			if (state.loading?.id !== action.id) return state;
			return action.added ? { moving: state.loading } : {};
		case "clear": return {};
		case "clearMove": return state.loading ? { loading: state.loading } : {};
	}
};
var useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
var reportFailure = (error) => {
	if (typeof globalThis.reportError === "function") globalThis.reportError(error);
	else queueMicrotask(() => {
		throw error;
	});
};
var pageNumbers = (count) => Array.from({ length: count }, (_, index) => index + 1);
function Pagination({ pageCount, currentPage, hasMore, numbers = "all", onChange, onLoadMore, label = "Pages", noScript, className }) {
	const hydrated = useHydrated$1();
	const short = numbers === "short" && !hasMore;
	const [{ loading: pendingLoad, moving }, dispatch] = useReducer(loadReducer, {});
	const loadIdRef = useRef(0);
	const onChangeRef = useRef(onChange);
	useIsomorphicLayoutEffect(() => {
		onChangeRef.current = onChange;
	});
	if (pendingLoad !== void 0 && pageCount < pendingLoad.startPageCount) dispatch({ type: "clear" });
	else if (moving !== void 0 && (pageCount < moving.startPageCount || currentPage !== moving.startPage)) dispatch({ type: "clearMove" });
	const moveReady = moving !== void 0 && pageCount >= moving.page ? moving : void 0;
	useEffect(() => {
		if (moveReady) onChangeRef.current(moveReady.page);
	}, [moveReady]);
	if (noScript && !hydrated) return /* @__PURE__ */ jsxs("nav", {
		"aria-label": label,
		className: cx(Pagination_module_default.pagination, short && Pagination_module_default.tall, text_module_default.text, className),
		children: [noScript.newerHref !== void 0 && /* @__PURE__ */ jsx(Link, {
			href: noScript.newerHref,
			rel: relFor("prev", noScript.newerHref),
			children: "Newer"
		}), noScript.olderHref !== void 0 && /* @__PURE__ */ jsx(Link, {
			href: noScript.olderHref,
			rel: relFor("next", noScript.olderHref),
			children: "Older"
		})]
	});
	const loadingPage = pendingLoad?.page;
	const loading = loadingPage !== void 0;
	const onLast = currentPage >= pageCount;
	const nearestPage = Math.min(Math.max(currentPage, 1), pageCount);
	const stepBackFrom = short ? nearestPage : currentPage;
	const onFirst = stepBackFrom <= 1;
	const nextUnavailable = onLast && (!hasMore || loading);
	const slots = short ? shortPageNumbers(pageCount, currentPage) : pageNumbers(pageCount);
	const loadMore = () => {
		loadIdRef.current += 1;
		const id = loadIdRef.current;
		dispatch({
			type: "start",
			load: {
				id,
				page: pageCount + 1,
				startPageCount: pageCount,
				startPage: currentPage
			}
		});
		new Promise((resolve) => {
			resolve(onLoadMore());
		}).then((added) => {
			dispatch({
				type: "settled",
				id,
				added
			});
		}).catch((error) => {
			dispatch({
				type: "settled",
				id,
				added: false
			});
			reportFailure(error);
		});
	};
	const next = () => {
		if (!onLast) onChange(currentPage + 1);
		else if (!nextUnavailable) loadMore();
	};
	return /* @__PURE__ */ jsxs("nav", {
		"aria-label": label,
		className: cx(Pagination_module_default.pagination, text_module_default.text, className),
		children: [/* @__PURE__ */ jsxs("ul", {
			className: Pagination_module_default.list,
			children: [
				/* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("button", {
					type: "button",
					className: Pagination_module_default.arrow,
					"aria-label": "Previous page",
					"aria-disabled": onFirst,
					onClick: () => {
						if (!onFirst) onChange(stepBackFrom - 1);
					},
					children: /* @__PURE__ */ jsx("span", {
						"aria-hidden": "true",
						children: "‹"
					})
				}) }),
				slots.map((slot, index) => slot === "gap" ? /* @__PURE__ */ jsx("li", {
					"aria-hidden": "true",
					className: Pagination_module_default.gap,
					children: "…"
				}, index === 1 ? "gap-start" : "gap-end") : /* @__PURE__ */ jsx("li", {
					className: short ? Pagination_module_default.number : void 0,
					children: /* @__PURE__ */ jsx("button", {
						type: "button",
						className: Pagination_module_default.page,
						"aria-label": `Page ${String(slot)}`,
						"aria-current": slot === currentPage ? "page" : void 0,
						onClick: () => {
							if (slot !== currentPage) onChange(slot);
						},
						children: slot
					})
				}, slot)),
				short && pageCount > 0 && /* @__PURE__ */ jsxs("li", {
					className: Pagination_module_default.compact,
					children: [
						/* @__PURE__ */ jsx("span", {
							className: Pagination_module_default.unseen,
							children: "Page "
						}),
						nearestPage,
						" of ",
						pageCount
					]
				}),
				(hasMore || loading) && /* @__PURE__ */ jsx("li", {
					"aria-hidden": "true",
					className: cx(Pagination_module_default.more, loading && Pagination_module_default.loading),
					children: loading ? "" : "…"
				}),
				/* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("button", {
					type: "button",
					className: Pagination_module_default.arrow,
					"aria-label": loading && onLast ? "Loading next page" : "Next page",
					"aria-disabled": nextUnavailable,
					"aria-busy": loading && onLast || void 0,
					onClick: next,
					children: /* @__PURE__ */ jsx("span", {
						"aria-hidden": "true",
						children: "›"
					})
				}) })
			]
		}), /* @__PURE__ */ jsx("span", {
			role: "status",
			className: Pagination_module_default.status,
			children: loadingPage === void 0 ? "" : `Loading page ${String(loadingPage)}`
		})]
	});
}
var Popover_module_default = {
	wrap: "lv-Popover-wrap",
	button: "lv-Popover-button",
	panel: "lv-Popover-panel",
	content: "lv-Popover-content"
};
// src/components/Popover.tsx
var windowMarginPx = 16;
var maxWidthPx = 380;
var gapPx = 6;
var panelWidthPx = (windowWidthPx) => Math.min(maxWidthPx, windowWidthPx - 32);
var canUsePopover = () => Object.hasOwn(HTMLElement.prototype, "showPopover");
function placePanel(button, panelHeightPx, view) {
	const belowPx = view.heightPx - windowMarginPx - (button.bottom + gapPx);
	const abovePx = button.top - gapPx - windowMarginPx;
	const goesBelow = panelHeightPx <= belowPx || belowPx >= abovePx;
	const maxHeightPx = Math.max(goesBelow ? belowPx : abovePx, 0);
	return {
		topPx: goesBelow ? button.bottom + gapPx : button.top - gapPx - Math.min(panelHeightPx, maxHeightPx),
		leftPx: Math.max(windowMarginPx, Math.min(button.left, view.widthPx - windowMarginPx - panelWidthPx(view.widthPx))),
		maxHeightPx
	};
}
function Panel({ id, buttonRef, children }) {
	const panelRef = useRef(null);
	const contentRef = useRef(null);
	useLayoutEffect(() => {
		const panel = panelRef.current;
		const content = contentRef.current;
		const button = buttonRef.current;
		if (!panel || !content || !button) return;
		const inTopLayer = canUsePopover();
		if (inTopLayer) panel.showPopover();
		const place = () => {
			const view = {
				widthPx: document.documentElement.clientWidth,
				heightPx: window.innerHeight
			};
			panel.style.maxWidth = `${String(panelWidthPx(view.widthPx))}px`;
			const borderPx = panel.offsetHeight - panel.clientHeight;
			const { topPx, leftPx, maxHeightPx } = placePanel(button.getBoundingClientRect(), panel.scrollHeight + borderPx, view);
			panel.style.top = `${String(topPx)}px`;
			panel.style.left = `${String(leftPx)}px`;
			panel.style.maxHeight = `${String(maxHeightPx)}px`;
		};
		place();
		const observer = new ResizeObserver(place);
		observer.observe(content);
		window.addEventListener("resize", place);
		window.addEventListener("scroll", place, true);
		return () => {
			observer.disconnect();
			window.removeEventListener("resize", place);
			window.removeEventListener("scroll", place, true);
			if (inTopLayer) panel.hidePopover();
		};
	}, [buttonRef]);
	return /* @__PURE__ */ jsx("div", {
		ref: panelRef,
		id,
		popover: canUsePopover() ? "manual" : void 0,
		role: "dialog",
		"aria-labelledby": `${id}-button`,
		className: Popover_module_default.panel,
		children: /* @__PURE__ */ jsx("div", {
			ref: contentRef,
			className: Popover_module_default.content,
			children
		})
	});
}
function Popover({ label, children }) {
	const [open, setOpen] = useState(false);
	const wrapRef = useRef(null);
	const buttonRef = useRef(null);
	const id = useId();
	useEffect(() => {
		const wrap = wrapRef.current;
		if (!open || !wrap) return;
		const isBeside = ({ target }) => target instanceof Node && !wrap.contains(target) && !target.contains(wrap);
		const closeOnPressOutside = ({ target }) => {
			if (target instanceof Node && !wrap.contains(target)) setOpen(false);
		};
		const closeOnFocusBeside = (event) => {
			if (isBeside(event)) setOpen(false);
		};
		const closeOnEscape = (event) => {
			if (event.key !== "Escape" || event.isComposing || isBeside(event)) return;
			event.preventDefault();
			event.stopPropagation();
			buttonRef.current?.focus({ preventScroll: true });
			setOpen(false);
		};
		document.addEventListener("pointerdown", closeOnPressOutside);
		document.addEventListener("focusin", closeOnFocusBeside);
		document.addEventListener("keydown", closeOnEscape, true);
		return () => {
			document.removeEventListener("pointerdown", closeOnPressOutside);
			document.removeEventListener("focusin", closeOnFocusBeside);
			document.removeEventListener("keydown", closeOnEscape, true);
		};
	}, [open]);
	return /* @__PURE__ */ jsxs("span", {
		ref: wrapRef,
		className: cx(text_module_default.text, Popover_module_default.wrap),
		children: [/* @__PURE__ */ jsx("button", {
			ref: buttonRef,
			id: `${id}-button`,
			type: "button",
			className: cx(linkClassName, Popover_module_default.button),
			"aria-expanded": open,
			"aria-controls": open ? id : void 0,
			onClick: () => {
				setOpen(!open);
			},
			children: label
		}), open && /* @__PURE__ */ jsx(Panel, {
			id,
			buttonRef,
			children
		})]
	});
}
var Progress_module_default = {
	field: "lv-Progress-field",
	progress: "lv-Progress-progress"
};
// src/components/Progress.tsx
function Progress({ value, label }) {
	return /* @__PURE__ */ jsxs("div", {
		className: cx(text_module_default.text, Progress_module_default.field),
		children: [/* @__PURE__ */ jsx("span", {
			"aria-hidden": true,
			children: label
		}), /* @__PURE__ */ jsx("progress", {
			className: Progress_module_default.progress,
			value,
			max: 1,
			"aria-label": label
		})]
	});
}
var SegmentedControl_module_default = {
	group: "lv-SegmentedControl-group",
	option: "lv-SegmentedControl-option"
};
// src/components/SegmentedControl.tsx
function SegmentedControl({ label, options, value, onChange, name, className }) {
	const groupId = useId();
	return /* @__PURE__ */ jsx("div", {
		role: "radiogroup",
		"aria-label": label,
		className: cx(text_module_default.text, SegmentedControl_module_default.group, className),
		children: options.map((option) => /* @__PURE__ */ jsxs("label", {
			className: SegmentedControl_module_default.option,
			children: [/* @__PURE__ */ jsx("input", {
				type: "radio",
				name: name ?? groupId,
				value: option.value,
				checked: option.value === value,
				onChange: () => {
					onChange(option.value);
				}
			}), /* @__PURE__ */ jsx("span", { children: option.label })]
		}, option.value))
	});
}
var input_module_default = {
	input: "lv-input-input",
	multiline: "lv-input-multiline"
};
// src/components/Select.tsx
function Select({ options, className, ...rest }) {
	const ids = useFieldControlIds(rest);
	return /* @__PURE__ */ jsx("select", {
		className: cx(input_module_default.input, className),
		...rest,
		...ids,
		children: options.map((option) => /* @__PURE__ */ jsx("option", {
			value: option.value,
			children: option.label
		}, option.value))
	});
}
var Skeleton_module_default = {
	skeleton: "lv-Skeleton-skeleton",
	shimmer: "lv-Skeleton-shimmer"
};
// src/components/Skeleton.tsx
function Skeleton({ widthPercent = 100, heightPx }) {
	return /* @__PURE__ */ jsx("span", {
		className: Skeleton_module_default.skeleton,
		"aria-hidden": "true",
		style: {
			width: `${String(widthPercent)}%`,
			...heightPx === void 0 ? {} : { height: `${String(heightPx)}px` }
		}
	});
}
var Stack_module_default = {
	stack: "lv-Stack-stack",
	row: "lv-Stack-row",
	gapXs: "lv-Stack-gapXs",
	gapS: "lv-Stack-gapS",
	gapM: "lv-Stack-gapM",
	gapL: "lv-Stack-gapL"
};
// src/components/Stack.tsx
var gapClass = {
	xs: Stack_module_default.gapXs,
	s: Stack_module_default.gapS,
	m: Stack_module_default.gapM,
	l: Stack_module_default.gapL
};
function Stack({ gap = "m", row = false, className, style, children }) {
	return /* @__PURE__ */ jsx("div", {
		className: cx(text_module_default.text, row ? Stack_module_default.row : Stack_module_default.stack, gapClass[gap], className),
		style,
		children
	});
}
var Table_module_default = {
	frame: "lv-Table-frame",
	scroller: "lv-Table-scroller",
	table: "lv-Table-table",
	stickyHeader: "lv-Table-stickyHeader",
	lead: "lv-Table-lead",
	caret: "lv-Table-caret",
	caretSpace: "lv-Table-caretSpace",
	childIndent: "lv-Table-childIndent",
	expandButton: "lv-Table-expandButton",
	open: "lv-Table-open",
	flushChild: "lv-Table-flushChild",
	row: "lv-Table-row",
	visuallyHidden: "lv-Table-visuallyHidden",
	hiddenUntilExpanded: "lv-Table-hiddenUntilExpanded",
	parent: "lv-Table-parent",
	child: "lv-Table-child",
	lastInGroup: "lv-Table-lastInGroup"
};
// src/components/Table.tsx
var tabbable = [
	"a[href]",
	"area[href]",
	"button",
	"input:not([type=\"hidden\"])",
	"select",
	"textarea",
	"iframe",
	"summary",
	"audio[controls]",
	"video[controls]",
	"[contenteditable]:not([contenteditable=\"false\"])",
	"[tabindex]"
].join(", ");
var originalTabIndex = "data-table-tabindex";
var noSubscription = () => () => void 0;
var useHydrated = () => useSyncExternalStore(noSubscription, () => true, () => false);
var countRows = (count) => count === 1 ? "1 row" : `${String(count)} rows`;
var defaultExpandLabel = (_item, children) => countRows(children.length).replace(" ", " more ");
var cardLabel = (column) => column.label ?? (typeof column.header === "string" ? column.header : void 0);
var caretIcon = /* @__PURE__ */ jsx("svg", {
	viewBox: "0 0 14 14",
	"aria-hidden": "true",
	children: /* @__PURE__ */ jsx("path", {
		d: "M5 1.5 10.5 7 5 12.5",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8"
	})
});
var rowName = (row) => {
	const cell = row?.cells[0];
	if (!cell) return "";
	const range = cell.ownerDocument.createRange();
	range.selectNodeContents(cell);
	const contents = range.cloneContents();
	contents.querySelector("[data-table-expand]")?.remove();
	return contents.textContent.trim();
};
var isElement = (node) => node.nodeType === Node.ELEMENT_NODE;
var px = (size) => `${String(size)}px`;
function useScroller(stickyHeader) {
	const frameRef = useRef(null);
	const scrollerRef = useRef(null);
	useEffect(() => {
		const frame = frameRef.current;
		const scroller = scrollerRef.current;
		if (!frame || !scroller) return;
		const update = () => {
			const { scrollLeft, clientWidth, scrollWidth, clientHeight, offsetWidth, offsetHeight } = scroller;
			frame.toggleAttribute("data-cut-start", scrollLeft > 0);
			frame.toggleAttribute("data-cut-end", scrollLeft + clientWidth < scrollWidth - 1);
			frame.toggleAttribute("data-fits", stickyHeader && scrollLeft <= 0 && clientWidth >= scrollWidth);
			frame.style.setProperty("--table-box-width", px(clientWidth));
			frame.style.setProperty("--table-scrollbar-width", px(offsetWidth - clientWidth));
			frame.style.setProperty("--table-scrollbar-height", px(offsetHeight - clientHeight));
		};
		update();
		scroller.addEventListener("scroll", update, { passive: true });
		const observer = new ResizeObserver(update);
		observer.observe(scroller);
		if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);
		return () => {
			scroller.removeEventListener("scroll", update);
			observer.disconnect();
		};
	}, [stickyHeader]);
	return {
		frameRef,
		scrollerRef
	};
}
function keepOneTabStop(body, isActive) {
	for (const row of body.rows) {
		const active = isActive(row.dataset.rowKey);
		for (const control of row.querySelectorAll(tabbable)) {
			const saved = control.getAttribute(originalTabIndex);
			if (active && saved !== null) {
				if (saved === "") control.removeAttribute("tabindex");
				else control.setAttribute("tabindex", saved);
				control.removeAttribute(originalTabIndex);
			} else if (!active && saved === null) {
				control.setAttribute(originalTabIndex, control.getAttribute("tabindex") ?? "");
				control.tabIndex = -1;
			}
		}
	}
}
function Table({ items, rowKey, columns, caption, stickyHeader = false, className, childItems, expandLabel = defaultExpandLabel, expandFrom = "start", expandedKeys, onExpandedChange }) {
	const hydrated = useHydrated();
	const [ownExpanded, setOwnExpanded] = useState(() => /* @__PURE__ */ new Set());
	const expanded = expandedKeys ?? ownExpanded;
	const [chosenKey, setChosenKey] = useState();
	const [request, setRequest] = useState();
	const [announcement, setAnnouncement] = useState({
		count: 0,
		text: ""
	});
	const bodyRef = useRef(null);
	const focusedKeyRef = useRef(void 0);
	const { frameRef, scrollerRef } = useScroller(stickyHeader);
	const id = useId();
	const hintId = `${id}-hint`;
	const expandLabelId = (positionInSet) => `${id}-expand-${String(positionInSet)}`;
	const rows = [];
	items.forEach((item, itemIndex) => {
		const key = rowKey(item);
		const children = childItems?.(item) ?? [];
		const open = children.length > 0 && expanded.has(key);
		rows.push({
			item,
			key,
			positionInSet: itemIndex + 1,
			setSize: items.length,
			children,
			open,
			lastInGroup: false,
			hiddenUntilExpanded: false
		});
		if (hydrated && !open) return;
		children.forEach((child, index) => {
			rows.push({
				item: child,
				key: rowKey(child),
				parentKey: key,
				positionInSet: index + 1,
				setSize: children.length,
				children: [],
				open: false,
				lastInGroup: index === children.length - 1,
				hiddenUntilExpanded: !open
			});
		});
	});
	if (request) {
		setRequest(void 0);
		if (rows.some((row) => row.key === request.key && row.open === request.open)) setAnnouncement({
			count: announcement.count + 1,
			text: request.announcement
		});
	}
	const expandable = rows.some((row) => row.children.length > 0);
	const caretColumn = expandable && expandFrom === "start";
	const tree = childItems !== void 0 && hydrated;
	const visibleRows = rows.filter((row) => !row.hiddenUntilExpanded).length;
	const hint = [visibleRows > 1 && "Up and down arrows move between rows.", expandable && "Right arrow expands a row, left arrow collapses it."].filter(Boolean).join(" ");
	const described = tree && hint !== "";
	const isParentOf = (row, key) => row.children.some((child) => rowKey(child) === key);
	const activeKey = (rows.find((row) => row.key === chosenKey) ?? (expandedKeys && rows.find((row) => isParentOf(row, chosenKey))) ?? rows[0])?.key;
	useEffect(() => {
		const body = bodyRef.current;
		if (!body) return;
		if (!tree) {
			keepOneTabStop(body, () => true);
			return;
		}
		const apply = () => {
			keepOneTabStop(body, (key) => key === activeKey);
			const focusedRow = [...body.rows].find((row) => row.dataset.rowKey === focusedKeyRef.current);
			if (focusedRow && !focusedRow.contains(body.ownerDocument.activeElement)) focusedKeyRef.current = void 0;
		};
		apply();
		const observer = new MutationObserver((records) => {
			for (const { attributeName, target } of records) if (attributeName === "tabindex" && isElement(target)) target.removeAttribute(originalTabIndex);
			apply();
			observer.takeRecords();
		});
		observer.observe(body, {
			childList: true,
			subtree: true,
			attributeFilter: [
				"href",
				"contenteditable",
				"controls",
				"type",
				"tabindex"
			]
		});
		return () => {
			observer.disconnect();
		};
	}, [
		activeKey,
		visibleRows,
		tree
	]);
	const focusRow = (index, options) => {
		const target = rows[index];
		if (!target) return;
		setChosenKey(target.key);
		bodyRef.current?.rows[index]?.focus(options);
	};
	useEffect(() => {
		const page = bodyRef.current?.ownerDocument;
		const focusedKey = focusedKeyRef.current;
		if (!page || focusedKey === void 0 || rows.some((row) => row.key === focusedKey)) return;
		focusedKeyRef.current = void 0;
		if (page.activeElement && page.activeElement !== page.body) return;
		focusRow(rows.findIndex((row) => isParentOf(row, focusedKey)), { preventScroll: true });
	});
	const toggle = (row, index) => {
		const open = !row.open;
		const next = new Set(expanded);
		if (open) next.add(row.key);
		else next.delete(row.key);
		const rowElement = bodyRef.current?.rows[index];
		if (expandedKeys === void 0) {
			const focusedKey = rowElement?.ownerDocument.activeElement?.closest("tr")?.dataset.rowKey;
			if (!open && isParentOf(row, focusedKey)) focusRow(index);
			setOwnExpanded(next);
		}
		onExpandedChange?.(next);
		const name = rowName(rowElement);
		const change = `${countRows(row.children.length)} ${open ? "shown" : "hidden"}`;
		setRequest({
			key: row.key,
			open,
			announcement: `${name}: ${change}`
		});
	};
	const keyAction = (key, row, index) => {
		const parentIndex = rows.findIndex((each) => each.key === row.parentKey);
		const moveTo = (target) => target >= 0 && target < rows.length && target !== index ? () => {
			focusRow(target);
		} : void 0;
		const toggleOwn = row.children.length > 0 ? () => {
			toggle(row, index);
		} : void 0;
		switch (key) {
			case "ArrowDown": return moveTo(index + 1);
			case "ArrowUp": return moveTo(index - 1);
			case "Home": return moveTo(0);
			case "End": return moveTo(rows.length - 1);
			case "ArrowRight": return row.open ? void 0 : toggleOwn;
			case "ArrowLeft": return row.open ? toggleOwn : moveTo(parentIndex);
			case "Enter":
			case " ": return toggleOwn;
			default: return;
		}
	};
	const onKeyDown = (event, row, index) => {
		if (!tree || event.target !== event.currentTarget) return;
		const action = keyAction(event.key, row, index);
		if (!action) return;
		event.preventDefault();
		action();
	};
	const leadSpacer = (row, index) => {
		if (!caretColumn) return null;
		if (row.parentKey !== void 0) return /* @__PURE__ */ jsx("span", { className: Table_module_default.childIndent });
		if (row.children.length === 0) return /* @__PURE__ */ jsx("span", { className: Table_module_default.caretSpace });
		return /* @__PURE__ */ jsx("span", {
			className: Table_module_default.caret,
			"aria-hidden": "true",
			title: expandLabel(row.item, row.children),
			onClick: () => {
				setChosenKey(row.key);
				toggle(row, index);
			},
			children: caretIcon
		});
	};
	const expandButton = (row, index) => expandFrom === "cell" && row.children.length > 0 ? /* @__PURE__ */ jsxs("button", {
		type: "button",
		className: Table_module_default.expandButton,
		"aria-expanded": row.open,
		"data-table-expand": "",
		onClick: () => {
			setChosenKey(row.key);
			toggle(row, index);
		},
		children: [expandLabel(row.item, row.children), caretIcon]
	}) : void 0;
	return /* @__PURE__ */ jsxs("div", {
		ref: frameRef,
		className: cx(Table_module_default.frame, stickyHeader && Table_module_default.stickyHeader, className),
		children: [
			/* @__PURE__ */ jsx("div", {
				ref: scrollerRef,
				className: Table_module_default.scroller,
				children: /* @__PURE__ */ jsxs("table", {
					className: cx(text_module_default.text, Table_module_default.table),
					role: tree ? "treegrid" : void 0,
					"aria-describedby": described ? hintId : void 0,
					children: [
						hasContent(caption) && /* @__PURE__ */ jsx("caption", { children: caption }),
						/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: columns.map((column, columnIndex) => /* @__PURE__ */ jsx("th", {
							scope: "col",
							children: columnIndex === 0 ? /* @__PURE__ */ jsxs("div", {
								className: Table_module_default.lead,
								children: [caretColumn && /* @__PURE__ */ jsx("span", { className: Table_module_default.caretSpace }), /* @__PURE__ */ jsx("div", { children: column.header })]
							}) : column.header
						}, column.id)) }) }),
						/* @__PURE__ */ jsx("tbody", {
							ref: bodyRef,
							children: rows.map((row, index) => /* @__PURE__ */ jsx("tr", {
								"data-row-key": row.key,
								tabIndex: tree ? row.key === activeKey ? 0 : -1 : void 0,
								"aria-level": tree ? row.parentKey === void 0 ? 1 : 2 : void 0,
								"aria-setsize": tree ? row.setSize : void 0,
								"aria-posinset": tree ? row.positionInSet : void 0,
								"aria-expanded": tree && row.children.length > 0 ? row.open : void 0,
								"aria-describedby": tree && caretColumn && row.children.length > 0 ? expandLabelId(row.positionInSet) : void 0,
								className: cx(Table_module_default.row, row.children.length > 0 && Table_module_default.parent, row.parentKey !== void 0 && Table_module_default.child, row.parentKey !== void 0 && !caretColumn && Table_module_default.flushChild, row.lastInGroup && Table_module_default.lastInGroup, row.open && Table_module_default.open, row.hiddenUntilExpanded && Table_module_default.hiddenUntilExpanded),
								onFocus: () => {
									setChosenKey(row.key);
									focusedKeyRef.current = row.key;
								},
								onBlur: ({ currentTarget }) => {
									if (!currentTarget.contains(currentTarget.ownerDocument.activeElement)) focusedKeyRef.current = void 0;
								},
								onKeyDown: (event) => {
									onKeyDown(event, row, index);
								},
								children: columns.map((column, columnIndex) => /* @__PURE__ */ jsx("td", {
									"data-label": cardLabel(column),
									children: columnIndex === 0 ? /* @__PURE__ */ jsxs("div", {
										className: Table_module_default.lead,
										children: [leadSpacer(row, index), /* @__PURE__ */ jsx("div", { children: column.cell(row.item, expandButton(row, index)) })]
									}) : /* @__PURE__ */ jsx("div", { children: column.cell(row.item) })
								}, column.id))
							}, row.key))
						})
					]
				})
			}),
			expandable && /* @__PURE__ */ jsx("div", {
				className: Table_module_default.visuallyHidden,
				role: "status",
				children: announcement.text && /* @__PURE__ */ jsx("div", { children: announcement.text }, announcement.count)
			}),
			described && /* @__PURE__ */ jsxs("div", {
				hidden: true,
				children: [/* @__PURE__ */ jsx("span", {
					id: hintId,
					children: hint
				}), rows.map((row) => caretColumn && row.children.length > 0 && /* @__PURE__ */ jsx("span", {
					id: expandLabelId(row.positionInSet),
					children: expandLabel(row.item, row.children)
				}, row.key))]
			})
		]
	});
}
// src/components/TextArea.tsx
function TextArea({ className, ...rest }) {
	const ids = useFieldControlIds(rest);
	return /* @__PURE__ */ jsx("textarea", {
		className: cx(input_module_default.input, input_module_default.multiline, className),
		...rest,
		...ids
	});
}
// src/components/TextInput.tsx
function TextInput({ className, ...rest }) {
	const ids = useFieldControlIds(rest);
	return /* @__PURE__ */ jsx("input", {
		className: cx(input_module_default.input, className),
		...rest,
		...ids
	});
}
var Tip_module_default = { tip: "lv-Tip-tip" };
// src/components/Tip.tsx
function Tip({ tip, children }) {
	return /* @__PURE__ */ jsx("span", {
		className: Tip_module_default.tip,
		title: tip,
		children
	});
}
var Toggle_module_default = { toggle: "lv-Toggle-toggle" };
// src/components/Toggle.tsx
function Toggle({ checked, onChange, disabled = false, disabledReason, children, id, "aria-describedby": describedBy }) {
	const reasonId = useId();
	const hydrated = useHydrated$2();
	checkReason("Toggle", disabledReason);
	const reason = disabled && disabledReason ? disabledReason : void 0;
	const focusable = reason !== void 0 && hydrated;
	const ids = useFieldControlIds({
		id,
		"aria-describedby": cx(describedBy, reason !== void 0 && reasonId)
	});
	return /* @__PURE__ */ jsx(Tooltip, {
		reason,
		reasonId,
		children: /* @__PURE__ */ jsxs("label", {
			className: cx(text_module_default.text, Toggle_module_default.toggle),
			onMouseDown: (event) => {
				if (reason !== void 0) event.preventDefault();
			},
			children: [/* @__PURE__ */ jsx("input", {
				type: "checkbox",
				role: "switch",
				checked,
				disabled: disabled && !focusable,
				"aria-disabled": focusable ? true : void 0,
				...ids,
				onChange: (event) => {
					if (!disabled) onChange(event.target.checked);
				}
			}), /* @__PURE__ */ jsx("span", { children })]
		})
	});
}
export { Button, Card, Code, Columns, Details, Facts, Field, FilePicker, Gallery, KeyLabel, Link, Notice, Pagination, Popover, Progress, SegmentedControl, Select, Skeleton, Spinner, Stack, Table, TextArea, TextInput, Tip, Toggle, cssVariableName, defineTheme, linkClassName, quietLinkClassName, themeCss, tokenNames, varNames, vars };
