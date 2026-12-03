# Kapoy Hotkeys

Professional text expander for Minted proof item detail pages.

## Installation

Install Tampermonkey, then open the [official installation link](https://raw.githubusercontent.com/ny0r/Kapoy-Hotkeys/main/Kapoy-Hotkeys.user.js). Review the script and confirm installation. Existing users should export a backup and update their existing installation rather than deleting it.

## Automatic updates

Tampermonkey checks the script's `@updateURL` on its configured schedule. To publish an update, edit `Kapoy-Hotkeys.user.js`, increase `@version`, validate the JavaScript with `node --check Kapoy-Hotkeys.user.js`, and commit to `main`. Keep `@name`, `@namespace`, `@updateURL`, and `@downloadURL` unchanged. Users must enable automatic updates; delivery is not instantaneous.

## Privacy

Notes and settings are stored locally by Tampermonkey. Do not commit exported notes, customer information, or credentials. The script is restricted to the Minted proof item detail page. It does not automatically submit notes.
