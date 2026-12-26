// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Checked against:
//   Momentum mntm-012  lib/lfrfid/protocols/protocol_hid_generic.c
//                      lib/lfrfid/protocols/protocol_hid_ex_generic.c
//   Proxmark3 7e1e9959 client/src/cmdlfhid.c (CmdHIDClone)
//                      armsrc/lfops.c (CopyHIDtoT55x7)

#include "rfid_rodeo_hid.h"

bool rfid_rodeo_hid_raw(const uint8_t* data, size_t len, char* out, size_t out_size) {
    static const char hex[] = "0123456789abcdef";

    if(len != RFID_RODEO_HIDPROX_BYTES && len != RFID_RODEO_HIDEXT_BYTES) return false;
    if(out_size < len * 2 + 1) return false;

    // Proxmark picks the long card layout only when the value needs more than
    // 44 bits. The first 48 bits of a 92-bit frame are data[0..5].
    if(len == RFID_RODEO_HIDEXT_BYTES) {
        uint8_t high = 0;
        for(size_t i = 0; i < 6; i++) high |= data[i];
        if(high == 0) return false;
    }

    // Shifting right by 4 bits is one hex digit: a leading 0, and the last
    // (unused) digit dropped. The length stays even, which Proxmark requires.
    out[0] = '0';
    for(size_t i = 0; i < len * 2 - 1; i++) {
        uint8_t nibble = (i & 1u) ? (data[i / 2] & 0xFu) : (data[i / 2] >> 4);
        out[i + 1] = hex[nibble];
    }
    out[len * 2] = '\0';
    return true;
}

static bool rr_bit(const uint8_t* data, uint8_t index) {
    return (data[index / 8] >> (7 - index % 8)) & 1u;
}

uint8_t rfid_rodeo_hidprox_bits(const uint8_t data[RFID_RODEO_HIDPROX_BYTES]) {
    // A 1 in the first six bits is the start bit.
    for(uint8_t i = 0; i < 6; i++) {
        if(rr_bit(data, i)) return 44 - i - 1;
    }
    // Seventh bit clear: 37-bit card, which has no header.
    if(!rr_bit(data, 6)) return 37;
    // Standard header: the next 1 is the start bit. 26 bits is the shortest.
    for(uint8_t i = 7; i <= 17; i++) {
        if(rr_bit(data, i)) return 44 - i - 1;
    }
    return 0;
}
