import { useTranslation } from "react-i18next";
import { useLocaleInfo } from "@/i18n/use-locale";
import { classifyPin, HEADER, pinLabel, type PinClass } from "@/domain/board";
import { C3_HEADER } from "@/domain/board-mode";
import type { PinSide, PinUse } from "@/domain/lesson";
import { useRgbState } from "./board-signals";
import { useBoardId } from "./board-store";
import { roleFill } from "./pin-colour";
import styles from "./BoardPinout.module.css";

// PeekChip fork: two boards. ESP32-S3 DevKitC-1 (upstream's drawing) and ESP32-C3
// SuperMini — a much smaller board with 8 pins per side.

interface Geometry {
  viewBox: string;
  bx: number;
  bw: number;
  py0: number;
  pstep: number;
  boardTop: number;
  boardH: number;
  moduleTop: number;
  moduleH: number;
  label1: string;
  label2: string;
  rgb: boolean;
  header: { L: readonly string[]; R: readonly string[] };
}

const S3: Geometry = {
  viewBox: "0 0 440 640",
  bx: 140,
  bw: 160,
  py0: 96,
  pstep: 22,
  boardTop: 20,
  boardH: 600,
  moduleTop: 30,
  moduleH: 150,
  label1: "ESP32-S3",
  label2: "WROOM-1 N16R8",
  rgb: true,
  header: HEADER,
};

const C3: Geometry = {
  viewBox: "0 0 440 420",
  bx: 150,
  bw: 130,
  py0: 78,
  pstep: 26,
  boardTop: 16,
  boardH: 380,
  moduleTop: 22,
  moduleH: 96,
  label1: "ESP32-C3",
  label2: "SuperMini",
  rgb: false,
  header: C3_HEADER,
};

const TAG_W = 50;
const TAG_H = 18;
const LABEL_CHAR_W = 6.3; // IBM Plex Mono at 10.5px

const PAD_FILL: Record<PinClass, string> = {
  safe: "var(--pad)",
  avoid: "var(--danger)",
  power: "var(--power)",
  gnd: "var(--gnd)",
};

interface BoardPinoutProps {
  pins: readonly PinUse[];
  /** The COM port is in use (serial monitor). */
  usb: boolean;
  /** The BOOT button is part of the lesson. */
  boot: boolean;
}

