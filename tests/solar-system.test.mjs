import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import {
  computeEllipsePosition,
  computeInertialAxialQuaternion,
  computeKeplerAngularSpeed,
  computeOrbitPlaneQuaternion,
  computeSolarSystemLayout,
  computeSunlitFlyToPose,
  createNoisePermutation,
  disposeThreeSceneResources,
  fbm3,
  getPlanetArchetypeConfig,
  isPointOccludedBySpheres,
  latLonToUnitSphere,
  layoutProjectedLabels,
  ridgedFbm3,
  vnoise3,
} from "../src/utils/solar-system-kinematics.ts";

import {
  applyNightLightsShader,
  createAtmosphereMaterial,
  createPlanetaryRingMaterial,
  createStarfieldMaterial,
  createSunChromosphereMaterial,
  createSunCoronaMaterial,
  createSunPhotosphereMaterial,
} from "../src/utils/solar-system-shaders.ts";

function getWorldDirectionOfLocalAxis(obj, localAxis) {
  const origin = new THREE.Vector3(0, 0, 0).applyMatrix4(obj.matrixWorld);
  const tip = localAxis.clone().applyMatrix4(obj.matrixWorld);
  return tip.sub(origin).normalize();
}

test("Zero-precession axial spin hierarchy maintains time-invariant world polar axis (< 1e-6) while old XYZ single-mesh precesses", () => {
  const orbitPlaneQuat = computeOrbitPlaneQuaternion(0.08, 1.45);
  const orbitPlaneGroup = new THREE.Group();
  orbitPlaneGroup.quaternion.copy(orbitPlaneQuat);

  const carrierGroup = new THREE.Group();
  orbitPlaneGroup.add(carrierGroup);

  const visualScaleGroup = new THREE.Group();
  carrierGroup.add(visualScaleGroup);

  const axialTiltRad = (26.7 * Math.PI) / 180;
  const axialLonRad = 0.42;
  const axialGroup = new THREE.Group();
  axialGroup.quaternion.copy(
    computeInertialAxialQuaternion(orbitPlaneQuat, axialTiltRad, axialLonRad)
  );
  visualScaleGroup.add(axialGroup);

  const spinGroup = new THREE.Group();
  axialGroup.add(spinGroup);

  const planetMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 8, 8),
    new THREE.MeshBasicMaterial()
  );
  spinGroup.add(planetMesh);

  orbitPlaneGroup.updateMatrixWorld(true);
  const northLocal = new THREE.Vector3(0, 1, 0);
  const equatorLocal = new THREE.Vector3(1, 0, 0);
  const initialWorldPole = getWorldDirectionOfLocalAxis(planetMesh, northLocal);

  // Confirm polar axis is genuinely tilted by axialTiltRad (~26.7 deg) from world +Y
  const poleAngleFromWorldY = Math.acos(
    THREE.MathUtils.clamp(initialWorldPole.dot(new THREE.Vector3(0, 1, 0)), -1, 1)
  );
  assert.ok(
    Math.abs(poleAngleFromWorldY - axialTiltRad) < 1e-6,
    `Expected pole tilt ${axialTiltRad}, got ${poleAngleFromWorldY}`
  );

  // Spin 2 full revolutions across 360 steps while orbiting along an ellipse
  let maxPoleDrift = 0;
  let maxEquatorOrthogonalityError = 0;
  for (let i = 0; i <= 360; i++) {
    const theta = (i / 360) * Math.PI * 4;
    spinGroup.rotation.y = theta;
    computeEllipsePosition(14.5, 0.032, theta * 0.25, carrierGroup.position);
    orbitPlaneGroup.updateMatrixWorld(true);

    const poleNow = getWorldDirectionOfLocalAxis(planetMesh, northLocal);
    const drift = poleNow.distanceTo(initialWorldPole);
    if (drift > maxPoleDrift) maxPoleDrift = drift;

    const eqNow = getWorldDirectionOfLocalAxis(planetMesh, equatorLocal);
    const orthoErr = Math.abs(eqNow.dot(poleNow));
    if (orthoErr > maxEquatorOrthogonalityError) {
      maxEquatorOrthogonalityError = orthoErr;
    }
  }

  assert.ok(maxPoleDrift < 1e-6, `Polar axis drifted by ${maxPoleDrift}`);
  assert.ok(
    maxEquatorOrthogonalityError < 1e-6,
    `Equatorial orthogonality drift ${maxEquatorOrthogonalityError}`
  );

  // Control proof: demonstrate why the old single-mesh XYZ pattern failed
  const brokenMesh = new THREE.Mesh();
  brokenMesh.rotation.z = axialTiltRad;
  brokenMesh.updateMatrixWorld(true);
  const brokenPole0 = getWorldDirectionOfLocalAxis(brokenMesh, northLocal);
  brokenMesh.rotation.y = Math.PI;
  brokenMesh.updateMatrixWorld(true);
  const brokenPolePi = getWorldDirectionOfLocalAxis(brokenMesh, northLocal);
  const expectedBrokenSwing = 2 * Math.sin(axialTiltRad);
  assert.ok(
    Math.abs(brokenPole0.distanceTo(brokenPolePi) - expectedBrokenSwing) < 1e-5,
    "Control proof: old XYZ single-mesh should precess by 2*sin(tilt)"
  );
});

