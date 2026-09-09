"use client";

import * as THREE from "three";
import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Float,
  MarchingCube,
  MarchingCubes,
  MeshTransmissionMaterial,
  Sparkles,
} from "@react-three/drei";

/* -------------------------------------------------------
   WEATHER TYPES

   pressure and condition are optional so the component
   still works standalone with just {temperature, humidity,
   wind, rain}. When the caller has real weather data, pass
   both — condition is what drives the qualitatively
   different "physiologies" (snow/storm/clear) rather than
   just continuous parameter tweaks.
------------------------------------------------------- */

export type Condition = "clear" | "cloudy" | "rain" | "snow" | "storm";

export type Weather = {
  temperature: number; // Celsius
  humidity: number; // 0 - 100
  wind: number; // km/h
  rain: number; // 0 - 1
  pressure?: number; // hPa, sea-level average ~1013
  condition?: Condition;
};

const defaultWeather: Weather = {
  temperature: 12,
  humidity: 87,
  wind: 18,
  rain: 0.8,
};

function inferCondition(weather: Weather): Condition {
  if (weather.condition) return weather.condition;
  if (weather.temperature < 2 && weather.rain > 0.3) return "snow";
  if (weather.rain > 0.75 && weather.wind > 27) return "storm";
  if (weather.rain > 0.3) return "rain";
  if (weather.rain <= 0.1 && weather.humidity < 55) return "clear";
  return "cloudy";
}

/* -------------------------------------------------------
   METABALL ORGANISM

   A cluster of core metaballs continuously orbits, merges
   and splits to read as one implicit liquid surface. Rain
   adds a second set of metaballs that bud off the bottom
   of the body and stretch downward — they thin and pinch
   off naturally from field falloff as they drift away, no
   per-frame geometry hacks required.

   Weather mapping:
   - humidity -> ball strength/subtract (size + softness)
   - wind     -> horizontal orbit amplitude
   - temperature -> overall motion speed
   - rain     -> number + reach of downward drip metaballs
   - pressure -> slight taut/loose bias on strength

   Ball positions must stay roughly within the MarchingCubes
   field's [-1, 1] world-space domain (see drei's addBall
   mapping of 0.5 + pos * 0.5), so every amplitude below is
   sized to stay well inside that bound even with Float's
   added drift on top.
------------------------------------------------------- */

const CORE_COUNT = 5;

function MetaballOrganism({ weather }: { weather: Weather }) {
  const condition = inferCondition(weather);
  const isSnow = condition === "snow";
  const isStorm = condition === "storm";

  const humidity = THREE.MathUtils.clamp(weather.humidity / 100, 0, 1);
  const wind = THREE.MathUtils.clamp(weather.wind / 50, 0, 1);
  const temperature = THREE.MathUtils.clamp((weather.temperature + 10) / 45, 0, 1);
  const rain = THREE.MathUtils.clamp(weather.rain, 0, 1);

  const pressure = weather.pressure ?? 1013;
  const pressureFactor = THREE.MathUtils.clamp((1013 - pressure) / 35, -1, 1);

  const dripCount = isSnow ? 0 : Math.round(THREE.MathUtils.lerp(0, 6, rain));

  const speed =
    THREE.MathUtils.lerp(0.22, 1.1, temperature) *
    (isStorm ? 1.45 : 1) *
    (isSnow ? 0.55 : 1);

  const windAmp = THREE.MathUtils.lerp(0.05, 0.26, wind);

  const strength = THREE.MathUtils.lerp(0.42, 0.85, humidity) * (1 + pressureFactor * 0.12);
  const subtract = THREE.MathUtils.lerp(15, 7, humidity) * (1 - pressureFactor * 0.08);

  const color = useMemo(() => {
    const cold = new THREE.Color("#8fd0ff");
    const warm = new THREE.Color("#ffb37a");
    const base = cold.clone().lerp(warm, temperature);

    if (isSnow) return new THREE.Color("#eef7ff");
    if (isStorm) return base.clone().lerp(new THREE.Color("#3a4a5c"), 0.35);
    return base;
  }, [temperature, isSnow, isStorm]);

  const attenuationColor = useMemo(() => color.clone().multiplyScalar(0.35), [color]);

  const coreRefs = useRef<(THREE.Group | null)[]>([]);
  const dripRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed;
    const breathe = Math.sin(t * 0.6) * 0.035 + Math.sin(t * 0.23) * 0.02;

    for (let i = 0; i < CORE_COUNT; i++) {
      const ball = coreRefs.current[i];
      if (!ball) continue;

      const angle = (i / CORE_COUNT) * Math.PI * 2;
      const orbit = 0.22 + Math.sin(t * 0.35 + i * 1.7) * 0.05 + breathe;
      const jitter = isStorm ? Math.sin(t * 6 + i) * 0.05 : 0;

      ball.position.set(
        Math.cos(angle + t * 0.18) * (orbit + windAmp) + jitter,
        Math.sin(angle * 1.4 + t * 0.26 + i) * 0.24 + breathe * 1.4,
        Math.sin(angle * 0.8 - t * 0.2 + i) * (0.2 + windAmp * 0.5)
      );
    }

    for (let i = 0; i < dripCount; i++) {
      const drip = dripRefs.current[i];
      if (!drip) continue;

      const loop = (t * 0.16 + i * 0.37) % 1;
      const spread = (i / Math.max(dripCount, 1) - 0.5) * 0.5;

      drip.position.set(
        spread + Math.sin(t * 0.4 + i * 3.1) * windAmp * 0.4,
        -0.18 - loop * 0.65,
        Math.cos(i * 2.6) * 0.15
      );
    }
  });

  return (
    <MarchingCubes resolution={isSnow ? 30 : 46} maxPolyCount={30000} enableUvs={false} enableColors={false}>
      <MeshTransmissionMaterial
        transmission={1}
        thickness={THREE.MathUtils.lerp(0.6, 1.5, humidity)}
        roughness={isSnow ? 0.42 : 0.08}
        ior={1.2}
        chromaticAberration={isStorm ? 0.09 : 0.035}
        distortion={isSnow ? 0.03 : THREE.MathUtils.lerp(0.12, 0.32, humidity)}
        distortionScale={0.35}
        temporalDistortion={isSnow ? 0.01 : 0.06}
        flatShading={isSnow}
        color={color}
        attenuationColor={attenuationColor}
        attenuationDistance={1.4}
        samples={5}
        resolution={384}
      />

      {Array.from({ length: CORE_COUNT }).map((_, i) => (
        <MarchingCube
          key={`core-${i}`}
          ref={(el) => {
            coreRefs.current[i] = el;
          }}
          strength={strength}
          subtract={subtract}
        />
      ))}

      {Array.from({ length: dripCount }).map((_, i) => (
        <MarchingCube
          key={`drip-${i}`}
          ref={(el) => {
            dripRefs.current[i] = el;
          }}
          strength={0.32}
          subtract={13}
        />
      ))}
    </MarchingCubes>
  );
}

