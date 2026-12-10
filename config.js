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

  // Airbnb candidates for Feb 19–21, 2027 (7 guests). Grouped on the page by "area".
  // hotTub = listed under Amenities on Airbnb (checked Dec 9).
  // id = the number in the Airbnb link. price = Airbnb's 2-night total for 7 guests (before taxes).
  // Photos, ratings and prices copied from each listing on Dec 7, 2026.
  PRICES_CHECKED: "Dec 7",
  HOUSES: [
    { id: "1177089736116415302", hotTub: true, price: 1972, title: "Luxury 5BR Waterfront Getaway | Spa, Gym, Dock", area: "Discovery Bay", town: "Discovery Bay", guests: 13, bedrooms: 5, baths: "3", rating: 4.97, reviews: 77,
      url: "https://www.airbnb.com/rooms/1177089736116415302?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/miso/Hosting-1177089736116415302/original/629bd6f0-1cdd-42d2-88fd-fe22c0214713.jpeg?im_w=720" },
    { id: "623402943429801683", hotTub: true, price: 2640, title: "Waterfront w/ Pool/Jacuzzi & 6 Mins to Fast Water", area: "Discovery Bay", town: "Discovery Bay", guests: 13, bedrooms: 4, baths: "4", rating: 4.87, reviews: 71,
      url: "https://www.airbnb.com/rooms/623402943429801683?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/miso/Hosting-623402943429801683/original/62061337-2ffe-4ab7-9993-172f04f66b11.jpeg?im_w=720" },
    { id: "53279589", hotTub: true, price: 1715, title: "Remodeled Lakeview Oasis w/ Pontoon Boat (~3k sqft)", area: "Discovery Bay", town: "Discovery Bay", guests: 10, bedrooms: 4, baths: "2", rating: 4.95, reviews: 119,
      url: "https://www.airbnb.com/rooms/53279589?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/miso/Hosting-53279589/original/af5f26f7-651c-4c11-9cd9-8f18b1af1594.jpeg?im_w=720" },
    { id: "34092318", hotTub: true, price: 2352, title: "KH: Life is a Beach \u2013 Dog Friendly", area: "Dillon Beach & Tomales", town: "Dillon Beach", guests: 12, bedrooms: 5, baths: "4", rating: 4.86, reviews: 211,
      url: "https://www.airbnb.com/rooms/34092318?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/hosting/Hosting-34092318/original/684452a4-5bf3-45ec-951c-ed625301eaca.png?im_w=720" },
    { id: "12010048", hotTub: true, price: 2140, title: "Sea Miracle: Spacious Home & Gorgeous Views", area: "Dillon Beach & Tomales", town: "Dillon Beach", guests: 10, bedrooms: 5, baths: "3", rating: 4.89, reviews: 46,
      url: "https://www.airbnb.com/rooms/12010048?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/hosting/Hosting-U3RheVN1cHBseUxpc3Rpbmc6MTIwMTAwNDg%3D/original/1bc174b6-61df-4c29-b7f0-7b75de4b00b3.jpeg?im_w=720" },
    { id: "736469839988654715", hotTub: true, price: 3077, title: "EPIC VIEWS Absolute Oceanfront Bluff Crashing Surf", area: "Dillon Beach & Tomales", town: "Dillon Beach", guests: 8, bedrooms: 5, baths: "2", rating: 4.97, reviews: 77,
      url: "https://www.airbnb.com/rooms/736469839988654715?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/miso/Hosting-736469839988654715/original/599a1c58-81f3-4c25-b732-4a2ab2f90026.jpeg?im_w=720" },
    { id: "53398723", hotTub: false, price: 2009, title: "Charming, Historic Farm/Beach Retreat", area: "Dillon Beach & Tomales", town: "Tomales", guests: 9, bedrooms: 5, baths: "3", rating: 4.98, reviews: 87,
      url: "https://www.airbnb.com/rooms/53398723?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/hosting/Hosting-53398723/original/41ae9d1e-eeba-43fa-8c86-ffe0b0b1dbbc.jpeg?im_w=720" },
    { id: "44632530", hotTub: true, price: 3226, title: "Bodega Easy: Stunning Views, Hot Tub & Putting Green", area: "Bodega Bay", town: "Bodega Bay", guests: 10, bedrooms: 5, baths: "3.5", rating: 5.0, reviews: 19,
      url: "https://www.airbnb.com/rooms/44632530?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/hosting/Hosting-44632530/original/e9cbe3e4-0af2-48ce-b5e1-d6d8754ad3ed.jpeg?im_w=720" },
    { id: "826779295747775745", hotTub: true, price: 2406, title: "Grebe \u2013 Big 5BR on the 8th Fairway", area: "Bodega Bay", town: "Bodega Bay", guests: 10, bedrooms: 5, baths: "3", rating: 4.93, reviews: 27,
      url: "https://www.airbnb.com/rooms/826779295747775745?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/prohost-api/Hosting-826779295747775745/original/fd31d2ee-bce9-4a6d-807e-184f2c9c0ff4.jpeg?im_w=720" },
    { id: "1005325387852591919", hotTub: true, price: 3741, title: "Wine Country Estate | Pool, Hot Tub | Sleeps 12", area: "Sonoma", town: "Sonoma", guests: 12, bedrooms: 5, baths: "3.5", rating: 4.91, reviews: 98,
      url: "https://www.airbnb.com/rooms/1005325387852591919?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/hosting/Hosting-U3RheVN1cHBseUxpc3Rpbmc6MTAwNTMyNTM4Nzg1MjU5MTkxOQ%3D%3D/original/4d5acec3-9b8b-40e4-a555-4122074a480e.jpeg?im_w=720" },
    { id: "1664072840810622122", hotTub: true, price: 2340, title: "Grove River Lodge", area: "Santa Cruz Mountains", town: "Boulder Creek", guests: 8, bedrooms: 4, baths: "2", rating: 5.0, reviews: 9,
      url: "https://www.airbnb.com/rooms/1664072840810622122?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/hosting/Hosting-1664072840810622122/original/e88eafb0-a496-474d-a3c7-f119285df10f.jpeg?im_w=720" },
    { id: "1105207491754255734", hotTub: false, price: 1484, title: "Upscale Newly Remodeled Cabin", area: "Santa Cruz Mountains", town: "Scotts Valley", guests: 10, bedrooms: 4, baths: "3", rating: 4.92, reviews: 88,
      url: "https://www.airbnb.com/rooms/1105207491754255734?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/miso/Hosting-1105207491754255734/original/5a303cf5-5c35-4b8d-926c-af253af10e37.jpeg?im_w=720" },
    // From the Pickleboiz Airbnb wishlist (added Dec 9; prices checked Dec 9)
    { id: "1491547379150998511", hotTub: true, price: 1800, wasPrice: 2000, title: "Gilroy Oasis", area: "South Bay", town: "Gilroy", guests: 10, bedrooms: 5, baths: "3.5", rating: 4.94, reviews: 33,
      url: "https://www.airbnb.com/rooms/1491547379150998511?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/hosting/Hosting-1491547379150998511/original/4cf1e1f1-b400-410e-9e2e-9f53fc5943df.jpeg?im_w=720" },
    { id: "9283490", hotTub: true, price: 2323, wasPrice: 3526, title: "6BR Vineyard Estate: Hot Tub, Firepit & Wi-Fi", area: "South Bay", town: "San Martin", guests: 16, bedrooms: 6, baths: "6", rating: 4.8, reviews: 350,
      url: "https://www.airbnb.com/rooms/9283490?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/hosting/Hosting-U3RheVN1cHBseUxpc3Rpbmc6OTI4MzQ5MA%3D%3D/original/ce79cdbb-29bc-46a5-9f40-5023eaa4432b.png?im_w=720" },
    { id: "999591879677876259", hotTub: true, price: 1477, title: "Trailside Home, Panoramic Views", area: "East Bay", town: "Castro Valley", guests: 8, bedrooms: 4, baths: "3", rating: 4.95, reviews: 65,
      url: "https://www.airbnb.com/rooms/999591879677876259?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/miso/Hosting-946008157830698720/original/4a225834-53ad-4b7b-a923-619dba164b57.jpeg?im_w=720" },
    { id: "1525844539744888098", hotTub: true, price: 2740, title: "Oasis on the Vine: Custom Luxury, Resort Amenities", area: "Lodi", town: "Lodi", guests: 14, bedrooms: 4, baths: "3", rating: 4.97, reviews: 35,
      url: "https://www.airbnb.com/rooms/1525844539744888098?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/hosting/Hosting-1525844539744888098/original/8c2b7aff-2cf2-4df7-bf61-99459bc2eb39.jpeg?im_w=720" },
    { id: "1039944237592174735", hotTub: true, price: 2289, wasPrice: 3215, title: "20 Acre Escape: Game Room, Pickleball + Pool", area: "Sierra Foothills", town: "Shingle Springs", guests: 10, bedrooms: 6, baths: "3.5", rating: 4.95, reviews: 56,
      url: "https://www.airbnb.com/rooms/1039944237592174735?adults=7&check_in=2027-02-19&check_out=2027-02-21",
      photo: "https://a0.muscache.com/im/pictures/hosting/Hosting-1039944237592174735/original/d5f4d287-c581-4525-98f9-156a46edc960.jpeg?im_w=720" },
  ],
};