test("Co-axis cloud shell and equatorial Saturnian ring remain strictly aligned to planet polar axis", () => {
  const orbitPlaneQuat = computeOrbitPlaneQuaternion(0.068, 2.15);
  const orbitPlaneGroup = new THREE.Group();
  orbitPlaneGroup.quaternion.copy(orbitPlaneQuat);

  const carrierGroup = new THREE.Group();
  orbitPlaneGroup.add(carrierGroup);

  const axialGroup = new THREE.Group();
  axialGroup.quaternion.copy(
    computeInertialAxialQuaternion(orbitPlaneQuat, 0.466, 0.48)
  );
  carrierGroup.add(axialGroup);

  const planetSpinGroup = new THREE.Group();
  const cloudSpinGroup = new THREE.Group();
  const ringSpinGroup = new THREE.Group();
  axialGroup.add(planetSpinGroup, cloudSpinGroup, ringSpinGroup);

  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 2.9, 32, 1),
    new THREE.MeshBasicMaterial()
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringSpinGroup.add(ringMesh);

  const northLocal = new THREE.Vector3(0, 1, 0);
  const ringNormalLocal = new THREE.Vector3(0, 0, 1);

  for (let step = 0; step < 120; step++) {
    const t = step * 0.1;
    planetSpinGroup.rotation.y = t * 0.26;
    cloudSpinGroup.rotation.y = t * 0.33;
    ringSpinGroup.rotation.y = t * 0.04;
    orbitPlaneGroup.updateMatrixWorld(true);

    const planetPole = getWorldDirectionOfLocalAxis(planetSpinGroup, northLocal);
    const cloudPole = getWorldDirectionOfLocalAxis(cloudSpinGroup, northLocal);
    const ringNormal = getWorldDirectionOfLocalAxis(ringMesh, ringNormalLocal);

    assert.ok(planetPole.distanceTo(cloudPole) < 1e-6);
    assert.ok(
      Math.abs(Math.abs(ringNormal.dot(planetPole)) - 1) < 1e-6,
      "Ring plane must remain strictly equatorial"
    );
  }
});

test("Concentric Keplerian orbits never intersect across 1..5 planets, obey Kepler speed law, and moons sit strictly on rings with safe clearance", () => {
  const sampleLanguages = ["TypeScript", "Python", "JavaScript", "Rust", "Go"];

  for (let catCount = 1; catCount <= 5; catCount++) {
    const categories = [];
    let nextId = 1;
    for (let c = 0; c < catCount; c++) {
      const repoCount = c === 0 ? 5 : c === 1 ? 5 : c === 2 ? 1 : 4;
      const repoIds = [];
      for (let r = 0; r < repoCount; r++) repoIds.push(nextId++);
      categories.push({ name: sampleLanguages[c], repoIds });
    }

    const layout = computeSolarSystemLayout(categories);
    assert.equal(layout.planets.length, catCount);

    for (let i = 0; i < layout.planets.length; i++) {
      const pl = layout.planets[i];
      const perihelionInner =
        pl.semiMajorAxis * (1 - pl.eccentricity) - pl.maxMoonOuterRadius;

      if (i === 0) {
        assert.ok(
          perihelionInner > 4.6,
          `Innermost planet shell intrudes into Sun clearance: ${perihelionInner}`
        );
      } else {
        const prev = layout.planets[i - 1];
        const prevAphelionOuter =
          prev.semiMajorAxis * (1 + prev.eccentricity) + prev.maxMoonOuterRadius;
        assert.ok(
          perihelionInner - prevAphelionOuter > 0.5,
          `Shell overlap between planet ${i - 1} (${prevAphelionOuter}) and ${i} (${perihelionInner})`
        );
        // Kepler's 3rd law: inner orbits revolve strictly faster than outer orbits
        assert.ok(
          prev.angularSpeed > pl.angularSpeed,
          `Expected inner omega ${prev.angularSpeed} > outer omega ${pl.angularSpeed}`
        );
      }

      // Moon shell count & ring clearance invariants
      const totalMoons = pl.lunarShells.reduce((s, sh) => s + sh.moons.length, 0);
      if (totalMoons <= 3) {
        assert.equal(pl.lunarShells.length, 1);
      } else {
        assert.equal(pl.lunarShells.length, 2);
      }

      const ringOuter = pl.config.hasRing
        ? pl.config.radius * pl.config.ringOuterFactor
        : 0;
      const minRequiredClearance = Math.max(ringOuter + 0.85, pl.config.radius * 2.35);

      for (const shell of pl.lunarShells) {
        assert.ok(
          shell.radius >= minRequiredClearance,
          `Moon shell radius ${shell.radius} < required clearance ${minRequiredClearance}`
        );
        for (const moon of shell.moons) {
          const pos = new THREE.Vector3(
            Math.cos(moon.initialPhase) * shell.radius,
            0,
            Math.sin(moon.initialPhase) * shell.radius
          );
          assert.equal(pos.y, 0);
          assert.ok(Math.abs(pos.length() - shell.radius) < 1e-6);
        }
      }
    }
  }

  // Direct Kepler helper check
  assert.ok(computeKeplerAngularSpeed(8) > computeKeplerAngularSpeed(16));
  // Retrograde check on 4th / Other volcanic archetype
  const otherCfg = getPlanetArchetypeConfig("Other", 0);
  assert.equal(otherCfg.spinDir, -1);
});

