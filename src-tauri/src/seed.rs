use chrono::{Datelike, Duration, Local, NaiveDate, Timelike};

use crate::model::*;

fn day(today: NaiveDate, offset: i64) -> String {
    (today + Duration::days(offset))
        .format("%Y-%m-%d")
        .to_string()
}

fn this_month_day(today: NaiveDate, wanted: u32) -> String {
    let d = wanted.min(today.day()).max(1);
    today.with_day(d).unwrap_or(today).format("%Y-%m-%d").to_string()
}

fn task(
    id: &str,
    list_id: &str,
    title: &str,
    notes: &str,
    due_date: Option<String>,
    priority: Priority,
    done: bool,
    now_iso: &str,
) -> Task {
    Task {
        id: id.into(),
        list_id: list_id.into(),
        title: title.into(),
        notes: notes.into(),
        done,
        due_date,
        priority,
        created_at: now_iso.into(),
        completed_at: done.then(|| now_iso.to_string()),
    }
}

fn event(
    id: &str,
    title: &str,
    date: String,
    start_time: &str,
    end_time: &str,
    notes: &str,
    color: &str,
    reminder_minutes: Option<i64>,
    now_iso: &str,
) -> CalendarEvent {
    CalendarEvent {
        id: id.into(),
        title: title.into(),
        date,
        start_time: start_time.into(),
        end_time: Some(end_time.into()),
        notes: notes.into(),
        color: color.into(),
        reminder_minutes,
        created_at: now_iso.into(),
    }
}

fn entry(
    id: &str,
    sheet_id: &str,
    date: String,
    description: &str,
    category: &str,
    kind: EntryKind,
    amount: f64,
    now_iso: &str,
) -> Entry {
    Entry {
        id: id.into(),
        sheet_id: sheet_id.into(),
        date,
        description: description.into(),
        category: category.into(),
        kind,
        amount,
        created_at: now_iso.into(),
    }
}

