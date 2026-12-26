# RFID Rodeo (Flipper Zero app)

On-device Flipper → Proxmark3 converter. Reads a saved Flipper RFID dump
(`.rfid`) and prints the equivalent Proxmark3 clone command.

Built for [Momentum](https://momentum-fw.dev/) firmware **mntm-012**, not stock
Flipper firmware. See [Firmware](#firmware) below.

This is the on-device counterpart to the host-side
[RFID Rodeo](../README.md) Wiegand parity calculator, in the same repository. The web tool transforms typed values; this app reads a file the
Flipper already saved and does the same math on-device.

## Scope

| Flipper key type | Data | Command |
| --- | --- | --- |
| `H10301` (26-bit) | 3 bytes | `lf hid clone -w H10301 --fc <FC> --cn <CN>` |
| `HIDProx` (other HID cards, up to 43 bits) | 6 bytes | `lf hid clone -r <raw>` |
| `HIDExt` (long HID cards) | 12 bytes | `lf hid clone -r <raw>` |

For `HIDProx` and `HIDExt` the Flipper stores the whole frame, so the command
copies it as it is. The app does not guess the card format or show an FC and CN
for them.

Any other key type (EM4100, Indala26, AWID, Pyramid, ...) is reported as
unsupported rather than guessed, because those formats store their credential
data differently on disk.

## Flow

1. **Pick file** — a file browser opens on `/ext/lfrfid`, filtered to `.rfid`.
   Later picks start from the last file chosen.
2. **Result** — the file is parsed with the firmware `flipper_format` API.
   It must be a Flipper RFID key file: header `Filetype: Flipper RFID key`
   and `Version: 1`.
   - `Key type == H10301` and `Data` is exactly 3 bytes: shows file name, key
     type, FC, CN, the raw 3-byte payload, the 26-bit Wiegand frame hex, and
     the command `lf hid clone -w H10301 --fc <FC> --cn <CN>`.
   - A shorter or longer `Data` field is rejected. The app does not keep the
     first 3 bytes of a longer field.
   - `Key type` is `HIDProx` (6 bytes) or `HIDExt` (12 bytes): shows file name,
     key type, the card length when the header gives it, and the command
     `lf hid clone -r <raw>`.
   - Any other key type: "Unsupported key type".
   - `Left = Pick` returns to the browser. `Right = Save`
     when there is a command.
3. **Saved** — writes the command under `/ext/apps_data/rfid_rodeo/`. The file
   name is the path relative to `/ext/lfrfid` (slashes become underscores), so
   `Office/card.rfid` and `Home/card.rfid` do not overwrite each other. If
   that name already exists, a numeric suffix is added (`card1.txt`,
   `card2.txt`, ...) instead of truncating the existing file. `Back` returns
   to the browser.

## H10301 math

```
FC = data[0]                       (0-255)
CN = (data[1] << 8) | data[2]      (0-65535)
```

26-bit Wiegand frame (MSB-first, packed into 7 hex nibbles):
- bit 0: even parity over data bits 1-12 (FC[8] + top 4 bits of CN)
- bits 1-8: FC
- bits 9-24: CN
- bit 25: odd parity over data bits 13-24 (bottom 12 bits of CN)

Worked examples:
- FC=167, CN=34052 → payload `A7 85 04`, frame `14F0A08`,
  `lf hid clone -w H10301 --fc 167 --cn 34052`
- FC=170, CN=43690 → payload `AA AA AA`

## Firmware

This app targets Momentum **mntm-012** (mainline stable):

- https://momentum-fw.dev/releases/mntm-012
- https://github.com/Next-Flip/Momentum-Firmware/releases/tag/mntm-012

Copy this `flipper` folder into a Momentum tree at `applications_user/rfid_rodeo`.

## Build

From the root of a full Momentum **mntm-012** firmware tree:

```
./fbt fap_rfid_rodeo
```

With the default compact config the FAP is
`build/f7-firmware-C/.extapps/rfid_rodeo.fap`.
Those paths are for a Momentum firmware tree, not a stock Flipper checkout
and not a standalone ufbt build.

### Optional: ufbt

[ufbt](https://pypi.org/project/ufbt/) can build this app without the rest of
the firmware tree. This uses the SDK attached to Momentum's mntm-012 release:

```
python3 -m pip install --upgrade ufbt
ufbt update --hw-target f7 --url https://github.com/Next-Flip/Momentum-Firmware/releases/download/mntm-012/flipper-z-f7-sdk-mntm-012.zip
ufbt
```

The FAP is written to `dist/rfid_rodeo.fap`. The Flipper app workflow
does the same on every pull request that changes this folder.

## Host test

The conversions have no Flipper dependency. From this directory:

```
gcc -std=c11 -Wall -Wextra -Werror -o test_h10301 tests/test_h10301.c rfid_rodeo_h10301.c
./test_h10301
gcc -std=c11 -Wall -Wextra -Werror -o test_hid tests/test_hid.c rfid_rodeo_hid.c
./test_hid
```

The tests are not linked into the FAP (`application.fam` lists the app
sources explicitly).

## License

AGPL-3.0-or-later. Derived from connor-sec/RFID_Rodeo (v1.4, AGPL-3.0).
The full license text is in `LICENSE`. Attribution is in `LICENSE.md`.
