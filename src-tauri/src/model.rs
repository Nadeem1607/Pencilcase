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
    pub conversions: Vec<Conversion>,
    pub settings: Settings,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            version: 2,
            lists: Vec::new(),
            tasks: Vec::new(),
            events: Vec::new(),
            sheets: Vec::new(),
            entries: Vec::new(),
            conversions: Vec::new(),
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

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "lowercase")]
pub enum Recurrence {
    #[default]
    None,
    Daily,
    Weekly,
    Monthly,
    Yearly,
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
    pub recurrence: Recurrence,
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
            recurrence: Recurrence::None,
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
    pub currency: String,
    pub created_at: String,
}

impl Default for Sheet {
    fn default() -> Self {
        Self {
            id: String::new(),
            name: "New sheet".into(),
            emoji: "📒".into(),
            color: "mint".into(),
            currency: "USD".into(),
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
    pub conversion_id: Option<String>,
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
            conversion_id: None,
            created_at: String::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Conversion {
    pub id: String,
    pub date: String,
    pub from_sheet_id: String,
    pub to_sheet_id: String,
    pub from_currency: String,
    pub to_currency: String,
    pub from_amount: f64,
    pub to_amount: f64,
    pub rate: f64,
    pub rate_date: String,
    pub note: String,
    pub created_at: String,
}

impl Default for Conversion {
    fn default() -> Self {
        Self {
            id: String::new(),
            date: String::new(),
            from_sheet_id: String::new(),
            to_sheet_id: String::new(),
            from_currency: "USD".into(),
            to_currency: "USD".into(),
            from_amount: 0.0,
            to_amount: 0.0,
            rate: 1.0,
            rate_date: String::new(),
            note: "Wire transfer".into(),
            created_at: String::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub display_name: String,
    /// Only read from version 1 files so the old global currency can move onto
    /// existing sheets during migration. Never written back in version 2.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub currency: Option<String>,
    pub notifications_enabled: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            display_name: "friend".into(),
            currency: None,
            notifications_enabled: true,
        }
    }
}

fn clean_currency(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        None
    } else {
        Some(trimmed.to_uppercase())
    }
}

/// Keeps the store tidy even if a hand-edited JSON file or an older build
/// sends surprising values.
pub fn normalize(mut state: AppState) -> AppState {
    let was_legacy = state.version < 2;
    state.version = 2;

    let legacy_currency = state
        .settings
        .currency
        .as_deref()
        .and_then(clean_currency);
    state.settings.currency = None;

    for sheet in &mut state.sheets {
        sheet.currency = if was_legacy {
            legacy_currency
                .clone()
                .unwrap_or_else(|| "USD".into())
        } else {
            clean_currency(&sheet.currency).unwrap_or_else(|| "USD".into())
        };
    }

    for entry in &mut state.entries {
        if !entry.amount.is_finite() {
            entry.amount = 0.0;
        }
        entry.amount = entry.amount.abs().min(1_000_000_000_000.0);
        if entry.conversion_id.as_deref() == Some("") {
            entry.conversion_id = None;
        }
    }

    for conversion in &mut state.conversions {
        conversion.from_currency = clean_currency(&conversion.from_currency)
            .unwrap_or_else(|| "USD".into());
        conversion.to_currency =
            clean_currency(&conversion.to_currency).unwrap_or_else(|| "USD".into());
        if !conversion.from_amount.is_finite() {
            conversion.from_amount = 0.0;
        }
        conversion.from_amount = conversion.from_amount.abs().min(1_000_000_000_000.0);
        if !conversion.rate.is_finite() || conversion.rate <= 0.0 {
            conversion.rate = 1.0;
        }
        if !conversion.to_amount.is_finite() {
            conversion.to_amount = 0.0;
        }
        conversion.to_amount = conversion.to_amount.abs().min(1_000_000_000_000.0);
        if conversion.rate_date.trim().is_empty() {
            conversion.rate_date = conversion.date.clone();
        }
    }

    for event in &mut state.events {
        if let Some(minutes) = event.reminder_minutes {
            event.reminder_minutes = Some(minutes.clamp(0, 7 * 24 * 60));
        }
        if event.end_time.as_deref() == Some("") {
            event.end_time = None;
        }
    }

    if state.settings.display_name.trim().is_empty() {
        state.settings.display_name = "friend".into();
    }

    state
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn migrates_legacy_currency_onto_sheets_and_drops_it_from_settings() {
        let raw = r#"{
            "version": 1,
            "sheets": [{"id": "s1", "name": "Cash"}, {"id": "s2", "name": "Euro"}],
            "settings": {"displayName": "Ada", "currency": "inr", "notificationsEnabled": true}
        }"#;
        let parsed: AppState = serde_json::from_str(raw).unwrap();
        let state = normalize(parsed);
        assert_eq!(state.version, 2);
        assert_eq!(state.sheets[0].currency, "INR");
        assert_eq!(state.sheets[1].currency, "INR");
        assert!(state.settings.currency.is_none());
        let json = serde_json::to_string(&state).unwrap();
        assert!(!json.contains("\"currency\":null"));
    }

    #[test]
    fn keeps_explicit_v2_sheet_currencies() {
        let raw = r#"{
            "version": 2,
            "sheets": [{"id": "s1", "name": "Cash", "currency": "eur"}],
            "settings": {"displayName": "Ada", "notificationsEnabled": true}
        }"#;
        let state = normalize(serde_json::from_str::<AppState>(raw).unwrap());
        assert_eq!(state.sheets[0].currency, "EUR");
    }

    #[test]
    fn fresh_state_is_empty_with_no_global_currency() {
        let state = normalize(AppState::default());
        assert_eq!(state.version, 2);
        assert!(state.lists.is_empty());
        assert!(state.sheets.is_empty());
        assert!(state.conversions.is_empty());
        assert!(state.settings.currency.is_none());
    }
}
