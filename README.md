# Bill Table

An offline group bill splitter written in plain JavaScript.

## Open the app

Double-click **index.html**. Keep it in the same folder as **app.js**, **calculate.js**, and **styles.css**. No installation or terminal commands are needed.

## Use

The calculator starts with example entries. Select **Clear calculator** to start fresh. Add people and expenses, choose who paid, and select equal splits or exact amounts for each person.

The live receipt shows who pays whom after combining all expenses. Use **Share** beside a person for their itemized receipt, or **Share receipt** for the full group receipt. Sharing availability depends on the browser. A selectable text fallback is provided when sharing and clipboard access are unavailable. **Print** prints the group receipt.

Entries exist only in memory and clear when the page closes or reloads. Currency selection changes the displayed unit without converting amounts.

## Files

- `index.html` contains the page structure.
- `styles.css` contains responsive and print styles.
- `calculate.js` contains split and settlement calculations using integer cents.
- `app.js` contains the interface and receipt sharing.
