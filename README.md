![MakerWorld to Snapmaker U1](screenshots/logo.png)

# MakerWorld to Snapmaker U1

Convert MakerWorld and Bambu Studio 3MF projects into native Snapmaker U1 projects — directly from MakerWorld or from local files.

**Snapmaker Innovation Fund Winner**

MakerWorld to Snapmaker U1 has been selected as one of the winners of the **Snapmaker Innovation Fund**!

A huge thank you to everyone who has supported this project, shared feedback, reported issues and helped improve the extension.

This recognition shows what community-driven development can achieve. Your support has helped turn this project into a practical tool for Snapmaker U1 users, and I'm excited to keep improving it!

MakerWorld to Snapmaker U1 is a browser extension for Chrome, Chromium-based browsers and Firefox. It offers two ways to convert projects:

- **Direct MakerWorld conversion:** Convert print profiles directly on MakerWorld with a single click on a dedicated **"Convert to Snapmaker U1"** button.
- **Local 3MF conversion:** Convert existing MakerWorld or Bambu Studio 3MF files using drag & drop or the built-in file picker.


Instead of downloading a project, uploading it to an external converter and adjusting settings manually, simply click **Convert to Snapmaker U1**, open the generated project in **Snapmaker Orca** and start printing.

Additionally, you can now convert previously downloaded MakerWorld or Bambu Studio 3MF projects directly from the extension settings. Simply select a local `.3mf` file or drag & drop it into the converter — no need to visit MakerWorld again.

The converter preserves the creator's original print settings whenever possible and automatically applies only the changes required for Snapmaker Orca compatibility.

All conversion happens locally inside your browser.

- No cloud services
- No external converter
- No additional software
- No account required

---

## Direct MakerWorld Conversion

1. Open a MakerWorld model.
2. Select the desired print profile.
3. Click the **Snapmaker U1** button next to MakerWorld's printer and print color filters to activate U1 conversion mode. The standard MakerWorld action button changes to **Convert to Snapmaker U1**.
4. Click **Convert to Snapmaker U1**.
5. Open the generated `.3mf` project in Snapmaker Orca.
6. Review the project and start printing.

---

## MakerWorld Integration

![MakerWorld](screenshots/converter-button.png)

The extension integrates directly into MakerWorld and supports its redesigned printer and print color filter interface.

Converting a project is as simple as clicking **Convert to Snapmaker U1**. The converted project is downloaded automatically as a `.3mf` file with the `-U1` suffix and can be opened directly in Snapmaker Orca.

A dedicated **Snapmaker U1** button is displayed alongside MakerWorld's native filters and automatically adapts to the website's light and dark themes.

- Click **Snapmaker U1** to activate conversion mode. The button is highlighted in green and MakerWorld's printer filter automatically switches to all printers.
- Click **Snapmaker U1** again to deactivate conversion mode and restore your previous printer selection.
- Manually selecting a specific MakerWorld printer automatically deactivates conversion mode.
- Changing the print color filter or selecting a different print profile keeps conversion mode active.

The extension also retains compatibility with MakerWorld's previous printer carousel layout.

![Generated file](screenshots/3mf.png)

---

## Local 3MF Conversion

![Local 3MF Conversion](screenshots/local-conversion.png)

In addition to direct MakerWorld integration, the extension can convert existing local 3MF projects without visiting MakerWorld.

This is useful if you have already downloaded a project or have a compatible 3MF file exported from Bambu Studio.

### How to convert a local 3MF file

1. Click the **MakerWorld to Snapmaker U1** extension icon in your browser toolbar to open the converter settings.
2. Scroll down to the **Convert Local 3MF** section.
3. Drag & drop a `.3mf` file into the conversion area or click **Choose 3MF File**.
4. The extension automatically converts the project using your saved converter settings and selected printer profile.
5. The converted project is downloaded automatically with the `-U1.3mf` suffix.
6. Open the converted file in Snapmaker Orca or OrcaSlicer, review the settings and start printing.

### Features

- Supports compatible MakerWorld and Bambu Studio 3MF projects.
- Uses the same conversion engine as the direct MakerWorld integration.
- Applies your saved converter settings, including custom printer profiles.
- Supports drag & drop and manual file selection.
- Automatically downloads the converted project.
- Provides a detailed **Project Report** after successful conversion.
- Provides a detailed **Error Report** if conversion fails.
- All processing happens locally inside your browser. No files are uploaded to external servers.

