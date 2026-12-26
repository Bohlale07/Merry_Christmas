"use strict";

// Run with node scripts/check-art.cjs. Geometry checks require no browser.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = vm.createContext({
  location: { hash: "#to=Test+Recipient" },
  URLSearchParams,
  Path2D: class { moveTo() {} lineTo() {} closePath() {} addPath() {} },
  volume: { available: () => true }
});
for (const file of ["card", "art", "hand-shape"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../dist", file + ".js"), "utf8"), context);
}
const { card, artwork, handShape } = vm.runInContext("({card, artwork, handShape})", context);
assert.equal(new Set(card.languages.map(entry => entry.language)).size, 150);
assert.equal(card.languages[0].language, "English");
const scene = artwork.scene(false);
const petals = scene.object.patches.filter(patch => patch.reading);
assert.equal(petals.length, 30);
assert.equal(scene.landmarks.length, 150);
for (const [i, mark] of scene.landmarks.entries()) {
  const petal = petals.find(patch => patch.surface === mark.surface);
  assert.equal(mark.text, card.languages[i].text);
  assert.equal(petal.reading.first + Math.round((mark.v*13 - 2.5)/2), i);
  for (const u of [.19,.5,.81]) {
    const p = mark.surface(u, mark.v);
    assert.ok(Object.values(p).every(Number.isFinite));
  }
}

const normals = new Int8Array(Buffer.from(handShape.normals, "base64"));
const vertices = normals.length / 3;
assert.equal(Buffer.from(handShape.positions,"base64").length, vertices*6);
assert.equal(Buffer.from(handShape.colors,"base64").length, vertices*3);
const triangles = Buffer.from(handShape.triangles, "base64");
const corners = new Set();
for (let face = 0; face < triangles.length; face += 6) {
  const ids = [0,2,4].map(offset => triangles.readUInt16LE(face + offset));
  assert.ok(ids.every(i => i < vertices));
  const axis = k => Math.abs(ids.reduce((sum,i) => sum+normals[i*3+k],0));
  const side = Number(axis(0)>axis(2));
  for (const id of ids) corners.add(id*2+side);
}
assert.ok(corners.size < 65536, "Hand including texture seams must fit WebGL 1 indices");
assert.equal(artwork.scene(true).object.sculpt,handShape);
console.log("Verified 150 text locations and", corners.size, "indexed hand vertices including seams.");
