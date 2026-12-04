# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added

- A composer for the GM, opened from the token controls or from a key you set in Configure Controls. The GM picks Participants, one characteristic Test and its difficulty, and adds an optional note.
- A Roll Request chat card with a Roll button per Participant. Rolls go through the `wfrp4e` system's own dialog and roll card, and the card shows each Participant's status and Outcome, how many succeeded, and when the Roll Request is Complete.
- Works under both the 4e and 5e Test Rules.

## [v0.3.0] - 2026-12-03

The module is being rebuilt. This version has no features yet.

### Changed

- **Breaking:** renamed the module from Ask A Roll (`askaroll`) to Ask for Rolls (`ask-for-rolls`). Foundry treats it as a new module: uninstall `askaroll`, then install and enable `ask-for-rolls`.
- **Breaking:** the module now requires Foundry VTT 14.

### Removed

- **Breaking:** all roll-request features, including the WFRP4e support. Roll requests are not implemented yet in the rebuilt module.
