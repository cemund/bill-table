
const el = (id) => document.getElementById(id);
const input = (id) => el(id);
const esc = (s) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (c) => new Intl.NumberFormat('en-US', { style: 'currency', currency: el('currency').value }).format(c / 100);
const cents = (s) => Math.round(Number(s) * 100);
let serial = 0;
const id = () => 'p' + (++serial);
let people = [
    { id: id(), name: 'Alex' }, { id: id(), name: 'Jamie' }, { id: id(), name: 'Taylor' }
];
let expenses = [
    { id: id(), description: 'Dinner', payer: people[0].id, cents: 7200, shares: equalShares(7200, people.map(p => p.id)) },
    { id: id(), description: 'Drinks', payer: people[1].id, cents: 2600, shares: { [people[0].id]: 800, [people[1].id]: 1000, [people[2].id]: 800 } }
];
let editing = null;
let selected = new Set(people.map(p => p.id));
let exactValues = {};
let method = 'equal';
let sample = true;
const name = (id) => people.find(p => p.id === id)?.name ?? '';
const error = (where, message = '') => { el(where).textContent = message; };
function personItems(personId) {
    return expenses.filter(e => personId in e.shares || e.payer === personId).map(e => ({
        description: e.description,
        share: e.shares[personId] ?? 0,
        paid: e.payer === personId ? e.cents : 0,
        payer: name(e.payer)
    }));
}
function itemExplanation(item) {
    return `Your share ${money(item.share)} · Paid by ${item.payer}` +
        (item.paid ? ` · You paid ${money(item.paid)}` : '');
}
function renderPeople() {
    el('people-list').innerHTML = people.map((p, i) => `<span class="person-chip"><span class="avatar tone-${i % 4}">${esc(p.name.charAt(0).toUpperCase())}</span>${esc(p.name)}<button type="button" data-remove-person="${p.id}" aria-label="Remove ${esc(p.name)}">×</button></span>`).join('') || '<p class="empty">No people yet. Add someone below.</p>';
    const payer = el('payer');
    const previous = payer.value;
    payer.innerHTML = '<option value="">Select a person</option>' + people.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
    if (people.some(p => p.id === previous))
        payer.value = previous;
    renderParticipants();
}
function renderParticipants() {
    el('participants-label').textContent = method === 'equal' ? 'Who is included?' : 'Amount for each person';
    el('participants').innerHTML = people.map((p, i) => method === 'equal'
        ? `<label class="check-chip"><input type="checkbox" data-part="${p.id}" ${selected.has(p.id) ? 'checked' : ''}/><span>${esc(p.name)}</span></label>`
        : `<label class="exact-row"><span><span class="avatar tone-${i % 4}">${esc(p.name.charAt(0).toUpperCase())}</span> ${esc(p.name)}</span><input type="number" min="0" step="0.01" placeholder="0.00" data-exact="${p.id}" value="${esc(exactValues[p.id] ?? '')}" aria-label="Amount for ${esc(p.name)}" /></label>`).join('') || '<p class="empty">Add people first.</p>';
}
function renderExpenses() {
    el('expense-list').innerHTML = expenses.map(e => `<article class="expense-item">
    <div class="expense-icon" aria-hidden="true">▤</div><div class="expense-detail"><strong>${esc(e.description)}</strong>
    <span>Paid by ${esc(name(e.payer))} · ${Object.keys(e.shares).length} people</span></div>
    <div class="expense-end"><strong>${money(e.cents)}</strong><div><button type="button" data-edit="${e.id}">Edit</button><button type="button" data-remove-expense="${e.id}">Remove</button></div></div>
  </article>`).join('') || '<p class="empty">No expenses yet. Add your first payment below.</p>';
}
function renderReceipt() {
    const result = settle(people, expenses);
    const transfers = result.transfers;
    el('receipt-content').innerHTML = `<div class="receipt-total"><span>Total expenses</span><strong>${money(result.total)}</strong><small>${expenses.length} expense${expenses.length === 1 ? '' : 's'} · ${people.length} people</small></div>
    <div class="receipt-section"><h3>Who pays whom</h3>
    <p class="receipt-hint">Payments settle each person's balance across all expenses.</p>
    ${transfers.length ? transfers.map(t => `<div class="transfer"><div><strong>${esc(name(t.from))}</strong><span class="arrow"> → </span><strong>${esc(name(t.to))}</strong></div><b>${money(t.cents)}</b></div>`).join('') : '<p class="empty">No payments needed yet.</p>'}
    </div>
    <div class="receipt-section breakdown"><h3>Individual breakdown</h3>
    ${people.map(p => `<div class="person-break"><div><strong>${esc(p.name)}</strong><small>Share ${money(result.owed[p.id])} · Paid ${money(result.paid[p.id])}</small></div>
    <div class="person-actions"><span class="balance ${result.balances[p.id] > 0 ? 'credit' : ''}">${result.balances[p.id] > 0 ? 'Gets ' + money(result.balances[p.id]) : result.balances[p.id] < 0 ? 'Owes ' + money(-result.balances[p.id]) : 'Settled'}</span><button type="button" data-share-person="${p.id}" aria-label="Share ${esc(p.name)}’s receipt">Share</button></div></div>
    <details class="item-details"><summary>${esc(p.name)}’s item details</summary>
    ${personItems(p.id).map(item => `<div class="item-line"><strong>${esc(item.description)}</strong><small>${esc(itemExplanation(item))}</small></div>`).join('') || '<p class="empty">No items.</p>'}
    <p class="receipt-hint">Paid minus share = ${money(result.balances[p.id])} balance.</p></details>`).join('')}
    </div>`;
    el('share').disabled = !expenses.length;
    el('print').disabled = !expenses.length;
}
function render() { renderPeople(); renderExpenses(); renderReceipt(); }
el('currency').addEventListener('change', () => { renderExpenses(); renderReceipt(); });
function markEdited() { if (sample) {
    sample = false;
    el('sample-note').hidden = true;
} }
function resetForm() {
    el('expense-form').reset();
    editing = null;
    method = 'equal';
    exactValues = {};
    selected = new Set(people.map(p => p.id));
    el('expense-form').querySelector('button[type="submit"]').textContent = '＋ Add expense';
    el('expense-form').querySelector('h3').textContent = 'Add an expense';
    el('cancel-edit')?.remove();
    error('expense-error');
    renderParticipants();
}
el('person-form').addEventListener('submit', event => {
    event.preventDefault();
    const value = input('person-name').value.trim();
    if (!value)
        return;
    if (people.some(p => p.name.toLowerCase() === value.toLowerCase())) {
        error('person-error', 'Use a unique name for each person.');
        return;
    }
    const person = { id: id(), name: value };
    markEdited();
    people.push(person);
    selected.add(person.id);
    input('person-name').value = '';
    error('person-error');
    render();
});
el('people-list').addEventListener('click', event => {
    const target = event.target.closest('[data-remove-person]');
    if (!target)
        return;
    const personId = target.dataset.removePerson;
    if (expenses.some(e => e.payer === personId || personId in e.shares)) {
        error('person-error', 'Remove or edit this person’s expenses before removing them.');
        return;
    }
    markEdited();
    people = people.filter(p => p.id !== personId);
    selected.delete(personId);
    error('person-error');
    render();
});
el('expense-form').addEventListener('change', event => {
    const target = event.target;
    if (target.name === 'method') {
        method = target.value;
        renderParticipants();
    }
    if (target.dataset.part) {
        if (target.checked)
            selected.add(target.dataset.part);
        else
            selected.delete(target.dataset.part);
    }
});
el('expense-form').addEventListener('input', event => {
    const target = event.target;
    if (target.dataset.exact)
        exactValues[target.dataset.exact] = target.value;
});
el('expense-form').addEventListener('submit', event => {
    event.preventDefault();
    const description = input('description').value.trim();
    const amount = cents(input('amount').value);
    const payer = el('payer').value;
    if (!description || !people.some(p => p.id === payer) || !Number.isSafeInteger(amount) || amount <= 0) {
        error('expense-error', 'Enter an item, a valid amount, and a payer.');
        return;
    }
    let shares;
    if (method === 'equal') {
        const ids = people.filter(p => selected.has(p.id)).map(p => p.id);
        if (!ids.length) {
            error('expense-error', 'Select at least one person.');
            return;
        }
        shares = equalShares(amount, ids);
    }
    else {
        shares = {};
        for (const p of people) {
            const value = cents(exactValues[p.id] || '0');
            if (!Number.isSafeInteger(value) || value < 0) {
                error('expense-error', 'Enter valid nonnegative amounts.');
                return;
            }
            if (value > 0)
                shares[p.id] = value;
        }
        if (Object.values(shares).reduce((a, b) => a + b, 0) !== amount) {
            error('expense-error', 'Individual amounts must add up to the expense total.');
            return;
        }
    }
    markEdited();
    const expense = { id: editing ?? id(), description, payer, cents: amount, shares };
    if (editing)
        expenses = expenses.map(e => e.id === editing ? expense : e);
    else
        expenses.push(expense);
    resetForm();
    renderExpenses();
    renderReceipt();
});
el('expense-list').addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target)
        return;
    if (target.dataset.removeExpense) {
        markEdited();
        if (editing === target.dataset.removeExpense)
            resetForm();
        expenses = expenses.filter(e => e.id !== target.dataset.removeExpense);
        renderExpenses();
        renderReceipt();
        error('person-error');
    }
    if (target.dataset.edit) {
        const e = expenses.find(e => e.id === target.dataset.edit);
        resetForm();
        editing = e.id;
        method = 'exact';
        input('description').value = e.description;
        input('amount').value = (e.cents / 100).toFixed(2);
        el('payer').value = e.payer;
        exactValues = Object.fromEntries(Object.entries(e.shares).map(([key, value]) => [key, (value / 100).toFixed(2)]));
        el('expense-form').querySelector('input[value="exact"]').checked = true;
        el('expense-form').querySelector('button[type="submit"]').textContent = 'Save expense';
        el('expense-form').querySelector('h3').textContent = 'Edit expense';
        const cancel = document.createElement('button');
        cancel.id = 'cancel-edit';
        cancel.type = 'button';
        cancel.className = 'button secondary';
        cancel.textContent = 'Cancel';
        cancel.addEventListener('click', resetForm);
        el('expense-form').append(cancel);
        renderParticipants();
        input('description').focus();
    }
});
function receiptText(personId) {
    const r = settle(people, expenses);
    if (personId) {
        const p = people.find(person => person.id === personId);
        const relevant = r.transfers.filter(t => t.from === personId || t.to === personId);
        return ['BILL TABLE — ' + p.name, 'Your share: ' + money(r.owed[personId]), 'You paid: ' + money(r.paid[personId]),
            '', 'Settlement', ...relevant.map(t => `${name(t.from)} pays ${name(t.to)} ${money(t.cents)}`),
            ...(relevant.length ? [] : ['No payments needed.']), '', 'Your items',
            ...personItems(personId).map(item => `${item.description} — ${itemExplanation(item)}`),
            '', 'Balance = paid minus share: ' + money(r.balances[personId])
        ].join('\n');
    }
    return ['BILL TABLE — Settlement', 'Total: ' + money(r.total), '', 'Who pays whom',
        ...r.transfers.map(t => `${name(t.from)} pays ${name(t.to)} ${money(t.cents)}`),
        ...(r.transfers.length ? [] : ['No payments needed.']), '', 'Expenses',
        ...expenses.map(e => `${e.description} — ${money(e.cents)} (paid by ${name(e.payer)}); ` +
            Object.entries(e.shares).map(([p, c]) => `${name(p)} ${money(c)}`).join(', ')),
        '', 'Individual breakdown', ...people.map(p => `${p.name}: share ${money(r.owed[p.id])}, paid ${money(r.paid[p.id])}`)
    ].join('\n');
}
async function shareReceipt(personId) {
    const text = receiptText(personId);
    el('share-status').textContent = '';
    try {
        if (navigator.share) {
            await navigator.share({ title: 'Bill Table receipt', text });
            return;
        }
        await navigator.clipboard.writeText(text);
        el('share-status').textContent = 'Receipt copied to clipboard.';
    }
    catch (e) {
        if (e instanceof Error && e.name === 'AbortError')
            return;
        const area = document.createElement('textarea');
        area.value = text;
        area.readOnly = true;
        area.className = 'share-fallback';
        el('share-status').replaceChildren(area);
        area.select();
    }
}
el('share').addEventListener('click', () => { void shareReceipt(); });
el('receipt-content').addEventListener('click', event => {
    const button = event.target.closest('[data-share-person]');
    if (button)
        void shareReceipt(button.dataset.sharePerson);
});
el('print').addEventListener('click', () => window.print());
let previouslyClosed = [];
window.addEventListener('beforeprint', () => {
    previouslyClosed = [...document.querySelectorAll('.item-details:not([open])')];
    previouslyClosed.forEach(detail => { detail.open = true; });
});
window.addEventListener('afterprint', () => {
    previouslyClosed.forEach(detail => { detail.open = false; });
    previouslyClosed = [];
});
el('reset').addEventListener('click', () => {
    if ((people.length || expenses.length) && !window.confirm('Clear all people and expenses?'))
        return;
    markEdited();
    people = [];
    expenses = [];
    resetForm();
    error('person-error');
    render();
});
render();