test("Sun-lit terminator fly-to always places camera on illuminated hemisphere looking directly at target body", () => {
  const testPositions = [
    new THREE.Vector3(8.2, 0.3, -4.5),
    new THREE.Vector3(10.5, -0.4, 9.8),
    new THREE.Vector3(-21.4, 0.7, 9.2),
    new THREE.Vector3(-12.0, -0.2, -15.5),
  ];

  for (const pos of testPositions) {
    const pose = computeSunlitFlyToPose(pos, 1.18, false, 28, false);
    assert.ok(
      pose.lookAt.distanceTo(pos) < 1e-6,
      "Fly-to must look directly at live body center"
    );

    const toSun = pos.clone().negate().normalize();
    const toCam = pose.cameraPos.clone().sub(pos).normalize();
    const illumDot = toCam.dot(toSun);
    assert.ok(
      illumDot > 0.35,
      `Camera should face illuminated hemisphere (dot=${illumDot})`
    );
  }
});

test("Analytical ray-sphere occlusion and 2D priority label decluttering prevent overlapping and edge-clipped labels", () => {
  const camPos = new THREE.Vector3(0, 12, 34);
  const occluders = [
    { id: "root", center: new THREE.Vector3(0, 0, 0), radius: 2.0 },
    { id: "cat-TypeScript", center: new THREE.Vector3(0, 5, 16), radius: 1.18 },
  ];

  // Background planet directly behind TypeScript along camera ray must report occluded
  assert.equal(
    isPointOccludedBySpheres(
      camPos,
      new THREE.Vector3(0, 0, 2),
      "cat-JavaScript",
      occluders
    ),
    true
  );

  // Foreground planet is not occluded by itself
  assert.equal(
    isPointOccludedBySpheres(
      camPos,
      new THREE.Vector3(0, 5, 16),
      "cat-TypeScript",
      occluders
    ),
    false
  );

  // Two overlapping candidates (e.g., Python · 5 vs global-osint-core) + one edge-clipped candidate
  const candidates = [
    {
      id: "cat-Python",
      worldPos: new THREE.Vector3(-12, 0, 8),
      worldRadius: 1.28,
      ndcX: -0.45,
      ndcY: 0.15,
      ndcZ: 0.6,
      width: 84,
      height: 22,
      priority: 60,
      isFocus: false,
      isRootOrCategory: true,
    },
    {
      id: "repo-global-osint-core",
      worldPos: new THREE.Vector3(-12.2, 0, 8.2),
      worldRadius: 0.46,
      ndcX: -0.45,
      ndcY: 0.15,
      ndcZ: 0.62,
      width: 118,
      height: 22,
      priority: 30,
      isFocus: false,
      isRootOrCategory: false,
    },
    {
      id: "repo-edge-stub",
      worldPos: new THREE.Vector3(24, 0, 4),
      worldRadius: 0.46,
      ndcX: 0.99,
      ndcY: 0.0,
      ndcZ: 0.65,
      width: 96,
      height: 22,
      priority: 30,
      isFocus: false,
      isRootOrCategory: false,
    },
  ];

  const placed = layoutProjectedLabels(candidates, occluders, {
    width: 1000,
    height: 620,
    cameraPos: camPos,
    fovRad: (44 * Math.PI) / 180,
  });

  const pyRes = placed.get("cat-Python");
  const repoRes = placed.get("repo-global-osint-core");
  const edgeRes = placed.get("repo-edge-stub");

  assert.ok(pyRes.visible && pyRes.opacity > 0.5);
  if (repoRes.visible) {
    // Must be separated in 2D AABB space (no stacking on top of Python · 5)
    const pyBox = {
      l: pyRes.x - (84 * pyRes.scale) / 2,
      r: pyRes.x + (84 * pyRes.scale) / 2,
      t: pyRes.y - (22 * pyRes.scale) / 2,
      b: pyRes.y + (22 * pyRes.scale) / 2,
    };
    const rBox = {
      l: repoRes.x - (118 * repoRes.scale) / 2,
      r: repoRes.x + (118 * repoRes.scale) / 2,
      t: repoRes.y - (22 * repoRes.scale) / 2,
      b: repoRes.y + (22 * repoRes.scale) / 2,
    };
    const overlaps = !(
      rBox.r <= pyBox.l ||
      rBox.l >= pyBox.r ||
      rBox.b <= pyBox.t ||
      rBox.t >= pyBox.b
    );
    assert.equal(overlaps, false, "Placed labels must not overlap");
  }

  // Edge stub at ndcX = 0.99 must be faded out cleanly or pulled inside bounds without clipping
  if (edgeRes.visible) {
    assert.ok(
      edgeRes.x + (96 * edgeRes.scale) / 2 <= 1000,
      "Visible edge label must not clip outside right viewport border"
    );
  }
});

