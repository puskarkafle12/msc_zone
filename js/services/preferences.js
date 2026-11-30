const STORAGE_KEY = 'pvamu_food_preferences_v1';
export const FOOD_PREFERENCES = ['highProtein', 'healthy', 'vegetarian', 'nonVeg', 'beef', 'chicken', 'pork', 'turkey', 'noBeef', 'noPork'];

export function loadFoodPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? FOOD_PREFERENCES.filter(value => saved.includes(value)) : [];
  } catch {
    return [];
  }
}

export function saveFoodPreferences(values) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(FOOD_PREFERENCES.filter(value => values.includes(value))));
  } catch {
    // Keep filtering usable when browser storage is unavailable.
  }
}
