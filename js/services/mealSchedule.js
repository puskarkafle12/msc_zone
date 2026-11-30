// Regular hours verified 2026-11-30 against the official dining pages:
// https://pvamu.sodexomyway.com/en-us/locations/msc-dining-facility
// https://pvamu.sodexomyway.com/en-us/locations/the-zone
export const DINING_TIME_ZONE = 'America/Chicago';
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: DINING_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function campusTime(now = new Date()) {
  const p = Object.fromEntries(clock.formatToParts(now).map(part => [part.type, part.value]));
  return {
    isoDate: `${p.year}-${p.month}-${p.day}`,
    weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday),
    minutes: Number(p.hour) * 60 + Number(p.minute),
  };
}

export function diningPeriods(venue, weekday) {
  const period = (meal, start, end) => ({meal, start, end});
  if (venue === 'zone') {
    if (weekday === 0 || weekday === 6) return [];
    const periods = [period('lunch', 720, 900)];
    if (weekday !== 5) periods.push(period('dinner', 960, 1140));
    return periods;
  }
  if (weekday === 0 || weekday === 6) {
    return [period('brunch', 660, 780), period('dinner', 960, weekday === 6 ? 1080 : 1140)];
  }
  const periods = weekday === 5 ? [] : [period('breakfast', 420, 600)];
  return [...periods, period('lunch', 660, 840), period('dinner', 960, weekday === 5 ? 1080 : 1140)];
}

export function automaticMeal(venue = 'combined', now = new Date()) {
  const time = campusTime(now);
  const venues = venue === 'combined' ? ['msc', 'zone'] : [venue];
  const schedules = venues.map(key => ({venue: key, periods: diningPeriods(key, time.weekday)}));
  const periods = schedules.flatMap(s => s.periods).sort((a, b) => a.start - b.start);
  const serving = periods.find(p => time.minutes >= p.start && time.minutes < p.end);
  const upcoming = periods.find(p => time.minutes < p.start);
  const selected = serving ?? upcoming ?? periods.at(-1);
  // A closed Zone still has a useful meal filter, based on today's MSC schedule.
  const meal = selected?.meal ?? automaticMeal('msc', now).meal;
  return {meal, phase: serving ? 'serving' : upcoming ? 'upcoming' : selected ? 'ended' : 'closed', schedules, ...time};
}

function displayTime(minutes) {
  const hour = Math.floor(minutes / 60);
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
}

export function automaticMealNote(selection) {
  const label = selection.meal[0].toUpperCase() + selection.meal.slice(1);
  const state = {serving: 'being served now', upcoming: 'next service', ended: 'last service today; dining is closed', closed: 'venue is closed today'}[selection.phase];
  const hours = selection.schedules.map(({venue, periods}) => {
    const matching = periods.find(p => p.meal === selection.meal);
    const name = venue === 'msc' ? 'MSC' : 'The Zone';
    return matching ? `${name}: ${displayTime(matching.start)}–${displayTime(matching.end)}` : `${name}: no ${selection.meal} service today`;
  });
  return `Auto: ${label} (${state}). ${hours.join(' · ')}. Central time · regular hours.`;
}
