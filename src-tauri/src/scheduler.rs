use std::collections::HashSet;
use std::thread;
use std::time::Duration;

use chrono::{Local, NaiveDate, NaiveDateTime, NaiveTime, TimeZone, Utc};
use tauri::{AppHandle, Manager};
use tauri_plugin_notification::NotificationExt;

use crate::model::{AppState, CalendarEvent};
use crate::{lock_store, store, AppStore};

/// If Pencilcase wakes up a little late (or a reminder was just created),
/// reminders up to this old are still worth showing. Anything older is quietly
/// retired so the user never gets a pile of stale notifications.
pub const GRACE_MS: i64 = 10 * 60 * 1000;
const POLL_INTERVAL: Duration = Duration::from_secs(10);

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Reminder {
    pub title: String,
    pub body: String,
}

/// Stable identity for a specific reminder. Editing the date, time or lead
/// time creates a new signature, which arms a fresh notification.
pub fn reminder_key(event: &CalendarEvent, minutes: i64) -> String {
    format!(
        "{}|{}|{}|{}",
        event.id, event.date, event.start_time, minutes
    )
}

/// UTC epoch milliseconds at which the reminder should fire, interpreted in
/// the Mac's current local time zone.
pub fn notify_epoch_ms(date: &str, start_time: &str, minutes: i64) -> Option<i64> {
    let day = NaiveDate::parse_from_str(date, "%Y-%m-%d").ok()?;
    let time = NaiveTime::parse_from_str(start_time, "%H:%M").ok()?;
    let naive = NaiveDateTime::new(day, time).checked_sub_signed(chrono::Duration::minutes(minutes))?;
    let local = Local.from_local_datetime(&naive).earliest()?;
    Some(local.timestamp_millis())
}

fn pretty_time(hhmm: &str) -> String {
    let Some((hour, minute)) = hhmm.split_once(':') else {
        return hhmm.to_string();
    };
    let (Ok(hour), Ok(minute)) = (hour.parse::<u32>(), minute.parse::<u32>()) else {
        return hhmm.to_string();
    };
    let suffix = if hour >= 12 { "PM" } else { "AM" };
    let hour12 = match hour % 12 {
        0 => 12,
        other => other,
    };
    format!("{hour12}:{minute:02} {suffix}")
}

pub fn reminder_copy(event: &CalendarEvent, minutes: i64) -> Reminder {
    let start = pretty_time(&event.start_time);
    let lead = if minutes == 0 {
        "Starting now".to_string()
    } else if minutes == 1440 {
        "Starts in 1 day".to_string()
    } else if minutes % 60 == 0 {
        format!("Starts in {} hours", minutes / 60)
    } else {
        format!("Starts in {minutes} min")
    };

    Reminder {
        title: format!("✏️ {}", event.title),
        body: format!("{lead} · {start}"),
    }
}

/// Finds every reminder that has come due, marks it as handled and returns
/// the ones that deserve a desktop notification right now.
///
/// Reminders that are stale, or that come due while reminders are paused, are
/// marked as handled without firing. Keys for deleted/edited events are pruned.
pub fn collect_due(
    state: &AppState,
    notified: &mut HashSet<String>,
    now_ms: i64,
) -> (Vec<Reminder>, bool) {
    let mut valid_keys = HashSet::new();
    let mut fired = Vec::new();
    let mut dirty = false;
    let enabled = state.settings.notifications_enabled;

    for event in &state.events {
        let Some(minutes) = event.reminder_minutes else {
            continue;
        };
        let key = reminder_key(event, minutes);
        valid_keys.insert(key.clone());

        let Some(notify_ms) = notify_epoch_ms(&event.date, &event.start_time, minutes) else {
            continue;
        };
        if now_ms < notify_ms || notified.contains(&key) {
            continue;
        }

        notified.insert(key);
        dirty = true;

        if enabled && now_ms - notify_ms <= GRACE_MS {
            fired.push(reminder_copy(event, minutes));
        }
    }

    let before = notified.len();
    notified.retain(|key| valid_keys.contains(key));
    if notified.len() != before {
        dirty = true;
    }

    (fired, dirty)
}

pub fn send_notification(app: &AppHandle, title: &str, body: &str) -> Result<(), String> {
    app.notification()
        .builder()
        .title(title)
        .body(body)
        .sound("default")
        .show()
        .map_err(|error| format!("Desktop notification failed: {error}"))
}

/// One scheduler pass: lock, work out what is due, save, unlock, notify.
pub fn tick(app: &AppHandle) -> Result<(), String> {
    let store_state = app.state::<AppStore>();
    let fired = {
        let mut guard = lock_store(&store_state);
        let store::Store {
            state,
            notified_keys,
        } = &mut *guard;
        let now_ms = Utc::now().timestamp_millis();
        let (fired, dirty) = collect_due(state, notified_keys, now_ms);
        if dirty {
            store::persist(app, &guard)?;
        }
        fired
    };

    for reminder in fired {
        if let Err(error) = send_notification(app, &reminder.title, &reminder.body) {
            eprintln!("[pencilcase] {error}");
        }
    }

    Ok(())
}

