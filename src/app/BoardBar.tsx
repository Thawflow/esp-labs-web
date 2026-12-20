/* eslint-disable i18next/no-literal-string -- fork-only bar: Chinese UI copy is intentional */
// PeekChip fork: the board switcher at the top of the guide.
// Upstream is ESP32-S3 only. Our fork adds a second board (ESP32-C3 SuperMini): switching
// the board changes which lessons the guide shows and which pin header the drawing uses.
// Kept out of upstream PRs: board support is fork-only, sensor lessons go upstream.
import { BOARDS, type BoardId } from "@/domain/board-mode";
import { boardStore, useBoardId } from "@/features/board/board-store";
import styles from "./BoardBar.module.css";

const ORDER: readonly BoardId[] = ["s3", "c3"];

export function BoardBar() {
  const current = useBoardId();
  return (
    <nav className={styles.bar} aria-label="ESP32 芯片切换">
      <a className={styles.home} href="../">
        ← PeekChip 首页
      </a>
      <span className={styles.brand}>PeekChip 实验站</span>
      {ORDER.map((id) => {
        const b = BOARDS[id];
        return (
          <button
            key={id}
            type="button"
            className={id === current ? styles.on : styles.off}
            aria-pressed={id === current}
            onClick={() => boardStore.set(id)}
          >
            {b.name}
          </button>
        );
      })}
      <a className={styles.cmp} href="./esp32-series/">
        芯片对比
      </a>
      <a className={styles.cmp} href="https://wokwi.com/esp32" target="_blank" rel="noopener noreferrer">
        Wokwi
      </a>
      <span className={styles.note}>{BOARDS[current].blurb}</span>
    </nav>
  );
}
