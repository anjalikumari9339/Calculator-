"use strict";

const BINARY_OPERATORS = new Set(["+", "-", "*", "/"]);
const ALL_OPERATORS = new Set(["+", "-", "*", "/", "%"]);
const HISTORY_KEY = "calculator-history";
const THEME_KEY = "calculator-theme";
const MAX_HISTORY = 25;

/**
 * Tokenize an ASCII math expression containing numbers, +, -, *, /, %.
 * Returns an array of tokens or null if invalid characters/numbers exist.
 */
function tokenize(expression) {
    const tokens = [];
    let i = 0;

    while (i < expression.length) {
        const ch = expression[i];

        if (ch === " ") {
            i += 1;
            continue;
        }

        if ((ch >= "0" && ch <= "9") || ch === ".") {
            let numStr = "";
            let dotCount = 0;

            while (i < expression.length && ((expression[i] >= "0" && expression[i] <= "9") || expression[i] === ".")) {
                if (expression[i] === ".") {
                    dotCount += 1;
                    if (dotCount > 1) return null;
                }
                numStr += expression[i];
                i += 1;
            }

            if (numStr === ".") return null;
            const value = Number.parseFloat(numStr);
            if (!Number.isFinite(value)) return null;
            tokens.push({ type: "number", value });
            continue;
        }

        if (ALL_OPERATORS.has(ch)) {
            tokens.push({ type: "op", value: ch });
            i += 1;
            continue;
        }

        return null;
    }

    return tokens;
}

/**
 * Safely evaluate a mathematical expression without eval() or Function().
 * Supports +, -, *, /, unary +/-, standard precedence, and postfix %.
 * Returns { ok: true, value: number, formatted: string } or { ok: false, error: string }.
 */
function evaluateExpression(expression) {
    if (typeof expression !== "string" || expression.trim() === "") {
        return { ok: false, error: "Empty expression" };
    }

    const tokens = tokenize(expression);
    if (!tokens || tokens.length === 0) {
        return { ok: false, error: "Invalid expression" };
    }

    let pos = 0;
    let divisionByZero = false;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseExpr() {
        let left = parseTerm();
        if (left === null) return null;

        while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
            const op = consume().value;
            const right = parseTerm();
            if (right === null) return null;
            left = op === "+" ? left + right : left - right;
        }

        return left;
    }

    function parseTerm() {
        let left = parseUnary();
        if (left === null) return null;

        while (peek() && peek().type === "op" && (peek().value === "*" || peek().value === "/")) {
            const op = consume().value;
            const right = parseUnary();
            if (right === null) return null;

            if (op === "/") {
                if (right === 0) {
                    divisionByZero = true;
                    return null;
                }
                left /= right;
            } else {
                left *= right;
            }
        }

        return left;
    }

    function parseUnary() {
        if (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
            const op = consume().value;
            const operand = parseUnary();
            if (operand === null) return null;
            return op === "-" ? -operand : operand;
        }

        return parsePostfix();
    }

    function parsePostfix() {
        const token = peek();
        if (!token || token.type !== "number") return null;

        let value = consume().value;
        while (peek() && peek().type === "op" && peek().value === "%") {
            consume();
            value /= 100;
        }

        return value;
    }

    const result = parseExpr();

    if (divisionByZero) {
        return { ok: false, error: "Cannot divide by 0" };
    }

    if (result === null || pos !== tokens.length) {
        return { ok: false, error: "Invalid expression" };
    }

    if (!Number.isFinite(result)) {
        return { ok: false, error: "Result out of range" };
    }

    const formatted = formatResult(result);
    return { ok: true, value: Number(formatted), formatted };
}

/**
 * Format a finite number cleanly, eliminating IEEE-754 floating-point noise.
 */
function formatResult(num) {
    if (!Number.isFinite(num)) return "Error";
    if (num === 0) return "0";

    const rounded = Number(num.toPrecision(12));
    if (rounded === 0) return "0";

    const abs = Math.abs(rounded);
    if (abs >= 1e12 || abs < 1e-9) {
        return rounded.toExponential(6).replace(/\.?0+e/, "e");
    }

    return rounded.toString();
}

/**
 * Convert internal ASCII expression operators to readable display symbols.
 */
