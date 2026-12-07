// ============================================================
//  PICKLEPLAN CONFIG — the only file you should need to edit
// ============================================================
window.PICKLEPLAN = {
  // Paste your Google Apps Script "Web app" URL here (see README.md).
  // Leave it empty to run in DEMO MODE (votes only saved in your own browser).
  SCRIPT_URL: "https://script.google.com/macros/s/AKfycbxH3rO8tooqmw34PLwtUoz-Bus_klVEjvfu_2EseZQ5WW1pFVZ-O19TkK8Tl95_-7La/exec",

  // Must match the ROSTER in apps-script/Code.gs
  ROSTER: ["Alex", "Amos", "Blake", "Eric", "Ned", "Sam", "Yusuf"],

  // How often (seconds) the page re-checks the Sheet for other people's votes
  REFRESH_SECONDS: 20,

  // Candidate weekends (Friday date, YYYY-MM-DD). Each runs Fri–Sun.
  // Jan 1–3 (New Year's) and Jan 8–10 are intentionally left out.
  WEEKENDS: [
    { id: "2027-01-15", note: "MLK Day wknd (Mon off)" },
    { id: "2027-01-22" },
    { id: "2027-01-29" },
    { id: "2027-02-05" },
    { id: "2027-02-12", note: "Valentine's + Presidents' Day wknd" },
    { id: "2027-02-19" },
    { id: "2027-02-26" },
    { id: "2027-03-05" },
    { id: "2027-03-12" },
    { id: "2027-03-19" },
    { id: "2027-03-26" },
    { id: "2027-04-02" },
    { id: "2027-04-09" },
    { id: "2027-04-16" },
    { id: "2027-04-23" },
    { id: "2027-04-30" },
  ],

  // Weekends shown greyed-out on the calendar with a label (Friday date)
  BLOCKED: [
    { id: "2027-01-01", label: "New Year's" },
    { id: "2027-01-08", label: "Off the table" },
  ],
};
