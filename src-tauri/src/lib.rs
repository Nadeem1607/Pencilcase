mod model;
mod scheduler;
mod seed;
mod store;

use std::sync::{Mutex, MutexGuard};

use tauri::image::Image;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, RunEvent, State, WindowEvent};

use crate::model::{normalize, AppState};
use crate::store::Store;

pub struct AppStore(pub Mutex<Store>);

pub fn lock_store(store: &AppStore) -> MutexGuard<'_, Store> {
    store.0.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

#[tauri::command]
fn load_state(store: State<'_, AppStore>) -> AppState {
    lock_store(&store).state.clone()
}

#[tauri::command]
fn save_state(state: AppState, store: State<'_, AppStore>, app: AppHandle) -> Result<(), String> {
    let mut guard = lock_store(&store);
    guard.state = normalize(state);
    store::persist(&app, &guard)
}

#[tauri::command]
fn reset_demo(store: State<'_, AppStore>, app: AppHandle) -> Result<AppState, String> {
    let mut guard = lock_store(&store);
    guard.state = normalize(seed::demo_state());
    guard.notified_keys.clear();
    store::persist(&app, &guard)?;
    Ok(guard.state.clone())
}

#[tauri::command]
fn test_notification(app: AppHandle, store: State<'_, AppStore>) -> Result<(), String> {
    let enabled = lock_store(&store).state.settings.notifications_enabled;
    if !enabled {
        return Err("Desktop reminders are switched off. Flip them on first.".into());
    }
    scheduler::send_notification(
        &app,
        "✏️ Pencilcase test",
        "Looking sharp! Desktop reminders are ready to roll.",
    )
}

#[tauri::command]
fn get_data_path(app: AppHandle) -> Result<String, String> {
    store::store_path(&app).map(|path| path.to_string_lossy().to_string())
}

#[tauri::command]
fn open_notification_settings() -> Result<(), String> {
    std::process::Command::new("open")
        .arg("x-apple.systempreferences:com.apple.Notifications-Settings.extension")
        .spawn()
        .map(|_| ())
        .map_err(|error| format!("Could not open System Settings: {error}"))
}

fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![
            load_state,
            save_state,
            reset_demo,
            test_notification,
            get_data_path,
            open_notification_settings
        ])
        .setup(|app| {
            let handle = app.handle().clone();

            let loaded = store::load_or_seed(&handle);
            app.manage(AppStore(Mutex::new(loaded)));

            if let Some(window) = app.get_webview_window("main") {
                let win = window.clone();
                window.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        // Red button tucks Pencilcase into the Dock so reminders keep ticking.
                        api.prevent_close();
                        let _ = win.hide();
                    }
                });
            }

            let open_item = MenuItem::with_id(app, "open", "Open Pencilcase", true, None::<&str>)?;
            let quit_item =
                MenuItem::with_id(app, "quit", "Quit Pencilcase", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open_item, &quit_item])?;

            let mut tray = TrayIconBuilder::with_id("pencilcase-tray")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .tooltip("Pencilcase — reminders are ticking")
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => show_main(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main(tray.app_handle());
                    }
                });

            if let Ok(icon) = Image::from_bytes(include_bytes!("../icons/tray.png")) {
                tray = tray.icon_templated(icon);
            }
            tray.build(app)?;

            scheduler::spawn(handle);
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building Pencilcase")
        .run(|app, event| {
            if let RunEvent::Reopen { .. } = event {
                show_main(app);
            }
        });
}