/* -------------------------------------------------------
   DROPLETS

   Independent falling spheres beneath the organism — not
   part of the implicit surface, just ambient rain.
------------------------------------------------------- */

function Droplet({
  index,
  rain,
  speedMultiplier,
}: {
  index: number;
  rain: number;
  speedMultiplier: number;
}) {
  const mesh = useRef<THREE.Mesh>(null);

  const seed = useMemo(
    () => ({
      x: Math.sin(index * 22.2) * 1.55,
      z: Math.cos(index * 8.4) * 0.65,
      offset: (index * 0.618) % 1,
      speed: 0.08 + ((index * 17) % 10) * 0.006,
    }),
    [index]
  );

  useFrame(({ clock }) => {
    if (!mesh.current) return;

    const t = clock.elapsedTime * seed.speed * speedMultiplier + seed.offset;
    const loop = t % 1;

    mesh.current.position.set(seed.x, 1.7 - loop * 5.4, seed.z);
    mesh.current.scale.y = 1.15 + loop * 0.8;

    const fade = Math.sin(loop * Math.PI);
    mesh.current.visible = rain > 0.12 && fade > 0.05;
  });

  return (
    <mesh ref={mesh}>
      <sphereGeometry args={[0.025 + (index % 4) * 0.009, 12, 12]} />

      <meshPhysicalMaterial
        transmission={0.95}
        transparent
        opacity={0.35 + rain * 0.45}
        roughness={0.05}
        thickness={0.15}
        color="#d6ebff"
      />
    </mesh>
  );
}

/* -------------------------------------------------------
   WHOLE CREATURE

   condition is the qualitative "physiology switch"; every
   other weather field is a continuous knob layered on top.
------------------------------------------------------- */

function Creature({ weather }: { weather: Weather }) {
  const rain = THREE.MathUtils.clamp(weather.rain, 0, 1);

  const condition = inferCondition(weather);
  const isSnow = condition === "snow";
  const isStorm = condition === "storm";

  const dropletCount = Math.floor(THREE.MathUtils.lerp(5, 34, rain));

  return (
    <Float
      speed={isStorm ? 1.4 : 0.75}
      rotationIntensity={isStorm ? 0.25 : 0.1}
      floatIntensity={isStorm ? 0.2 : 0.12}
    >
      <group position={[0, 0.15, 0]}>
        <MetaballOrganism weather={weather} />

        {Array.from({ length: dropletCount }).map((_, index) => (
          <Droplet key={index} index={index} rain={rain} speedMultiplier={isStorm ? 1.8 : 1} />
        ))}

        <Sparkles
          count={25 + Math.round(rain * 55)}
          scale={[5.5, 5.5, 3]}
          size={1.2}
          speed={isStorm ? 0.4 : 0.15}
          opacity={0.25}
          color={isSnow ? "#ffffff" : "#c9e3ff"}
        />
      </group>
    </Float>
  );
}

/* -------------------------------------------------------
   SCENE
------------------------------------------------------- */

function Scene({ weather }: { weather: Weather }) {
  return (
    <>
      <ambientLight intensity={0.25} />

      <directionalLight position={[-3, 4, 5]} intensity={2.2} color="#d8ebff" />

      <pointLight position={[3, 1, 3]} intensity={18} distance={10} color="#6ea8df" />

      <pointLight position={[-4, -2, 1]} intensity={12} distance={9} color="#345d8d" />

      <Creature weather={weather} />

      <Environment preset="city" />
    </>
  );
}

/* -------------------------------------------------------
   PUBLIC COMPONENT
------------------------------------------------------- */

export default function LiquidOrganism({ weather = defaultWeather }: { weather?: Weather }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        overflow: "hidden",
        borderRadius: 28,
        background:
          "radial-gradient(circle at 50% 38%, #132537 0%, #081018 42%, #020406 100%)",
      }}
    >
      <Canvas
        dpr={[1, 1.75]}
        camera={{
          position: [0, 0.2, 4.4],
          fov: 38,
        }}
        gl={{
          antialias: true,
          alpha: true,
        }}
      >
        <Scene weather={weather} />
      </Canvas>
    </div>
  );
}
