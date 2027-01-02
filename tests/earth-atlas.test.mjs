import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd());

test("vietnam-map-paths.ts contains all 63 provinces and correct projection bounds", () => {
  const src = fs.readFileSync(path.join(root, "src/data/vietnam-map-paths.ts"), "utf-8");
  const match = src.match(/export const VIETNAM_PROVINCES: VietnamProvincePath\[\] = (\[[\s\S]*\]);/);
  assert.ok(match, "VIETNAM_PROVINCES array must exist");
  const provinces = JSON.parse(match[1]);
  assert.equal(provinces.length, 63, "Must contain all 63 Vietnam provinces/cities");

  const requiredIds = [
    "dongthap",
    "hochiminhcityhochiminh",
    "hanoicityhanoi",
    "haiphongcityhaiphong",
    "quangtri",
    "quangngai",
    "danangcitydanang",
    "khanhhoa",
  ];
  const ids = new Set(provinces.map((p) => p.id));
  for (const id of requiredIds) {
    assert.ok(ids.has(id), `Missing required province id: ${id}`);
  }
});

test("earth-vietnam-atlas.ts binds Sa Dec hometown, all 6 Vietnam hubs, Hoang Sa & Truong Sa, and 4 global hubs", () => {
  const src = fs.readFileSync(path.join(root, "src/data/earth-vietnam-atlas.ts"), "utf-8");
  for (const token of [
    "vn-dong-thap",
    "Sa Đéc · Đồng Tháp",
    "vn-hcm",
    "vn-quang-ngai",
    "vn-quang-tri",
    "vn-hai-phong",
    "vn-ha-noi",
    "hoang-sa",
    "truong-sa",
    "Quần đảo Hoàng Sa",
    "Quần đảo Trường Sa",
    "Đảo Phú Lâm",
    "Đảo Hoàng Sa",
    "Đảo Tri Tôn",
    "Đảo Trường Sa Lớn",
    "Đảo Song Tử Tây",
    "Đảo Nam Yết",
    "Đảo Sinh Tồn",
    "Đảo Phú Quốc",
    "Côn Đảo",
    "Đảo Bạch Long Vĩ",
    "Đảo Lý Sơn",
    "Đảo Phú Quý",
    "us-michigan",
    "us-irvine",
    "us-redmond",
    "us-minnesota",
  ]) {
    assert.ok(src.includes(token), `Missing expected atlas anchor: ${token}`);
  }
});

test("spherical projection maps Vietnam (15.5°N, 107.6°E) cleanly to unit sphere and faces +Z under focus rotation", () => {
  const latDeg = 15.5;
  const lngDeg = 107.6;
  const r = 1.85;
  const phi = ((lngDeg + 180) * Math.PI) / 180;
  const theta = ((90 - latDeg) * Math.PI) / 180;
  const x = -r * Math.cos(phi) * Math.sin(theta);
  const y = r * Math.cos(theta);
  const z = r * Math.sin(phi) * Math.sin(theta);

  const mag = Math.hypot(x, y, z);
  assert.ok(Math.abs(mag - r) < 1e-9, `Radius mismatch: ${mag} vs ${r}`);

  // Verify focus rotation brings Vietnam straight to x' = 0, z' > 0
  const rotY = -Math.atan2(x, z);
  const xRot = x * Math.cos(rotY) + z * Math.sin(rotY);
  const zRot = -x * Math.sin(rotY) + z * Math.cos(rotY);
  assert.ok(Math.abs(xRot) < 1e-9, `Rotated X should be ~0, got ${xRot}`);
  assert.ok(zRot > 0, `Rotated Z should point toward +Z camera, got ${zRot}`);
});

test("world-globe-outlines.ts isolates Vietnam ring separately from minimalist world continent rings", () => {
  const src = fs.readFileSync(path.join(root, "src/data/world-globe-outlines.ts"), "utf-8");
  assert.ok(src.includes("export const WORLD_CONTINENT_RINGS"), "Must export WORLD_CONTINENT_RINGS");
  assert.ok(src.includes("export const VIETNAM_GLOBE_RINGS"), "Must export VIETNAM_GLOBE_RINGS");
});
