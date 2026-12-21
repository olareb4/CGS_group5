// ===== Shared header, footer and postcode pop-up =====
// Each page's <body> says which part of the site it is in, e.g.
//   <body data-site="community" data-page="nearby" data-root="../">
// and has <div id="site-header"></div> and <div id="site-footer"></div>.
// This script fills those in, so the navbar lives in one place.
//
// Each link is ["key", "Label", "file.html"]. The key matches data-page on the page.


// lets user choose which persona they want
(function () {
  try {
    if (sessionStorage.getItem("viewChosen") !== "yes") {
      const root = document.body.dataset.root || "../";
      window.location.replace(root + "index.html");
    }
  } catch (err) {
    // If the browser blocks storage, don't lock the visitor out
  }
})();

const SITES = {
  community: {
    label: "Community",
    links: [
      ["home", "Home", "index.html"],
      ["nearby", "Greenspaces Near Me", "nearby.html"],
      ["scores", "How the Scores Work", "scores.html"]
    ],
    postcodeSearch: true,
    searchPage: "nearby.html"
  },
  council: {
    label: "Council",
    links: [
      ["home", "Overview", "index.html"],
      ["access", "Neighbourhood Access", "access.html"],
      ["compare", "Compare Neighbourhoods", "compare.html"],
      ["analysis", "Analysis &amp; Statistics", "analysis.html"]
    ],
    postcodeSearch: false
  }
};

// ===== Accessibility switches (dyslexia font, high contrast) =====
// Each switch adds a class to <html> and remembers the choice in the browser.
const ACCESS_TOGGLES = [
  { id: "fontToggle", label: "Dyslexia-friendly font", className: "dyslexic-font", storageKey: "dyslexicFont" },
  { id: "contrastToggle", label: "High contrast", className: "high-contrast", storageKey: "highContrast" }
];

// Apply a saved choice and return true/false
function applySavedToggle(t) {
  let on = false;
  try { on = localStorage.getItem(t.storageKey) === "on"; } catch (err) {}
  document.documentElement.classList.toggle(t.className, on);
  return on;
}

// Build the button HTML for one switch
function toggleButton(t) {
  const on = applySavedToggle(t);
  return '<button type="button" class="btn btn-sm font-toggle" id="' + t.id + '" aria-pressed="' + on + '">' + t.label + "</button>";
}

// Make one switch clickable
function wireToggle(t) {
  document.getElementById(t.id).addEventListener("click", function () {
    const on = !document.documentElement.classList.contains(t.className);
    document.documentElement.classList.toggle(t.className, on);
    this.setAttribute("aria-pressed", String(on));
    try { localStorage.setItem(t.storageKey, on ? "on" : "off"); } catch (err) {}
  });
}

