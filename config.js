/* ============================================================================
   CONFIG.JS  -  THE ONLY FILE YOU NEED TO EDIT
   ============================================================================

   Everything the website shows is set below. Edit the text between the
   "quote marks", save the file, and upload the folder again to Netlify.

   THREE SIMPLE RULES
   1. Only change text INSIDE the "quote marks".
   2. Keep the commas at the end of each line.
   3. Leave something as ""  (two quote marks, nothing between) to HIDE it.
      Example: phone: ""   hides the phone number everywhere on the site.

   Lines starting with //  are notes for you. The website ignores them.
   ========================================================================= */

const CONFIG = {

  /* ---------------------------------------------------------------- CHURCH */
  church: {
    name:      "Immanuel Gospel Ministries",   // Main name, shown in the menu
    altName:   "Immanuel Gospel Church",       // Also-known-as name
    motto:     "Living for Christ",            // Your motto
    since:     "1985",                         // Year the church began
    pastor:    "Reverend Immanuel Raj",          // Pastor's name
    pastorWith:"wife Pastor Parimala Neelima",        // Shown as "with ..." under the name
    address:   "2-20-81/35/A, Chilka Nagar Main Rd, Mallikarjuna Nagar, Uppal, Hyderabad, Telangana 500039, India",

    // The church's own entry on Google Maps, so the map and the directions show
    // its name: https://maps.app.goo.gl/28rDYtu3Y69ZTnjz6
    // These two numbers come from that entry. Please leave them as they are.
    mapCid:     "3510500928290134750",
    mapPlaceId: "ChIJN6nkikyZyzsR3ppprv7NtzA",

    // The exact spot of the same entry, used if the two above are blank ("").
    // If these are blank too, the map searches for the address above, which
    // can point at the road instead of the building.
    mapLat:    "17.4164098",
    mapLng:    "78.5633394",
    city:      "Uppal, Hyderabad",             // Short version used in small spaces

    // A PHOTO OF THE CHURCH BUILDING for the arch at the top of the home page.
    // Save your photo into the img folder, then write its name here.
    // Example:  churchPhoto: "img/church-building.jpg"
    // While this is "" the arch shows the logo instead.
    churchPhoto: "img/church-building.webp"
  },

  /* ----------------------------------------------------------- WHERE HOSTED */
  // Which kind of web host this site is sitting on. It only changes where
  // prayer and visit requests are sent.
  //   "netlify" - the site is on Netlify (netlify.app or a domain pointed at it)
  //   "php"     - the site is on GoDaddy or any ordinary web host, and the
  //               address to send to is set inside the file prayer.php
  //   "google"  - works on any host. A small helper inside a Google account
  //               emails each request to the church. Its address goes in
  //               prayerHelper below. This is the one in use.
  //   "off"     - the site is somewhere that cannot receive forms, such as
  //               GitHub Pages. The Prayer page then shows the church's phone
  //               numbers and emails instead of the form.
  formMode: "google",

  // The web address of the Google helper, used when formMode is "google".
  // It starts with https://script.google.com/ and ends with /exec
  // The email address it sends to is set inside the helper itself.
  prayerHelper: "https://script.google.com/macros/s/AKfycbyPUQw1nZBjdLUr_2tlAN71SsqnK_35X9sAspROdjxqgVQHSVPiN_JaXuPPbwaNFw/exec",

  /* --------------------------------------------------------------- CONTACT */
  // Leave "" to hide. A blank phone/email disappears from the footer,
  // the Visit page and the Prayer page automatically.
  contact: {
    phone:  "+91 96404 09270",                        // Main number
    phone2: "+91 96404 08971",                        // Second number. "" hides it.
    email:  "immanuelgospelministriesindia@gmail.com",
    email2: "Igmindia7@gmail.com",                    // Second address. "" hides it.
    youtube: "https://www.youtube.com/@immanuelgospelministries8998"
  },

  /* -------------------------------------------------------------- SERVICES */
  // Times use the 24-hour clock: "10:30" means 10:30 am, "13:30" means 1:30 pm.
  // All times are India time (Asia/Kolkata), whatever country the visitor is in.
  services: {
    // THE SUNDAY SERVICE.
    // These two times also drive the live notice, the countdown and the
    // "Next service" date, so keep them right.
    sundayStart: "10:30",    // Sunday service starts
    sundayEnd:   "13:00",    // Sunday service ends
    noticeBeforeMinutes: 15, // Show "starting soon" this many minutes early (10:15)

    // THE OTHER MEETINGS IN THE WEEK.
    // Spell the day in full: Monday Tuesday Wednesday Thursday Friday
    // Saturday Sunday. Put "" for name when a meeting has no special name.
    // Delete a whole line to remove a meeting; copy one to add another.
    weekly: [
      { day: "Wednesday", start: "20:00", end: "21:15", name: "" },
      { day: "Friday",    start: "12:00", end: "13:30", name: "Women's meeting" },
      { day: "Saturday",  start: "20:00", end: "21:15", name: "" }
    ]
  },

  /* ------------------------------------------------------------ LIVE VIDEO */
  live: {
    channelId: "UC1SNhds6Jq3hlPQa1Lxpaxg",   // Your YouTube channel ID

    // SETTING 1 - Switch the live notice OFF for a Sunday.
    // Change false to true if there is no service this Sunday.
    // Remember to change it back to false afterwards.
    noticeOff: false,

    // SETTING 2 - Paste a video ID by hand.
    // If the automatic live stream does not work, open your live video on
    // YouTube and copy the letters after "watch?v=" into the quote marks.
    // Example: manualVideoId: "reXEfagGjuo",
    // Leave "" to use the automatic live stream.
    manualVideoId: ""
  },

  /* ---------------------------------------------------------------- GIVING */
  // IMPORTANT: while upiId is "" the whole Give page is hidden, and every
  // link to it disappears. Fill in your UPI ID to switch giving on.
  giving: {
    upiId: "",                                // Example: "immanuelchurch@okaxis"
    payeeName: "Immanuel Gospel Ministries",  // Name donors should see in their UPI app
    qrImage: "img/upi-qr.png"                 // Save the QR picture from your UPI app
                                              // with this exact name into the img folder.
                                              // Leave "" if you have no QR picture yet.
  },

  /* ---------------------------------------------------------------- EVENTS */
  // Add events between the square brackets. Events in the past hide themselves.
  // Copy a line, change it, and keep the commas. Date must be YEAR-MONTH-DAY.
  //
  // EXAMPLE (delete the // marks at the start of the lines to use it):
  // { date: "2027-04-02", time: "10:30 am", name: "Good Friday service",
  //   details: "A service of remembrance. Everyone is welcome." },
  //
  events: [

  ],

  /* ----------------------------------------------------------- PAST VIDEOS */
  // Shown on the "Live & sermons" page. Newest first.
  // To remove one, delete its whole line. id = the letters after watch?v=
  videos: [
    { id: "reXEfagGjuo", title: "Saturday live service",       date: "8 January 2022" },
    { id: "fGoIoqHYYfE", title: "Congregation prayer",         date: "14 November 2021" },
    { id: "QCfpaLnJeW0", title: "Sunday live service",         date: "20 June 2021" },
    { id: "hv8BG_FrOfc", title: "Easter service",              date: "12 April 2020" },
    { id: "JuuO1r6SrPc", title: "35th church anniversary",     date: "2020" },
    { id: "LMfqAzLJoj4", title: "Tribute to Rev. E. Jaya Raj", date: "36th anniversary" }
  ],

  /* ------------------------------------------------ FEATURED VIDEO ON HOME */
  // Picks ONE video from the list above to show on the Home page.
  // Put the id between the quotes. Leave it empty ("") to hide that
  // whole section. The heading and date come from the list above,
  // so you only change them in one place.
  homeVideoId: "LMfqAzLJoj4",

  // The heading and the small line under it. Leave either one empty ("")
  // to fall back to the video's own title and date from the list above.
  homeVideoHeading: "Remembering our founders",
  homeVideoNote:    "Rev. E. Jayaraj and I. Param Jyothi - 36th anniversary tribute",

  // A second video under the first: I. Param Jyothi's life story and testimony.
  // The id is the part of the YouTube link after youtu.be/  Leave it empty
  // ("") to hide this video.
  testimonyVideoId:      "Lcu4jauMpKc",
  testimonyVideoHeading: "I. Param Jyothi: life story and testimony",

  // The founders' testimony, shown beside the tribute video. Each line in
  // quotes below is one paragraph on the page. Empty the list - like this,
  // founderStory: [] - and that panel disappears.
  founderStoryHeading: "Their testimony",
  founderStory: [
    "The ministry began in 1985. Rev. E. Jayaraj and I. Param Jyothi had come to know Jesus through a vision, through a dream, and through the prophecies spoken over their lives.",
    "God gave them the gift of healing and authority over demons, and from the earliest days the work was marked by miracles and wonders.",
    "They left their professions for Christ and gave themselves to the work full time, so that souls would not perish. That same calling has carried on to this day, and we go into the coming year holding the prophetic promise given to them: that theirs would be a Levitical family, set apart for the service of God."
  ],

  /* ----------------------------------------------------- VIDEO OF THE CHURCH */
  // A short video of your own, shown on the Visit page. Leave churchVideo
  // empty ("") to hide it. The poster is the still picture people see
  // before they tap play - nothing downloads until they do.
  // The sound has been taken out of this video, so it always plays silently.
  churchVideo:        "media/church-at-night.mp4",
  churchVideoPoster:  "img/church-video-poster.webp",
  churchVideoCaption: "The church at night, with the cross lit for Christmas",

  /* --------------------------------------------------------- PHOTO GALLERY */
  // Photographs of the NEW church, shown on the Visit page.
  // To REMOVE a photo, delete its whole line.
  // To ADD one, save the picture into the img/gallery folder, then copy a
  // line below and change the file name and the caption.
  // The caption is also read aloud to blind visitors, so describe the picture.
  gallery: [
    { file: "img/gallery/church-christmas.webp", caption: "Outside the church at Christmas" },
    { file: "img/gallery/cross-lit.webp",        caption: "The cross lit up on the front of the church" },
    { file: "img/gallery/platform.webp",         caption: "The platform inside the church" },
    { file: "img/gallery/congregation.webp",     caption: "The congregation gathered for worship" },
    { file: "img/gallery/christmas-hall.webp",   caption: "The main hall decorated for Christmas" },
    { file: "img/gallery/service.webp",          caption: "A service in progress" },
    { file: "img/gallery/new-worship.webp",      caption: "The congregation standing in worship on both floors" },
    { file: "img/gallery/new-upper-floor.webp",  caption: "Listening from the upper floor during a service" }
  ],

  // Photographs of the OLD church, shown on the About page. They work the
  // same way: delete a line to remove a photo. An empty list hides the section.
  oldGallery: [
    { file: "img/gallery/old-congregation.webp", caption: "The congregation gathered at New Year 2020" },
    { file: "img/gallery/old-message.webp",      caption: "A message from the pulpit, New Year 2020" },
    { file: "img/gallery/old-singing.webp",      caption: "Singing together at the front of the church" },
    { file: "img/gallery/old-platform.webp",     caption: "The platform decorated for New Year 2020" }
  ],

  /* ----------------------------------------------------------- SHORT CLIPS */
  // Shown on the "Moments" page. Each clip plays for clipSeconds and stops.
  //
  // start = how many SECONDS into the video the clip begins.
  //         These are estimates. To move a clip, change the number.
  //         60 = 1 minute, 120 = 2 minutes, 600 = 10 minutes.
  //
  // group = "Dances", "Celebrations" or "Worship" (this sets the filter buttons)
  //
  // TO REMOVE A CLIP: delete its whole line, from { to },
  //
  clipSeconds: 60,   // How long each clip plays for
  clips: [
    { id: "IZqjZBwHRIk", start: 100,  title: "Mahimaku Paathrudaa",        event: "35th anniversary",     group: "Dances" },
    { id: "HE6qy2xwfT0", start: 110,  title: "Dhanyawad Sarwada",          event: "37th anniversary",     group: "Dances" },
    { id: "B9Gg2wxVhgs", start: 235,  title: "Kannulatho Chuche Ee Lokam", event: "37th anniversary",     group: "Dances" },
    { id: "p45818EqTfQ", start: 150,  title: "Ningilona Oka Thara",        event: "Semi-Christmas 2020",  group: "Dances" },
    { id: "2CbB4M5DuYw", start: 245,  title: "New Year celebration 2021",  event: "New Year 2021",        group: "Dances" },
    { id: "JuuO1r6SrPc", start: 945,  title: "Anniversary gathering",      event: "35th anniversary",     group: "Celebrations" },
    { id: "xVD3jkrRGng", start: 55,   title: "Yese Sarvam",                event: "35th anniversary",     group: "Celebrations" },
    { id: "rk-DT_OlVhc", start: 160,  title: "Sunday School teachers",     event: "Semi-Christmas 2016",  group: "Celebrations" },
    { id: "9Pk3fUSS35M", start: 1210, title: "Worship singing",            event: "22 March 2020",        group: "Worship" }
  ],

  /* ---------------------------------------------------------- BIBLE VERSE */
  verse: {
    text: "Come to me, all you who labor and are heavily burdened, and I will give you rest.",
    reference: "Matthew 11:28",
    version: "World English Bible"
  }

};