> **Note:** Local conversion is intended for MakerWorld and Bambu Studio 3MF projects. Generic 3MF files from other applications are not guaranteed to be compatible.

---

## Why this extension?

MakerWorld print profiles are currently distributed as Bambu Studio project files. Snapmaker Orca can open these projects, but they often require manual adjustments before they are ready to print.

Some settings are not fully compatible and generate warnings when the project is opened. Fixing these warnings manually can reset other project settings to their defaults, making it difficult to preserve the creator's original print profile.

MakerWorld to Snapmaker U1 automates that process by preserving the original project wherever possible while applying only the compatibility changes required for Snapmaker Orca.

The goal is simple:

> Click **Convert to Snapmaker U1** on MakerWorld, open the generated project in Snapmaker Orca and start printing — while preserving the creator's original print settings whenever possible.

---

## Why use this extension?

✔ One-click conversion directly from MakerWorld

✔ Convert existing local MakerWorld and Bambu Studio 3MF files

✔ Preserves the creator's original print settings whenever possible

✔ Automatically fixes common Snapmaker Orca compatibility issues

✔ Automatically corrects plate positions in multi-plate MakerWorld projects

✔ Preserves source filament settings such as Maximum Volumetric Speed

✔ No uploads, external converters or additional software required

✔ Supports custom Snapmaker Orca and OrcaSlicer printer profiles

✔ Supports Snapmaker U1 0.2 mm, 0.4 mm, 0.6 mm and 0.8 mm nozzle configurations

---

## Features

### Preserve the original project

The converter automatically detects the original MakerWorld print profile and selects the matching Snapmaker U1 system profile for the selected target nozzle.

Compatible process settings are preserved automatically, allowing converted projects to stay as close as possible to the creator's original intent.

Process profiles are matched independently for supported **0.2 mm, 0.4 mm, 0.6 mm and 0.8 mm** Snapmaker U1 nozzle configurations.

The converter does not recreate print settings from scratch. Instead, it starts with the creator's original project and only modifies settings that are required for Snapmaker Orca compatibility.

---

### Automatic compatibility fixes

Several common compatibility issues are handled automatically.

- Automatically enables **Exclude Object** to keep Adaptive Bed Mesh and per-object features available.
- Automatically disables unwanted **Brim** generated by Snapmaker Orca.
- Automatically switches **Tree Support** to **Hybrid** whenever Adaptive Layer Height is detected.

These adjustments match the workflow many users perform manually after importing MakerWorld projects.

---

### Multi-plate project support

MakerWorld projects containing multiple build plates are automatically adjusted to the Snapmaker U1 plate layout.

The converter accounts for differences between the source printer's build-plate center and plate-grid spacing while preserving:

- The original arrangement of objects on each plate
- Object rotation and scale
- Object height and Z position
- The original separation between individual plates

Single-plate projects are left unchanged.

If a plate cannot be adjusted safely, the complete plate remains unchanged instead of moving only some of its objects.

---

### Filament setting preservation

Filament-specific project settings are preserved for each source filament whenever possible.

This includes settings such as **Maximum Volumetric Speed**, temperatures, cooling settings and other filament overrides stored inside the MakerWorld project.

This prevents preserved project filaments from silently falling back to unrelated Snapmaker Orca system values.

---

### Conversion error reporting

<img src="screenshots/error.png" alt="Conversion Error" width="650">

If a conversion fails, the extension displays a detailed error message directly inside MakerWorld instead of only reporting that the conversion failed.

The error panel includes:

- A unique error code
- The conversion stage where the error occurred
- A suggested action to help resolve the problem
- A one-click **Error Report** button that copies a complete diagnostic report to the clipboard

<img src="screenshots/report_copy.png" alt="Copied Error Report" width="650">

The copied report contains all technical information required for bug reports, making it much easier to identify and resolve conversion problems.

---

## Converter Settings

![Converter Settings](screenshots/settings1.png)

![Converter Settings](screenshots/settings2.png)

The extension includes several optional settings to customize the conversion process.

The settings page can be opened at any time by clicking the **MakerWorld to Snapmaker U1** extension icon in the browser toolbar.

### Print Profile Handling

- **Preserve source print profile** *(recommended)*

  Automatically detects the original print profile contained in the MakerWorld project and selects the closest matching Snapmaker U1 system profile for the selected target nozzle.

