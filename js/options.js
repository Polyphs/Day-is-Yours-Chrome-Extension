document.addEventListener("DOMContentLoaded", async () => {
  const defaults = {
    fontText: "",
    fontTextSize: 16,
    fontNumbers: "",
    fontNumbersSize: 88,
    quarterCycle: "calendar",
    fyStartMonth: 4,
    defaultTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    tzShortlist: "UTC\nAsia/Kolkata\nAmerica/New_York\nEurope/London\nAsia/Tokyo",
    currFromDefault: "USD",
    currToDefault: "INR",
    currShortlist: "USD\nEUR\nGBP\nINR\nJPY\nAUD",
    journalTitles: ["Affirmation", "Reflection", "", "", ""],
    dateDisplay: {
      year: true,
      quarter: true,
      week: true,
      dayofyear: true,
      date: true,
      weekday: true,
      daysremaining: true
    },
    widgets: { currency: false, calculator: false, units: false, weather: false },
    weatherCity: "",
    hemisphere: "north",
    resetTasksDaily: false,
    envDisplay: {
      weather: true,
      season: true,
      solstice: true,
      moon: true,
      daylight: true
    }
  };

  const data = await chrome.storage.sync.get(defaults);

  document.getElementById("font-text").value = data.fontText;
  document.getElementById("font-text-size").value = data.fontTextSize;
  document.getElementById("font-numbers").value = data.fontNumbers;
  document.getElementById("font-numbers-size").value = data.fontNumbersSize;
  document.getElementById("quarter-cycle").value = data.quarterCycle;
  document.getElementById("fy-start-month").value = data.fyStartMonth;
  document.getElementById("default-tz").value = data.defaultTimezone;
  document.getElementById("tz-shortlist").value = data.tzShortlist;
  document.getElementById("curr-from-default").value = data.currFromDefault;
  document.getElementById("curr-to-default").value = data.currToDefault;
  document.getElementById("curr-shortlist").value = data.currShortlist;
  document.getElementById("journal-1").value = data.journalTitles[0] ?? "";
  document.getElementById("journal-2").value = data.journalTitles[1] ?? "";
  document.getElementById("journal-3").value = data.journalTitles[2] || "";
  document.getElementById("journal-4").value = data.journalTitles[3] || "";
  document.getElementById("journal-5").value = data.journalTitles[4] || "";
  document.getElementById("show-year").checked = data.dateDisplay.year;
  document.getElementById("show-quarter").checked = data.dateDisplay.quarter;
  document.getElementById("show-week").checked = data.dateDisplay.week;
  document.getElementById("show-dayofyear").checked = data.dateDisplay.dayofyear;
  document.getElementById("show-date").checked = data.dateDisplay.date;
  document.getElementById("show-weekday").checked = data.dateDisplay.weekday;
  document.getElementById("show-daysremaining").checked = data.dateDisplay.daysremaining;
  document.getElementById("widget-currency").checked = data.widgets.currency;
  document.getElementById("widget-calculator").checked = data.widgets.calculator;
  document.getElementById("widget-units").checked = data.widgets.units;
  document.getElementById("weather-city").value = data.weatherCity || "";
  document.getElementById("hemisphere").value = data.hemisphere === "south" ? "south" : "north";
  document.getElementById("reset-tasks-daily").checked = !!data.resetTasksDaily;
  document.getElementById("env-weather").checked = data.envDisplay.weather;
  document.getElementById("env-season").checked = data.envDisplay.season;
  document.getElementById("env-solstice").checked = data.envDisplay.solstice;
  document.getElementById("env-moon").checked = data.envDisplay.moon;
  document.getElementById("env-daylight").checked = data.envDisplay.daylight;

  document.getElementById("save").addEventListener("click", async () => {
    const settings = {
      fontText: document.getElementById("font-text").value.trim(),
      fontTextSize: Number(document.getElementById("font-text-size").value) || 16,
      fontNumbers: document.getElementById("font-numbers").value.trim(),
      fontNumbersSize: Number(document.getElementById("font-numbers-size").value) || 88,
      quarterCycle: document.getElementById("quarter-cycle").value,
      fyStartMonth: Number(document.getElementById("fy-start-month").value),
      defaultTimezone: document.getElementById("default-tz").value.trim() || defaults.defaultTimezone,
      tzShortlist: document.getElementById("tz-shortlist").value.trim(),
      currFromDefault: document.getElementById("curr-from-default").value.trim().toUpperCase() || "USD",
      currToDefault: document.getElementById("curr-to-default").value.trim().toUpperCase() || "INR",
      currShortlist: document.getElementById("curr-shortlist").value.trim(),
      journalTitles: [
        document.getElementById("journal-1").value.trim(),
        document.getElementById("journal-2").value.trim(),
        document.getElementById("journal-3").value.trim(),
        document.getElementById("journal-4").value.trim(),
        document.getElementById("journal-5").value.trim()
      ],
      dateDisplay: {
        year: document.getElementById("show-year").checked,
        quarter: document.getElementById("show-quarter").checked,
        week: document.getElementById("show-week").checked,
        dayofyear: document.getElementById("show-dayofyear").checked,
        date: document.getElementById("show-date").checked,
        weekday: document.getElementById("show-weekday").checked,
        daysremaining: document.getElementById("show-daysremaining").checked
      },
      widgets: {
        currency: document.getElementById("widget-currency").checked,
        calculator: document.getElementById("widget-calculator").checked,
        units: document.getElementById("widget-units").checked,
      },
      weatherCity: document.getElementById("weather-city").value.trim(),
      hemisphere: document.getElementById("hemisphere").value,
      resetTasksDaily: document.getElementById("reset-tasks-daily").checked,
      envDisplay: {
        weather: document.getElementById("env-weather").checked,
        season: document.getElementById("env-season").checked,
        solstice: document.getElementById("env-solstice").checked,
        moon: document.getElementById("env-moon").checked,
        daylight: document.getElementById("env-daylight").checked
      }
    };
    await chrome.storage.sync.set(settings);
    document.getElementById("status").textContent = "Settings saved. Open a new tab to apply.";
  });
});