test("3D spherical value noise is deterministic, bounded in [0, 1], and strictly seamless across lon=0 / lon=2*PI", () => {
  const perm1 = createNoisePermutation(424242);
  const perm2 = createNoisePermutation(424242);

  for (let latStep = -8; latStep <= 8; latStep++) {
    const lat = (latStep / 8) * (Math.PI * 0.48);
    const p0 = latLonToUnitSphere(lat, 0);
    const p2pi = latLonToUnitSphere(lat, Math.PI * 2);

    const n0 = fbm3(p0.x * 3.2, p0.y * 3.2, p0.z * 3.2, 5, 2.05, 0.5, perm1);
    const n2pi = fbm3(p2pi.x * 3.2, p2pi.y * 3.2, p2pi.z * 3.2, 5, 2.05, 0.5, perm2);
    const r0 = ridgedFbm3(p0.x * 4.5, p0.y * 4.5, p0.z * 4.5, 4, 2.1, 0.5, perm1);
    const r2pi = ridgedFbm3(p2pi.x * 4.5, p2pi.y * 4.5, p2pi.z * 4.5, 4, 2.1, 0.5, perm2);

    assert.ok(n0 >= 0 && n0 <= 1);
    assert.ok(r0 >= 0 && r0 <= 1);
    assert.ok(
      Math.abs(n0 - n2pi) < 1e-6,
      `fbm3 seam mismatch at lat=${lat}: ${n0} vs ${n2pi}`
    );
    assert.ok(
      Math.abs(r0 - r2pi) < 1e-6,
      `ridgedFbm3 seam mismatch at lat=${lat}: ${r0} vs ${r2pi}`
    );

    const v = vnoise3(p0.x * 7, p0.y * 7, p0.z * 7, perm1);
    assert.ok(v >= 0 && v <= 1);
  }
});

test("GLSL shader factories expose required uniforms, blending flags, and night-lights material patch", () => {
  const sunPhoto = createSunPhotosphereMaterial();
  assert.ok("uTime" in sunPhoto.uniforms);

  const sunChromo = createSunChromosphereMaterial();
  assert.equal(sunChromo.side, THREE.BackSide);
  assert.equal(sunChromo.blending, THREE.AdditiveBlending);
  assert.equal(sunChromo.depthWrite, false);

  const sunCorona = createSunCoronaMaterial();
  assert.ok("uTime" in sunCorona.uniforms && "uIntensity" in sunCorona.uniforms);
  assert.equal(sunCorona.blending, THREE.AdditiveBlending);

  const atmo = createAtmosphereMaterial({
    dayColor: "#67D4FF",
    terminatorColor: "#E5B85C",
  });
  assert.ok("uSunPos" in atmo.uniforms);
  assert.equal(atmo.blending, THREE.AdditiveBlending);
  assert.equal(atmo.depthWrite, false);

  const ring = createPlanetaryRingMaterial({
    innerRadius: 1.74,
    outerRadius: 2.92,
    planetRadius: 1.28,
  });
  assert.ok("uPlanetCenter" in ring.uniforms);
  assert.ok("uPlanetRadius" in ring.uniforms);
  assert.ok("uSunPos" in ring.uniforms);
  assert.equal(ring.side, THREE.DoubleSide);
  assert.equal(ring.transparent, true);

  const stars = createStarfieldMaterial();
  assert.ok("uTime" in stars.uniforms && "uPixelRatio" in stars.uniforms);

  const stdMat = new THREE.MeshStandardMaterial();
  const nightUniforms = applyNightLightsShader(stdMat, new THREE.Vector3(0, 0, 0));
  assert.ok(nightUniforms.uNightSunPos.value instanceof THREE.Vector3);
  assert.equal(stdMat.customProgramCacheKey(), "solar-night-lights-v1");
  assert.equal(typeof stdMat.onBeforeCompile, "function");

  sunPhoto.dispose();
  sunChromo.dispose();
  sunCorona.dispose();
  atmo.dispose();
  ring.dispose();
  stars.dispose();
  stdMat.dispose();
});

