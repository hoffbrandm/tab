# Tab-wide Save audit (WebKit 390×844)

Run: `PLAYWRIGHT_BROWSERS_PATH=.playwright node stage-site.mjs && PLAYWRIGHT_BROWSERS_PATH=.playwright node --test test/sheet-save-e2e.test.mjs`

Last run on this branch:

| Sheet / form | Form id | Verdict |
| --- | --- | --- |
| Friend | `friend-form` | pass |
| Expense transaction | `transaction-form` | pass |
| Repayment transaction | `transaction-form` | pass |
| Person (More) | `person-form` | pass |
| Monthly | `monthly-form` | pass |
| Weekly rule | `weekly-rule-form` | pass |
| Weekly extra | `weekly-extra-form` | pass |
| Home card (inline) | `home-card-form` | pass |
| Card | `card-form` | pass |
| Card subscription | `sub-form` | pass |
| Pending charge | `pending-form` | pass |
| Per diem | `per-diem-form` | pass |
| Payslip category | `payslip-category-form` | pass |
| Payslip | `payslip-form` | pass |
| Planned one-off | `oneoff-form` | pass |
| Exception | `exception-form` | pass |
| Set-aside | `setaside-form` | pass |
| From savings | `fromsavings-form` | pass |
| Annual bill | `annual-form` | pass |
| Pot | `pot-form` | pass |
| Pension | `pension-form` | pass |
| Pension value | `pension-value-form` | pass |
| Donation | `donation-form` | pass |
| Inventory item (add) | `inv-item-form` | pass |
| Inventory room | `inv-place-form` | pass (returns to locations manager) |
| Inventory box | `inv-container-form` | pass (returns to locations manager) |
| Locations manager Done | `inv-locations-form` | pass (`modal-close`) |
| Inventory AI settings | `inv-ai-settings-form` | pass |
| Inventory item (edit) | `inv-item-form` | pass |

Assertions per test: sticky save submits, modal closes (or expected sub-flow), `body` scroll lock clears, persisted data in memory store.