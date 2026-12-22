function equalShares(cents, ids) {
    if (!Number.isSafeInteger(cents) || cents < 0 || !ids.length || new Set(ids).size !== ids.length)
        throw new Error('Invalid split');
    const base = Math.floor(cents / ids.length);
    const remainder = cents % ids.length;
    return Object.fromEntries(ids.map((id, i) => [id, base + (i < remainder ? 1 : 0)]));
}
function settle(people, expenses) {
    const balances = Object.fromEntries(people.map(p => [p.id, 0]));
    const paid = { ...balances };
    const owed = { ...balances };
    let total = 0;
    for (const expense of expenses) {
        if (!(expense.payer in balances) || !Number.isSafeInteger(expense.cents) || expense.cents < 0)
            throw new Error('Invalid expense');
        let sum = 0;
        for (const [id, amount] of Object.entries(expense.shares)) {
            if (!(id in balances) || !Number.isSafeInteger(amount) || amount < 0)
                throw new Error('Invalid share');
            sum += amount;
            owed[id] += amount;
            balances[id] -= amount;
        }
        if (sum !== expense.cents)
            throw new Error('Shares must equal the expense');
        paid[expense.payer] += expense.cents;
        balances[expense.payer] += expense.cents;
        total += expense.cents;
    }
    const debtors = people.filter(p => balances[p.id] < 0).map(p => ({ id: p.id, left: -balances[p.id] })).sort((a, b) => b.left - a.left);
    const creditors = people.filter(p => balances[p.id] > 0).map(p => ({ id: p.id, left: balances[p.id] })).sort((a, b) => b.left - a.left);
    const transfers = [];
    let i = 0, j = 0;
    while (i < debtors.length && j < creditors.length) {
        const cents = Math.min(debtors[i].left, creditors[j].left);
        transfers.push({ from: debtors[i].id, to: creditors[j].id, cents });
        debtors[i].left -= cents;
        creditors[j].left -= cents;
        if (!debtors[i].left)
            i++;
        if (!creditors[j].left)
            j++;
    }
    return { total, paid, owed, balances, transfers };
}