- **Force U1 print profile**

  Always use a specific Snapmaker U1 print profile as the conversion base. Available profiles are automatically filtered to match the nozzle size of the selected target printer profile.

### Custom U1 Printer Profiles

Import your own custom printer profiles from either Snapmaker Orca or regular OrcaSlicer.

Custom profiles based on the official **Snapmaker U1 0.2 mm, 0.4 mm, 0.6 mm or 0.8 mm** printer profiles are supported. The converter automatically detects the target nozzle from the U1 printer profile the custom profile inherits from and selects the corresponding process profile family.

This means the selected target printer profile determines the nozzle used for conversion — the nozzle is not taken from the original MakerWorld printer.

The converter stores Snapmaker Orca and OrcaSlicer profiles separately and uses the corresponding profile depending on whether Orca Compatibility is enabled.

Imported profiles are stored locally inside the browser and can be updated at any time by importing them again.

### Filament Preset Mode

Choose whether filament presets should be preserved whenever possible or converted to Generic material presets.

### Converted File Download Method

Start with **Standard**. If files get random names or lose the `.3mf` extension, try **Force filename (Chrome API)**. If your download manager reports filename conflicts, particularly with Free Download Manager, try **Native HTML download**.

The selected method applies to both MakerWorld downloads and **Convert Local 3MF** in the settings page. Save the setting before converting a local file.

![Available download methods, with all options shown](screenshots/download-methods.png)

*All three choices are shown for reference; the setting normally opens as a dropdown.*

- **Standard (default):** the normal browser download method; keep it when downloads already work correctly.
- **Force filename (Chrome API):** the existing filename workaround, including for reported IDM compatibility issues.
- **Native HTML download:** an alternative for filename-listener conflicts, including with FDM. Check the browser download list to confirm the file was saved.

**Compatibility and reporting details:** Standard uses `chrome.downloads.download()` without a filename listener; Force filename adds the existing `onDeterminingFilename` workaround. Native HTML uses a detached Blob link and normalizes invalid filename characters before clicking. Its `download` attribute suggests a filename rather than guaranteeing it. Both conversion entry points share the output-download workflow, retries and diagnostics; local conversions retain their existing input filename sanitization.

Existing installations with `forceDownloadFilename: true` retain **Force filename (Chrome API)**. A false or missing legacy setting uses **Standard**. An explicitly saved method takes precedence over the legacy setting. Firefox always uses its existing separate binary download pipeline, regardless of the Chromium preference.

Project and error reports identify the configured method and actual transport (`chrome-api`, `chrome-api-force`, `native-html`, or `firefox`). A forced API request may fall back to `chrome-api` if its temporary state cannot be stored. `filenameForced` only indicates that the existing filename listener applied its suggestion; native HTML never sets it.

Native reports use `status: initiated` and `success: null`: a click has no browser acceptance receipt. API reports use `status: accepted` and `success: true` after the API/filename-handler response. Neither status confirms completion on disk. Check the browser download list for completion and the actual filename.

---

## Installation

### Google Chrome (Recommended)

Install directly from the official Chrome Web Store:

