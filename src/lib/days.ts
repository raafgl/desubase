/** Days as "2027-12-24", in the time of this device. */
export const dayIn = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString('sv');
};
/** Whole days from today. Negative once it has gone by. */
export const daysUntil = (day: string) => Math.round((Date.parse(day) - Date.parse(dayIn(0))) / 86_400_000);