/// Reminders are checked every ten seconds while Pencilcase is running.
/// Closing the window tucks the app into the Dock and menu bar, so the cadence
/// continues until the user explicitly quits.
pub fn spawn(app: AppHandle) {
    thread::spawn(move || {
        thread::sleep(Duration::from_secs(3));
        loop {
            if let Err(error) = tick(&app) {
                eprintln!("[pencilcase] scheduler hiccup: {error}");
            }
            thread::sleep(POLL_INTERVAL);
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{AppState, CalendarEvent};

    fn event(id: &str, date: &str, start: &str, minutes: Option<i64>) -> CalendarEvent {
        CalendarEvent {
            id: id.into(),
            title: "Team sync".into(),
            date: date.into(),
            start_time: start.into(),
            reminder_minutes: minutes,
            ..Default::default()
        }
    }

    fn state_with(events: Vec<CalendarEvent>, enabled: bool) -> AppState {
        let mut state = AppState::default();
        state.events = events;
        state.settings.notifications_enabled = enabled;
        state
    }

    #[test]
    fn reminder_lead_time_is_subtracted_from_start() {
        let start = notify_epoch_ms("2026-12-18", "10:00", 0).unwrap();
        let quarter_hour = notify_epoch_ms("2026-12-18", "10:00", 15).unwrap();
        assert_eq!(start - quarter_hour, 15 * 60 * 1000);
    }

    #[test]
    fn invalid_dates_and_times_are_ignored() {
        assert!(notify_epoch_ms("not-a-date", "10:00", 0).is_none());
        assert!(notify_epoch_ms("2026-12-18", "25:99", 0).is_none());
    }

    #[test]
    fn fires_once_when_due() {
        let ev = event("e1", "2026-12-18", "10:00", Some(15));
        let notify = notify_epoch_ms(&ev.date, &ev.start_time, 15).unwrap();
        let state = state_with(vec![ev], true);
        let mut notified = HashSet::new();

        let (early, _) = collect_due(&state, &mut notified, notify - 1);
        assert!(early.is_empty());
        assert!(notified.is_empty());

        let (due, dirty) = collect_due(&state, &mut notified, notify + 500);
        assert!(dirty);
        assert_eq!(due.len(), 1);
        assert_eq!(due[0].title, "✏️ Team sync");
        assert_eq!(due[0].body, "Starts in 15 min · 10:00 AM");

        let (again, dirty) = collect_due(&state, &mut notified, notify + 1500);
        assert!(again.is_empty());
        assert!(!dirty);
    }

    #[test]
    fn at_start_copy_says_starting_now() {
        let ev = event("e2", "2026-12-18", "14:05", Some(0));
        let rem = reminder_copy(&ev, 0);
        assert_eq!(rem.body, "Starting now · 2:05 PM");
    }

    #[test]
    fn stale_reminders_are_retired_without_firing() {
        let ev = event("e3", "2026-12-18", "10:00", Some(0));
        let notify = notify_epoch_ms(&ev.date, &ev.start_time, 0).unwrap();
        let state = state_with(vec![ev], true);
        let mut notified = HashSet::new();

        let (fired, dirty) = collect_due(&state, &mut notified, notify + GRACE_MS + 1);
        assert!(fired.is_empty());
        assert!(dirty);
        assert_eq!(notified.len(), 1);
    }

    #[test]
    fn paused_reminders_do_not_fire_when_resumed() {
        let ev = event("e4", "2026-12-18", "10:00", Some(5));
        let notify = notify_epoch_ms(&ev.date, &ev.start_time, 5).unwrap();
        let paused = state_with(vec![ev.clone()], false);
        let mut notified = HashSet::new();

        let (fired, dirty) = collect_due(&paused, &mut notified, notify + 1000);
        assert!(fired.is_empty());
        assert!(dirty);

        let resumed = state_with(vec![ev], true);
        let (fired, _) = collect_due(&resumed, &mut notified, notify + 2000);
        assert!(fired.is_empty());
    }

    #[test]
    fn rescheduling_or_deleting_refreshes_keys() {
        let ev = event("e5", "2026-12-18", "10:00", Some(10));
        let notify = notify_epoch_ms(&ev.date, &ev.start_time, 10).unwrap();
        let mut notified = HashSet::new();
        let state = state_with(vec![ev], true);
        let (fired, _) = collect_due(&state, &mut notified, notify + 100);
        assert_eq!(fired.len(), 1);

        // Moving the event to a new time arms a brand-new reminder.
        let moved = event("e5", "2026-12-18", "11:00", Some(10));
        let mut state_moved = state_with(vec![moved], true);
        let moved_notify = notify_epoch_ms("2026-12-18", "11:00", 10).unwrap();
        let (fired, dirty) = collect_due(&state_moved, &mut notified, moved_notify + 100);
        assert!(dirty);
        assert_eq!(fired.len(), 1);

        // A second pass is quiet, and removing the event prunes its key.
        let (again, _) = collect_due(&state_moved, &mut notified, moved_notify + 200);
        assert!(again.is_empty());
        state_moved.events.clear();
        let (_, dirty) = collect_due(&state_moved, &mut notified, moved_notify + 300);
        assert!(dirty);
        assert!(notified.is_empty());
    }
}