test("disposeThreeSceneResources disposes every unique geometry, material, standard & shader-uniform texture, and light exactly once", () => {
  const scene = new THREE.Scene();

  const sharedGeo = new THREE.SphereGeometry(0.46, 8, 8);
  const uniqueGeo = new THREE.BoxGeometry(1, 1, 1);

  const texMap = new THREE.DataTexture(new Uint8Array(16), 2, 2);
  const texNormal = new THREE.DataTexture(new Uint8Array(16), 2, 2);
  const texUniform = new THREE.DataTexture(new Uint8Array(16), 2, 2);
  const texSprite = new THREE.DataTexture(new Uint8Array(16), 2, 2);
  const texExtra = new THREE.DataTexture(new Uint8Array(16), 2, 2);

  const stdMat = new THREE.MeshStandardMaterial({
    map: texMap,
    normalMap: texNormal,
  });
  const shaderMat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: texUniform } },
  });
  const spriteMat = new THREE.SpriteMaterial({ map: texSprite });
  const light = new THREE.PointLight(0xffffff, 1);

  const spyCounts = new Map();
  const spyDispose = (label, obj) => {
    const orig = obj.dispose.bind(obj);
    obj.dispose = () => {
      spyCounts.set(label, (spyCounts.get(label) || 0) + 1);
      return orig();
    };
  };

  spyDispose("sharedGeo", sharedGeo);
  spyDispose("uniqueGeo", uniqueGeo);
  spyDispose("stdMat", stdMat);
  spyDispose("shaderMat", shaderMat);
  spyDispose("spriteMat", spriteMat);
  spyDispose("texMap", texMap);
  spyDispose("texNormal", texNormal);
  spyDispose("texUniform", texUniform);
  spyDispose("texSprite", texSprite);
  spyDispose("texExtra", texExtra);
  spyDispose("light", light);

  // Two meshes share sharedGeo + stdMat, one mesh uses uniqueGeo + multi-material, plus a Sprite & Light
  const m1 = new THREE.Mesh(sharedGeo, stdMat);
  const m2 = new THREE.Mesh(sharedGeo, stdMat);
  const m3 = new THREE.Mesh(uniqueGeo, [stdMat, shaderMat]);
  const sp = new THREE.Sprite(spriteMat);
  scene.add(m1, m2, m3, sp, light);

  const summary = disposeThreeSceneResources(scene, [texExtra]);

  assert.equal(summary.geometries, 2);
  assert.equal(summary.materials, 3);
  assert.equal(summary.textures, 5);
  assert.equal(summary.lights, 1);
  assert.equal(scene.children.length, 0);

  for (const [label, count] of spyCounts.entries()) {
    assert.equal(count, 1, `Expected ${label}.dispose() to be called exactly once, got ${count}`);
  }
});

