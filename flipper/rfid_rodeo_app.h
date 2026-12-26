// SPDX-License-Identifier: AGPL-3.0-or-later
//
// RFID Rodeo (Flipper app) - app-wide definitions.
// Derived from RFID Rodeo by connor-sec:
//   https://github.com/connor-sec/RFID_Rodeo  (v1.4, AGPL-3.0)
// See LICENSE note in this folder.

#pragma once

#include <furi.h>
#include <gui/gui.h>
#include <gui/view_dispatcher.h>
#include <gui/scene_manager.h>
#include <gui/modules/widget.h>
#include <dialogs/dialogs.h>
#include <storage/storage.h>
#include "rfid_rodeo_h10301.h"
#include "rfid_rodeo_hid.h"
#include "rfid_rodeo_scene.h"

// Scene ids (RfidRodeoScene*) come from RFID_RODEO_SCENE_LIST in
// rfid_rodeo_scene.h. That list is the only source of truth.

typedef enum {
    RfidRodeoViewWidget = 0, // shared widget for result + saved scenes
} RfidRodeoView;

// Custom events emitted by widget button callbacks
typedef enum {
    RfidRodeoEventSave = 0, // "Save" pressed on result screen
    RfidRodeoEventPick,     // "Pick file" pressed (go back to browser)
} RfidRodeoCustomEvent;

// ── Parse result ──────────────────────────────────────────────────────────────

typedef enum {
    RfidRodeoParseOk = 0,       // H10301, HIDProx or HIDExt, command built
    RfidRodeoParseUnsupported,  // valid file, any other Key type
    RfidRodeoParseBadFile,      // missing header, bad version, or wrong Data length
} RfidRodeoParseStatus;

#define RFID_RODEO_CMD_SIZE  96
#define RFID_RODEO_NAME_SIZE 64
#define RFID_RODEO_KEYT_SIZE 32

// ── Application struct ─────────────────────────────────────────────────────────

typedef struct {
    // GUI
    Gui*            gui;
    ViewDispatcher* view_dispatcher;
    SceneManager*   scene_manager;
    Widget*         widget;

    // Services
    DialogsApp*     dialogs;
    Storage*        storage;

    // Selected file path (full /ext/... path) returned by the browser
    FuriString*     file_path;

    // Parse results
    RfidRodeoParseStatus status;
    char     key_type[RFID_RODEO_KEYT_SIZE];
    char     key_name[RFID_RODEO_NAME_SIZE]; // file name without extension
    uint8_t  data[RFID_RODEO_HIDEXT_BYTES];  // Data bytes from the file
    bool     is_h10301;                      // fc, cn and frame are set
    uint8_t  fc;                             // facility code
    uint16_t cn;                             // card number
    uint32_t frame;                          // 26-bit Wiegand frame
    uint8_t  hid_bits;                       // HIDProx Wiegand length, 0 if unknown
    char     command[RFID_RODEO_CMD_SIZE];   // Proxmark clone command

    // Scrollable text buffer for the result/saved widget
    FuriString* text;
} RfidRodeoApp;

// Implemented in rfid_rodeo_parse.c. The frame function is declared by
// rfid_rodeo_h10301.h (no Flipper types, so the host test can build it).
RfidRodeoParseStatus rfid_rodeo_parse_file(RfidRodeoApp* app);

// Implemented in rfid_rodeo_scene.c
const SceneManagerHandlers* rfid_rodeo_get_scene_handlers(void);