function toDisplayExpression(expression) {
    return expression
        .replace(/\*/g, "×")
        .replace(/\//g, "÷")
        .replace(/-/g, "−");
}

/**
 * Check whether an expression contains an operation worth live-previewing.
 */
function hasComputableOperation(expression) {
    if (!expression) return false;
    const withoutLeadingSign = expression.replace(/^[+-]/, "");
    return /[+\-*/%]/.test(withoutLeadingSign);
}

/**
 * Apply a single token input to the current calculator expression string.
 * Returns the updated expression and flags.
 */
function applyInput(state, value) {
    let { expression, lastExpression, justCalculated, errorMessage } = state;

    if (errorMessage) {
        errorMessage = "";
        expression = "";
        lastExpression = "";
        justCalculated = false;
    }

    if (value === "%") {
        const last = expression.slice(-1);
        if (!last || (!/[0-9]/.test(last) && last !== ".")) {
            return { expression, lastExpression, justCalculated, errorMessage };
        }
        if (last === ".") {
            return { expression, lastExpression, justCalculated, errorMessage };
        }
        return {
            expression: expression + "%",
            lastExpression: justCalculated ? "" : lastExpression,
            justCalculated: false,
            errorMessage: "",
        };
    }

    if (BINARY_OPERATORS.has(value)) {
        if (justCalculated) {
            lastExpression = "";
            justCalculated = false;
        }

        if (expression === "") {
            if (value === "-") {
                return { expression: "-", lastExpression, justCalculated, errorMessage };
            }
            return { expression, lastExpression, justCalculated, errorMessage };
        }

        const last = expression.slice(-1);

        if (last === "%") {
            return { expression: expression + value, lastExpression, justCalculated, errorMessage };
        }

        if (value === "-" && (last === "*" || last === "/")) {
            return { expression: expression + "-", lastExpression, justCalculated, errorMessage };
        }

        if (expression === "-") {
            return { expression, lastExpression, justCalculated, errorMessage };
        }

        const secondLast = expression.slice(-2, -1);
        if (last === "-" && (secondLast === "*" || secondLast === "/")) {
            return {
                expression: expression.slice(0, -2) + value,
                lastExpression,
                justCalculated,
                errorMessage,
            };
        }

        if (BINARY_OPERATORS.has(last)) {
            return {
                expression: expression.slice(0, -1) + value,
                lastExpression,
                justCalculated,
                errorMessage,
            };
        }

        return { expression: expression + value, lastExpression, justCalculated, errorMessage };
    }

    // Digits, "00", and decimal point start fresh after "="
    if (justCalculated) {
        expression = "";
        lastExpression = "";
        justCalculated = false;
    }

    // Insert implicit multiplication when typing a number/decimal right after "%"
    if (expression.endsWith("%")) {
        expression += "*";
    }

    const currentSegment = expression.split(/[+\-*/%]/).pop();

    if (value === ".") {
        if (currentSegment.includes(".")) {
            return { expression, lastExpression, justCalculated, errorMessage };
        }
        if (currentSegment === "") {
            return { expression: expression + "0.", lastExpression, justCalculated, errorMessage };
        }
        return { expression: expression + ".", lastExpression, justCalculated, errorMessage };
    }

    // Handle digits and "00" cleanly without strict-mode/leading-zero issues
    if (value === "00") {
        if (currentSegment === "") {
            return { expression: expression + "0", lastExpression, justCalculated, errorMessage };
        }
        if (currentSegment === "0") {
            return { expression, lastExpression, justCalculated, errorMessage };
        }
        return { expression: expression + "00", lastExpression, justCalculated, errorMessage };
    }

    if (/^[0-9]$/.test(value)) {
        if (currentSegment === "0") {
            return {
                expression: expression.slice(0, -1) + value,
                lastExpression,
                justCalculated,
                errorMessage,
            };
        }
        return { expression: expression + value, lastExpression, justCalculated, errorMessage };
    }

    return { expression, lastExpression, justCalculated, errorMessage };
}

function initCalculatorApp() {
    const displayEl = document.getElementById("display");
    const displayPanel = document.getElementById("display-panel");
    const previewEl = document.getElementById("expression-preview");
    const liveResultEl = document.getElementById("live-result");
    const keypad = document.querySelector(".buttons");
    const copyBtn = document.getElementById("copy-btn");
    const themeToggle = document.getElementById("theme-toggle");
    const historyToggle = document.getElementById("history-toggle");
    const historyPanel = document.getElementById("history-panel");
    const historyList = document.getElementById("history-list");
    const historyEmpty = document.getElementById("history-empty");
    const clearHistoryBtn = document.getElementById("clear-history");
    const metaTheme = document.querySelector('meta[name="theme-color"]');

    const state = {
        expression: "",
        lastExpression: "",
        justCalculated: false,
        errorMessage: "",
    };

    let history = loadHistory();
    let copyTimer = null;

    function safeStorageGet(key) {
        try {
            return window.localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    function safeStorageSet(key, value) {
        try {
            window.localStorage.setItem(key, value);
        } catch {
            // Ignore storage quota or privacy-mode errors
        }
    }

    function loadHistory() {
        const raw = safeStorageGet(HISTORY_KEY);
        if (!raw) return [];
        try {
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed
                .filter((item) => item && typeof item.expr === "string" && typeof item.result === "string")
                .slice(0, MAX_HISTORY);
        } catch {
            return [];
        }
    }

    function saveHistory() {
        safeStorageSet(HISTORY_KEY, JSON.stringify(history));
    }

    function applyTheme(theme) {
        const resolved = theme === "light" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", resolved);
        themeToggle.setAttribute(
            "aria-label",
            resolved === "dark" ? "Switch to light theme" : "Switch to dark theme"
        );
        if (metaTheme) {
            metaTheme.setAttribute("content", resolved === "dark" ? "#0f172a" : "#edf1f7");
        }
        safeStorageSet(THEME_KEY, resolved);
    }

    function initTheme() {
        const saved = safeStorageGet(THEME_KEY);
        if (saved === "light" || saved === "dark") {
            applyTheme(saved);
            return;
        }
        const prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
        applyTheme(prefersLight ? "light" : "dark");
    }

    function renderDisplay() {
        displayEl.classList.remove("size-md", "size-sm", "size-xs", "is-error");

        if (state.errorMessage) {
            displayEl.textContent = state.errorMessage;
            displayEl.classList.add("is-error");
            previewEl.textContent = toDisplayExpression(state.expression);
            liveResultEl.textContent = "";
            liveResultEl.classList.remove("visible");
            return;
        }

        const shown = state.expression ? toDisplayExpression(state.expression) : "0";
        displayEl.textContent = shown;

        if (shown.length > 22) {
            displayEl.classList.add("size-xs");
        } else if (shown.length > 16) {
            displayEl.classList.add("size-sm");
        } else if (shown.length > 11) {
            displayEl.classList.add("size-md");
        }

        displayEl.scrollLeft = displayEl.scrollWidth;
        previewEl.textContent = state.lastExpression;

        if (!state.justCalculated && hasComputableOperation(state.expression)) {
            const preview = evaluateExpression(state.expression);
            if (preview.ok) {
                liveResultEl.textContent = `= ${preview.formatted}`;
                liveResultEl.classList.add("visible");
            } else {
                liveResultEl.textContent = "";
                liveResultEl.classList.remove("visible");
            }
        } else {
            liveResultEl.textContent = "";
            liveResultEl.classList.remove("visible");
        }
    }

    function renderHistory() {
        historyList.textContent = "";
        const hasItems = history.length > 0;
        historyEmpty.hidden = hasItems;
        clearHistoryBtn.disabled = !hasItems;

        for (const item of history) {
            const li = document.createElement("li");
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "history-item-btn";
            btn.setAttribute("aria-label", `Use result ${item.result} from ${toDisplayExpression(item.expr)}`);

            const exprSpan = document.createElement("span");
            exprSpan.className = "history-expr";
            exprSpan.textContent = `${toDisplayExpression(item.expr)} =`;

            const resSpan = document.createElement("span");
            resSpan.className = "history-res";
            resSpan.textContent = item.result;

            btn.appendChild(exprSpan);
            btn.appendChild(resSpan);
            btn.addEventListener("click", () => {
                state.expression = item.result;
                state.lastExpression = `${toDisplayExpression(item.expr)} =`;
                state.justCalculated = true;
                state.errorMessage = "";
                historyPanel.hidden = true;
                historyToggle.setAttribute("aria-expanded", "false");
                renderDisplay();
            });

            li.appendChild(btn);
            historyList.appendChild(li);
        }
    }

    function triggerErrorFeedback() {
        displayPanel.classList.remove("is-error");
        void displayPanel.offsetWidth;
        displayPanel.classList.add("is-error");
    }

    function handleAppend(value) {
        Object.assign(state, applyInput(state, value));
        renderDisplay();
    }

    function handleClear() {
        state.expression = "";
        state.lastExpression = "";
        state.justCalculated = false;
        state.errorMessage = "";
        renderDisplay();
    }

    function handleDelete() {
        if (state.errorMessage) {
            state.errorMessage = "";
            state.lastExpression = "";
            renderDisplay();
            return;
        }
        if (state.justCalculated) {
            state.lastExpression = "";
            state.justCalculated = false;
        }
        state.expression = state.expression.slice(0, -1);
        renderDisplay();
    }

    function handleCalculate() {
        if (!state.expression) return;

        const exprSnapshot = state.expression;
        const evalResult = evaluateExpression(exprSnapshot);

        if (!evalResult.ok) {
            state.errorMessage = evalResult.error;
            state.justCalculated = false;
            renderDisplay();
            triggerErrorFeedback();
            return;
        }

        state.lastExpression = `${toDisplayExpression(exprSnapshot)} =`;
        state.expression = evalResult.formatted;
        state.justCalculated = true;
        state.errorMessage = "";

        if (hasComputableOperation(exprSnapshot)) {
            const top = history[0];
            if (!top || top.expr !== exprSnapshot || top.result !== evalResult.formatted) {
                history.unshift({ expr: exprSnapshot, result: evalResult.formatted });
                if (history.length > MAX_HISTORY) {
                    history = history.slice(0, MAX_HISTORY);
                }
                saveHistory();
                renderHistory();
            }
        }

        renderDisplay();
    }

    function flashButton(selector) {
        const btn = document.querySelector(selector);
        if (!btn) return;
        btn.classList.add("is-pressed");
        window.setTimeout(() => btn.classList.remove("is-pressed"), 110);
    }

    async function handleCopy() {
        const text = state.errorMessage ? "" : (state.expression || "0");
        if (!text) return;

        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                const temp = document.createElement("textarea");
                temp.value = text;
                temp.setAttribute("readonly", "");
                temp.style.position = "fixed";
                temp.style.opacity = "0";
                document.body.appendChild(temp);
                temp.select();
                document.execCommand("copy");
                document.body.removeChild(temp);
            }

            copyBtn.classList.add("copied");
            copyBtn.setAttribute("aria-label", "Copied to clipboard");
            window.clearTimeout(copyTimer);
            copyTimer = window.setTimeout(() => {
                copyBtn.classList.remove("copied");
                copyBtn.setAttribute("aria-label", "Copy display value");
            }, 1400);
        } catch {
            // Clipboard unavailable in this context
        }
    }

    keypad.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) return;

        const { value, action } = button.dataset;
        if (action === "clear") {
            handleClear();
        } else if (action === "delete") {
            handleDelete();
        } else if (action === "calculate") {
            handleCalculate();
        } else if (typeof value === "string") {
            handleAppend(value);
        }
    });

    copyBtn.addEventListener("click", handleCopy);

    themeToggle.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme");
        applyTheme(current === "dark" ? "light" : "dark");
    });

    historyToggle.addEventListener("click", () => {
        const isHidden = historyPanel.hidden;
        historyPanel.hidden = !isHidden;
        historyToggle.setAttribute("aria-expanded", String(isHidden));
    });

    clearHistoryBtn.addEventListener("click", () => {
        history = [];
        saveHistory();
        renderHistory();
    });

    document.addEventListener("keydown", (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;

        const { key } = event;

        if (/^[0-9]$/.test(key) || key === "." || ALL_OPERATORS.has(key)) {
            event.preventDefault();
            handleAppend(key);
            flashButton(`[data-value="${key}"]`);
            return;
        }

        if (key === "Enter" || key === "=") {
            event.preventDefault();
            handleCalculate();
            flashButton('[data-action="calculate"]');
            return;
        }

        if (key === "Backspace") {
            event.preventDefault();
            handleDelete();
            flashButton('[data-action="delete"]');
            return;
        }

        if (key === "Escape" || key === "Delete") {
            event.preventDefault();
            handleClear();
            flashButton('[data-action="clear"]');
        }
    });

    initTheme();
    renderHistory();
    renderDisplay();
}

if (typeof document !== "undefined") {
    initCalculatorApp();
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        tokenize,
        evaluateExpression,
        formatResult,
        toDisplayExpression,
        hasComputableOperation,
        applyInput,
    };
}
