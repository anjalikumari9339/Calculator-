
const display = document.getElementById("display");

function appendValue(value) {
    if (display.value === "Error") {
        display.value = "";
    }

    const operators = ["+", "-", "*", "/", "%"];
    const last = display.value.slice(-1);

    if (operators.includes(value)) {
        if (display.value === "" && value !== "-") return;

        if (operators.includes(last)) {
            display.value = display.value.slice(0, -1);
        }
    }

    if (value === ".") {
        const currentNumber = display.value.split(/[+\-*/%]/).pop();

        if (currentNumber.includes(".")) return;

        if (currentNumber === "") {
            display.value += "0";
        }
    }

    display.value += value;
}

function clearDisplay() {
    display.value = "";
}

function deleteLast() {
    display.value = display.value.slice(0, -1);
}

function calculate() {
    try {
        let expression = display.value;

        if (!expression) return;

        if (!/^[0-9+\-*/%.]+$/.test(expression)) {
            display.value = "Error";
            return;
        }

        if (!/[0-9]$/.test(expression)) {
            display.value = "Error";
            return;
        }

        expression = expression.replace(
            /(\d+(?:\.\d+)?)%/g,
            "($1/100)"
        );

        const result = Function(
            '"use strict"; return (' + expression + ')'
        )();

        if (!Number.isFinite(result)) {
            display.value = "Error";
            return;
        }

        display.value = Number(
            result.toPrecision(12)
        ).toString();

    } catch (error) {
        display.value = "Error";
    }
}
