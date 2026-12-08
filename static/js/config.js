// connects the python scripts
const API_BASE = "/~s3021018/cgi-bin";

const EDINBURGH_BOUNDS = L.latLngBounds([55.81, -3.46], [56.02, -3.06]);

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