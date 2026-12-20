// PeekChip fork: the ESP32-C3 SuperMini as an illustrated 3D model.
// Same style as the S3 scene (toon shading, ink outlines, silkscreen drawn into a canvas),
// but the SuperMini is a much smaller board: 22.5 × 18 mm, a single USB-C port, a small
// PCB antenna, one on-board LED, BOOT and RST buttons, and 2 × 8 header pins.
import type * as Three from "three";
import { C3_HEADER } from "@/domain/board-mode";
import { definePalette } from "@/lib/palette";
import type { Stage3d, ThreeModule } from "@/ui/stage3d/stage3d";
import { glowTexture, toon } from "@/ui/stage3d/toon";
import type { PartId } from "./parts";

const colours = definePalette({
  pcb: "--pcb",
  edge: "--pcb-edge",
  silk: "--silk",
  silkDim: "--silk-dim",
  pad: "--pad",
  copper: "--copper",
  gold: "--gold",
  metal: "--metal",
  metalDark: "--metal-dark",
  plastic: "--plastic",
  hotspot: "--hotspot",
  power: "--danger",
  white: "--card-white",
  mono: "--font-mono",
});

// 1 unit = 10 mm. The SuperMini is 22.5 mm long × 18 mm wide (long edge along x).
const L = 2.25;
const W = 1.8;
const H = 0.14;
const PITCH = 0.254;
const PIN0_X = 0.62; // first header pin, towards the antenna end
const ROW_Z = W / 2 - 0.13;
const pinX = (i: number) => PIN0_X - i * PITCH;

/** Where each callout's leader lands on the C3 model. */
export const C3_ANCHORS: Record<PartId, readonly [number, number, number]> = {
  usb: [-1.0, 0.3, 0],
  buttons: [-0.55, 0.2, 0.62],
  rgb: [0.1, 0.1, 0.3],
  module: [0.55, 0.35, -0.2],
  antenna: [1.02, 0.08, 0],
  headers: [pinX(4), 0.05, ROW_Z],
};

export interface BoardScene {
  highlight(part: PartId | null): void;
  readonly can: Three.Mesh;
  readonly frame: (t: number) => void;
}

type Toon = Three.MeshToonMaterial;

