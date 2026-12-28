# RFID Rodeo

An offline, single-file HTML reference and calculator for Wiegand and smart-card (HID / Indala / TWIC / and related) bit formats. Runs entirely in your browser — no network, no dependencies, nothing leaves the page.

Maintained by [@connor-sec](https://github.com/connor-sec).

<p align="center">
    <img src="rfid-rodeo-logo.jpg" alt="RFID Rodeo" width="400">
</p>

<p align="center">
    <img src="rfid-rodeo-screenshot.png" alt="The H10301 calculator: facility 123 and card 4567 converted to a 26-bit frame, under a color-coded bit layout" width="800">
</p>

> **Download:** the latest single-file build is available from the [Releases](https://github.com/connor-sec/RFID_Rodeo/releases) page — one `.html` file, ready to open.

## Usage

Open `rfid-rodeo.html` (v1.6) in any modern browser. That's it — no install, no server.

The page carries a Content Security Policy that makes the browser enforce the offline promise: it refuses every network request the page could make, and runs only the scripts the page was built with. The one link in the footer still opens GitHub if you click it.

### Check your download

Releases after v1.5 include `SHA256SUMS.txt`. Put it in the same folder as the file you downloaded and run:

```bash
sha256sum -c SHA256SUMS.txt --ignore-missing
```

On Windows, run `Get-FileHash .\RFID-Rodeo-*.html` in PowerShell and compare the result with the line in `SHA256SUMS.txt`.

## Flipper Zero app

[`flipper/`](flipper/) is the on-device version. It opens a `.rfid` file saved on your Flipper and shows the matching Proxmark clone command. It works with `H10301`, `HIDProx` and `HIDExt` files, and is built for [Momentum](https://momentum-fw.dev/) firmware mntm-012. From v1.7, the version is in the file name, such as `rfid_rodeo_v1.7.fap`, so delete the old file from the SD card when you update. See its [README](flipper/README.md) for how to build and use it.

## ⚠️ Authorized use only — for security research and education

**Authorized use.** This is an offline reference and calculator. It transforms values you enter; it does not read, write, transmit, or clone any physical card by itself. Use it only within an expressly authorized and documented testing scope. Accessing, duplicating, or using access-control credentials without authorization may violate law, contract, or organizational policy — authorization can come from ownership or from explicit permission to test a credential owned by someone else, such as your employer.

**Accuracy and production safety.** Bit layouts and parity follow public specifications and, where a format's exact parity mask is not published, the standard leading-even / trailing-odd Wiegand convention. Some formats are approximations. Outputs may be incomplete or incorrect. Do not use calculated values for production access decisions, credential issuance, or system changes without independently verifying them against the relevant specification and real hardware.

**Warranty and trademarks.** Provided "as is", without warranty of any kind. This is not legal advice. Not affiliated with or endorsed by HID Global, Flipper Devices, the RFID Research Group / Proxmark3, or any other vendor or project; all product names and trademarks belong to their respective owners.

## Why this exists

I built this while working on-site with no internet access. I needed to check a few card formats, but with no connection I couldn't reach an archived copy of 0xFFFF's site, http://cardinfo.barkweb.com.au.

Stuck offline, I thought of Michael Bazzell's [local OSINT tools](https://inteltechniques.com/tools/index.html) — self-contained pages that run entirely on your own machine, not dependent on his website being up. His tools are normally online-only, but after his site was repeatedly hit by DDoS attacks, he took them offline and made downloadable copies available to anyone who purchased his book, OSINT Techniques — so customers would never have to depend on his site staying up. That's exactly the philosophy this project borrows.

I also didn't want to run into what's rumored to have happened to 0xFFFF. The rumor is that the site was taken offline because the expense of keeping it running became unsustainable. True or not, that possibility drove the point home: a resource this useful shouldn't hinge on someone footing a hosting bill forever. Making this a self-contained, offline file means it can't suffer the same fate.

The goal is simple: one fully offline HTML file you can keep on a laptop, a USB stick, or an SD card and open anywhere, anytime — internet or not.

## Features

* **80 card formats** with detailed bit-layout tables and a universal color key by field type.
* **Per-format verification status** — each format is badged **Verified** (field positions and parity checked against the Proxmark client reference), **Documented** (published layout, including a few non-linear layouts checked against the same reference), or **Reference** (shown for completeness, not computed).
* **Per-format calculator** — encode field values into a raw frame, or decode a raw hex frame (with parity checks). Invalid input, including values that do not fit the field or the frame, is rejected with a message. No truncated frame is emitted.
* **Compare two formats** side by side.
* **Identify a captured frame** — paste raw Wiegand bits, or hex plus a bit length. Hex without a length is tried at every width the digits can represent, and each width is labeled.
* **Value converter** — Hex / Dec / Bin (bidirectional) plus ASCII and Yubico modHex, with an optional zero-pad.
* **Flipper ↔ Proxmark tool** — add parity to go Flipper → Proxmark, or strip and verify parity to go Proxmark → Flipper (accepts hex or Wiegand binary in both directions). It also generates a copy-ready Proxmark clone command (e.g. `lf hid clone -w H10301 --fc 95 --cn 3405`). If Proxmark would not build the exact frame from the field values, the command sends the raw bits with `--bin` instead. Flipper `.rfid` export is **gated to protocols verified against the Flipper firmware** (currently HID H10301) — other formats show a clear note instead.

> **On "Proxmark" vs "Proxmark3":** the tool says "Proxmark" generically — the Proxmark5 is expected to share the same client commands, and the iCopy-XS (reverse-engineered by Lab401) already runs Proxmark under the hood, so the label isn't tied to one device.

## Acknowledgments & Credits

This project stands entirely on the shoulders of others.

### 🙏 0xFFFF — the original creator

The heart of this reference began with the extraordinary work of 0xFFFF on the now-deprecated site http://cardinfo.barkweb.com.au. That site was a genuine labor of love — painstakingly documenting card formats, bit layouts, field positions, and parity schemes that countless researchers, locksmiths, and hobbyists have relied on for years. It was the kind of resource that quietly makes an entire community better.

This local, offline page would not be possible without 0xFFFF. Many format tables and layouts here trace back to that foundational effort. Thank you, 0xFFFF, for the countless hours, the attention to detail, and the generosity of sharing it all freely. This is simply a humble attempt to keep that work alive and accessible now that the original site is gone — all credit for the groundwork belongs to you. 🫡

### ⚡ Iceman

A major shout-out to Iceman. Without his tireless work, research, and stewardship of the Proxmark3 / RFID Research Group ecosystem, RFID hacking simply would not be where it is today. The tools, the firmware, the documentation, the relentless reverse-engineering — the entire field owes him an enormous debt. Legend. ⚡

This project leans on that work directly: every format marked **Verified** has its field positions and parity transcribed and checked against the RFID Research Group (Iceman fork) Proxmark client, [`client/src/wiegand_formats.c`](https://github.com/RfidResearchGroup/proxmark3/blob/master/client/src/wiegand_formats.c) — which itself credits community references including cardinfo.barkweb.com.au and proxclone.com.

### 🎤 Langston Clements & Dan Goga

A huge shout-out to Langston Clements & Dan Goga for their excellent DEF CON talk, [Flipping Locks — Remote Badge Cloning with the Flipper Zero and More](https://www.youtube.com/watch?v=ro-EkKjj_wc). Their research into how the Flipper Zero handles (and drops) Wiegand parity directly inspired and informed the Flipper ↔ Proxmark parity tool built into this page. Thank you both for sharing your work with the community.

## Building

`rfid-rodeo.html` is built from [`src/`](src/), so edit the files there and not the page itself. The card formats are in [`src/formats.json`](src/formats.json). You need Node.js, and nothing else:

```bash
node build.mjs
```

In `formats.json`, `layout` lists the segments of the frame in order with their widths. In `fields`, `fixed`, `computed` and `parity`, bit positions count from 0. Formats shown only for reference have a `table`, whose positions count from 1: `"2:1-14"` writes 1 to 14 starting at bit 2, and `"1:*"` marks a parity bit.

To release, change `VERSION` in `build.mjs` and `fap_version` in `flipper/application.fam`, rebuild, update the version in the docs and in `tests/page.test.js`, and push a matching tag such as `v1.7`. GitHub then tests the page, builds the Flipper app, and drafts a release with both files and their checksums.

## Tests

The page itself stays one offline file with no runtime dependencies. `tests/` checks it against Wiegand frames packed by Proxmark3 `wiegand_formats.c` (RFID Research Group / Iceman, commit `7e1e9959`, 2026-12-26). It also checks that every clone command recreates the frame it is shown with, that the page matches `src/`, and that its Content Security Policy is intact.

```bash
cd tests && npm install && npm test
```

`tests/gen-vectors.js` rebuilds `tests/vectors.json` when a local packer binary is available (`HARNESS=/path/to/harness node gen-vectors.js`). `tests/harness.c` is that packer; its header says how to build it against a Proxmark3 checkout. The committed vectors are what `npm test` uses, so the check does not need Proxmark sources.

The Flipper app has its own tests in `flipper/tests/`. GitHub runs them, and builds the app, on every pull request that changes `flipper/`.

## License

Released under the [GNU Affero General Public License v3.0](https://github.com/connor-sec/RFID_Rodeo/blob/main/LICENSE) (AGPL-3.0).

This is a strong copyleft license: anyone who distributes this code or runs a modified version as a network/hosted service must make their complete source available under the same AGPL-3.0 terms. Copyright and license notices must be preserved.
