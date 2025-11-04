/** ELEMENTER OG VISNING AV UTTRYKK **/
const screen = document.getElementById("display");
const keys = document.getElementById("keypad");
const historyEl = document.getElementById("historyList");

let parts = []; // Inneholder hele uttrykket, hvert tegn er et element i listen. Eksempelvis: ["9","+","3","×","(-4)"]

function renderDisplay() {
    screen.value = parts.length ? parts.join(" ") : "0";
}
renderDisplay();

/** HJELPEFUNKSJONER **/
function isOperator(x) {
    return x === "+" || x === "−" || x === "×" || x === "÷";
}

function isNum(x) {
    return /^-?\d+(?:\.\d*)?$/.test(x);
}

function isParenNumber(x) {
    return /^\(-?\d+(?:\.\d*)?\)$/.test(x);
}

function getLast() {
    return parts[parts.length - 1];
}

function toValue(x) {
    if (isParenNumber(x)) {
        return -parseFloat(x.slice(2, -1));
    } else {
        return parseFloat(x);
    }
}

/** INPUT AV TALL OG DESIMALER **/
function addDigit(digit) {
    const last = getLast();

    if (isParenNumber(last)) {
        const inner = last.slice(2, -1);
        const next = inner === "0" ? digit : inner + digit;
        parts[parts.length - 1] = `(-${next})`;
        return renderDisplay();
    }

    if (isNum(last)) {
        parts[parts.length - 1] = (last === "0") ? digit : last + digit;
        return renderDisplay();
    }

    parts.push(digit);
    renderDisplay();
}

function addDot() {
    const last = getLast();

    if (!parts.length || isOperator(last)) {
        parts.push("0.");
        return renderDisplay();
    }

    if (isNum(last)) {
        if (!last.includes(".")) {
            parts[parts.length - 1] = last + ".";
        }
        return renderDisplay();
    }

    if (isParenNumber(last)) {
        const inner = last.slice(2, -1);
        if (!inner.includes(".")) {
            parts[parts.length - 1] = `(-${inner + "."})`;
        }
        return renderDisplay();
    }
}

/** INPUT AV OPERASJONER **/
function setOperator(operator) {
    if (!parts.length) return;

    const last = getLast();

    if (isOperator(last)) {
        parts[parts.length - 1] = operator;
    } else if (isNum(last) || isParenNumber(last)) {
        parts.push(operator);
    }
    renderDisplay();
}

function percent() {
    const last = getLast();
    if (!last || !(isNum(last) || isParenNumber(last))) return;
    const val = toValue(last) / 100;
    parts[parts.length - 1] = String(val);
    renderDisplay();
}

function toggleSign() {
    const last = getLast();

    if (isNum(last)) {
        if (last.startsWith("-")) {
            parts[parts.length - 1] = last.slice(1);
        } else {
            parts[parts.length - 1] = `(-${last})`;
        }
        return renderDisplay();
    }

    if (isParenNumber(last)) {
        parts[parts.length - 1] = last.slice(2, -1);
        return renderDisplay();
    }

    if (!parts.length || isOperator(last)) {
        parts.push("(-0)");
        return renderDisplay();
    }
}

/** SLETTING OG NULLSTILLING **/
function backspace() {
    if (!parts.length) return;

    const last = getLast();

    if (isNum(last)) {
        const next = last.length > 1 ? last.slice(0, -1) : "0";
        if (next === "0") parts.pop(); else parts[parts.length - 1] = next;
        return renderDisplay();
    }

    if (isParenNumber(last)) {
        let inner = last.slice(2, -1);
        inner = inner.length > 1 ? inner.slice(0, -1) : "0";
        if (inner === "0") parts.pop();
        else parts[parts.length - 1] = `(-${inner})`;
        return renderDisplay();
    }

    if (isOperator(last)) {
        parts.pop();
    }
    renderDisplay();
}

function clearAll() {
    parts = [];
    renderDisplay();
}

/** UTREGNING **/
function equals() {
    if (parts.length < 3) return;

    // Konverter til verdier og operatorer
    const expression = [];
    for (const item of parts) {
        if (isOperator(item)) {
            expression.push(item);
        } else {
            expression.push(toValue(item));
        }
    }

    // Valider uttrykket vekselvis tall og operatorer
    for (let i = 0; i < expression.length; i++) {
        const even = i % 2 === 0;
        if (even) {
            if (typeof expression[i] !== "number" || Number.isNaN(expression[i])) return;
        } else {
            if (!isOperator(expression[i])) return;
        }
    }

    // Håndter multiplikasjon og divisjon først
    const afterMulDiv = [];
    for (let i = 0; i < expression.length; i++) {
        const token = expression[i];

        if (token === "×" || token === "÷") {
            const left = afterMulDiv.pop();
            const right = expression[i + 1];

            if (token === "÷" && right === 0) {
                addHistory(parts.join(" "), "Error");
                parts = ["Error"];
                renderDisplay();
                return;
            }

            const value = token === "×" ? left * right : left / right;
            afterMulDiv.push(value);
            i++; // hopper over høyre operand
        } else {
            afterMulDiv.push(token);
        }
    }

    // Håndter addisjon og subtraksjon til slutt
    let result = afterMulDiv[0];
    for (let i = 1; i < afterMulDiv.length; i += 2) {
        const operator = afterMulDiv[i];
        const nextValue = afterMulDiv[i + 1];
        if (operator === "+") result += nextValue;
        else if (operator === "−") result -= nextValue;
    }

    addHistory(parts.join(" "), result);
    parts = [String(result)];
    renderDisplay();
}

/** HISTORIKK **/
function addHistory(expression, result) {
    const li = document.createElement("li");
    li.className = "history__item";

    const a = document.createElement("span");
    a.textContent = expression;

    const b = document.createElement("span");
    b.className = "history__result";
    b.textContent = ` = ${result}`;

    li.appendChild(a);
    li.appendChild(b);

    li.addEventListener("click", () => {
        parts = expression.split(/\s+/);
        renderDisplay();
    });

    historyEl.prepend(li);
    while (historyEl.children.length > 50) historyEl.removeChild(historyEl.lastChild);
}

/** HENDELSER **/
keys.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const t = btn.textContent.trim();

    if (t === "AC") return clearAll();
    if (t === "⌫") return backspace();
    if (t === "%") return percent();
    if (t === "+/−") return toggleSign();
    if (t === "=") return equals();

    if (t === "÷") return setOperator("÷");
    if (t === "×") return setOperator("×");
    if (t === "−") return setOperator("−");
    if (t === "+") return setOperator("+");

    if (t === ".") return addDot();
    if (/^\d$/.test(t)) return addDigit(t);
});

document.addEventListener("keydown", (e) => {
    const k = e.key;
    if (/^\d$/.test(k)) return addDigit(k);
    if (k === ".") return addDot();
    if (k === "+") return setOperator("+");
    if (k === "-") return setOperator("−");
    if (k === "*") return setOperator("×");
    if (k === "/") return setOperator("÷");
    if (k === "Enter" || k === "=") return equals();
    if (k === "Backspace") return backspace();
});