/// A friendly starter desk: a few lists, plans and sample pennies so the app
/// never opens as a blank page. Everything can be edited or erased in Settings.
pub fn demo_state() -> AppState {
    let now = Local::now();
    let today = now.date_naive();
    let now_iso = now.to_rfc3339();
    let today_key = today.format("%Y-%m-%d").to_string();
    let tomorrow_key = day(today, 1);

    let lists = vec![
        TodoList {
            id: "list-today".into(),
            name: "Today's mission".into(),
            emoji: "🚀".into(),
            color: "yellow".into(),
            created_at: now_iso.clone(),
        },
        TodoList {
            id: "list-home".into(),
            name: "Around the house".into(),
            emoji: "🪴".into(),
            color: "mint".into(),
            created_at: now_iso.clone(),
        },
        TodoList {
            id: "list-ideas".into(),
            name: "Big ideas".into(),
            emoji: "💡".into(),
            color: "lavender".into(),
            created_at: now_iso.clone(),
        },
    ];

    let tasks = vec![
        task(
            "task-sketch-week",
            "list-today",
            "Sketch the week ahead",
            "Three big rocks, not seventeen tiny pebbles.",
            Some(today_key.clone()),
            Priority::High,
            false,
            &now_iso,
        ),
        task(
            "task-emails",
            "list-today",
            "Reply to the 3 emails hiding in my inbox",
            "",
            Some(today_key.clone()),
            Priority::Medium,
            false,
            &now_iso,
        ),
        task(
            "task-chai",
            "list-today",
            "Take a proper chai break",
            "No phone. Just chai.",
            None,
            Priority::Low,
            false,
            &now_iso,
        ),
        task(
            "task-desk",
            "list-today",
            "Clear the desk (emotionally too)",
            "",
            Some(today_key.clone()),
            Priority::Medium,
            true,
            &now_iso,
        ),
        task(
            "task-plants",
            "list-home",
            "Water the plants (they're judging)",
            "",
            Some(today_key.clone()),
            Priority::Medium,
            false,
            &now_iso,
        ),
        task(
            "task-oatmilk",
            "list-home",
            "Buy oat milk & sticky notes",
            "The two food groups.",
            Some(tomorrow_key.clone()),
            Priority::Low,
            false,
            &now_iso,
        ),
        task(
            "task-drawer",
            "list-home",
            "Finally organise the stationery drawer",
            "",
            None,
            Priority::Low,
            true,
            &now_iso,
        ),
        task(
            "task-cat",
            "list-ideas",
            "Learn to draw a decent cat",
            "Day 1: it looked like a potato with opinions.",
            None,
            Priority::Medium,
            false,
            &now_iso,
        ),
        task(
            "task-roadtrip",
            "list-ideas",
            "Plan a tiny weekend road trip",
            "",
            Some(day(today, 3)),
            Priority::Low,
            false,
            &now_iso,
        ),
        task(
            "task-sharpener",
            "list-ideas",
            "Invent a better pencil sharpener",
            "",
            None,
            Priority::Low,
            false,
            &now_iso,
        ),
    ];

    let mut events = Vec::new();

    if now.hour() < 21 {
        let start_hour = now.hour() + 1;
        let end_hour = start_hour + 1;
        events.push(event(
            "evt-deep-work",
            "Deep work: sketch szn",
            today_key.clone(),
            &format!("{start_hour:02}:00"),
            &format!("{end_hour:02}:00"),
            "Phone in a drawer. Pencil in hand.",
            "yellow",
            None,
            &now_iso,
        ));
    } else {
        events.push(event(
            "evt-deep-work",
            "Slow start & strong coffee",
            tomorrow_key.clone(),
            "08:30",
            "09:15",
            "Ease into the day before the day eases into you.",
            "yellow",
            None,
            &now_iso,
        ));
    }

    events.push(event(
        "evt-team-sync",
        "Team sync — bring doodles",
        tomorrow_key.clone(),
        "10:00",
        "10:45",
        "Show the rough sketches. Polish comes later.",
        "sky",
        Some(15),
        &now_iso,
    ));
    events.push(event(
        "evt-chai",
        "Chai + catch-up",
        tomorrow_key.clone(),
        "18:30",
        "19:30",
        "The good chai place, not the sad desk one.",
        "pink",
        Some(10),
        &now_iso,
    ));
    events.push(event(
        "evt-run",
        "Morning run (allegedly)",
        day(today, 2),
        "08:00",
        "08:40",
        "Slow counts as a pace.",
        "mint",
        Some(0),
        &now_iso,
    ));
    events.push(event(
        "evt-movie",
        "Movie night",
        day(today, 4),
        "19:30",
        "21:30",
        "You pick. I'll bring the snacks.",
        "lavender",
        Some(30),
        &now_iso,
    ));
    events.push(event(
        "evt-stationery",
        "Stationery aisle raid",
        day(today, 6),
        "11:00",
        "12:00",
        "Strictly window shopping. Mostly.",
        "orange",
        None,
        &now_iso,
    ));

    let sheets = vec![
        Sheet {
            id: "sheet-budget".into(),
            name: "Monthly budget".into(),
            emoji: "💸".into(),
            color: "yellow".into(),
            created_at: now_iso.clone(),
        },
        Sheet {
            id: "sheet-side".into(),
            name: "Side hustle".into(),
            emoji: "🪙".into(),
            color: "mint".into(),
            created_at: now_iso.clone(),
        },
    ];

    let entries = vec![
        entry(
            "entry-salary",
            "sheet-budget",
            this_month_day(today, 1),
            "Monthly salary",
            "Salary",
            EntryKind::Income,
            4200.0,
            &now_iso,
        ),
        entry(
            "entry-rent",
            "sheet-budget",
            this_month_day(today, 2),
            "Rent",
            "Housing",
            EntryKind::Expense,
            1450.0,
            &now_iso,
        ),
        entry(
            "entry-groceries",
            "sheet-budget",
            this_month_day(today, 5),
            "Weekly grocery run",
            "Food",
            EntryKind::Expense,
            86.40,
            &now_iso,
        ),
        entry(
            "entry-coffee",
            "sheet-budget",
            today_key.clone(),
            "Flat white + a suspiciously good cookie",
            "Food",
            EntryKind::Expense,
            5.80,
            &now_iso,
        ),
        entry(
            "entry-transit",
            "sheet-budget",
            this_month_day(today, 8),
            "Metro card top-up",
            "Transport",
            EntryKind::Expense,
            32.0,
            &now_iso,
        ),
        entry(
            "entry-streaming",
            "sheet-budget",
            this_month_day(today, 10),
            "Streaming subscription",
            "Subscriptions",
            EntryKind::Expense,
            12.99,
            &now_iso,
        ),
        entry(
            "entry-freelance",
            "sheet-budget",
            this_month_day(today, 12),
            "Logo doodles for the bakery",
            "Freelance",
            EntryKind::Income,
            350.0,
            &now_iso,
        ),
        entry(
            "entry-dinner",
            "sheet-budget",
            this_month_day(today, 14),
            "Dinner with pals",
            "Food",
            EntryKind::Expense,
            48.20,
            &now_iso,
        ),
        entry(
            "entry-pens",
            "sheet-budget",
            this_month_day(today, 15),
            "Sticky notes & pens (essential)",
            "Shopping",
            EntryKind::Expense,
            18.75,
            &now_iso,
        ),
        entry(
            "entry-phone",
            "sheet-budget",
            this_month_day(today, 16),
            "Phone plan",
            "Bills",
            EntryKind::Expense,
            28.0,
            &now_iso,
        ),
        entry(
            "entry-side-logo",
            "sheet-side",
            this_month_day(today, 7),
            "Logo doodles for the bakery",
            "Freelance",
            EntryKind::Income,
            180.0,
            &now_iso,
        ),
        entry(
            "entry-side-stickers",
            "sheet-side",
            this_month_day(today, 9),
            "Sticker samples",
            "Supplies",
            EntryKind::Expense,
            22.50,
            &now_iso,
        ),
        entry(
            "entry-side-domain",
            "sheet-side",
            this_month_day(today, 11),
            "Domain renewal",
            "Bills",
            EntryKind::Expense,
            14.0,
            &now_iso,
        ),
        entry(
            "entry-side-pets",
            "sheet-side",
            this_month_day(today, 15),
            "Pet portrait sketches (3)",
            "Freelance",
            EntryKind::Income,
            95.0,
            &now_iso,
        ),
    ];

    AppState {
        version: 1,
        lists,
        tasks,
        events,
        sheets,
        entries,
        settings: Settings::default(),
    }
}