/** The board of the current mode as a live pinout: pins the lesson uses are tagged. */
export function BoardPinout({ pins, usb, boot }: BoardPinoutProps) {
  const board = useBoardId();
  const g = board === "c3" ? C3 : S3;
  const { bx: BX, bw: BW } = g;
  const pinPos = (side: PinSide, i: number) => ({
    x: side === "L" ? BX + 12 : BX + BW - 12,
    y: g.py0 + i * g.pstep,
  });
  // Fork: pinIndex is computed against this board's header, not the S3 table.
  const indexOf = (u: PinUse) => u.idx ?? g.header[u.side].indexOf(u.pin);
  const used = new Map(pins.map((u) => [`${u.side}${indexOf(u)}`, u]));
  const { t } = useTranslation();
  const { tag } = useLocaleInfo();
  const uses = new Intl.ListFormat(tag, { type: "unit" }).format(
    pins.map((p) => t("board.pinout.use", { role: p.role, pin: p.pin })),
  );

  return (
    <svg
      className={styles.board}
      viewBox={g.viewBox}
      // The board has a physical left and right: it never mirrors.
      direction="ltr"
      role="img"
      aria-labelledby="board-title board-desc"
    >
      <title id="board-title">{t("board.pinout.title")}</title>
      <desc id="board-desc">
        {pins.length ? t("board.pinout.uses", { uses }) : t("board.pinout.none")}
      </desc>
      <rect
        x={BX}
        y={g.boardTop}
        width={BW}
        height={g.boardH}
        rx={10}
        fill="var(--pcb)"
        stroke="var(--pcb-edge)"
        strokeWidth={2}
      />
      {/* Module and antenna */}
      <rect
        x={BX + 24}
        y={g.moduleTop}
        width={BW - 48}
        height={g.moduleH}
        rx={4}
        fill="var(--pcb-edge)"
      />
      <rect
        x={BX + 32}
        y={g.moduleTop + 34}
        width={BW - 64}
        height={g.moduleH - 44}
        rx={3}
        fill="var(--silk-dim)"
        opacity={0.35}
      />
      <path
        d={`M${BX + 36} ${g.moduleTop + 22} h10 v-10 h10 v10 h10 v-10 h10 v10 h10 v-10 h8`}
        fill="none"
        stroke="var(--pad)"
        strokeWidth={2}
      />
      <text x={BX + BW / 2} y={g.moduleTop + 62} textAnchor="middle" className={styles.silk}>
        {g.label1}
      </text>
      <text x={BX + BW / 2} y={g.moduleTop + 76} textAnchor="middle" className={styles.silk}>
        {g.label2}
      </text>

      {/* BOOT and RST buttons */}
      {(["BOOT", "RST"] as const).map((name) => {
        const x = name === "BOOT" ? BX + 30 : BX + BW - 30;
        const lit = name === "BOOT" && boot;
        const by = g.boardTop + g.boardH - 62;
        return (
          <g key={name}>
            <rect x={x - 12} y={by} width={24} height={16} rx={3} fill="var(--pcb-edge)" />
            <circle
              cx={x}
              cy={by + 8}
              r={lit ? 7 : 5}
              fill={lit ? "var(--copper)" : "var(--silk-dim)"}
            />
            <text x={x} y={by + 28} textAnchor="middle" className={styles.silk}>
              {name}
            </text>
          </g>
        );
      })}

      {g.rgb ? (
        <>
          <RgbLed cx={BX + BW / 2 + 30} cy={g.boardTop + g.boardH - 150} />
          <text
            x={BX + BW / 2 + 30}
            y={g.boardTop + g.boardH - 128}
            textAnchor="middle"
            className={styles.silk}
          >
            RGB
          </text>
        </>
      ) : (
        <>
          <RgbLed cx={BX + BW / 2} cy={g.boardTop + g.boardH - 150} />
          <text
            x={BX + BW / 2}
            y={g.boardTop + g.boardH - 128}
            textAnchor="middle"
            className={styles.silk}
          >
            LED
          </text>
        </>
      )}

      {/* USB ports: COM lights up when the lesson talks over serial */}
      <rect
        x={BX + 26}
        y={g.boardTop + g.boardH - 24}
        width={40}
        height={20}
        rx={6}
        fill="var(--silk-dim)"
      />
      {board === "s3" ? (
        <>
          <rect
            x={BX + BW - 66}
            y={g.boardTop + g.boardH - 24}
            width={40}
            height={20}
            rx={6}
            fill={usb ? "var(--copper)" : "var(--silk-dim)"}
          />
          <text x={BX + 46} y={g.boardTop + g.boardH - 30} textAnchor="middle" className={styles.silk}>
            USB
          </text>
          <text
            x={BX + BW - 46}
            y={g.boardTop + g.boardH - 30}
            textAnchor="middle"
            className={styles.silk}
          >
            COM
          </text>
        </>
      ) : (
        <text x={BX + 46} y={g.boardTop + g.boardH - 30} textAnchor="middle" className={styles.silk}>
          USB-C
        </text>
      )}

      {(["L", "R"] as const).map((side) =>
        g.header[side].map((pin, i) => {
          const { x, y } = pinPos(side, i);
          const use = used.get(`${side}${i}`);
          const label = pinLabel(pin);
          const labelX = side === "L" ? BX - 8 : BX + BW + 8;
          return (
            <g key={`${side}${i}`}>
              <circle
                cx={x}
                cy={y}
                r={use ? 8 : 6}
                fill={PAD_FILL[classifyPin(pin)]}
                stroke={use ? "var(--copper)" : "var(--pcb)"}
                strokeWidth={use ? 3 : 2}
              />
              <text
                x={labelX}
                y={y + 3.5}
                textAnchor={side === "L" ? "end" : "start"}
                className={`${styles.pinLabel} ${use ? styles.used : ""}`}
              >
                {label}
              </text>
              {use ? (
                <RoleTag side={side} y={y} label={label} use={use} bx={BX} bw={BW} />
              ) : null}
            </g>
          );
        }),
      )}
    </svg>
  );
}

function RoleTag({
  side,
  y,
  label,
  use,
  bx,
  bw,
}: {
  side: PinSide;
  y: number;
  label: string;
  use: PinUse;
  bx: number;
  bw: number;
}) {
  const fill = roleFill(use.kind);
  const gx = side === "L" ? 8 : 440 - 8 - TAG_W;
  const labelW = label.length * LABEL_CHAR_W;
  const x1 = side === "L" ? gx + TAG_W : gx;
  const x2 = side === "L" ? bx - 8 - labelW - 6 : bx + bw + 8 + labelW + 6;
  return (
    <g>
      <rect x={gx} y={y - TAG_H / 2} width={TAG_W} height={TAG_H} rx={4} fill={fill} />
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={fill} strokeWidth={1.5} strokeDasharray="3 3" />
      <text x={gx + TAG_W / 2} y={y + 3.8} textAnchor="middle" className={styles.role}>
        {use.role}
      </text>
    </g>
  );
}

/** The on-board WS2812: simulators drive it through board signals. */
function RgbLed({ cx, cy }: { cx: number; cy: number }) {
  const rgb = useRgbState();
  return (
    <circle
      cx={cx}
      cy={cy}
      r={7 * (rgb?.scale ?? 1)}
      fill={rgb?.color ?? "var(--silk-dim)"}
      stroke="var(--pcb-edge)"
      strokeWidth={2}
      style={rgb?.glow ? { filter: `drop-shadow(0 0 6px ${rgb.color})` } : undefined}
    />
  );
}
