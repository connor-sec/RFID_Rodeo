// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Host-side check of rfid_rodeo_hid.c. Not part of the FAP.
//
// The raw values are the examples in Proxmark's own `lf hid clone` help
// (client/src/cmdlfhid.c, commit 7e1e9959). The data bytes are the same frames
// the way Momentum mntm-012 stores them: first bit in the top of data[0].

#include "../rfid_rodeo_hid.h"

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int failed = 0;

static void check(const char* name, bool ok) {
    printf("%s %s\n", ok ? "ok" : "FAIL", name);
    if(!ok) failed = 1;
}

static void raw(const char* name, const uint8_t* data, size_t len, const char* want) {
    char got[RFID_RODEO_HID_RAW_SIZE] = "";
    bool ok = rfid_rodeo_hid_raw(data, len, got, sizeof(got)) && strcmp(got, want) == 0;
    check(name, ok);
    if(!ok) printf("     got %s want %s\n", got, want);
}

int main(void) {
    const uint8_t h10301[6] = {0x02, 0x00, 0x6E, 0xC0, 0xC8, 0x60};
    const uint8_t c1000[6] = {0x02, 0xE0, 0xEC, 0x00, 0xC8, 0x70};
    const uint8_t p10001[12] = {0x9E, 0, 0, 0, 0, 0, 0x1F, 0x07, 0x60, 0x64, 0x3C, 0x30};
    const uint8_t c1k48[12] = {0x9E, 0, 0, 0, 0, 0x14, 0x00, 0x07, 0x60, 0x00, 0xC8, 0x60};

    raw("26-bit H10301", h10301, 6, "002006ec0c86");
    raw("35-bit Corporate 1000", c1000, 6, "002e0ec00c87");
    raw("40-bit P10001", p10001, 12, "09e00000000001f0760643c3");
    raw("48-bit Corporate 1000", c1k48, 12, "09e000000001400076000c86");

    // The last 4 bits are not part of the frame; the firmware ignores them.
    const uint8_t spare[6] = {0x02, 0x00, 0x6E, 0xC0, 0xC8, 0x6F};
    raw("unused bits are dropped", spare, 6, "002006ec0c86");

    const uint8_t no_header[6] = {0x01, 0, 0, 0, 0, 0x10};
    const uint8_t blank[6] = {0x02, 0, 0, 0, 0, 0};
    check("length 26", rfid_rodeo_hidprox_bits(h10301) == 26);
    check("length 35", rfid_rodeo_hidprox_bits(c1000) == 35);
    check("length 37, no header", rfid_rodeo_hidprox_bits(no_header) == 37);
    check("length unknown", rfid_rodeo_hidprox_bits(blank) == 0);

    char out[RFID_RODEO_HID_RAW_SIZE];
    const uint8_t short_ext[12] = {0, 0, 0, 0, 0, 0, 0x20, 0x06, 0xEC, 0x0C, 0x86, 0};
    check("HIDExt that would be written short", !rfid_rodeo_hid_raw(short_ext, 12, out, sizeof(out)));
    check("wrong data length", !rfid_rodeo_hid_raw(h10301, 5, out, sizeof(out)));
    check("buffer too small", !rfid_rodeo_hid_raw(h10301, 6, out, 12));

    return failed ? EXIT_FAILURE : EXIT_SUCCESS;
}