(function buildLayout() {
  const body = document.body;
  const siteKey = body.dataset.site;
  const site = SITES[siteKey];
  const page = body.dataset.page;
  const root = body.dataset.root || "";
  if (!site) { return; }

  // ----- Header -----
  function navLink(l) {
    const active = l[0] === page;
    return '<li class="nav-item"><a class="nav-link' + (active ? " active" : "") + '" href="' + l[2] + '"' +
      (active ? ' aria-current="page"' : "") + ">" + l[1] + "</a></li>";
  }
  const links = site.links.map(navLink).join("");

  const accessButtons = ACCESS_TOGGLES.map(toggleButton).join("");

  const searchButton = site.postcodeSearch
    ? '<button type="button" class="btn btn-gorse btn-sm" data-bs-toggle="modal" data-bs-target="#postcodeModal">Search a postcode</button>'
    : "";

  document.getElementById("site-header").outerHTML =
    '<a class="skip-link" href="#main">Skip to content</a>' +
    '<header class="site-header">' +
      '<nav class="navbar navbar-expand-xl" aria-label="Main">' +
        '<div class="container-fluid px-3 px-lg-4">' +
          '<a class="brand" href="index.html">' +
            '<img src="' + root + 'static/img/logo.svg" alt="" />' +
            '<span class="brand-name">Capital Greenspace</span>' +
            '<span class="brand-site">' + site.label + "</span>" +
          "</a>" +
          '<button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-controls="mainNav" aria-expanded="false" aria-label="Open menu">' +
            '<span class="navbar-toggler-icon"></span>' +
          "</button>" +
          '<div class="collapse navbar-collapse" id="mainNav">' +
            '<ul class="navbar-nav mx-xl-auto my-2 my-xl-0">' + links + "</ul>" +
            '<div class="header-actions pb-2 pb-xl-0">' +
              accessButtons +
              searchButton +
              '<div class="view-switch" role="group" aria-label="Choose a view">' +
                '<a href="' + root + 'community/index.html"' + (siteKey === "community" ? ' aria-current="true"' : "") + ">Community</a>" +
                '<a href="' + root + 'council/index.html"' + (siteKey === "council" ? ' aria-current="true"' : "") + ">Council</a>" +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</nav>" +
    "</header>";

  // Make the accessibility switches clickable
  ACCESS_TOGGLES.forEach(wireToggle);

  // ----- Footer: sitemap of the whole website -----
  function footerColumn(key) {
    const items = SITES[key].links.map(function (l) {
      return '<li><a href="' + root + key + "/" + l[2] + '">' + l[1] + "</a></li>";
    }).join("");
    return '<div class="col-6 col-md-3"><h2 class="footer-heading">' + SITES[key].label + '</h2><ul class="footer-links">' + items + "</ul></div>";
  }

  document.getElementById("site-footer").outerHTML =
    '<footer class="site-footer">' +
      '<div class="container-fluid px-3 px-lg-4">' +
        '<div class="row g-4">' +
          '<div class="col-md-6">' +
            '<a class="brand brand-footer" href="index.html"><img src="' + root + 'static/img/logo.svg" alt="" /><span class="brand-name">Capital Greenspace</span></a>' +
            '<p class="mt-3 mb-0 footer-about">Mapping the ecological value of Edinburgh\'s greenspaces, and who lives near them.</p>' +
          "</div>" +
          footerColumn("community") +
          footerColumn("council") +
        "</div>" +
        '<div class="footer-bottom">' +
          '<p class="mb-1">&copy; 2026 Capital Greenspace, Group 5</p>' +
          '<p class="footer-credits mb-0">Base map: &copy; OpenStreetMap contributors. ESRI World Imagery. Postcodes: postcodes.io.</p>' +
        "</div>" +
      "</div>" +
    "</footer>";

  // ----- Postcode pop-up (community pages only) -----
  if (site.postcodeSearch) {
    const modal = document.createElement("div");
    modal.innerHTML =
      '<div class="modal fade" id="postcodeModal" tabindex="-1" aria-labelledby="postcodeModalLabel" aria-hidden="true">' +
        '<div class="modal-dialog modal-dialog-centered">' +
          '<div class="modal-content" style="border-radius: 18px;">' +
            '<form id="postcodeForm" data-map-url="' + site.searchPage + '">' +
              '<div class="modal-header border-0 pb-0">' +
                '<h2 class="modal-title h3" id="postcodeModalLabel">Where are you?</h2>' +
                '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>' +
              "</div>" +
              '<div class="modal-body">' +
                '<p class="text-muted-strong">Enter an Edinburgh postcode to see the parks you can walk to.</p>' +
                '<label for="postcodeInput" class="form-label">Postcode</label>' +
                '<input type="text" id="postcodeInput" class="form-control form-control-lg" placeholder="EH8 8AS" autocomplete="postal-code" required />' +
                '<div id="postcodeMessage" class="small text-danger mt-2" role="alert"></div>' +
              "</div>" +
              '<div class="modal-footer border-0 pt-0">' +
                '<button type="button" class="btn btn-link text-muted-strong" data-bs-dismiss="modal">Not now</button>' +
                '<button type="submit" class="btn btn-primary">Show parks near me</button>' +
              "</div>" +
            "</form>" +
          "</div>" +
        "</div>" +
      "</div>";
    document.body.appendChild(modal.firstChild);
  }
})();