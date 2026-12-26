// SPDX-License-Identifier: AGPL-3.0-or-later
#include "../rfid_rodeo_app.h"
#include "../rfid_rodeo_scene.h"

#define RFID_RODEO_LFRFID_FOLDER "/ext/lfrfid"
#define RFID_RODEO_FILE_EXTENSION ".rfid"

void rfid_rodeo_scene_file_select_on_enter(void* context) {
    RfidRodeoApp* app = context;

    DialogsFileBrowserOptions options;
    dialog_file_browser_set_basic_options(&options, RFID_RODEO_FILE_EXTENSION, NULL);
    options.base_path = RFID_RODEO_LFRFID_FOLDER;
    options.hide_ext = false;
    options.skip_assets = true;

    // Open on the last file picked, so that "Pick" and Back return to its
    // folder. The first launch starts at /ext/lfrfid.
    if(furi_string_empty(app->file_path)) {
        furi_string_set(app->file_path, RFID_RODEO_LFRFID_FOLDER);
    }

    bool selected =
        dialog_file_browser_show(app->dialogs, app->file_path, app->file_path, &options);

    if(!selected) {
        // No file chosen -> exit the app.
        //
        // On first launch this runs before view_dispatcher_run(). That is fine:
        // furi_event_loop_stop() sets a task notification flag, and
        // furi_event_loop_run() waits without clearing flags on entry, so the
        // stop stays pending and run() returns at once (checked in the mntm-012
        // source: gui/view_dispatcher.c, furi/core/event_loop.c). Bad USB's
        // file-select scene does the same.
        view_dispatcher_stop(app->view_dispatcher);
        return;
    }

    app->status = rfid_rodeo_parse_file(app);
    scene_manager_next_scene(app->scene_manager, RfidRodeoSceneResult);
}

bool rfid_rodeo_scene_file_select_on_event(void* context, SceneManagerEvent event) {
    UNUSED(context);
    UNUSED(event);
    return false;
}

void rfid_rodeo_scene_file_select_on_exit(void* context) {
    UNUSED(context);
}