test("GLSL ES §8.3 compliance: all exported shaders strictly satisfy smoothstep(edge0 < edge1) and safe Sun shader bounds", () => {
  const sunPhoto = createSunPhotosphereMaterial();
  const sunChromo = createSunChromosphereMaterial();
  const sunCorona = createSunCoronaMaterial();
  const atmo = createAtmosphereMaterial({
    dayColor: "#67D4FF",
    terminatorColor: "#E5B85C",
  });
  const ring = createPlanetaryRingMaterial({
    innerRadius: 1.74,
    outerRadius: 2.92,
    planetRadius: 1.28,
  });
  const stars = createStarfieldMaterial();

  // Trigger applyNightLightsShader.onBeforeCompile against Three.js ShaderLib.standard chunks
  const stdMat = new THREE.MeshStandardMaterial();
  applyNightLightsShader(stdMat, new THREE.Vector3(0, 0, 0));
  const mockShader = {
    uniforms: {},
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
  };
  stdMat.onBeforeCompile(mockShader, /** @type {any} */ ({}));

  const shaderSources = [
    ["sunPhotosphere.vs", sunPhoto.vertexShader],
    ["sunPhotosphere.fs", sunPhoto.fragmentShader],
    ["sunChromosphere.vs", sunChromo.vertexShader],
    ["sunChromosphere.fs", sunChromo.fragmentShader],
    ["sunCorona.vs", sunCorona.vertexShader],
    ["sunCorona.fs", sunCorona.fragmentShader],
    ["atmosphere.vs", atmo.vertexShader],
    ["atmosphere.fs", atmo.fragmentShader],
    ["planetaryRing.vs", ring.vertexShader],
    ["planetaryRing.fs", ring.fragmentShader],
    ["starfield.vs", stars.vertexShader],
    ["starfield.fs", stars.fragmentShader],
    ["nightLights.vs", mockShader.vertexShader],
    ["nightLights.fs", mockShader.fragmentShader],
  ];

  // Check every smoothstep(arg0, arg1, ...) call for numeric descending edges (edge0 >= edge1)
  const smoothstepRegex = /smoothstep\s*\(\s*([^,]+?)\s*,\s*([^,]+?)\s*,/g;
  const numRegex = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
  const scaledRadiusRegex = /^uPlanetRadius\s*\*\s*([+-]?(?:\d+\.?\d*|\.\d+))$/;
  let totalChecked = 0;

  for (const [name, src] of shaderSources) {
    for (const match of src.matchAll(smoothstepRegex)) {
      const rawA = match[1].trim();
      const rawB = match[2].trim();
      if (numRegex.test(rawA) && numRegex.test(rawB)) {
        const a = Number(rawA);
        const b = Number(rawB);
        totalChecked++;
        assert.ok(
          a < b,
          `GLSL ES §8.3 UB in ${name}: smoothstep(${rawA}, ${rawB}, ...) must satisfy edge0 < edge1`
        );
      } else {
        const mA = rawA.match(scaledRadiusRegex);
        const mB = rawB.match(scaledRadiusRegex);
        if (mA && mB) {
          totalChecked++;
          assert.ok(
            Number(mA[1]) < Number(mB[1]),
            `GLSL ES §8.3 UB in ${name}: smoothstep(${rawA}, ${rawB}, ...) must satisfy edge0 < edge1`
          );
        }
      }
    }
  }
  assert.ok(totalChecked >= 18, `Expected >= 18 smoothstep calls verified, found ${totalChecked}`);

  // Verify photosphere upper-clamps NdotV and chromosphere uses BackSide |dot(N, V)| falloff
  assert.match(sunPhoto.fragmentShader, /clamp\s*\(\s*dot\s*\(\s*N\s*,\s*V\s*\)\s*,\s*0\.0\s*,\s*1\.0\s*\)/);
  assert.doesNotMatch(sunChromo.fragmentShader, /1\.0\s*-\s*abs\s*\(\s*dot\s*\(\s*N\s*,\s*V\s*\)\s*\)/);
  assert.ok(!("uTime" in ring.uniforms), "Unused uTime uniform should be removed from planetary ring shader");

  sunPhoto.dispose();
  sunChromo.dispose();
  sunCorona.dispose();
  atmo.dispose();
  ring.dispose();
  stars.dispose();
  stdMat.dispose();
});

test("Adversarial layoutProjectedLabels stress (480x360, 25 clustered labels + HUD + dual isFocus) yields 0 visible overlaps and 0 HUD collisions", () => {
  const camPos = new THREE.Vector3(0, 12, 34);
  const viewport = {
    width: 480,
    height: 360,
    cameraPos: camPos,
    fovRad: (44 * Math.PI) / 180,
  };
  const hudAvoidRects = [
    { left: 300, top: 0, right: 480, bottom: 58 }, // top-right camera controls
    { left: 0, top: 316, right: 240, bottom: 360 }, // bottom-left legend
  ];

  const assertNoVisibleOverlaps = (label, candidates, placedMap) => {
    const visibleBoxes = [];
    for (const c of candidates) {
      const res = placedMap.get(c.id);
      assert.ok(res, `${label}: missing result for ${c.id}`);
      if (!res.visible || res.opacity <= 0.25 || (res.occluded && !c.isFocus)) continue;

      const halfW = (c.width * res.scale) * 0.5;
      const halfH = (c.height * res.scale) * 0.5;
      const box = {
        id: c.id,
        left: res.x - halfW,
        right: res.x + halfW,
        top: res.y - halfH,
        bottom: res.y + halfH,
      };

      assert.ok(
        box.left >= 0 && box.right <= viewport.width && box.top >= 0 && box.bottom <= viewport.height,
        `${label}: visible pill ${c.id} clipped outside viewport: ${JSON.stringify(box)}`
      );

      for (const hud of hudAvoidRects) {
        const hitsHud = !(
          box.right <= hud.left ||
          box.left >= hud.right ||
          box.bottom <= hud.top ||
          box.top >= hud.bottom
        );
        assert.equal(
          hitsHud,
          false,
          `${label}: visible pill ${c.id} (opacity=${res.opacity.toFixed(2)}) overlaps HUD ${JSON.stringify(hud)}`
        );
      }

      for (const prev of visibleBoxes) {
        const hitsPrev = !(
          box.right <= prev.left ||
          box.left >= prev.right ||
          box.bottom <= prev.top ||
          box.top >= prev.bottom
        );
        assert.equal(
          hitsPrev,
          false,
          `${label}: visible pills ${prev.id} and ${box.id} overlap (${JSON.stringify(prev)} vs ${JSON.stringify(box)})`
        );
      }
      visibleBoxes.push(box);
    }
    return visibleBoxes;
  };

  // Scenario A: 25 tightly clustered labels in 480x360 (1 root + 7 categories + 17 repos)
  const clustered = [
    {
      id: "root",
      worldPos: new THREE.Vector3(0, 0, 0),
      worldRadius: 2.0,
      ndcX: 0,
      ndcY: 0,
      ndcZ: 0.5,
      width: 108,
      height: 24,
      priority: 70,
      isFocus: false,
      isRootOrCategory: true,
    },
  ];
  for (let i = 1; i <= 7; i++) {
    clustered.push({
      id: `cat-${i}`,
      worldPos: new THREE.Vector3(i * 0.2, 0, i * 0.15),
      worldRadius: 1.15,
      ndcX: (i - 4) * 0.015,
      ndcY: (i % 3 - 1) * 0.015,
      ndcZ: 0.51 + i * 0.005,
      width: 96,
      height: 22,
      priority: 60,
      isFocus: false,
      isRootOrCategory: true,
    });
  }
  for (let i = 1; i <= 17; i++) {
    clustered.push({
      id: `repo-${i}`,
      worldPos: new THREE.Vector3((i - 9) * 0.12, 0, 0.4),
      worldRadius: 0.46,
      ndcX: (i - 9) * 0.02,
      ndcY: ((i % 5) - 2) * 0.02,
      ndcZ: 0.58 + i * 0.003,
      width: 112,
      height: 22,
      priority: 30,
      isFocus: false,
      isRootOrCategory: false,
    });
  }
  const placedCluster = layoutProjectedLabels(clustered, [], viewport, hudAvoidRects);
  const clusterBoxes = assertNoVisibleOverlaps("25-cluster", clustered, placedCluster);
  assert.ok(clusterBoxes.length >= 4, "Should still place multiple clean non-overlapping pills");

  // Scenario B: 2 planets directly adjacent to top-right HUD + dual isFocus (hover + selected)
  const hudDualFocus = [
    {
      id: "cat-TypeScript",
      worldPos: new THREE.Vector3(12, 8, 0),
      worldRadius: 1.18,
      ndcX: 0.65,
      ndcY: 0.86,
      ndcZ: 0.52,
      width: 108,
      height: 22,
      priority: 100, // hovered
      isFocus: true,
      isRootOrCategory: true,
    },
    {
      id: "cat-Python",
      worldPos: new THREE.Vector3(12.2, 7.9, 0.2),
      worldRadius: 1.28,
      ndcX: 0.66,
      ndcY: 0.84,
      ndcZ: 0.54,
      width: 96,
      height: 22,
      priority: 90, // selected
      isFocus: true,
      isRootOrCategory: true,
    },
  ];
  const placedHudDual = layoutProjectedLabels(hudDualFocus, [], viewport, hudAvoidRects);
  const dualBoxes = assertNoVisibleOverlaps("hud-dual-focus", hudDualFocus, placedHudDual);
  assert.ok(
    dualBoxes.some((b) => b.id === "cat-TypeScript"),
    "Highest-priority focused pill near HUD must find a clean HUD-clear slot"
  );
  assert.ok(
    dualBoxes.some((b) => b.id === "cat-Python"),
    "Second focused pill near HUD should also resolve to a clean non-overlapping HUD-clear slot"
  );
});

test("disposeThreeSceneResources disposes ShaderMaterial Texture[] array uniforms and extraGeometries once while preserving Sprite shared geometry", () => {
  const scene = new THREE.Scene();

  const tArr0 = new THREE.DataTexture(new Uint8Array(16), 2, 2);
  const tArr1 = new THREE.DataTexture(new Uint8Array(16), 2, 2);
  const tShared = new THREE.DataTexture(new Uint8Array(16), 2, 2);
  const orphanMoonGeo = new THREE.SphereGeometry(0.46, 8, 8);

  const shaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTextureArray: { value: [tArr0, tArr1, tShared] },
      uSingleTex: { value: tShared },
      uScalar: { value: 1.0 },
    },
  });
  const meshGeo = new THREE.BoxGeometry(1, 1, 1);
  const spriteMat = new THREE.SpriteMaterial();
  const sprite = new THREE.Sprite(spriteMat);

  const counts = new Map();
  const spy = (name, obj) => {
    const orig = obj.dispose.bind(obj);
    obj.dispose = () => {
      counts.set(name, (counts.get(name) || 0) + 1);
      return orig();
    };
  };

  spy("tArr0", tArr0);
  spy("tArr1", tArr1);
  spy("tShared", tShared);
  spy("orphanMoonGeo", orphanMoonGeo);
  spy("meshGeo", meshGeo);
  spy("shaderMat", shaderMat);
  spy("spriteMat", spriteMat);

  // Spy on Sprite's shared internal BufferGeometry without breaking it
  let spriteGeoDisposeCount = 0;
  const origSpriteGeoDispose = sprite.geometry.dispose.bind(sprite.geometry);
  sprite.geometry.dispose = () => {
    spriteGeoDisposeCount++;
    return origSpriteGeoDispose();
  };

  scene.add(new THREE.Mesh(meshGeo, shaderMat), sprite);

  try {
    const summary = disposeThreeSceneResources(scene, undefined, undefined, [orphanMoonGeo]);
    assert.equal(summary.textures, 3);
    assert.equal(summary.geometries, 2);
    assert.equal(summary.materials, 2);
    assert.equal(spriteGeoDisposeCount, 0, "Sprite shared internal geometry must NEVER be disposed");
    for (const [name, count] of counts.entries()) {
      assert.equal(count, 1, `Expected ${name}.dispose() === 1, got ${count}`);
    }
  } finally {
    sprite.geometry.dispose = origSpriteGeoDispose;
  }
});

