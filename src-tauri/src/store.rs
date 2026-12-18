use std::collections::HashSet;
use std::fs;
use std::path::PathBuf;

use chrono::Utc;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::model::{normalize, AppState};
use crate::seed;

/// Everything Pencilcase knows, in one local JSON file.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Store {
    pub state: AppState,
    /// Reminder signatures that have already been shown (or quietly skipped).
    /// Kept out of the frontend so it can never accidentally re-arm a reminder.
    pub notified_keys: HashSet<String>,
}

pub fn store_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|error| format!("Could not find the app data folder: {error}"))?;
    Ok(dir.join("pencilcase.json"))
}

pub fn persist(app: &AppHandle, store: &Store) -> Result<(), String> {
    let path = store_path(app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|error| format!("Could not create the data folder: {error}"))?;
    }

    let json = serde_json::to_string_pretty(store)
        .map_err(|error| format!("Could not wrap up your data: {error}"))?;

    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, json).map_err(|error| format!("Could not write your data: {error}"))?;
    fs::rename(&tmp, &path).map_err(|error| format!("Could not save your data: {error}"))?;
    Ok(())
}

/// Loads the local store. A missing file gets the friendly demo desk; a
/// corrupted file is set aside (never silently deleted) and replaced.
pub fn load_or_seed(app: &AppHandle) -> Store {
    if let Ok(path) = store_path(app) {
        if path.exists() {
            let parsed = fs::read_to_string(&path)
                .ok()
                .and_then(|raw| serde_json::from_str::<Store>(&raw).ok());

            match parsed {
                Some(mut store) => {
                    store.state = normalize(store.state);
                    return store;
                }
                None => {
                    let stamp = Utc::now().format("%Y%m%d-%H%M%S");
                    let backup = path.with_file_name(format!("pencilcase.corrupt-{stamp}.json"));
                    let _ = fs::rename(&path, backup);
                }
            }
        }
    }

    let store = Store {
        state: normalize(seed::demo_state()),
        notified_keys: HashSet::new(),
    };
    if let Err(error) = persist(app, &store) {
        eprintln!("[pencilcase] first save failed: {error}");
    }
    store
}