export function buildC3Scene(T: ThreeModule, S: Stage3d): BoardScene {
  const C = colours();
  const board = new T.Group();
  S.scene.add(board);
  const parts: Record<PartId, Toon[]> = {
    usb: [],
    buttons: [],
    rgb: [],
    module: [],
    antenna: [],
    headers: [],
  };
  const mat = (part: PartId | null, color: string, extra: Three.MeshToonMaterialParameters = {}) => {
    const m = toon(T, color, extra);
    if (part) parts[part].push(m);
    return m;
  };
  const mesh = (
    geo: Three.BufferGeometry,
    material: Three.Material | Three.Material[],
    x: number,
    y: number,
    z: number,
    outline = true,
  ) => {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, z);
    m.userData.noOutline = !outline;
    board.add(m);
    return m;
  };

  // The board: silkscreen on top.
  const top = toon(T, C.white, { map: silkscreen(T, C) });
  const side = toon(T, C.edge);
  mesh(new T.BoxGeometry(L, H, W), [side, side, top, toon(T, C.pcb), side, side], 0, -H / 2, 0);

  // ESP32-C3 module: a small metal can, with the PCB antenna beyond it at +x.
  mesh(new T.BoxGeometry(1.25, 0.07, 1.35), mat("antenna", C.pcb), 0.28, 0.035, 0);
  const can = mat("module", C.metal);
  const canTop = mat("module", C.metal, { map: canLabel(T, C) });
  const canMesh = mesh(
    new T.BoxGeometry(0.72, 0.24, 0.82),
    [can, can, canTop, can, can, can],
    0.36,
    0.07 + 0.12,
    0,
  );
  // The meander antenna: copper runs across, joined at alternate ends.
  const trace = mat("antenna", C.gold);
  const runs = 6;
  for (let i = 0; i < runs; i++) {
    const z = -0.52 + (i * 1.04) / (runs - 1);
    mesh(new T.BoxGeometry(0.3, 0.012, 0.03), trace, 0.98, 0.075, z, false);
    if (i < runs - 1)
      mesh(
        new T.BoxGeometry(0.03, 0.012, 1.04 / (runs - 1)),
        trace,
        i % 2 ? 0.84 : 1.12,
        0.075,
        z + 0.52 / (runs - 1),
        false,
      );
  }

  // One USB-C receptacle at the -x end.
  const usbShape = roundedShape(T, 0.8, 0.3, 0.14);
  const usbGeo = new T.ExtrudeGeometry(usbShape, { depth: 0.6, bevelEnabled: false });
  usbGeo.rotateY(-Math.PI / 2);
  mesh(usbGeo, mat("usb", C.metal), -L / 2 + 0.55, 0.14, 0);
  mesh(new T.BoxGeometry(0.02, 0.18, 0.62), mat("usb", C.plastic), -L / 2 - 0.075, 0.14, 0, false);

  // BOOT and RST tactile switches.
  for (const z of [-0.32, 0.32]) {
    mesh(new T.BoxGeometry(0.3, 0.1, 0.3), mat("buttons", C.metal), -0.62, 0.05, z);
    mesh(new T.CylinderGeometry(0.085, 0.085, 0.08, 20), mat("buttons", C.plastic), -0.62, 0.14, z);
  }

  // The on-board LED: a single blue LED at GPIO8.
  const ledMat = mat("rgb", C.white, { emissive: new T.Color(C.hotspot), emissiveIntensity: 0.6 });
  mesh(new T.BoxGeometry(0.26, 0.08, 0.26), ledMat, 0.05, 0.04, 0.42);
  const glowMat = new T.SpriteMaterial({
    map: glowTexture(T),
    color: new T.Color(C.hotspot),
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const glow = new T.Sprite(glowMat);
  glow.position.set(0.05, 0.16, 0.42);
  glow.scale.setScalar(1.0);
  board.add(glow);

  // Support parts: regulator, power LED, a few passives.
  mesh(new T.BoxGeometry(0.38, 0.12, 0.3), toon(T, C.plastic), -0.05, 0.06, -0.5);
  const powerLed = toon(T, C.power, { emissive: new T.Color(C.power), emissiveIntensity: 0.8 });
  mesh(new T.BoxGeometry(0.12, 0.05, 0.07), powerLed, -0.8, 0.025, -0.3, false);
  const passive = toon(T, C.metalDark);
  for (const [x, z, turn] of [
    [-0.35, 0.55, 0],
    [-0.1, -0.62, Math.PI / 2],
    [0.35, 0.5, 0],
    [0.6, -0.6, Math.PI / 2],
  ] as const) {
    const m = mesh(new T.BoxGeometry(0.14, 0.05, 0.07), passive, x, 0.026, z, false);
    m.rotation.y = turn;
  }

  // Header pins: 2 × 8, pointing down.
  const spacer = mat("headers", C.plastic);
  const pin = mat("headers", C.gold);
  const solder = mat("headers", C.metal);
  const pinGeo = new T.BoxGeometry(0.052, 0.7, 0.052);
  const jointGeo = new T.CylinderGeometry(0.024, 0.052, 0.05, 10);
  for (const z of [-ROW_Z, ROW_Z]) {
    const n = C3_HEADER.L.length;
    mesh(new T.BoxGeometry(n * PITCH, 0.2, PITCH), spacer, pinX((n - 1) / 2), -H - 0.1, z);
    for (let i = 0; i < n; i++) {
      mesh(pinGeo, pin, pinX(i), -0.35 + 0.05, z, false);
      mesh(jointGeo, solder, pinX(i), 0.025, z, false);
    }
  }

  // Radio waves leave the antenna.
  const waves = Array.from({ length: 3 }, () => {
    const m = new T.MeshBasicMaterial({
      color: new T.Color(C.hotspot),
      transparent: true,
      opacity: 0,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const ring = new T.Mesh(new T.RingGeometry(0.55, 0.6, 40, 1, 0, Math.PI), m);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(L / 2 + 0.05, 0.04, 0);
    board.add(ring);
    return { ring, m };
  });

  let lit: PartId | null = null;
  const hotspot = new T.Color(C.hotspot);
  const black = new T.Color(0);
  const led = new T.Color();

  const frame = (t: number) => {
    led.setHSL(S.reduce ? 0.58 : (t * 0.08) % 1, 0.9, 0.55);
    ledMat.emissive.copy(led);
    glowMat.color.copy(led);
    glow.scale.setScalar(lit === "rgb" ? 1.5 : 1.0);
    waves.forEach(({ ring, m }, i) => {
      if (S.reduce) {
        m.opacity = lit === "antenna" ? 0.5 : 0;
        ring.scale.setScalar(1.0 + i * 0.4);
        return;
      }
      const k = (t * 0.35 + i / waves.length) % 1;
      ring.scale.setScalar(0.5 + k * 1.8);
      m.opacity = (1 - k) * (lit === "antenna" ? 0.85 : 0.35);
    });
    const pulse = S.reduce ? 0.35 : 0.25 + 0.15 * Math.sin(t * 5);
    for (const [part, list] of Object.entries(parts) as [PartId, Toon[]][]) {
      if (part === "rgb") continue;
      for (const m of list) {
        m.emissive.copy(part === lit ? hotspot : black);
        m.emissiveIntensity = part === lit ? pulse : 0;
      }
    }
  };
  S.onFrame(frame);

  return {
    highlight(part) {
      lit = part;
    },
    can: canMesh,
    frame,
  };
}

/** A rounded rectangle centred on the origin (the face of a USB-C receptacle). */
function roundedShape(T: ThreeModule, w: number, h: number, r: number): Three.Shape {
  const s = new T.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

type Colours = ReturnType<typeof colours>;

/** The board's top face: solder mask, traces, pads and silkscreen. */
function silkscreen(T: ThreeModule, C: Colours): Three.CanvasTexture {
  const k = 2048 / L;
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = Math.round(W * k);
  const g = c.getContext("2d");
  const tex = new T.CanvasTexture(c);
  if (!g) return tex;
  const px = (x: number) => (x + L / 2) * k;
  const pz = (z: number) => (z + W / 2) * k;
  g.fillStyle = C.pcb;
  g.fillRect(0, 0, c.width, c.height);

  // A few traces from the USB end to the module.
  g.strokeStyle = C.edge;
  g.lineWidth = 6;
  g.lineJoin = "round";
  for (const z of [-0.45, -0.15, 0.2, 0.5]) {
    g.beginPath();
    g.moveTo(px(-0.9), pz(z));
    g.lineTo(px(-0.2), pz(z));
    g.lineTo(px(0.05), pz(z * 0.6));
    g.stroke();
  }

  // Pads round every header pin, plus their labels.
  const font = C.mono || "monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const [side, z, labelZ] of [
    ["L", -ROW_Z, -ROW_Z + 0.16],
    ["R", ROW_Z, ROW_Z - 0.16],
  ] as const) {
    C3_HEADER[side].forEach((name, i) => {
      g.fillStyle = C.pad;
      g.beginPath();
      g.arc(px(pinX(i)), pz(z), 0.075 * k, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = C.silk;
      g.font = `600 ${Math.round(0.062 * k)}px ${font}`;
      g.fillText(name, px(pinX(i)), pz(labelZ));
    });
  }

  // Board markings.
  g.fillStyle = C.silk;
  g.font = `700 ${Math.round(0.14 * k)}px ${font}`;
  g.textAlign = "left";
  g.fillText("ESP32-C3", px(-1.0), pz(0.02));
  g.font = `500 ${Math.round(0.085 * k)}px ${font}`;
  g.fillStyle = C.silkDim;
  g.fillText("SuperMini", px(-1.0), pz(0.24));
  g.fillStyle = C.silk;
  g.font = `700 ${Math.round(0.08 * k)}px ${font}`;
  g.textAlign = "center";
  g.fillText("USB", px(-1.05), pz(-0.52));
  g.fillText("BOOT", px(-0.62), pz(-0.52));
  g.fillText("RST", px(-0.62), pz(0.52));
  g.fillText("LED", px(0.05), pz(0.62));
  return tex;
}

/** The laser-etched top of the module's can. */
function canLabel(T: ThreeModule, C: Colours): Three.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  const tex = new T.CanvasTexture(c);
  if (!g) return tex;
  g.fillStyle = C.metal;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = C.metalDark;
  const font = C.mono || "monospace";
  g.textAlign = "center";
  g.font = `700 44px ${font}`;
  g.fillText("ESPRESSIF", 256, 190);
  g.font = `600 34px ${font}`;
  g.fillText("ESP32-C3", 256, 260);
  g.font = `500 28px ${font}`;
  g.fillText("FH4", 256, 310);
  g.strokeStyle = C.metalDark;
  g.lineWidth = 4;
  g.strokeRect(24, 24, 464, 464);
  return tex;
}
