mod model;
mod scheduler;
mod store;

use std::sync::{Mutex, MutexGuard};

#[cfg(desktop)]
use tauri::image::Image;
#[cfg(desktop)]
use tauri::menu::{Menu, MenuItem};
#[cfg(desktop)]
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, State};
#[cfg(desktop)]
use tauri::WindowEvent;
#[cfg(target_os = "macos")]
use tauri::RunEvent;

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
fn test_notification(app: AppHandle, store: State<'_, AppStore>) -> Result<(), String> {
    let enabled = lock_store(&store).state.settings.notifications_enabled;
    if !enabled {
        return Err("Reminders are switched off. Flip them on first.".into());
    }
    scheduler::send_notification(
        &app,
        "✏️ Pencilcase test",
        "Looking sharp! Reminders are ready to roll.",
    )
}

#[tauri::command]
fn get_data_path(app: AppHandle) -> Result<String, String> {
    store::store_path(&app).map(|path| path.to_string_lossy().to_string())
}

#[cfg(target_os = "macos")]
#[tauri::command]
fn open_notification_settings() -> Result<(), String> {
    std::process::Command::new("open")
        .arg("x-apple.systempreferences:com.apple.Notifications-Settings.extension")
        .spawn()
        .map(|_| ())
        .map_err(|error| format!("Could not open notification settings: {error}"))
}

#[cfg(target_os = "windows")]
#[tauri::command]
fn open_notification_settings() -> Result<(), String> {
    std::process::Command::new("cmd")
        .args(["/C", "start", "", "ms-settings:notifications"])
        .spawn()
        .map(|_| ())
        .map_err(|error| format!("Could not open notification settings: {error}"))
}

#[cfg(target_os = "linux")]
#[tauri::command]
fn open_notification_settings() -> Result<(), String> {
    std::process::Command::new("gnome-control-center")
        .arg("notifications")
        .spawn()
        .or_else(|_| {
            std::process::Command::new("systemsettings5")
                .arg("kcm_notifications")
                .spawn()
        })
        .map(|_| ())
        .map_err(|error| format!("Could not open notification settings: {error}"))
}

#[cfg(not(any(target_os = "macos", target_os = "windows", target_os = "linux")))]
#[tauri::command]
fn open_notification_settings() -> Result<(), String> {
    Err("Open your system settings and choose Pencilcase to manage notification permissions.".into())
}

#[cfg(desktop)]
fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_http::init())
        .invoke_handler(tauri::generate_handler![
            load_state,
            save_state,
            test_notification,
            get_data_path,
            open_notification_settings
        ])
        .setup(|app| {
            let handle = app.handle().clone();

            let loaded = store::load_or_default(&handle);
            app.manage(AppStore(Mutex::new(loaded)));

            #[cfg(desktop)]
            {
                let open_item =
                    MenuItem::with_id(app, "open", "Open Pencilcase", true, None::<&str>)?;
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
                    #[cfg(target_os = "macos")]
                    {
                        tray = tray.icon_templated(icon);
                    }
                    #[cfg(not(target_os = "macos"))]
                    {
                        tray = tray.icon(icon);
                    }
                }
                let tray_available = match tray.build(app) {
                    Ok(_) => true,
                    Err(error) => {
                        eprintln!("[pencilcase] tray unavailable: {error}");
                        false
                    }
                };

                if let Some(window) = app.get_webview_window("main") {
                    let win = window.clone();
                    window.on_window_event(move |event| {
                        if let WindowEvent::CloseRequested { api, .. } = event {
                            if tray_available {
                                // Closing hides the window so reminders keep ticking.
                                api.prevent_close();
                                let _ = win.hide();
                            }
                        }
                    });
                }
            }

            scheduler::spawn(handle);
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building Pencilcase")
        .run(|app, event| {
            #[cfg(target_os = "macos")]
            if let RunEvent::Reopen { .. } = event {
                show_main(app);
            }
            #[cfg(not(target_os = "macos"))]
            {
                let _ = (app, event);
            }
        });
}
