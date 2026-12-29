/* ===========================================================================
   Immanuel Gospel Ministries — one script for every page
   You do not need to edit this file. All settings live in config.js
   ======================================================================== */
(function () {
  "use strict";

  if (typeof CONFIG === "undefined") { console.error("config.js did not load"); return; }

  /* ------------------------------------------------------ India time ---- */
  /* India is always UTC+5:30 and never changes for daylight saving, so we
     add 5h30m to UTC. This gives India time no matter where the visitor is. */
  var IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

  function istParts(date) {
    var d = new Date((date || new Date()).getTime() + IST_OFFSET_MS);
    return {
      year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate(),
      weekday: d.getUTCDay(),   // 0 = Sunday
      hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds(),
      minutesOfDay: d.getUTCHours() * 60 + d.getUTCMinutes()
    };
  }
  /* Turns an India wall-clock time into a real moment in time. */
  function istToMs(y, m, d, hh, mm) { return Date.UTC(y, m, d, hh, mm, 0) - IST_OFFSET_MS; }

  function parseHM(text) {
    var bits = String(text || "").split(":");
    var h = parseInt(bits[0], 10), m = parseInt(bits[1], 10);
    if (isNaN(h) || isNaN(m)) return null;
    return h * 60 + m;
  }
  function to12Hour(text) {
    var total = parseHM(text); if (total === null) return "";
    var h = Math.floor(total / 60), m = total % 60;
    var suffix = h >= 12 ? "pm" : "am";
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ":" + (m < 10 ? "0" + m : m) + " " + suffix;
  }

  var DAYS   = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  var MONTHS = ["January","February","March","April","May","June",
                "July","August","September","October","November","December"];

  var SUNDAY_START = parseHM(CONFIG.services.sundayStart);
  var SUNDAY_END   = parseHM(CONFIG.services.sundayEnd);
  var NOTICE_LEAD  = Number(CONFIG.services.noticeBeforeMinutes) || 15;

  var SERVICE_TEXT = to12Hour(CONFIG.services.sundayStart) + " to " + to12Hour(CONFIG.services.sundayEnd);
  /* The meetings during the week. Anything missing a day or a pair of times
     is left out rather than shown half-written. */
  var WEEKLY = (CONFIG.services.weekly || []).filter(function (m) {
    return m && m.day && m.start && m.end;
  }).map(function (m) {
    return { day:  String(m.day).trim(),
             name: String(m.name || "").trim(),
             time: to12Hour(m.start) + " to " + to12Hour(m.end) };
  });

  /* --------------------------------------------- what is happening now --- */
  /* returns "live", "soon" or "off" */
  function liveState(now) {
    if (CONFIG.live.noticeOff === true) return "off";
    var p = istParts(now);
    if (p.weekday !== 0) return "off";                       // Sundays only
    if (SUNDAY_START === null || SUNDAY_END === null) return "off";
    if (p.minutesOfDay >= SUNDAY_START && p.minutesOfDay < SUNDAY_END) return "live";
    if (p.minutesOfDay >= SUNDAY_START - NOTICE_LEAD && p.minutesOfDay < SUNDAY_START) return "soon";
    return "off";
  }

  /* the moment the next Sunday service begins */
  function nextServiceMs(now) {
    var p = istParts(now);
    var daysAhead = (7 - p.weekday) % 7;
    if (daysAhead === 0 && p.minutesOfDay >= SUNDAY_END) daysAhead = 7;
    var target = new Date(Date.UTC(p.year, p.month, p.day + daysAhead));
    return istToMs(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate(),
                   Math.floor(SUNDAY_START / 60), SUNDAY_START % 60);
  }
  /* the next service start that is still ahead of us — this is the one single
     answer used by both the countdown and the "Next service" date, so the two
     can never disagree */
  var WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  function upcomingServiceMs(now) {
    var reference = (now || new Date()).getTime();
    var target = nextServiceMs(now);
    while (target <= reference) target += WEEK_MS;   /* India has no daylight saving */
    return target;
  }
  function nextServiceText(now) {
    var p = istParts(new Date(upcomingServiceMs(now)));
    return DAYS[p.weekday] + ", " + p.day + " " + MONTHS[p.month] + " " + p.year;
  }

  /* ------------------------------------------------------------ helpers -- */
  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  /* Which page a link or address points to: "give.html", "/give" and "/give/"
     all mean "give". Some hosts, Netlify among them, shorten the links in the
     pages when they publish, so the script must never look for ".html". */
  function pageOf(address) {
    var a = String(address || "");
    if (/^(https?:|mailto:|tel:|#)/i.test(a)) return "";
    return a.split(/[?#]/)[0].split("/").pop().replace(/\.html$/i, "") || "index";
  }
  function linksTo(page, root) {
    return $$("a[href]", root).filter(function (a) { return pageOf(a.getAttribute("href")) === page; });
  }
  /* In the single-file copy of the site the pictures are embedded and a lookup
     table maps their original paths to them. On the normal website there is no
     table, so the path is handed back unchanged. */
  function assetUrl(p) {
    return (window.__IMG__ && window.__IMG__[p]) || p;
  }
  function thumbFor(id) { return assetUrl("img/thumbs/" + id + ".jpg"); }

  var GIVING_ON = !!(CONFIG.giving && CONFIG.giving.upiId && CONFIG.giving.upiId.trim());

  function upcomingEvents(now) {
    var list = (CONFIG.events || []).filter(function (ev) {
      if (!ev || !ev.date) return false;
      var bits = String(ev.date).split("-");
      if (bits.length !== 3) return false;
      /* an event stays visible until the end of its own day, India time */
      var endOfDay = istToMs(+bits[0], +bits[1] - 1, +bits[2], 23, 59);
      return endOfDay >= (now || new Date()).getTime();
    });
    list.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return list;
  }
  var EVENTS_ON = upcomingEvents().length > 0;

  var PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

  /* ------------------------------------------- 1. live bar (every page) -- */
  function renderLiveBar() {
    var host = $("#livebar"); if (!host) return;
    var state = liveState();

    /* This runs every 30 seconds. Redrawing a bar that has not changed would
       make a screen reader say it again and again, and would take the keyboard
       off the Watch now button, so it is only drawn when something changes. */
    if (host.getAttribute("data-state") === state) return;
    host.setAttribute("data-state", state);

    if (state === "off") { host.innerHTML = ""; host.hidden = true; return; }
    host.hidden = false;

    var onLivePage = pageOf(location.pathname) === "live" || !!$("#livePlayer");
    /* use the menu's own Live link, so the button works from any address */
    var menu = $("#navList");
    var menuLive = menu && linksTo("live", menu)[0];
    var target = onLivePage ? "#livePlayer" : esc(menuLive ? menuLive.getAttribute("href") : "live.html");
    var html = '<div class="livebar__inner">';

    if (state === "live") {
      html += '<span class="livebar__text"><span class="dot"></span>'
            + 'We are LIVE now: Sunday service</span>'
            + '<a class="btn btn--onDark" href="' + target + '">Watch now</a>';
    } else {
      html += '<span class="livebar__text">Sunday service is starting soon</span>'
            + '<a class="btn btn--onDark" href="' + target + '">See details</a>';
    }
    html += "</div>";
    host.innerHTML = html;
    host.className = "livebar";
  }

  /* ----------------------------------------------- 2. menu and nav bits -- */
  function setupNav() {
    var nav = $("#mainNav"), button = $("#menuBtn");

    if (nav && button) {
      button.addEventListener("click", function () {
        var open = nav.classList.toggle("is-open");
        button.setAttribute("aria-expanded", open ? "true" : "false");
      });
      /* close the drawer when a link is tapped or Escape is pressed */
      nav.addEventListener("click", function (e) {
        if (e.target.closest("a") && window.innerWidth < 900) {
          nav.classList.remove("is-open");
          button.setAttribute("aria-expanded", "false");
        }
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && nav.classList.contains("is-open")) {
          nav.classList.remove("is-open");
          button.setAttribute("aria-expanded", "false");
          button.focus();
        }
      });
    }

    var list = $("#navList");
    if (list) {
      /* Events and Give only appear when there is something to show */
      if (EVENTS_ON && !linksTo("events", list).length) {
        var afterMoments = linksTo("moments", list)[0];
        var li = document.createElement("li");
        li.innerHTML = '<a href="' + (afterMoments ? esc(afterMoments.getAttribute("href").replace("moments", "events")) : "events.html") + '">Events</a>';
        if (afterMoments) afterMoments.parentNode.insertAdjacentElement("afterend", li);
        else list.appendChild(li);
      }
      if (GIVING_ON && !linksTo("give", list).length) {
        var visitLink = linksTo("visit", list)[0];
        var li2 = document.createElement("li");
        li2.innerHTML = '<a href="' + (visitLink ? esc(visitLink.getAttribute("href").replace("visit", "give")) : "give.html") + '">Give</a>';
        if (visitLink) visitLink.parentNode.insertAdjacentElement("beforebegin", li2);
        else list.appendChild(li2);
      }
    }

    /* mark the page we are on */
    linksTo(pageOf(location.pathname), list || document.createElement("ul")).forEach(function (a) {
      a.setAttribute("aria-current", "page");
    });

    updateLiveDot();
  }

  /* red dot beside Live while the service is on. Re-checked every 30 seconds
     so a tab left open across the start or end still shows the right thing. */
  function updateLiveDot() {
    var menu = $("#navList");
    var liveLink = menu && linksTo("live", menu)[0];
    if (!liveLink) return;
    var dot = $(".nav-dot", liveLink);
    var srOnly = $(".visually-hidden", liveLink);
    if (liveState() === "live") {
      if (!dot) {
        liveLink.insertAdjacentHTML("beforeend",
          '<span class="nav-dot" aria-hidden="true"></span><span class="visually-hidden"> (live now)</span>');
      }
    } else {
      if (dot) dot.remove();
      if (srOnly) srOnly.remove();
    }
  }

  /* ------------------------------------------- 3. shared text and footer -- */
  function fillCommon() {
    $$("[data-service-time]").forEach(function (el) { el.textContent = SERVICE_TEXT; });
    $$("[data-address]").forEach(function (el) { el.textContent = CONFIG.church.address; });
    $$("[data-motto]").forEach(function (el) { el.textContent = CONFIG.church.motto; });
    $$("[data-since]").forEach(function (el) { el.textContent = CONFIG.church.since; });
    $$("[data-next-service]").forEach(function (el) { el.textContent = nextServiceText(); });

    /* the midweek meetings, listed under the Sunday time in the footer */
    $$("[data-other-services]").forEach(function (el) {
      if (!WEEKLY.length) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = WEEKLY.map(function (m) {
        return '<span class="svc">' + esc(m.day) + " " + esc(m.time)
             + (m.name ? " (" + esc(m.name) + ")" : "") + "</span>";
      }).join("");
    });

    /* the whole week in one list, for the Visit page. Sunday is taken from
       the same setting the live notice uses, so the two cannot disagree. */
    $$("[data-schedule]").forEach(function (el) {
      var all = [{ day: "Sunday", time: SERVICE_TEXT, name: "" }].concat(WEEKLY);
      el.innerHTML = all.map(function (m) {
        return '<div><dt>' + esc(m.day) + '</dt><dd>' + esc(m.time)
             + (m.name ? '<span class="svcname">' + esc(m.name) + "</span>" : "")
             + "</dd></div>";
      }).join("");
    });

    /* Phone and email appear only when filled in. There may be two of each;
       they go on one line, separated by a comma. */
    function filled(a, b) {
      return [a, b].map(function (s) { return String(s || "").trim(); })
                   .filter(function (s) { return s !== ""; });
    }
    var phones = filled(CONFIG.contact.phone, CONFIG.contact.phone2);
    var emails = filled(CONFIG.contact.email, CONFIG.contact.email2);

    function fillContact(sel, label, values, toHref) {
      $$(sel).forEach(function (el) {
        if (!values.length) { el.hidden = true; return; }
        el.hidden = false;
        el.innerHTML = '<span class="contact__label">' + esc(label) + "</span>"
          + values.map(function (v) {
              return '<a class="contact__link" href="' + esc(toHref(v)) + '"><span>'
                   + esc(v).replace("@", "@<wbr>") + "</span></a>";   /* if it must wrap, wrap after the @ */
            }).join("");
      });
    }
    /* a tel: link must be digits and a plus sign only */
    fillContact("[data-phone-item]", "Phone", phones, function (v) {
      return "tel:" + v.replace(/[^+\d]/g, "");
    });
    fillContact("[data-email-item]", "Email", emails, function (v) { return "mailto:" + v; });
    $$("[data-no-contact]").forEach(function (el) {
      el.hidden = !!(phones.length || emails.length);
    });
    $$("[data-youtube]").forEach(function (el) { el.href = CONFIG.contact.youtube; });

    /* hide every Give link while there is no UPI ID */
    if (!GIVING_ON) linksTo("give").forEach(function (a) {
      var li = a.closest("li"); (li || a).hidden = true;
    });
    if (!EVENTS_ON) linksTo("events").forEach(function (a) {
      var li = a.closest("li"); (li || a).hidden = true;
    });

    /* four cards showing: put them in one row, so none is left alone below */
    var way = $("#wayAround");
    if (way) way.classList.toggle("grid--4", $$("a", way).filter(function (c) { return !c.hidden; }).length === 4);

    $$("[data-year]").forEach(function (el) { el.textContent = istParts().year; });
  }

  /* ------------------------------------------- what search engines read -- */
  /* The church's details in the form Google asks for, taken from config.js so
     they always match the page. Visitors do not see any of this. */
  function tellSearchEngines() {
    var page = pageOf(location.pathname), head = document.head;

    /* an empty Give or Events page should not turn up in a search */
    if ((page === "give" && !GIVING_ON) || (page === "events" && !EVENTS_ON)) {
      var no = document.createElement("meta");
      no.name = "robots"; no.content = "noindex";
      head.appendChild(no);
    }

    if (page !== "index") return;
    var c = CONFIG.church, t = CONFIG.contact, s = CONFIG.services;
    var canonical = $('link[rel="canonical"]');
    var home = canonical ? canonical.href : location.href.split(/[?#]/)[0];
    var hours = [{ day: "Sunday", start: s.sundayStart, end: s.sundayEnd }]
      .concat((s.weekly || []).filter(function (m) { return m && m.day && m.start && m.end; }))
      .map(function (m) {
        return { "@type": "OpeningHoursSpecification", dayOfWeek: "https://schema.org/" + String(m.day).trim(),
                 opens: ("0" + m.start).slice(-5), closes: ("0" + m.end).slice(-5) };
      });
    var church = {
      "@type": ["Church", "Organization"], "@id": home + "#church",
      name: c.name, alternateName: c.altName, slogan: c.motto, foundingDate: c.since,
      url: home, logo: home + "img/logo.svg", image: home + "img/og.jpg",
      address: c.address, openingHoursSpecification: hours,
      telephone: [t.phone, t.phone2].filter(Boolean), email: [t.email, t.email2].filter(Boolean),
      sameAs: [t.youtube].filter(Boolean)
    };
    if (c.mapLat && c.mapLng) {
      church.geo = { "@type": "GeoCoordinates", latitude: Number(c.mapLat), longitude: Number(c.mapLng) };
    }
    if (c.mapCid) church.hasMap = "https://www.google.com/maps?cid=" + c.mapCid;
    var tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": [
      { "@type": "WebSite", "@id": home + "#website", url: home, name: c.name, alternateName: c.altName,
        publisher: { "@id": home + "#church" } },
      church
    ] });
    head.appendChild(tag);
  }

  /* --------------------------------------------- 4. click-to-play video -- */
  /* YouTube will not play an embedded video unless the page sends it a
     Referer header. A page opened straight from a disk (file://) sends none,
     and YouTube answers with "Error 153". There is no way round that from
     the page, so off the web we open YouTube itself instead of showing a
     player that cannot work. On the real website this is all untouched. */
  var CAN_EMBED = (location.protocol === "http:" || location.protocol === "https:");

  function watchUrl(id, start) {
    return "https://www.youtube.com/watch?v=" + encodeURIComponent(id)
         + (start ? "&t=" + Math.floor(start) : "");
  }

  function mediaButton(id, embedUrl, label) {
    var m = /[?&]start=(\d+)/.exec(embedUrl);
    return '<button class="media" type="button" data-embed="' + esc(embedUrl) + '"'
         + ' data-yt="' + esc(id) + '"' + (m ? ' data-yt-start="' + m[1] + '"' : '') + '>'
         + '<img src="' + esc(thumbFor(id)) + '" alt="' + esc(label) + '" loading="lazy" width="640" height="360">'
         + '<span class="media__play"><span>' + PLAY_ICON + '</span></span>'
         + '<span class="visually-hidden">'
         + (CAN_EMBED ? "Play" : "Watch on YouTube") + '</span></button>';
  }
  /* one click swaps the picture for the real player */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".media[data-embed]");
    if (!btn) return;
    if (!CAN_EMBED) {
      window.open(watchUrl(btn.getAttribute("data-yt"),
                           btn.getAttribute("data-yt-start")), "_blank", "noopener");
      return;
    }
    var url = btn.getAttribute("data-embed");
    var picture = btn.querySelector("img");
    var what = picture ? picture.alt.replace(/^Thumbnail for /, "") : "";
    var frame = document.createElement("div");
    frame.className = "media";
    frame.innerHTML = '<iframe src="' + esc(url) + '" title="' + esc(what ? "Video: " + what : "YouTube video player") + '" allow="accelerometer; '
      + 'autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" '
      + 'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
    btn.replaceWith(frame);
    /* the button is gone, so move the keyboard on to the player */
    frame.firstChild.focus({ preventScroll: true });
  });

  /* ------------------------------------------- 5. church photo in the arch */
  /* Shows the real church building photo when one has been added to
     config.js. Until then the arch keeps the logo, so nothing looks broken. */
  function initArch() {
    var photo = $("#churchPhoto"); if (!photo) return;
    var path = ((CONFIG.church && CONFIG.church.churchPhoto) || "").trim();
    if (!path) return;
    var fallback = $("#archFallback");
    photo.addEventListener("load", function () {
      if (photo.naturalWidth > 0) {
        photo.alt = "The church building of " + CONFIG.church.name + ", " + CONFIG.church.city;
        photo.hidden = false;
        if (fallback) fallback.hidden = true;
      }
    });
    photo.addEventListener("error", function () { photo.hidden = true; });
    photo.src = assetUrl(path);
  }

  /* ------------------------------------------------------ 6. home page -- */
  function initHome() {
    var strip = $("#homeClips"); if (!strip) return;
    var clips = (CONFIG.clips || []).slice(0, 3);
    strip.innerHTML = clips.map(function (c) {
      var label = "Thumbnail for " + c.title + " — " + c.event;
      return '<article class="videocard">'
           + mediaButton(c.id, clipUrl(c), label)
           + '<div><p class="videocard__title">' + esc(c.title) + '</p>'
           + '<p class="videocard__meta">' + esc(c.event) + '</p></div></article>';
    }).join("");
  }

  /* One video featured on the Home page. Hidden unless config.homeVideoId
     names a video that is actually in the list, so a typo cannot leave an
     empty heading behind. */
  /* The founders' testimony beside the tribute video. It is written as a list
     of paragraphs in config.js; an empty list hides the panel. Returns true
     when something was actually shown. */
  function renderFounderStory() {
    var panel = $("#founderStory"); if (!panel) return false;
    var lines = (CONFIG.founderStory || []).filter(function (p) {
      return String(p || "").trim() !== "";
    });
    if (!lines.length) { panel.hidden = true; return false; }

    $("#founderStoryHeading").textContent =
      String(CONFIG.founderStoryHeading || "").trim() || "Their testimony";
    $("#founderStoryText").innerHTML = lines.map(function (p) {
      return "<p>" + esc(String(p).trim()) + "</p>";
    }).join("");
    panel.hidden = false;
    return true;
  }

  function initHomeVideo() {
    var box = $("#homeVideo"), section = $("#homeVideoSection");
    if (!box || !section) return;
    var id = String(CONFIG.homeVideoId || "").trim();
    var match = (CONFIG.videos || []).filter(function (v) { return v.id === id; })[0];
    var hasStory = renderFounderStory();
    var btnRow = section.querySelector(".btn-row");
    var grid = section.querySelector(".tribute");

    /* No video. The section still earns its place if the testimony is there,
       so the story is kept and the empty video column is taken away. */
    if (!id || !match) {
      box.hidden = true;
      if (btnRow) btnRow.hidden = true;
      if (grid) grid.classList.add("tribute--solo");
      if (!hasStory) { section.hidden = true; return; }
      $("#homeVideoHeading").textContent =
        String(CONFIG.homeVideoHeading || "").trim() || "Our founders";
      $("#homeVideoMeta").textContent = String(CONFIG.homeVideoNote || "").trim();
      section.hidden = false;
      return;
    }

    var second = $("#testimonyVideo"), secondId = String(CONFIG.testimonyVideoId || "").trim();
    if (second && secondId) {
      var secondHeading = String(CONFIG.testimonyVideoHeading || "").trim() || "Testimony";
      second.innerHTML = "<h3>" + esc(secondHeading) + '</h3><article class="videocard">'
        + mediaButton(secondId, videoUrl(secondId), "Thumbnail for " + secondHeading)
        + "</article>";
      second.hidden = false;
    }

    box.hidden = false;
    if (btnRow) btnRow.hidden = false;
    if (grid) grid.classList.remove("tribute--solo");
    $("#homeVideoHeading").textContent =
      String(CONFIG.homeVideoHeading || "").trim() || match.title;
    $("#homeVideoMeta").textContent =
      String(CONFIG.homeVideoNote || "").trim() || match.date;
    box.innerHTML = '<article class="videocard">'
      + mediaButton(match.id, videoUrl(match.id),
                    "Thumbnail for " + match.title + " \u2014 " + match.date)
      + '</article>';
    section.hidden = false;
  }

  /* Photographs on the Visit page. The section stays hidden unless the list
     in config.js actually holds something, so emptying it leaves no gap. */
  /* The church's own video on the Visit page. preload="none" means the file
     is not fetched until someone actually taps play, so the page stays light
     on a phone. Hidden entirely when config.churchVideo is empty. */
  function initChurchVideo() {
    var box = $("#churchVideo"), section = $("#churchVideoSection");
    if (!box || !section) return;
    var src = String(CONFIG.churchVideo || "").trim();
    if (!src) { section.hidden = true; return; }
    var poster = String(CONFIG.churchVideoPoster || "").trim();
    var cap = String(CONFIG.churchVideoCaption || "");
    box.innerHTML = '<video controls muted preload="none" playsinline'
      + (poster ? ' poster="' + esc(assetUrl(poster)) + '"' : '')
      + '>'
      + '<source src="' + esc(src) + '" type="video/mp4">'
      + 'Your browser cannot play this video.</video>'
      + (cap ? '<p class="small muted" style="margin-top:8px">' + esc(cap) + '</p>' : '');
    section.hidden = false;
  }

  /* Explains once, above the videos, why tapping one leaves the page when
     the site is being read from a file rather than from the web. */
  function noteIfNoEmbed() {
    if (CAN_EMBED) return;
    ["#homeVideo", "#homeClips", "#clipGrid", "#pastVideos"].forEach(function (sel) {
      var el = $(sel);
      if (!el || el.previousElementSibling &&
          el.previousElementSibling.classList.contains("offline-note")) return;
      var n = document.createElement("p");
      n.className = "offline-note";
      n.textContent = "This copy is open from a file, so videos cannot play on the page. "
                    + "Tapping one opens it on YouTube instead.";
      el.parentNode.insertBefore(n, el);
    });
  }

  function fillGallery(gridSel, sectionSel, list) {
    var grid = $(gridSel), section = $(sectionSel);
    if (!grid || !section) return;
    var items = (list || []).filter(function (g) { return g && g.file; });
    if (!items.length) { section.hidden = true; return; }
    /* four, eight or sixteen photos fill rows of four, so none is left alone */
    grid.classList.toggle("gallery--4", items.length % 4 === 0 && items.length % 3 !== 0);
    grid.innerHTML = items.map(function (g) {
      var cap = String(g.caption || "");
      return '<figure><img src="' + esc(assetUrl(g.file)) + '" alt="' + esc(cap) + '"'
           + ' loading="lazy" width="900" height="600">'
           + '<figcaption>' + esc(cap) + '</figcaption></figure>';
    }).join("");
    section.hidden = false;
  }
  function initGallery() {
    fillGallery("#galleryGrid", "#gallerySection", CONFIG.gallery);             /* Visit: new church */
    fillGallery("#oldGalleryGrid", "#oldGallerySection", CONFIG.oldGallery);    /* About: old church */
  }

  function clipUrl(c) {
    var length = Number(CONFIG.clipSeconds) || 60;
    return "https://www.youtube.com/embed/" + encodeURIComponent(c.id)
         + "?start=" + Math.max(0, Number(c.start) || 0)
         + "&end=" + (Math.max(0, Number(c.start) || 0) + length)
         + "&autoplay=1&rel=0&modestbranding=1&playsinline=1";
  }
  function videoUrl(id) {
    return "https://www.youtube.com/embed/" + encodeURIComponent(id)
         + "?autoplay=1&rel=0&modestbranding=1&playsinline=1";
  }

  /* ------------------------------------------------------ 6. live page -- */
  function initLive() {
    var player = $("#livePlayer"); if (!player) return;

    var manual = (CONFIG.live.manualVideoId || "").trim();
    var state  = liveState();
    var watchOnYouTube = manual
      ? "https://www.youtube.com/watch?v=" + encodeURIComponent(manual)
      : "https://www.youtube.com/channel/" + encodeURIComponent(CONFIG.live.channelId) + "/live";

    var openBtn = $("#openYouTube");
    if (openBtn) openBtn.href = watchOnYouTube;

    var statusEl = $("#liveStatus");

    if (state === "live") {
      var src = manual
        ? "https://www.youtube.com/embed/" + encodeURIComponent(manual) + "?autoplay=1&rel=0&playsinline=1"
        : "https://www.youtube.com/embed/live_stream?channel=" + encodeURIComponent(CONFIG.live.channelId) + "&autoplay=1";
      player.innerHTML = CAN_EMBED
        ? '<div class="media"><iframe src="' + esc(src) + '" title="Live Sunday service" '
          + 'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" '
          + 'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>'
        : '<p class="offline-note">This copy is open from a file, so the service cannot play here. '
          + 'Use <strong>Open on YouTube</strong> below.</p>';
      if (statusEl) statusEl.innerHTML = '<span class="dot dot--red"></span> '
        + '<strong>We are LIVE now: Sunday service</strong>';
      $$("[data-when-live]").forEach(function (el) { el.hidden = false; });
      $$("[data-when-offline]").forEach(function (el) { el.hidden = true; });
    } else {
      $$("[data-when-live]").forEach(function (el) { el.hidden = true; });
      $$("[data-when-offline]").forEach(function (el) { el.hidden = false; });
      if (statusEl) {
        statusEl.textContent = (state === "soon")
          ? "Sunday service is starting soon."
          : (CONFIG.live.noticeOff === true
              ? "There is no live service scheduled at the moment."
              : "We are not live at the moment. The next service is below.");
      }
      startCountdown();
    }

    var grid = $("#pastVideos");
    if (grid) {
      grid.innerHTML = (CONFIG.videos || []).map(function (v) {
        var label = "Thumbnail for " + v.title + " — " + v.date;
        return '<article class="videocard">'
             + mediaButton(v.id, videoUrl(v.id), label)
             + '<div><p class="videocard__title">' + esc(v.title) + '</p>'
             + '<p class="videocard__meta">' + esc(v.date) + '</p></div></article>';
      }).join("");
    }
  }

  function startCountdown() {
    var box = $("#countdown"); if (!box) return;

    /* Always a time still ahead of us. This matters when the live notice is
       switched off on a Sunday: the next start would otherwise be today's
       time, already past, and the page would reload over and over. */
    var target = upcomingServiceMs();

    var timer = setInterval(tick, 1000);
    tick();

    function tick() {
      var remaining = target - Date.now();
      if (remaining <= 0) {
        clearInterval(timer);
        /* the service is starting — reload so the live player appears */
        if (liveState() !== "off") location.reload();
        return;
      }
      var secs = Math.floor(remaining / 1000);
      var d = Math.floor(secs / 86400), h = Math.floor(secs % 86400 / 3600),
          m = Math.floor(secs % 3600 / 60), s = secs % 60;
      box.innerHTML =
        cell(d, d === 1 ? "day" : "days") + cell(h, "hours") + cell(m, "mins") + cell(s, "secs");
    }
    function cell(value, label) {
      return '<div><b>' + value + '</b><span>' + label + '</span></div>';
    }
  }

  /* --------------------------------------------------- 7. moments page -- */
  function initMoments() {
    var grid = $("#clipGrid"); if (!grid) return;
    var clips = CONFIG.clips || [];

    function draw(group) {
      var shown = group === "All" ? clips : clips.filter(function (c) { return c.group === group; });
      if (!shown.length) {
        grid.innerHTML = '<p class="muted">No clips in this group yet.</p>';
      } else {
        grid.innerHTML = shown.map(function (c) {
          var label = "Thumbnail for " + c.title + " — " + c.event;
          return '<article class="videocard">'
               + mediaButton(c.id, clipUrl(c), label)
               + '<div><p class="videocard__title">' + esc(c.title) + '</p>'
               + '<p class="videocard__meta">' + esc(c.event) + ' · ' + esc(c.group) + '</p></div></article>';
        }).join("");
      }
      var count = $("#clipCount");
      if (count) count.textContent = shown.length + (shown.length === 1 ? " clip" : " clips");
    }

    $$("#clipFilters .chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        $$("#clipFilters .chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
        chip.setAttribute("aria-pressed", "true");
        draw(chip.dataset.group);
      });
    });
    draw("All");
  }

  /* ---------------------------------------------------- 8. events page -- */
  function initEvents() {
    var list = $("#eventList"); if (!list) return;
    var events = upcomingEvents();
    var empty = $("#eventsEmpty");

    if (!events.length) { list.innerHTML = ""; if (empty) empty.hidden = false; return; }
    if (empty) empty.hidden = true;

    list.innerHTML = events.map(function (ev) {
      var bits = String(ev.date).split("-");
      var when = new Date(Date.UTC(+bits[0], +bits[1] - 1, +bits[2]));
      return '<article class="card eventcard">'
           + '<div class="eventcard__top">'
           + '<div class="eventcard__date"><b>' + when.getUTCDate() + '</b><span>'
           + MONTHS[when.getUTCMonth()].slice(0, 3) + '</span></div>'
           + '<div><h3>' + esc(ev.name) + '</h3>'
           + '<p class="videocard__meta">' + DAYS[when.getUTCDay()] + ', '
           + when.getUTCDate() + ' ' + MONTHS[when.getUTCMonth()] + ' ' + when.getUTCFullYear()
           + (ev.time ? ' · ' + esc(ev.time) : '') + '</p></div></div>'
           + (ev.details ? '<p>' + esc(ev.details) + '</p>' : '')
           + '</article>';
    }).join("");
  }

  /* ------------------------------------------------------ 9. give page -- */
  function initGive() {
    var root = $("#givePage"); if (!root) return;

    if (!GIVING_ON) {
      root.innerHTML = '<div class="alert alert--note">Online giving is not set up yet. '
        + 'Please speak to someone at the church.</div>';
      return;
    }
    var upi  = CONFIG.giving.upiId.trim();
    var name = (CONFIG.giving.payeeName || CONFIG.church.name).trim();

    $$("[data-upi-id]").forEach(function (el) { el.textContent = upi; });
    $$("[data-payee-name]").forEach(function (el) { el.textContent = name; });

    var openApp = $("#openUpiApp");
    if (openApp) openApp.href = "upi://pay?pa=" + encodeURIComponent(upi)
                              + "&pn=" + encodeURIComponent(name) + "&cu=INR";

    var qrBox = $("#qrBox"), qrImg = $("#qrImage");
    var qrPath = (CONFIG.giving.qrImage || "").trim();
    if (qrBox && qrImg) {
      /* with no QR picture the heading below should not start with "Or" */
      var dropOr = function () {
        qrBox.hidden = true;
        var heading = $("#upiHeading");
        if (heading) heading.textContent = "Pay with your UPI ID";
      };
      if (!qrPath) { dropOr(); }
      else {
        qrImg.src = qrPath;
        qrImg.alt = "UPI QR code for " + name;
        qrImg.addEventListener("error", dropOr);
      }
    }

    var copyBtn = $("#copyUpi");
    if (copyBtn) copyBtn.addEventListener("click", function () {
      var done = function (ok) {
        copyBtn.textContent = ok ? "Copied" : "Press and hold to copy: " + upi;
        setTimeout(function () { copyBtn.textContent = "Copy UPI ID"; }, 2600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(upi).then(function () { done(true); }, function () { done(false); });
      } else { done(false); }
    });
  }

  /* ---------------------------------------------------- 10. visit page -- */
  function initVisit() {
    var address = CONFIG.church.address;
    var lat = String(CONFIG.church.mapLat || "").trim();
    var lng = String(CONFIG.church.mapLng || "").trim();
    /* Exact coordinates land on the church itself. Without them we fall back
       to searching the address, which can show the road rather than the door. */
    var exact = (lat && lng);
    var place = exact ? (lat + "," + lng) : address;

    /* The church's own Google Maps entry shows its name, not just a pin. */
    var cid = String(CONFIG.church.mapCid || "").trim();
    var placeId = String(CONFIG.church.mapPlaceId || "").trim();

    /* the About page and the Visit page both show the map */
    var mapUrl = "https://www.google.com/maps?"
               + (cid ? "cid=" + encodeURIComponent(cid) : "q=" + encodeURIComponent(place))
               + (cid || exact ? "&z=17" : "") + "&output=embed";
    $$("[data-map]").forEach(function (map) {
      if (map.getAttribute("src") !== mapUrl) map.src = mapUrl;
    });
    $$("[data-directions]").forEach(function (link) {
      link.href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(place)
                + (placeId ? "&destination_place_id=" + encodeURIComponent(placeId) : "");
    });
  }

  /* --------------------------------------------------- 11. prayer form -- */
  function initPrayer() {
    var form = $("#prayerForm"); if (!form) return;

    var mode = String(CONFIG.formMode || "netlify").trim();
    var helper = String(CONFIG.prayerHelper || "").trim();

    /* nowhere to send a form from here: show how to call or email instead */
    if (mode === "off" || (mode === "google" && !helper)) {
      form.closest(".panel").hidden = true;
      $("#prayerContact").hidden = false;
      return;
    }

    /* the Google helper leaves a copy in its owner's Sent folder: say so plainly */
    $("#formService").hidden = (mode !== "google");
    $("#formReaders").hidden = (mode === "google");

    var ok = $("#formOk"), bad = $("#formBad"), submit = $("#prayerSubmit");
    var badText = bad.textContent;          /* the ordinary "could not be sent" words */
    var requestField = $("#request"), requestWrap = $("#requestField"), requestError = $("#requestError");

    var contactField = $("#contact"), contactWrap = $("#contactField"), contactError = $("#contactError");

    function forVisit() { return $('input[name="kind"]:checked', form).value === "visit"; }
    function mark(input, wrap, error, wrong) {
      wrap.classList.toggle("field--invalid", wrong);
      error.hidden = !wrong;
      if (wrong) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    }
    /* the words change to suit a prayer request or a visit */
    function showKind() {
      var visit = forVisit();
      $("#requestLabel").textContent = visit ? "About the visit" : "Your prayer request";
      $("#requestHint").textContent = visit
        ? "Required. Tell us the day and time that suit you, and where."
        : "Required. Please write as much or as little as you wish.";
      $("#contactHint").textContent = visit
        ? "Required, so we can reply to you about the visit."
        : "Optional. Only if you would like us to reply.";
      $("#contactStar").hidden = !visit;
      contactField.required = visit;
      if (!visit) mark(contactField, contactWrap, contactError, false);
    }
    function fromLink() {
      if (location.hash === "#visit") $('input[value="visit"]', form).checked = true;
      showKind();
    }
    $$('input[name="kind"]', form).forEach(function (r) { r.addEventListener("change", showKind); });
    window.addEventListener("hashchange", fromLink);
    fromLink();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      ok.hidden = true; bad.hidden = true;

      /* a request always needs its words; a visit also needs a way to reply */
      var noContact = forVisit() && !contactField.value.trim();
      var noRequest = !requestField.value.trim();
      mark(contactField, contactWrap, contactError, noContact);
      mark(requestField, requestWrap, requestError, noRequest);
      if (noContact || noRequest) { (noContact ? contactField : requestField).focus(); return; }

      submit.disabled = true;
      submit.textContent = "Sending…";

      var fields = new FormData(form);
      var address = "/";
      var headers = { "Content-Type": "application/x-www-form-urlencoded" };
      var data = new URLSearchParams(fields).toString();

      /* Netlify takes the form posted back to the site itself. An ordinary
         host such as GoDaddy has no such thing, so there the request goes to
         prayer.php, which emails it on. GitHub Pages can do neither, so there
         a small Google helper emails it. See "formMode" in config.js. */
      if (mode === "php") address = "prayer.php";
      if (mode === "google") address = helper;

      /* On a very weak signal, stop waiting after 30 seconds and say so. */
      var stop = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (stop) stop.abort(); }, 30000);

      fetch(address, {
        method: "POST",
        signal: stop ? stop.signal : undefined,
        headers: headers,
        body: data
      }).then(function (res) {
        if (!res.ok) {
          /* 503 means prayer.php has no email address in it yet. Say that
             plainly rather than blaming the visitor's connection. */
          var e = new Error("Server replied " + res.status);
          e.notConfigured = (mode === "php" && res.status === 503);
          throw e;
        }
        /* the Google helper can answer "OK" and still say inside that it did not send */
        return mode === "google" ? res.json() : { success: true };
      }).then(function (reply) {
        if (String(reply && reply.success) !== "true") {
          throw new Error("Not accepted");
        }
        form.reset();
        showKind();
        ok.hidden = false;
        ok.focus();
      }).catch(function (e) {
        /* we never say "sent" unless the server really accepted it */
        bad.textContent = badText;
        if (e && e.name === "AbortError") {
          bad.textContent = "The connection is very slow, so we cannot tell whether your "
            + "request reached us. Please check your internet connection and try again.";
        } else if (e && e.notConfigured) {
          bad.textContent = "The prayer form on this website has not been "
            + "finished yet, so your request was not sent. Please speak to "
            + "someone at the church instead. We are sorry.";
        }
        bad.hidden = false;
        bad.focus();
      }).then(function () {
        clearTimeout(timer);
        submit.disabled = false;
        submit.textContent = "Send request";
      });
    });

    requestField.addEventListener("input", function () {
      if (requestField.value.trim()) mark(requestField, requestWrap, requestError, false);
    });
    contactField.addEventListener("input", function () {
      if (contactField.value.trim()) mark(contactField, contactWrap, contactError, false);
    });
  }

  /* ---------------------------------------------------------- song book -- */
  /* Every song is in songs-data.js. The search turns Telugu and Hindi letters
     into plain English sounds, so "yesayya" finds the Telugu word as well. */
  var SOUNDS = (function () {
    var m = {}, i;
    function set(chars, sounds) {
      var c = chars.split(" "), s = sounds.split(" ");
      for (i = 0; i < c.length; i++) m[c[i]] = s[i];
    }
    set("\u0C15 \u0C16 \u0C17 \u0C18 \u0C19 \u0C1A \u0C1B \u0C1C \u0C1D \u0C1E \u0C1F \u0C20 \u0C21 \u0C22 \u0C23 \u0C24 \u0C25 \u0C26 \u0C27 \u0C28 \u0C2A \u0C2B \u0C2C \u0C2D \u0C2E \u0C2F \u0C30 \u0C31 \u0C32 \u0C33 \u0C35 \u0C36 \u0C37 \u0C38 \u0C39",
        "k k g g n c c j j n t t d d n t t d d n p p b b m y r r l l v s s s h");
    set("\u0915 \u0916 \u0917 \u0918 \u0919 \u091A \u091B \u091C \u091D \u091E \u091F \u0920 \u0921 \u0922 \u0923 \u0924 \u0925 \u0926 \u0927 \u0928 \u092A \u092B \u092C \u092D \u092E \u092F \u0930 \u0932 \u0935 \u0936 \u0937 \u0938 \u0939",
        "k k g g n c c j j n t t d d n t t d d n p p b b m y r l v s s s h");
    return m;
  })();
  var VOWEL_SOUNDS = ["a", "a", "i", "i", "u", "u", "ru", "", "e", "e", "e", "ai", "o", "o", "o", "au"];

  function songSound(text) {
    var out = "", open = false, i, c, code, low;
    for (i = 0; i < text.length; i++) {
      c = text.charAt(i); code = text.charCodeAt(i);
      if (SOUNDS[c]) { if (open) out += "a"; out += SOUNDS[c]; open = true; continue; }
      low = (code >= 0x0C00 && code <= 0x0C7F) ? code - 0x0C00
          : (code >= 0x0900 && code <= 0x097F) ? code - 0x0900 : -1;
      if (low === 0x3C) continue;                                       /* Hindi dot below */
      if (low === 0x4D) { open = false; continue; }                     /* no vowel */
      if (low >= 0x3E && low <= 0x4C) { out += VOWEL_SOUNDS[low - 0x3D]; open = false; continue; }
      if (open) { out += "a"; open = false; }
      if (low >= 0x05 && low <= 0x14) out += VOWEL_SOUNDS[low - 0x05];
      else if (low === 0x01 || low === 0x02) out += "m";
      else if (low === 0x03) out += "h";
      else out += /[a-z0-9]/i.test(c) ? c.toLowerCase() : (c === "'" || c === "\u2019" ? "" : " ");
    }
    if (open) out += "a";
    /* people spell the same sound in different ways: bring them together */
    return out.replace(/chr/g, "kr").replace(/lujah/g, "luya").replace(/([kgcjtdpbsr])h/g, "$1")
      .replace(/f/g, "p").replace(/w/g, "v").replace(/z/g, "j").replace(/q/g, "k").replace(/x/g, "ks")
      .replace(/ee/g, "i").replace(/oo/g, "u").replace(/ou/g, "au").replace(/y(?=[ei])/g, "")
      .replace(/([a-z])\1+/g, "$1").replace(/([kgtdpbmsvhj])r[iu]/g, "$1ru")
      .replace(/[mn](?=[^aeiou\s])/g, "n").replace(/h(?![aeiou])/g, "")
      .replace(/ +/g, " ").trim();
  }

  function initSongs() {
    var app = $("#songApp"); if (!app) return;
    var songs = window.SONGS || [];
    if (!songs.length) { $("#songProblem").hidden = false; return; }

    var NAMES = { te: "Telugu", hi: "Hindi", en: "English" }, STEP = 30;
    var finder = $("#songFinder"), view = $("#songView"), input = $("#songSearch");
    var listEl = $("#songList"), countEl = $("#songCount"), more = $("#songMore"), langs = $("#songLangs");
    var lang = "all", shown = STEP, results = [], words = [], index = null, listY = 0;
    var baseTitle = document.title;

    function firstLine(s) { return s[2][0][1][0].split("\t")[0]; }
    function idOf(s) { return s[0] + "-" + s[1]; }
    function allLines(s) {
      var out = [];
      s[2].forEach(function (v) { v[1].forEach(function (l) { out.push(l.split("\t")[0]); }); });
      return out;
    }
    function buildIndex() {
      if (index) return;
      index = songs.map(function (s) {
        return { s: s, title: " " + songSound(firstLine(s)), body: " " + songSound(allLines(s).join(" \n ")) };
      });
    }
    function plural(n) { return n + (n === 1 ? " song" : " songs"); }

    function search() {
      var typed = input.value.trim(), found;
      var inLang = function (s) { return lang === "all" || s[0] === lang; };
      words = [];
      if (!typed) {
        found = songs.filter(inLang);
      } else if (/^\d+$/.test(typed)) {
        /* a number: that song first, then the numbers that begin with it */
        var n = String(+typed);
        found = songs.filter(function (s) { return inLang(s) && String(s[1]).indexOf(n) === 0; })
          .sort(function (a, b) { return (String(b[1]) === n) - (String(a[1]) === n); });
      } else {
        buildIndex();
        var q = songSound(typed), packed = q.replace(/ /g, "");
        words = q ? q.split(" ") : [];
        found = !q ? [] : index.map(function (e, at) {
          var all = function (t) { return words.every(function (w) { return t.indexOf(" " + w) > -1; }); };
          var score = !inLang(e.s) ? 0
            : e.title.indexOf(" " + q) === 0 ? 6
            : e.title.indexOf(" " + q) > -1 ? 5
            : all(e.title) ? 4
            : e.body.indexOf(" " + q) > -1 ? 3
            : all(e.body) ? 2
            : packed.length > 3 && e.body.replace(/ /g, "").indexOf(packed) > -1 ? 1 : 0;
          return { s: e.s, score: score, at: at };
        }).filter(function (r) { return r.score; })
          .sort(function (a, b) { return b.score - a.score || a.at - b.at; })
          .map(function (r) { return r.s; });
      }
      results = found; shown = STEP; draw(typed);
    }

    /* the line inside the song that matched, when it is not the first line */
    function matchLine(s) {
      if (!words.length) return "";
      var lines = allLines(s), has = function (l) {
        var t = " " + songSound(l);
        return words.every(function (w) { return t.indexOf(" " + w) > -1; });
      };
      if (has(lines[0])) return "";
      for (var i = 1; i < lines.length; i++) if (has(lines[i])) return lines[i];
      return "";
    }

    function draw(typed) {
      var part = results.slice(0, shown);
      listEl.innerHTML = part.map(function (s) {
        var hit = matchLine(s);
        return '<li><a class="songrow" href="#' + idOf(s) + '"><span class="songrow__no">' + s[1] + '</span>'
          + '<span class="songrow__text"><span class="songrow__title" lang="' + s[0] + '">' + esc(firstLine(s)) + '</span>'
          + (hit ? '<span class="songrow__hit" lang="' + s[0] + '">' + esc(hit) + '</span>' : '')
          + (s[0] !== "te" && lang === "all" ? '<span class="songrow__lang">' + NAMES[s[0]] + '</span>' : '')
          + '</span></a></li>';
      }).join("");
      countEl.textContent = !results.length
        ? "No songs found. Please check the spelling, or try fewer words or the song number."
        : typed ? plural(results.length) + " found" : plural(results.length);
      more.hidden = results.length <= shown;
    }

    /* ---- one song ---- */
    var size = 0;
    try { size = Math.max(-1, Math.min(4, +localStorage.getItem("songSize") || 0)); } catch (e) { /* private window */ }
    function applySize() {
      view.style.setProperty("--song-size", (1.15 + size * 0.15).toFixed(2) + "rem");
      var a = $("#songSmaller"), b = $("#songBigger");
      if (a) a.disabled = size <= -1;
      if (b) b.disabled = size >= 4;
    }
    function label(l) {
      return l === "P" ? '<span lang="te">\u0C2A\u0C32\u0C4D\u0C32\u0C35\u0C3F</span>'
        : l === "A" ? '<span lang="te">\u0C05.\u0C2A.</span>' : esc(l);
    }
    function showSong(s) {
      var group = songs.filter(function (x) { return x[0] === s[0]; }), at = group.indexOf(s);
      var step = function (x, words) {
        return x ? '<a class="btn btn--ghost" href="#' + idOf(x) + '">' + words + ' (' + x[1] + ')</a>' : "";
      };
      view.innerHTML = '<div class="songbar"><a class="btn btn--ghost" href="#songs">&larr; All songs</a>'
        + '<div class="songbar__size"><button class="btn btn--ghost" type="button" id="songSmaller" aria-label="Smaller text">A&minus;</button>'
        + '<button class="btn btn--ghost" type="button" id="songBigger" aria-label="Bigger text">A+</button></div></div>'
        + '<div class="panel song"><h2 tabindex="-1" id="songTitle"><span class="song__no">' + NAMES[s[0]] + " song " + s[1] + '</span>'
        + '<span class="song__name" lang="' + s[0] + '">' + esc(firstLine(s)) + '</span></h2>'
        + s[2].map(function (v) {
            return '<div class="stanza"><div class="stanza__label">' + label(v[0]) + '</div><div class="stanza__lines" lang="' + s[0] + '">'
              + v[1].map(function (l) {
                  var p = l.split("\t");
                  return '<p>' + esc(p[0]) + (p[1] ? ' <span class="stanza__back">' + esc(p[1]) + '</span>' : '') + '</p>';
                }).join("") + '</div></div>';
          }).join("") + '</div>'
        + '<div class="btn-row songnav">' + step(group[at - 1], "Previous") + step(group[at + 1], "Next") + '</div>';
      applySize();
      $("#songSmaller").addEventListener("click", function () { resize(-1); });
      $("#songBigger").addEventListener("click", function () { resize(1); });
      if (!finder.hidden) listY = window.pageYOffset;
      finder.hidden = true; view.hidden = false; view.setAttribute("data-id", idOf(s));
      document.title = NAMES[s[0]] + " song " + s[1] + ": " + firstLine(s) + " | Immanuel Gospel Ministries";
      jump(Math.max(0, app.getBoundingClientRect().top + window.pageYOffset - 130));
      $("#songTitle").focus({ preventScroll: true });
    }
    function resize(by) {
      size = Math.max(-1, Math.min(4, size + by)); applySize();
      try { localStorage.setItem("songSize", size); } catch (e) { /* private window */ }
    }
    function jump(y) {
      var root = document.documentElement; root.style.scrollBehavior = "auto";
      window.scrollTo(0, y); root.style.scrollBehavior = "";
    }

    function route() {
      var id = location.hash.slice(1), hit = songs.filter(function (s) { return idOf(s) === id; })[0];
      if (hit) { showSong(hit); return; }
      var back = !view.hidden, last = back ? view.getAttribute("data-id") : "";
      view.hidden = true; view.innerHTML = ""; finder.hidden = false; document.title = baseTitle;
      if (back) { jump(listY); var row = last && $('a[href="#' + last + '"]', listEl); (row || input).focus({ preventScroll: true }); }
    }

    langs.innerHTML = [["all", "All"], ["te", "Telugu"], ["hi", "Hindi"], ["en", "English"]].map(function (l) {
      return '<button class="chip" type="button" data-lang="' + l[0] + '" aria-pressed="' + (l[0] === lang) + '">' + l[1] + '</button>';
    }).join("");
    langs.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      lang = b.getAttribute("data-lang");
      $$("button", langs).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      search();
    });
    var wait;
    input.addEventListener("input", function () { clearTimeout(wait); wait = setTimeout(search, 160); });
    $("#songForm").addEventListener("submit", function (e) { e.preventDefault(); clearTimeout(wait); search(); input.blur(); });
    more.addEventListener("click", function () {
      var from = shown; shown += STEP; draw(input.value.trim());
      var next = $$("a", listEl)[from]; if (next) next.focus({ preventScroll: true });
    });
    window.addEventListener("hashchange", route);

    search(); route();
    setTimeout(buildIndex, 600);          /* ready before the first letter is typed */
  }

  /* ------------------------------------------------------------- start -- */
  function start() {
    renderLiveBar();
    setupNav();
    fillCommon();
    initArch(); initHome(); initHomeVideo(); initLive(); initMoments(); initEvents();
    initGive(); initVisit(); initPrayer(); initGallery(); initChurchVideo(); initSongs(); tellSearchEngines();
    noteIfNoEmbed();
    /* keep the bar honest if a tab is left open across the start of a service */
    setInterval(function () { renderLiveBar(); updateLiveDot(); }, 30000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  /* used for testing only */
  window.__IGM__ = { liveState: liveState, watchUrl: watchUrl, canEmbed: function () { return CAN_EMBED; }, nextServiceMs: nextServiceMs,
                     nextServiceText: nextServiceText, istParts: istParts,
                     renderLiveBar: renderLiveBar, setupNav: setupNav,
                     updateLiveDot: updateLiveDot };
})();
