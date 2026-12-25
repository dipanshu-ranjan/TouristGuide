import test from "node:test";
import assert from "node:assert/strict";
import {
  buildGoogleMapsDirectionsUrl,
  buildOpenStreetMapDirectionsUrl,
  haversineDistanceKm,
} from "../../src/backend/services/geo";

test("haversineDistanceKm computes realistic great-circle distance between Delhi and Taj Mahal", () => {
  const km = haversineDistanceKm(28.6139, 77.209, 27.1751, 78.0421);
  assert.ok(km > 170 && km < 190, `Expected ~180 km, got ${km}`);
});

test("directions URL builders format OSM and Google Maps links cleanly", () => {
  const osm = buildOpenStreetMapDirectionsUrl(28.6139, 77.209, 27.1751, 78.0421);
  assert.ok(osm.startsWith("https://www.openstreetmap.org/directions?"));
  assert.ok(osm.includes("28.6139"));
  assert.ok(osm.includes("78.0421"));

  const gmaps = buildGoogleMapsDirectionsUrl(27.1751, 78.0421, "Taj Mahal");
  assert.equal(
    gmaps,
    "https://www.google.com/maps/search/?api=1&query=27.1751,78.0421(Taj%20Mahal)"
  );
});
