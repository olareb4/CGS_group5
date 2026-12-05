// Web address of the folder holding the Python data scripts, with no slash at the end.
const API_BASE = "/~s3021018/cgi-bin";

// Area the maps are limited to: [south-west corner], [north-east corner]
const EDINBURGH_BOUNDS = L.latLngBounds([55.81, -3.46], [56.02, -3.06]);

// ===== Welcome page first =====
// If the visitor hasn't chosen Community or Council on the welcome page yet,
// send them there before showing anything else.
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