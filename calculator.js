// Parse arithmetic with normal precedence and parentheses.
function calculateExpression(source) {
    const tokens = source.match(/\d*\.\d+|\d+\.?\d*|[()+\-*/]/g) || [];
    if (!tokens.length || tokens.join('') !== source.replace(/\s/g, '')) throw new Error('Invalid expression');
    let pos = 0;
    function factor() {
        const token = tokens[pos++];
        if (token === '-') return -factor();
        if (token === '+') return factor();
        if (token === '(') {
            const value = sum();
            if (tokens[pos++] !== ')') throw new Error('Missing parenthesis');
            return value;
        }
        if (token === undefined || !/^\d*\.?\d+$|^\d+\.$/.test(token)) throw new Error('Expected a number');
        return Number(token);
    }
    function product() {
        let value = factor();
        while (tokens[pos] === '*' || tokens[pos] === '/') {
            const op = tokens[pos++];
            const next = factor();
            value = op === '*' ? value * next : value / next;
        }
        return value;
    }
    function sum() {
        let value = product();
        while (tokens[pos] === '+' || tokens[pos] === '-') {
            const op = tokens[pos++];
            const next = product();
            value = op === '+' ? value + next : value - next;
        }
        return value;
    }
    const value = sum();
    if (pos !== tokens.length || !Number.isFinite(value)) throw new Error('Invalid calculation');
    return value;
}
const calcInput = document.getElementById('calc-expression');
const calcStatus = document.getElementById('calc-status');
function calculateResult() {
    try {
        const value = calculateExpression(calcInput.value);
        if (Math.abs(value) > 1e12) throw new Error('Amount too large');
        const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
        calcStatus.textContent = 'Result: ' + rounded.toFixed(2);
        return rounded;
    } catch {
        calcStatus.textContent = 'Enter a valid calculation.';
        return null;
    }
}
document.querySelector('.calc-keys').addEventListener('click', event => {
    const key = event.target.closest('[data-key]')?.dataset.key;
    if (!key) return;
    if (key === '=') {
        const result = calculateResult();
        if (result !== null) calcInput.value = result.toFixed(2);
    } else {
        if (key === 'C') calcInput.value = '';
        else if (key === 'back') calcInput.value = calcInput.value.slice(0, -1);
        else calcInput.value += key;
        calcStatus.textContent = '';
    }
});
calcInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
        event.preventDefault();
        const result = calculateResult();
        if (result !== null) calcInput.value = result.toFixed(2);
    }
});
document.getElementById('use-calc').addEventListener('click', () => {
    const result = calculateResult();
    if (result === null) return;
    if (result <= 0) { calcStatus.textContent = 'Expense amounts must be positive.'; return; }
    document.getElementById('amount').value = result.toFixed(2);
    calcStatus.textContent = 'Amount filled in the expense form.';
    document.getElementById('description').focus();
});
