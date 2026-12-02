/** Valores de API permanecem canônicos; somente os rótulos apresentados variam. */
const bucketKeys = {
    Yearly: 'bucketYearly', Monthly: 'bucketMonthly', Weekly: 'bucketWeekly',
    Daily: 'bucketDaily', '8-hour turn': 'bucketEightHour', Hourly: 'bucketHourly',
};
const calendarTypeKeys = {
    SIMPLES: 'calendarSimple', COMPOSTO: 'calendarComposite',
};
export function calendarBucketLabel(value, translate) {
    const key = bucketKeys[value];
    return key ? translate(`common.${key}`) : value;
}
export function calendarTypeLabel(value, translate) {
    const key = calendarTypeKeys[value];
    return key ? translate(`common.${key}`) : value;
}
//# sourceMappingURL=calendar-labels.js.map