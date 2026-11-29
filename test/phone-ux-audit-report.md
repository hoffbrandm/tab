# Phone UX audit (WebKit 390×844 & 420×912)

Synthetic **local workbook** only. Red guide lines in captures = approximate notch (top) and home-indicator (bottom) zones when `env(safe-area-inset-*)` is zero in headless WebKit; on a real iPhone with `viewport-fit=cover`, shell/dock/sheet padding uses safe-area insets.

**Re-capture:** `node stage-site.mjs && PLAYWRIGHT_BROWSERS_PATH=.playwright node test/phone-ux-audit-capture.mjs`

| Area | Issue | Resolution in PR #68 | Needs Matthew |
| --- | --- | --- | --- |
| Global top bar | TAB / sync sit high when safe-area is 0 in browser preview | No CSS change (insets already on `.shell` / dock); verified layout on device relies on `env()` | Confirm full-screen PWA vs in-browser tab |
| Modal close (×) | 35×35 px hit target | **Fixed** → 44×44 px | — |
| Back ‹ (friend detail) | 36 px wide control | **Fixed** → 44×44 min grid | — |
| Tabs “Add friend” (top) | Small text-button padding | **Fixed** topbar + section **Add** rows → 44 px min height | — |
| Inventory quick say | Long placeholder clipped at 390 px (`3D printer filam…`) | **Fixed** shorter placeholder | — |
| Inventory actions row | “Smart understanding” squeezed beside Add item at 390–420 px | **Fixed** stack under 420 px, 44 px link target | — |
| Add item sheet | Stock field tight above sticky Save | **Fixed** extra scroll padding in `.sheet-scroll` | — |
| Inventory wording | “Check” vs search vs quick say can read as three inputs | — | Decide if search should merge with voice/quick row |
| Home empty state | Large gap before dock (expected) | — | — |
| Sign in / GitHub gate | Not re-audited in this pass | — | Optional pass if PWA entry changes |
| £100k (ani) screen | Dense controls; OK at 420 px in capture | — | Review copy for first-time users |
| Payslips year nav | OK tap targets on month nav | — | — |
| Dead ends | More → Sign out returns to gate (intended) | — | — |

Screenshots (after fixes): `artifacts/phone-ux-after/` in PR attachments.