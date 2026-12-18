export const ACCENT_COLORS = [
  { id: "yellow", label: "Pencil yellow" },
  { id: "pink", label: "Eraser pink" },
  { id: "mint", label: "Mint" },
  { id: "sky", label: "Sky" },
  { id: "lavender", label: "Lavender" },
  { id: "orange", label: "Tangerine" },
] as const;

export type AccentId = (typeof ACCENT_COLORS)[number]["id"];

export function accent(color: string | null | undefined): AccentId {
  return ACCENT_COLORS.some((item) => item.id === color)
    ? (color as AccentId)
    : "yellow";
}

export const LIST_EMOJIS = [
  "🚀",
  "🪴",
  "💡",
  "✅",
  "📝",
  "🎯",
  "🧠",
  "🏡",
  "💼",
  "📚",
  "🎨",
  "🛒",
  "✈️",
  "💪",
  "🍜",
  "🎁",
  "🐈",
  "🌙",
  "☀️",
  "🧹",
  "📞",
  "💌",
  "🔧",
  "🧩",
];

export const SHEET_EMOJIS = [
  "💸",
  "🪙",
  "📒",
  "📊",
  "🏦",
  "🧾",
  "💼",
  "🛍️",
  "✈️",
  "🎓",
  "🏠",
  "🚗",
  "🍜",
  "🎉",
  "🐷",
  "📈",
  "💳",
  "🎁",
  "💰",
  "⭐",
  "🧰",
  "📉",
  "🪴",
  "🍕",
];
