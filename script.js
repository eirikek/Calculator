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

// Konverter fra string til float
function toValue(x) {
    if (isParenNumber(x)) {
        return -parseFloat(x.slice(2, -1)); // Fjerner "(-" og ")"
    } else {
        return parseFloat(x);
    }
}

/** INPUT AV TALL OG DESIMALER **/
function addDigit(digit) {
    const last = getLast();

    if (isParenNumber(last)) {
        const inner = last.slice(2, -1);
        const next = inner === "0" ? digit : inner + digit; // For å unngå at tallet starter med 0
        parts[parts.length - 1] = `(-${next})`;
        return renderDisplay();
    }

    if (isNum(last)) {
        parts[parts.length - 1] = (last === "0") ? digit : last + digit;
        return renderDisplay();
    }

    parts.push(digit); // Nytt tall
    renderDisplay();
}

function addDot() {
    const last = getLast();

    // Starter et nytt tall med 0.
    if (!parts.length || isOperator(last)) {
        parts.push("0.");
        return renderDisplay();
    }

    // Legger punktum til et eksisterende tall
    if (isNum(last)) {
        if (!last.includes(".")) {
            parts[parts.length - 1] = last + ".";
        }
        return renderDisplay();
    }

    // Legg punktum i et negativt tall i parentes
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
        parts[parts.length - 1] = operator; // Siste tegn er allerede en operator så erstatt den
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
            parts[parts.length - 1] = last.slice(1); // Fjerner minustegnet
        } else {
            parts[parts.length - 1] = `(-${last})`; // Hvis positivt, legg til i parentes med minus
        }
        return renderDisplay();
    }

    if (isParenNumber(last)) {
        parts[parts.length - 1] = last.slice(2, -1); // Har allerede et negativt tall i parantes, så fjerner disse
        return renderDisplay();
    }

    if (!parts.length || isOperator(last)) {
        parts.push("(-0)"); // Starter et nytt negativt tall
        return renderDisplay();
    }
}

/** SLETTING OG NULLSTILLING **/
function backspace() {
    if (!parts.length) return;

    const last = getLast();

    if (isNum(last)) {
        const next = last.length > 1 ? last.slice(0, -1) : "0"; // Fjerner siste tegn, eller setter til 0 hvis bare ett tegn igjen
        if (next === "0") {
            parts.pop(); // Fjerner hele elementet for å ikke bli stående igjen med 0 som siste
        } else {
            parts[parts.length - 1] = next;
        }
        return renderDisplay();
    }

    if (isParenNumber(last)) {
        let inner = last.slice(2, -1);
        inner = inner.length > 1 ? inner.slice(0, -1) : "0";
        if (inner === "0") {
            parts.pop();
        }
        else {
            parts[parts.length - 1] = `(-${inner})`;
        }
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
    if (parts.length < 3) return; // Må være minst ett tall, en operator og et tall

    // Tall gjøres om til float mens operatorer beholdes som string
    const expression = [];
    for (const item of parts) {
        if (isOperator(item)) {
            expression.push(item);
        } else {
            expression.push(toValue(item));
        }
    }

    // Validering av uttrykket. Indekser med partall vil være tall, og oddetall vil være operatorer
    for (let i = 0; i < expression.length; i++) {
        const even = i % 2 === 0;
        if (even) {
            if (typeof expression[i] !== "number" || Number.isNaN(expression[i])) return;
        } else {
            if (!isOperator(expression[i])) return;
        }
    }

    /*
    Må ta høyde for regnerekkefølge.
    Dersom det er gange eller dele skal det regnes ut med en gang, pluss og minus tas på gjenværende tall.

    Eksempel: 6 − 3 / 2
    expression er [6, "−", 3, "÷", 2].
    1. Først legges 6 og "−" og 3 på stacken.
    2. Neste er "÷", så henter venstretallet (3) fra stacken, og høyretallet (2) fra neste posisjon.
    3. Regner ut 3 / 2 = 1.5, og legger resultatet tilbake på stacken.
    4. Står da igjen med [6, "−", 1.5].

    Siste løkken vil da regne ut 6 − 1.5 = 4.5.
    */
    const afterMulDiv = [];
    for (let i = 0; i < expression.length; i++) {
        const token = expression[i];

        if (token === "×" || token === "÷") {
            const left = afterMulDiv.pop(); // Tallet på venstre side av operatoren som allerede er pushet på stacken
            const right = expression[i + 1]; // Tallet på høyre side av operatoren

            if (token === "÷" && right === 0) {
                addHistory(parts.join(" "), "Error");
                parts = ["Error"];
                renderDisplay();
                return;
            }

            const value = token === "×" ? left * right : left / right;
            afterMulDiv.push(value);
            i++; // Hopper over høyre operand som allerede er brukt
        } else {
            afterMulDiv.push(token);
        }
    }

    let result = afterMulDiv[0];
    for (let i = 1; i < afterMulDiv.length; i += 2) {
        const operator = afterMulDiv[i];
        const nextValue = afterMulDiv[i + 1];
        if (operator === "+") {
            result += nextValue;
        }
        else if (operator === "−") {
            result -= nextValue;
        }
    }

    addHistory(parts.join(" "), result);
    parts = [String(result)];
    renderDisplay();
}

/** HISTORIKK **/
function addHistory(expression, result) {
    const li = document.createElement("li");
    li.className = "history__item";

    const exprEl = document.createElement("span");
    exprEl.textContent = expression;

    const resultEl = document.createElement("span");
    resultEl.className = "history__result";
    resultEl.textContent = ` = ${result}`;

    li.appendChild(exprEl);
    li.appendChild(resultEl);

    li.addEventListener("click", () => { // Laster uttrykket tilbake til displayet
        parts = expression.split(/\s+/);
        renderDisplay();
    });

    historyEl.prepend(li);
    while (historyEl.children.length > 50) historyEl.removeChild(historyEl.lastChild);
}

/** HENDELSER **/
keys.addEventListener("click", (e) => {
    const btn = e.target.closest("button"); // I tilfelle ikonet inne i knappen blir klikket
    if (!btn) return;
    const t = btn.textContent.trim(); // Hente teksten i knappen og fjerne mellomrom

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

document.addEventListener("keydown", (e) => { // Støtte for tastatur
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