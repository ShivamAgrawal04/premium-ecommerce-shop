(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/src/components/shared/fade-in.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "FadeIn",
    ()=>FadeIn
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$motion$2f$dist$2f$es$2f$react$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/motion/dist/es/react.mjs [app-client] (ecmascript) <locals>");
"use client";
;
;
function FadeIn({ children, delay = 0, className, direction = "up", viewport = true }) {
    const directionMap = {
        up: {
            y: 20
        },
        down: {
            y: -20
        },
        left: {
            x: 20
        },
        right: {
            x: -20
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$motion$2f$dist$2f$es$2f$react$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["motion"].div, {
        initial: {
            opacity: 0,
            ...directionMap[direction]
        },
        whileInView: viewport ? {
            opacity: 1,
            x: 0,
            y: 0
        } : undefined,
        animate: !viewport ? {
            opacity: 1,
            x: 0,
            y: 0
        } : undefined,
        viewport: {
            once: true
        },
        transition: {
            duration: 0.45,
            delay,
            ease: [
                0.22,
                1,
                0.36,
                1
            ]
        },
        style: {
            willChange: "opacity, transform"
        },
        className: className,
        children: children
    }, void 0, false, {
        fileName: "[project]/src/components/shared/fade-in.tsx",
        lineNumber: 29,
        columnNumber: 5
    }, this);
}
_c = FadeIn;
var _c;
__turbopack_context__.k.register(_c, "FadeIn");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/shared/fade-in.tsx [app-client] (ecmascript, next/dynamic entry)", (function(__turbopack_context__){

__turbopack_context__.n(__turbopack_context__.i("[project]/src/components/shared/fade-in.tsx [app-client] (ecmascript)"));
}),
]);

//# sourceMappingURL=src_components_shared_fade-in_tsx_0f4s4n4._.js.map