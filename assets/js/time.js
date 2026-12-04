/* =============================================
   time.js — Time Converter Units
   Sizes are in seconds. Months and years are
   Gregorian calendar averages. The conversion
   itself lives in converter.js.
   ============================================= */

const DAY  = 86400;
const YEAR = 365.2425 * DAY;     // average Gregorian year: 97 leap days every 400 years

startConverter({
    units: {
        us:  { symbol: "µs",  name: "Microseconds", size: 1e-6 },
        ms:  { symbol: "ms",  name: "Milliseconds", size: 1e-3 },
        s:   { symbol: "s",   name: "Seconds",      size: 1 },
        min: { symbol: "min", name: "Minutes",      size: 60 },
        h:   { symbol: "h",   name: "Hours",        size: 3600 },
        d:   { symbol: "d",   name: "Days",         size: DAY },
        wk:  { symbol: "wk",  name: "Weeks",        size: 7 * DAY },
        mo:  { symbol: "mo",  name: "Months",       size: YEAR / 12 },
        yr:  { symbol: "yr",  name: "Years",        size: YEAR },
    },
    from: "min",
    to: "h",
    noun: "duration",
    example: "90 or 1.5",
});
