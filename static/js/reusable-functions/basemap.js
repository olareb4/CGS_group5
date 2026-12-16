console.log("basemap.js loaded");

let appMap = null;     // the Leaflet map, if this page has <div id="map">

let layerControl = null;

const EDINBURGH_BOUNDS = L.latLngBounds([55.86, -3.5], [56.02, -3.05]);


function initialiseMap() {

  console.log("Initialising map");
  console.trace()
  

appMap = L.map("map", {
    maxBounds: EDINBURGH_BOUNDS.pad(0.05),
    maxBoundsViscosity: 0, //how strong users can go past bounds
    minZoom: 11,
    zoomControl: false, // we add one later
    preferCanvas: true
  }).fitBounds(EDINBURGH_BOUNDS);

  L.control.zoom({ position: "topright" }).addTo(appMap);

  // Pplaceholder for the features
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(appMap);

  layerControl = L.control.layers(
        {},
        {},
        {
            position: "topright",
            collapsed: true
        }
    ).addTo(appMap);

    appMap.on("overlayadd", function (event) {

        if (event.layer === parksLayer) {

            parksLayer.bringToBack();

        }

         if (event.layer === neighbourhoodsLayer) {

            neighbourhoodsLayer.bringToBack();

        }

    });

    // Register access points
    
    
  
   //loadParks();//here we load the parks
   //loadNeighbourhoods();
   //loadMapLayers(); //load both layers and add the layer control
}