/** Valores de API permanecem canônicos; somente os rótulos apresentados variam. */
const bucketKeys: Record<string, string> = {
  Yearly: 'bucketYearly', Monthly: 'bucketMonthly', Weekly: 'bucketWeekly',
  Daily: 'bucketDaily', '8-hour turn': 'bucketEightHour', Hourly: 'bucketHourly',
};
const calendarTypeKeys: Record<string, string> = {
  SIMPLES: 'calendarSimple', COMPOSTO: 'calendarComposite',
};

export function calendarBucketLabel(value: string, translate: (key: string) => string): string {
  const key = bucketKeys[value];
  return key ? translate(`common.${key}`) : value;
}

export function calendarTypeLabel(value: string, translate: (key: string) => string): string {
  const key = calendarTypeKeys[value];
  return key ? translate(`common.${key}`) : value;
}
