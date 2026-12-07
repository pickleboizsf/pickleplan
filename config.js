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
  // Jan–Feb 2027 didn't work for the group, so voting moved to March–April.
  WEEKENDS: [
    { id: "2027-03-05", note: "Last wknd of Ramadan" },
    { id: "2027-03-12" },
    { id: "2027-03-19" },
    { id: "2027-03-26", note: "Easter wknd" },
    { id: "2027-04-02" },
    { id: "2027-04-09" },
    { id: "2027-04-16" },
    { id: "2027-04-23", note: "During Passover" },
    { id: "2027-04-30", note: "Runs into May" },
  ],

  // Weekends shown greyed-out on the calendar with a label (Friday date)
  BLOCKED: [],
};
