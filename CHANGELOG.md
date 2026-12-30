# Changelog

All notable changes to this project will be documented in this file.

This project follows the principles of **Keep a Changelog** and uses **Semantic Versioning**.

## [1.11.0] - 2026-12-30

### Added

- Added support for editable Bambu Studio text objects in Snapmaker Orca.
- Added editable text conversion diagnostics to the Project Report and Error Report.

### Improved

- Improved preservation of text positioning, orientation, alignment and formatting when converting supported text objects.
- Added automatic depth correction for supported embedded text objects.
- Improved handling of shared text meshes across multiple build plates.
- Added fallback font metrics for unavailable fonts while preserving the original font names.
- Preserved original geometry and metadata when editable text conversion cannot be safely performed.

### Fixed

- Fixed editable text objects being imported as non-editable geometry in Snapmaker Orca (#14).
- Fixed Firefox download failures caused by invalid output filenames starting with a dot (#15).

---

## [1.10.2] - 2026-12-23

### Fixed

- Fixed missing Snapmaker U1 toggle buttons on MakerWorld model pages containing additional native filter dropdowns.
- Fixed U1 mode activation being blocked by unsuccessful native printer dropdown operations.

### Improved

- Improved MakerWorld printer filter detection to support layouts with more than two native filter dropdowns.
- Added a non-blocking activation fallback that allows U1 mode to activate even if the native printer filter cannot be reset to "All Printers".
- Improved restoration of the original printer selection after successful or partially completed native printer operations.
- Added dedicated UI diagnostics for fallback activation.
- Updated the MakerWorld UI Integration Adapter to v4.

---

## [1.10.1] - 2026-12-07

### Fixed

- Fixed Snapmaker U1 mode activation after MakerWorld changed its native printer dropdown from click-based to hover-based interaction.
- Fixed opening and closing of the native printer dropdown during automatic printer selection and restoration.

### Improved

- Added support for hover-based printer dropdowns while retaining click-based interaction as a fallback for compatibility.
- Improved native printer dropdown handling by re-evaluating the dropdown trigger before fallback operations.

---

## [1.10.0] - 2026-12-02

### Fixed
- Restored compatibility with MakerWorld's redesigned printer and print color filter interface.
- Fixed an extension context invalidation error during UI diagnostics.

### Improved
- Added a dedicated **Snapmaker U1** toggle button alongside MakerWorld's native filters, with automatic printer selection and restoration.
- Improved responsive layout and light/dark theme integration while retaining support for the previous printer carousel layout.
- Updated the MakerWorld UI Integration Adapter to v3 with expanded detection and diagnostic capabilities.
- Updated the README and screenshots to reflect the new MakerWorld interface.

## [1.9.0] - 2026-10-29

### Added
- Add a **Converted file download method** selector with Standard, Force filename (Chrome API), and Native HTML download. Native HTML avoids the filename-listener conflict with Free Download Manager while retaining the existing API implementations and Firefox pipeline.
- Apply the selected method to both MakerWorld and local 3MF conversions through a shared download, retry and diagnostic workflow.
- Preserve legacy filename-forcing preferences and report configured/actual download methods, distinguishing native initiation from API acceptance.

## [1.8.0] - 2026-10-24

### Added
- Added local 3MF conversion directly from the extension settings, allowing previously downloaded MakerWorld and Bambu Studio projects to be converted without visiting MakerWorld.
- Added drag & drop and file selection for local `.3mf` projects.
- Added automatic conversion and download of local projects using the existing converter engine and saved settings.
- Added support for custom Snapmaker Orca and OrcaSlicer printer profiles during local conversion.
- Added copyable Project Reports for successful local conversions and Error Reports for failed conversions.

### Improved
- Extended the existing conversion engine with an optional project report callback for local conversions.
- Improved error reports by including the conversion source and original filename when available.
- Added local file validation and dedicated status messages for local conversion.
- Reused the existing Chrome/Chromium and Firefox download pipelines for locally converted projects.

## [1.7.0] - 2026-09-27

### Added
- Added multi-nozzle process profile support for Snapmaker U1 **0.2 mm, 0.4 mm, 0.6 mm and 0.8 mm** nozzle configurations.
- Added dedicated Snapmaker U1 process profile families for 0.2 mm, 0.6 mm and 0.8 mm nozzles.
- Custom Snapmaker U1 and OrcaSlicer printer profiles now automatically determine the target nozzle size from their inherited U1 printer profile.
- Forced print profile selection now automatically shows the process profiles available for the selected target nozzle.

### Improved
- Improved source print profile detection to prioritize the project's active `print_settings_id` before `default_print_profile`.
- Improved Preserve mode with nozzle-specific layer-height matching and safe fallback profiles for each supported U1 nozzle size.
- Improved compatibility with the streamlined Snapmaker Orca 2.4 process profiles while retaining compatibility with older Snapmaker Orca versions.
- Improved process profile diagnostics with the detected target nozzle, nozzle source and selected process profile asset.

### Fixed
- Fixed converted projects potentially selecting the wrong U1 process profile when `default_print_profile` differed from the project's active print profile.
- Removed the remaining hard-coded 0.4 mm process profile fallback to prevent incorrect cross-nozzle profile selection.

## [1.6.2] - 2026-09-13

### Added
- Added an optional **Force converted download filename** compatibility setting for Chrome and other Chromium-based browsers.
- Added explicit filename forcing for converted downloads to work around cases where Chromium saves the generated project with a random filename or without the `.3mf` extension.

### Improved
- Improved converted-file download diagnostics to report whether filename forcing was enabled and applied.
- Clarified in the settings that filename forcing is only intended as a compatibility workaround and should remain disabled when downloads already work correctly.

## [1.6.1] - 2026-09-10

### Improved
- Added direct access to the converter settings by clicking the browser extension icon.

## [1.6.0] - 2026-09-10

### Fixed
- Restored MakerWorld downloads after MakerWorld changed the authenticated 3MF download request from `fetch` to `XMLHttpRequest`.
- Added XMLHttpRequest capture support while keeping the existing fetch capture as a fallback.
- Prevented stale or cancelled download responses from satisfying later conversion attempts.
- Improved MakerWorld download error handling with separate trigger, capture, HTTP, timeout and output-download error codes.
- Fixed the conversion error dropdown after MakerWorld changed the structure of its download menu.

### Improved
- Made MakerWorld download-dropdown detection more robust by relying on structure and geometry instead of translated text or generated CSS class names.
- Improved error reports with extension version, browser, capture transport, HTTP status and response type.
- Added capture information to the project report.
- Improved developer console output for successful XMLHttpRequest captures.

## [1.5.3] - 2026-08-06

### Added
- Added support for MakerWorld China (`makerworld.com.cn`).

## [1.5.2] - 2026-08-06

### Fixed
- Improved MakerWorld printer filter detection across different layouts, viewport sizes and responsive DOM variants.
- Fixed the Snapmaker U1 option not appearing when MakerWorld kept multiple printer carousels in the DOM.
- Fixed the visible MakerWorld primary action button not switching to the converter interface when hidden responsive button copies were present.
- Added a safe Swiper visibility repair fallback for cases where the U1 option is inserted but remains outside the visible printer list.

### Changed
- Expanded the MakerWorld UI integration report with printer carousel, primary button and visibility diagnostics.

## [1.5.1] - 2026-08-01

### Added
- Official extension logo

### Improved

- Improved download filename compatibility by automatically retrying downloads with a normalized filename if the browser rejects the original filename as invalid, while preserving the original filename whenever possible.
- Improved download diagnostics by recording both the original and normalized filename attempts in the Project Report and Error Report to simplify troubleshooting.

### Fixed

- Fixed converted file downloads failing for certain Unicode filenames that could be rejected by the browser as `Invalid filename`.

## [1.5.0] - 2026-07-29

### Added

- Added a built-in conversion error system with stable error codes and troubleshooting suggestions.
- Added an integrated error report that can be copied directly to the clipboard with a single click.
- Added detailed diagnostic reports in the browser console to simplify troubleshooting and bug reporting.

### Improved

- Improved conversion button alignment and text centering.
- Improved handling of repeated conversions by automatically closing open status panels before starting a new conversion.
- The original MakerWorld "Open in Bambu Studio" / "Download 3MF" button is now preserved and restored after each conversion.

### Fixed

- Fixed several button state restoration edge cases after completed conversions.
- Fixed multiple UI issues that could leave outdated status information visible after starting another conversion.

## [1.4.1] - 2026-07-23

### Improved

- Improved OrcaSlicer compatibility by automatically normalizing several required filament arrays.
- Improved compatibility with MakerWorld projects containing more than four filament slots.
- Improved handling of invalid `raft_first_layer_expansion` values by restoring the native U1 profile default.

### Fixed

- Fixed an OrcaSlicer crash caused by empty `filament_adaptive_volumetric_speed` entries.
- Fixed invalid project configuration warnings caused by inconsistent `filament_self_index` values.
- Fixed `filament_flush_temp` warnings shown when opening converted projects.
- Fixed negative `raft_first_layer_expansion` values causing compatibility warnings in Snapmaker Orca and OrcaSlicer.

## [1.4.0] - 2026-07-20

### Added

- Added optional OrcaSlicer compatibility mode.
- Added support for importing custom OrcaSlicer printer profiles.

### Improved

- Improved the converter settings page with a redesigned printer profile management section.

## [1.3.0] - 2026-07-18

### Added

- Added automatic positioning correction for multi-plate MakerWorld projects.
- Added automatic compensation for differences between the source printer and Snapmaker U1 build-plate centers and plate-grid spacing.
- Added multi-plate diagnostics to the converter report, including detected grid dimensions, adjusted and skipped plates, unresolved instances, center offset, grid difference and maximum movement.
- Added a converter option for enabling or disabling multi-plate positioning correction.

### Improved

- Improved preservation of filament-specific project settings for preserved source filaments.
- Improved handling of Bambu filament setting arrays that contain paired current and default values.
- Improved safety of multi-plate conversion by validating every instance before changing a plate.
- Multi-plate positioning now leaves an entire plate unchanged if any instance cannot be linked or positioned safely.
- Single-plate projects remain unchanged by the multi-plate positioning feature.

### Fixed

- Fixed **Maximum Volumetric Speed** and other per-filament settings being read from the wrong array position in some MakerWorld projects.
- Fixed preserved project filaments potentially receiving incorrect or unrelated filament values in Snapmaker Orca.
- Fixed objects from multi-plate MakerWorld projects appearing on incorrect plate positions after conversion to the Snapmaker U1 build-plate layout.

---

## [1.2.0] - 2026-07-14

### Improved

- Significantly improved conversion performance for large MakerWorld projects.
- Moved the reverse-engineering diagnostics behind the optional Deep Debug mode.
- Reduced ZIP generation time by using a more efficient compression level.
- Simplified and reorganized the converter report for improved readability.
- Added a detailed performance breakdown to help identify conversion bottlenecks.

### Changed

- Reverse-engineering diagnostics are now only executed when **Deep Debug Report** is enabled.
- Removed reverse-engineering-only information from the standard converter report.

---

## [1.1.1] - 2026-07-14

### Fixed

- Fixed 3MF download detection on non-English MakerWorld languages.
- Improved alignment of the conversion button content and loading icon.
- Replaced the misleading "select a print profile first" error with a more accurate 3MF download option error.

### Build

- Added README, changelog, license and third-party notice files to the generated browser packages.

### Documentation

- Added Chrome/Chromium update instructions to the README.

---

## [1.1.0] - 2026-07-12

### Added

* Official Mozilla Firefox support.
* Dedicated Firefox manifest and background-script configuration.
* Separate Chrome/Chromium and Firefox build packages.
* PowerShell build script for generating browser-specific release folders, release archives and Mozilla source packages.
* Firefox-compatible download pipeline for converted `.3mf` files.

### Improved

* Conversion success and failure states now remain visible until the user interacts with another MakerWorld element or starts another conversion.
* Download handling now waits for confirmation from the browser before displaying a successful conversion state.
* Improved cross-browser storage handling for Chrome, Chromium and Firefox.
* Improved Firefox compatibility for large binary `.3mf` projects and JSZip processing.
* Converter report now reads the installed extension version directly from the active browser manifest.
* Chrome and Firefox now use the same shared converter, content script and background code.
* Replaced all project-specific `innerHTML` usage with DOM API creation (`createElement`, `textContent`, `append`) to improve security and satisfy Firefox Add-on validation.

### Fixed

* Fixed Firefox failing to process binary project data across isolated JavaScript contexts.
* Fixed Firefox being unable to download Blob URLs created in the MakerWorld page context.
* Fixed Chrome being incorrectly detected as Firefox on browsers exposing a compatible `browser` namespace.
* Fixed the converter report displaying an outdated hard-coded version number.
* Removed the unused hard-coded converter status field.

---

## [1.0.0] - 2026-07-07

### Added

* Initial public release of the MakerWorld to Snapmaker U1 Chrome extension.
* Direct integration into MakerWorld through a dedicated Snapmaker U1 printer option.
* Local browser-based conversion without external services.
* Automatic print profile detection and matching to Snapmaker U1 system presets.
* Optional forced print profile selection.
* Filament preset modes (Preserve / Force Generic).
* Automatic filament mapping.
* Project parser for MakerWorld `.3mf` files.
* Compatibility layer for known Snapmaker Orca limitations.
* Metadata conversion and printer profile remapping.
* Detailed compatibility and conversion report.
* Configurable converter options page.

### Improved

* Modular converter architecture with dedicated parser, builder and compatibility modules.
* Improved preservation of compatible project settings.
* Better handling of multi-material projects and color painting.
* Improved print profile recognition.
* Improved compatibility with large MakerWorld projects.
* Improved download handling and browser integration.

### Fixed

* Correct handling of MakerWorld downloads across supported Chromium browsers.
* Improved compatibility with localized MakerWorld pages.
* Multiple compatibility fixes for Snapmaker Orca project conversion.
* Various stability, performance and reliability improvements.

---

Future releases will be documented here.
