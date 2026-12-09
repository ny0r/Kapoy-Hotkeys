# Kapoy Hotkeys

**Professional text expansion, customer-note management and annotation tools for Minted proof detail pages.**

![Version](https://img.shields.io/badge/version-6.8-informational) ![Platform](https://img.shields.io/badge/platform-Tampermonkey-informational) ![Updates](https://img.shields.io/badge/updates-GitHub-informational)

[Install Kapoy Hotkeys](https://raw.githubusercontent.com/ny0r/Kapoy-Hotkeys/main/Kapoy-Hotkeys.user.js) · [Changelog](CHANGELOG.md) · [Report an issue](https://github.com/ny0r/Kapoy-Hotkeys/issues)

An independent browser userscript designed to streamline repetitive proofing tasks. Not an official Minted product.

## Features

- **Text expansion:** Multi-letter triggers, aliases, optional prefixes, case-insensitive matching, and Tab, Space, Enter, Instant or custom activation.
- **Keyboard shortcuts:** Custom key combinations, quick-note palette, live suggestions and expansion undo/redo.
- **My Shortcuts:** Full-width searchable shortcut list with category filters, sorting, favorites and dedicated add/edit screens.
- **Vertical navigation:** Single-line labels, consistent SVG icons and theme-matched active-page highlights.
- **Compose:** Combine, reorder, review, copy or insert saved customer notes.
- **Annotations:** CSS-only display formatting and local keyword-based note suggestions.
- **Photo Tray:** Open the Minted customer photo tray in a new tab using the left navigation. No automatic photo requests or page modifications.
- **Library:** Bulk shortcut management, categories and selected exports.
- **Recovery:** Local snapshots, library restoration and workspace export.
- **Statistics:** Local expansion counts and estimated characters/time saved.
- **Backup / Import / Trash:** JSON backup, supported JSON/CSV/tab-separated text import and deleted-note recovery.
- **Appearance:** 33 dark gradient presets, favorites, live previews, custom colors, angle/intensity controls and theme JSON import/export. AMOLED Black is the default for new users.
- **Safety:** Emergency Safe Mode, configurable field access, local diagnostics and guarded event handling.

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) in a supported browser.
2. Open the [userscript installation link](https://raw.githubusercontent.com/ny0r/Kapoy-Hotkeys/main/Kapoy-Hotkeys.user.js).
3. Review the script and confirm installation.
4. Open or refresh the Minted proof item detail page.
5. Click the Kapoy Hotkeys launcher.

The script runs on the top-level page at `https://mbo.minted.com/mbo-proof-item-detail` only. Existing users should update their existing installation rather than uninstalling it. Export a backup before major changes.

## Quick start

1. Select **New shortcut** from the left navigation rail.
2. Choose **Text trigger** or **Keyboard shortcut**.
3. Set the trigger or key combination, activation method and customer note.
4. Save the shortcut. The workspace returns to **My Shortcuts**.
5. In an eligible Minted text box, type the trigger and use its configured activation method.

Example: assign `sp` to “I've corrected the spacing as requested.” with Tab activation. Type `sp` and press Tab.

Use **Test expansion** in the editor to try a shortcut without modifying a proof.

## Settings and safety

Open **Settings** for theme selection, font preferences, shortcut behavior, safety and software updates.

Under **Safety & performance**, choose one of three field access modes:

| Mode | Behavior |
| --- | --- |
| All editable text boxes (default) | Eligible text inputs, textareas and editable regions; no approval required |
| Approved field only | Restrict expansion to an explicitly approved selector |
| Likely note fields only | Heuristic filtering, optionally using a previously stored field selector |

Sensitive, disabled, read-only and unsupported fields are excluded by the script's filters. These filters are not a comprehensive security guarantee. Use an approved field for the strictest protection.

Emergency Safe Mode pauses script-driven insertion, annotation styling and in-app release checks. Tampermonkey's own update mechanism remains independent. CSS-only annotation formatting does not rewrite annotation text nodes.

## Updates

Kapoy checks the lightweight [release manifest](release.json) every 15 minutes while the proof page is visible, with a shared cache and best-effort cross-tab request coordination. Failed checks back off up to six hours. Manual checks are available from Settings → Software updates.

When a release is detected, click **Install now** to open the Tampermonkey installer, confirm the update if prompted, save ongoing work, then refresh the Minted page manually. A successful installed-version notification appears when the new script runs. No forced or periodic page reload is implemented.

Tampermonkey also checks its native update URL on its own schedule. Automatic installation depends on the user's extension settings. If the installer shows an older version, check the displayed version before confirming; a commit-specific raw installation link can avoid stale branch caches.

## Privacy and compatibility

Notes, preferences and usage statistics are stored locally through Tampermonkey. The script makes no direct Minted API requests and does not automatically submit notes. Its explicit automatic network request is limited to the public GitHub release manifest. Normal Minted validation or autosave may still occur when notes are inserted. Clipboard and export features are user-initiated.

Do not publish customer notes, proof data, credentials or exported workspace backups to this public repository. Obtain workplace authorization before using or distributing the script. Live compatibility with all Minted fields, browsers and future website changes is not guaranteed.

## Maintainer workflow

- Edit `Kapoy-Hotkeys.user.js` and increment `@version` for script releases.
- Keep the script name, namespace, update URL and download URL stable to preserve the installation identity.
- Update `release.json` with the same version and release notes, and update `CHANGELOG.md`.
- Run `node --check Kapoy-Hotkeys.user.js`, relevant logic tests and browser regression tests before distributing.
- Prefer publishing synchronized release files in one commit. README-only edits do not require a userscript version bump.

## Support

See the [changelog](CHANGELOG.md) for release history. Report issues with the installed version, browser and steps to reproduce, using anonymized screenshots without customer data.

## Reliability (6.7+)

Library edits are merged against the latest stored notes. Conflicting same-note edits retain the remote version and expose a local recovery draft in Recovery. This reduces stale-tab overwrites but is not an atomic storage transaction. Workspace exports include safety preferences; malformed notes can be exported from Recovery. Install Now adds a version and cache-busting query to the official script URL; verify the installer version before confirming.

Run `node tests/regression.mjs` from the repository root. GitHub Actions runs syntax and regression checks on main pushes and pull requests. Live Minted compatibility requires separate testing.

## Professional Workflow & Stability (6.8)

My Shortcuts includes Quick Copy, usage counts, recent/frequency sorting, debounced search, and arrow-key navigation within the list. Library includes Select visible, Clear selection, and bulk pin/unpin/category actions. Live suggestions support click or Alt+Down followed by arrows/Enter; unarmed suggestions do not take over normal Enter or arrow keys. Undo/redo checks the current field and value before restoring text. Theme rendering adjusts low-contrast gradient endpoints while retaining stored colors. Install Now uses a validated pinned script commit when provided by release metadata and otherwise uses the official cache-busting branch URL. Save active proof work and refresh manually after installation.

QA: `node tests/regression.mjs` runs syntax, merge, trigger, 1,000-shortcut and 33-theme checks. With Playwright and Chromium installed, `node tests/browser.mjs` exercises an offline simulated proof page (no real Minted requests). GitHub Actions runs both suites. Live authenticated Minted behavior is still a separate verification step.
