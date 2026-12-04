/* =============================================
   speed.js — Speed Converter Units
   Sizes are in meters per second. The conversion
   itself lives in converter.js.
   ============================================= */

startConverter({
    units: {
        mps:  { symbol: "m/s",  name: "Meters per second",   size: 1 },
        kph:  { symbol: "km/h", name: "Kilometers per hour", size: 1000 / 3600 },
        mph:  { symbol: "mph",  name: "Miles per hour",      size: 0.44704 },                  // 1,609.344 m per hour
        fps:  { symbol: "ft/s", name: "Feet per second",     size: 0.3048 },
        knot: { symbol: "kn",   name: "Knots",               size: 1852 / 3600 },              // 1 nautical mile (1,852 m) per hour
        mach: { symbol: "Mach", name: "Mach",                size: 340.29, prefix: true },     // speed of sound at sea level, 15 °C
    },
    from: "kph",
    to: "mph",
    noun: "speed",
    example: "100 or 62.5",
});