[MakerWorld to Snapmaker U1 on Chrome Web Store](https://chromewebstore.google.com/detail/makerworld-to-snapmaker-u/nonnifmbllbihdjdcbcjdlffnggheien)

1. Click **Add to Chrome**.
2. Confirm the requested permissions.
3. Open MakerWorld and start converting projects.

Future updates are installed automatically through the Chrome Web Store.

No Developer Mode or manual installation is required.

### Microsoft Edge, Brave and other Chromium-based browsers

The extension can also be installed from the Chrome Web Store in compatible Chromium-based browsers.

1. Open the [Chrome Web Store listing](https://chromewebstore.google.com/detail/makerworld-to-snapmaker-u/nonnifmbllbihdjdcbcjdlffnggheien).
2. Allow extensions from other stores if your browser requires it.
3. Click **Add to Chrome** or the corresponding installation button.
4. Confirm the requested permissions.

Alternatively, use the manual installation method described below.

### Manual Installation (Development / Testing)

For developers, testers or users who prefer manual installation, browser-specific packages are available in the latest GitHub release.

1. Download `makerworld-to-snapmaker-u1-chrome-vX.X.X.zip` from the latest GitHub release.
2. Extract the ZIP archive.
3. Open your browser's extension management page:

   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`

4. Enable **Developer Mode**.
5. Click **Load unpacked**.
6. Select the extracted extension folder.

The extension can also be loaded directly from the repository source folder.

### Updating a Manually Installed Extension

When a new version is released:

1. Download the latest Chrome package from the GitHub Releases page.
2. Extract the ZIP archive.
3. Replace the existing extension files in your folder with the new version.
4. Open your browser's extension management page.
5. Click **Reload** for the MakerWorld to Snapmaker U1 extension.

Your existing converter settings and imported custom printer profiles are stored in the browser and will be preserved when updating the same extension installation.

**Note:** Extensions installed manually and extensions installed from the Chrome Web Store may use different extension IDs. Browser-stored settings and imported profiles are not automatically transferred between separate installations.

### Firefox

Install directly from Mozilla Add-ons:

[MakerWorld to Snapmaker U1 on Mozilla Add-ons](https://addons.mozilla.org/firefox/addon/makerworld-to-snapmaker-u1/)

1. Click **Add to Firefox**.
2. Confirm the requested permissions.

Future updates are installed automatically through the Firefox Add-ons store.

For development or temporary testing, the Firefox package can still be downloaded from the latest GitHub release and loaded temporarily through `about:debugging`.

---

## Browser Support

| Browser                       | Status                                  |
| ----------------------------- | --------------------------------------- |
| Google Chrome                 | ✅ Supported (Chrome Web Store)          |
| Microsoft Edge                | ✅ Supported (Chromium)                  |
| Brave                         | ✅ Supported (Chromium)                  |
| Other Chromium-based browsers | ✅ Expected to work                      |
| Mozilla Firefox               | ✅ Supported (Mozilla Add-ons)           |
| Safari                        | ❌ Not supported                         |

---

## FAQ

### Can I convert a 3MF file that I already downloaded?

Yes.

Open the extension settings by clicking the browser toolbar icon and scroll down to **Convert Local 3MF**.

You can drag & drop a compatible MakerWorld or Bambu Studio `.3mf` project or select it manually.

The extension uses your saved conversion settings and automatically downloads the converted project.

---

### Are my files uploaded?

No.

All conversion happens locally inside your browser.

The same local conversion engine is used in both Chrome/Chromium and Firefox.

---

### Do I need any additional software?

No.

The extension performs the conversion itself. No external converter or upload service is required.

---

### Can I use my own printer profile?

Yes.

Custom printer profiles from both Snapmaker Orca and OrcaSlicer can be imported directly from the Options page.

---

### Does the converter preserve the original settings?

The converter preserves the creator's original print settings whenever possible while automatically adjusting settings that are required for Snapmaker Orca compatibility.

---

## Development

The repository contains separate manifests for Chrome/Chromium and Firefox while sharing the same converter and extension source files.

On Windows, run:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

The build script validates that both browser manifests use the same version and generates:

```text
dist/
├── chrome/
├── firefox/
├── source/
├── makerworld-to-snapmaker-u1-chrome-vX.X.X.zip
├── makerworld-to-snapmaker-u1-firefox-vX.X.X.zip
└── makerworld-to-snapmaker-u1-source-vX.X.X.zip
```

The `dist` directory is generated locally and is excluded from Git.

---

## Result

The generated project opens as a normal Snapmaker Orca or Orca project and is ready for review before printing.

![Snapmaker Orca](screenshots/project.png)

![Orca](screenshots/orca.png)

---

## Support the Project

MakerWorld to Snapmaker U1 is developed and maintained in my free time and is available completely free of charge.

If you find the extension useful and would like to support its continued development, you can buy me a coffee. Any support is greatly appreciated, but never required.

<a href="https://www.buymeacoffee.com/dragon2203" target="_blank">
  <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="60">
</a>

---

## Credits

This project builds upon earlier community work.

Original Chrome extension:
- gwmeek

Original conversion engine:
- thadius83

Current architecture, parser engine, compatibility layer and ongoing development:
- Dragon2203

See `THIRD_PARTY_NOTICES.md` for complete attribution information.

---

## License

See:

- LICENSE
- LICENSE-POLYFORM
- THIRD_PARTY_NOTICES.md

---

## Disclaimer

Always review converted projects in Snapmaker Orca before printing.

Although the converter preserves projects as closely as possible, users remain responsible for verifying printer settings before starting a print.