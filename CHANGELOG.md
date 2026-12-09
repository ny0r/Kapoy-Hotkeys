# Changelog

## 6.8
- Safer undo and redo, opt-in suggestion keys and debounced matching
- Quick Copy, usage counts, recent sorting and bulk category tools
- Theme contrast, resilient update links and browser regression coverage
- Suggestions use click or Alt+Down to opt in to keyboard navigation; ordinary activation keys retain their normal behavior.
- Workspace theme contrast safeguards adjust rendered gradient endpoints when needed without overwriting saved colors.
- Version-specific installation links can use a validated script commit from the release manifest. No forced refreshes or additional automated Minted requests.
- Added offline Chromium fixture tests and 1,000-shortcut matching checks. Cross-tab merging remains best effort, not atomic.

## 6.7.1
- Add Photo Tray shortcut to the left navigation
- Open the Minted customer photo tray in a new tab only when clicked

## 6.7
- Safer cross-tab library merging and separate usage metadata
- Bounded trigger matching, safer insertion and import validation
- Refined workspace controls, cache-busting installer and persistent regression checks
- Concurrent same-note edits retain the remote version and save a local recovery draft. Coordination is best effort, not atomic.
- Workspace exports include safety preferences; malformed notes are quarantined for local recovery.
- No forced page refresh or additional Minted network requests.

## 6.6.8
- Make New shortcut use the same inactive navigation style as every other tool
- Keep gradient highlighting exclusive to the currently selected section

## 6.6.7
- Highlight the active left navigation item using the current theme
- Keep selection synchronized with shortcuts, editor, settings and recovery views
- Preserve the current view highlight when backup or import is cancelled

## 6.6.6
- Simplified settings with obsolete sidebar and focus controls removed
- Consolidated field protection, theme selection and recovery controls
- Kept full-width shortcut navigation, saved preferences and safety features
- Removed duplicate export and history links from Settings; use Recovery for full workspace export and library version restoration.
- Legacy appearance preferences remain stored; the theme collection is the primary appearance selector.

## 6.6.5
- Show full navigation labels on one line without ellipses
- Widen the vertical rail and retain readable labels on narrow screens

## 6.6.4
- Full-width My Shortcuts workspace with dedicated New Shortcut rail action
- Open add/edit forms only when needed, with a return-to-shortcuts action
- Keep existing tools, themes, storage and update safeguards

## 6.6.3
- Fix navigation rail width and restore the shortcut list layout
- Resolve legacy grid CSS conflicts across desktop and narrow layouts

## 6.6.2
- Move all nine footer tools into a vertical left navigation rail
- Keep navigation accessible when the shortcut sidebar is collapsed
- Retain a slim status footer and responsive editor layout

## 6.6.1
- Restore automatic trigger expansion across editable Minted text boxes
- Keep optional approved-field restrictions and emergency Safe Mode
- Support comment boxes, text inputs and editable regions without manual setup
- Existing V6.6 users migrate to All editable text boxes mode. Sensitive, unsupported, disabled and read-only fields remain excluded.

## 6.6
- Verified note-field allowlist and emergency safe mode
- CSS-only annotation formatting and indexed trigger matching
- Local diagnostics, guarded event handlers and restricted update networking
- Explicit field approval is required by default; use Settings → Safety & performance to select a field. Optional heuristic fallback is less safe.
- Safe Mode pauses script-driven insertion and update requests; native Tampermonkey updates are independent.
- CSS-only formatting does not rewrite annotation text nodes.

## 6.5
- 33 dark gradient themes with AMOLED Black for new users
- Live theme previews, favorites and custom gradient controls
- Local theme import/export and coordinated typography, icons and scrollbars
- Existing users keep their original appearance; new users default to AMOLED Black.

## 6.4.2
- Install now button in update notifications and the workspace banner
- One-click access to the official Tampermonkey installer
- Automatic updates and saved settings remain unchanged

## 6.4.1
- Updates are now visible inside the Kapoy workspace
- Dedicated update center with release notes and installation status
- Native Tampermonkey installation and optional installer fallback

## 6.4
- Fifteen-minute checks on visible proof pages, including startup and return-to-tab checks.
- Lightweight `release.json` metadata and shared Tampermonkey cache with a best-effort cross-tab request lease.
- Exponential retry backoff from 15 minutes up to six hours; manual checks can bypass the cooldown.
- Existing notifications, installed-version history and native automatic installation retained.

## 6.3.1
- Consistent action button spacing across the workspace.
- Professional note library action buttons now wrap with an 8px gap.

## 6.3
- Detect new releases every five minutes on visible Minted proof pages.
- Native Tampermonkey updates remain responsible for installing releases; no automatic redirect to GitHub.
- New-release launcher indicator, local detected/installed version history and installed-version changelog.
- Non-intrusive notifications and live refresh of software update details.
- Existing storage keys and page restrictions unchanged.

## 6.2
- Automatic GitHub release checks on Minted proof pages (six-hour interval).
- Pastel update notification, Update now installer link, and 24-hour per-version snooze.
- Installed-version notification for subsequent upgrades, manual checks and version details in Settings.
- Existing notes, settings and storage keys retained.
- New Tampermonkey network permission is limited to raw.githubusercontent.com; only public script metadata is used.

## 6.1.1
- GitHub installation and automatic update URLs.

## Publishing future versions
Increase `@version` in `Kapoy-Hotkeys.user.js` and replace the `// Release note:` lines in the metadata header with the new changes. Keep the script identity and update URLs stable. Update `release.json` with the same version and release notes, update this changelog and commit all release files to main. Tampermonkey controls installation timing and permission approval.
