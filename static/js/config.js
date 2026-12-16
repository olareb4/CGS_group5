// connects the python scripts
const API_BASE = "/~s3021018/cgi-bin";

//-3.441467,55.868452,-3.023987,56.025414

const EDINBURGH_BOUNDS = L.latLngBounds([55.86, -3.5], [56.02, -3.05]);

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