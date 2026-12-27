// Settings and best scores, kept in this browser only.
const KEY = 'mothmatics';
const DEFAULTS = { difficulty: 0, pests: true, sound: true, best: {} };

export function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return DEFAULTS;
  }
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Private browsing or blocked storage: scores last until the tab closes.
  }
}
