// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Flipper HIDProx / HIDExt data -> Proxmark3 raw HID frame. No Flipper SDK
// types, so a host test can build this file.

#pragma once

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#define RFID_RODEO_HIDPROX_BYTES 6u // 44 bits, then 4 unused bits
#define RFID_RODEO_HIDEXT_BYTES 12u // 92 bits, then 4 unused bits

// Two hex digits per byte plus the terminator, for the longer of the two.
#define RFID_RODEO_HID_RAW_SIZE (RFID_RODEO_HIDEXT_BYTES * 2u + 1u)

// Writes the value for `lf hid clone -r` to `out`.
//
// The firmware keeps the whole frame as it is on the card (header, start bit
// and Wiegand bits), first bit in the top of data[0]. Proxmark takes the same
// frame as a number, so this moves it right by the 4 unused bits. No format is
// guessed and no parity is worked out.
//
// Returns false if `len` is not one of the two sizes, if `out` is too small,
// or if a HIDExt frame is so small that Proxmark would write a short card.
bool rfid_rodeo_hid_raw(const uint8_t* data, size_t len, char* out, size_t out_size);

// Number of Wiegand bits in a HIDProx frame, read from its header the way the
// firmware does it. 0 if the header does not say.
uint8_t rfid_rodeo_hidprox_bits(const uint8_t data[RFID_RODEO_HIDPROX_BYTES]);