test("Selected-scale (1.16x) ring-to-moon clearance invariant holds on ringed Python planet across 0..8 categories and 0..30 repos", () => {
  const MOON_RADIUS = 0.46;
  const SELECTED_SCALE = 1.16;

  // Test Python across repo counts 1..30
  for (const repoCount of [1, 3, 5, 12, 30]) {
    const repoIds = Array.from({ length: repoCount }, (_, idx) => idx + 1);
    const layout = computeSolarSystemLayout([
      { name: "JavaScript", repoIds: [101] },
      { name: "TypeScript", repoIds: [201, 202, 203, 204, 205] },
      { name: "Python", repoIds },
    ]);

    const python = layout.planets.find((p) => p.name === "Python");
    assert.ok(python && python.config.hasRing, "Python must be a ringed planet");
    const ringOuter = python.config.radius * python.config.ringOuterFactor;
    const innerMoonRadius = python.lunarShells[0].radius;
    const selectedClearance = innerMoonRadius - MOON_RADIUS - ringOuter * SELECTED_SCALE;

    assert.ok(
      selectedClearance > 0.15,
      `At 1.16x selected scale (repoCount=${repoCount}), inner moon surface (${innerMoonRadius - MOON_RADIUS}) must clear scaled ring outer (${ringOuter * SELECTED_SCALE}) by > 0.15, got ${selectedClearance}`
    );
  }

  // Verify 0..8 categories still satisfy Sun clearance and non-intersecting planetary shells
  const langs = ["JavaScript", "TypeScript", "Python", "Other", "Rust", "Go", "C++", "Java"];
  for (let count = 0; count <= 8; count++) {
    const cats = langs.slice(0, count).map((name, idx) => ({
      name,
      repoIds: Array.from({ length: (idx % 6) + 1 }, (_, k) => idx * 100 + k + 1),
    }));
    const layout = computeSolarSystemLayout(cats);
    assert.equal(layout.planets.length, count);
    for (let i = 0; i < layout.planets.length; i++) {
      const pl = layout.planets[i];
      const perihelionInner = pl.semiMajorAxis * (1 - pl.eccentricity) - pl.maxMoonOuterRadius;
      if (i === 0) {
        assert.ok(perihelionInner > 4.6, `Count=${count}: innermost perihelion ${perihelionInner} <= 4.6`);
      } else {
        const prev = layout.planets[i - 1];
        const prevAphelionOuter = prev.semiMajorAxis * (1 + prev.eccentricity) + prev.maxMoonOuterRadius;
        assert.ok(
          perihelionInner - prevAphelionOuter > 1.0,
          `Count=${count}: shell overlap between planet ${i - 1} and ${i}`
        );
      }
    }
  }
});
