use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AppState {
    pub version: u32,
    pub lists: Vec<TodoList>,
    pub tasks: Vec<Task>,
    pub events: Vec<CalendarEvent>,
    pub sheets: Vec<Sheet>,
    pub entries: Vec<Entry>,
    pub settings: Settings,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            version: 1,
            lists: Vec::new(),
            tasks: Vec::new(),
            events: Vec::new(),
            sheets: Vec::new(),
            entries: Vec::new(),
            settings: Settings::default(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct TodoList {
    pub id: String,
    pub name: String,
    pub emoji: String,
    pub color: String,
    pub created_at: String,
}

impl Default for TodoList {
    fn default() -> Self {
        Self {
            id: String::new(),
            name: "Untitled list".into(),
            emoji: "📝".into(),
            color: "yellow".into(),
            created_at: String::new(),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "lowercase")]
pub enum Priority {
    Low,
    #[default]
    Medium,
    High,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Task {
    pub id: String,
    pub list_id: String,
    pub title: String,
    pub notes: String,
    pub done: bool,
    pub due_date: Option<String>,
    pub priority: Priority,
    pub created_at: String,
    pub completed_at: Option<String>,
}

impl Default for Task {
    fn default() -> Self {
        Self {
            id: String::new(),
            list_id: String::new(),
            title: String::new(),
            notes: String::new(),
            done: false,
            due_date: None,
            priority: Priority::Medium,
            created_at: String::new(),
            completed_at: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct CalendarEvent {
    pub id: String,
    pub title: String,
    /// Local calendar day, formatted YYYY-MM-DD.
    pub date: String,
    /// Local time, formatted HH:MM (24-hour).
    pub start_time: String,
    pub end_time: Option<String>,
    pub notes: String,
    pub color: String,
    /// Minutes before the start time to notify. `None` disables reminders;
    /// `Some(0)` means "at the start time".
    pub reminder_minutes: Option<i64>,
    pub created_at: String,
}

impl Default for CalendarEvent {
    fn default() -> Self {
        Self {
            id: String::new(),
            title: String::new(),
            date: String::new(),
            start_time: "09:00".into(),
            end_time: None,
            notes: String::new(),
            color: "yellow".into(),
            reminder_minutes: None,
            created_at: String::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Sheet {
    pub id: String,
    pub name: String,
    pub emoji: String,
    pub color: String,
    pub created_at: String,
}

impl Default for Sheet {
    fn default() -> Self {
        Self {
            id: String::new(),
            name: "New sheet".into(),
            emoji: "📒".into(),
            color: "mint".into(),
            created_at: String::new(),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "lowercase")]
pub enum EntryKind {
    Income,
    #[default]
    Expense,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Entry {
    pub id: String,
    pub sheet_id: String,
    pub date: String,
    pub description: String,
    pub category: String,
    pub kind: EntryKind,
    /// Always stored as a positive number; `kind` decides the direction.
    pub amount: f64,
    pub created_at: String,
}

impl Default for Entry {
    fn default() -> Self {
        Self {
            id: String::new(),
            sheet_id: String::new(),
            date: String::new(),
            description: String::new(),
            category: String::new(),
            kind: EntryKind::Expense,
            amount: 0.0,
            created_at: String::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub display_name: String,
    pub currency: String,
    pub notifications_enabled: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            display_name: "friend".into(),
            currency: "USD".into(),
            notifications_enabled: true,
        }
    }
}

/// Keeps the store tidy even if a hand-edited JSON file or an older build
/// sends surprising values.
pub fn normalize(mut state: AppState) -> AppState {
    state.version = 1;

    for entry in &mut state.entries {
        if !entry.amount.is_finite() {
            entry.amount = 0.0;
        }
        entry.amount = entry.amount.abs().min(1_000_000_000_000.0);
    }

    for event in &mut state.events {
        if let Some(minutes) = event.reminder_minutes {
            event.reminder_minutes = Some(minutes.clamp(0, 7 * 24 * 60));
        }
        if event.end_time.as_deref() == Some("") {
            event.end_time = None;
        }
    }

    if state.settings.currency.trim().is_empty() {
        state.settings.currency = "USD".into();
    }
    if state.settings.display_name.trim().is_empty() {
        state.settings.display_name = "friend".into();
    }

    state
}
