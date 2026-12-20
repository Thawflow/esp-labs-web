// PeekChip fork: the board switcher at the top of the guide.
// Upstream is ESP32-S3 only. Our fork adds this bar so the same site covers ESP32-S3 and
// ESP32-C3 (the C3 pages are plain static pages under ./esp32-series/).
// Kept out of upstream PRs: board support is fork-only, sensor lessons go upstream.
import styles from "./BoardBar.module.css";

const BOARD = [
  { key: "s3", label: "ESP32-S3", href: "./", current: true },
  { key: "c3", label: "ESP32-C3", href: "./esp32-series/c3-supermini.html", current: false },
  { key: "all", label: "芯片对比 S3·C3·C6", href: "./esp32-series/", current: false },
] as const;

export function BoardBar() {
  return (
    <nav className={styles.bar} aria-label="ESP32 芯片切换">
      <span className={styles.brand}>PeekChip 实验站</span>
      {BOARD.map((b) => (
        <a
          key={b.key}
          href={b.href}
          className={b.current ? styles.on : undefined}
          aria-current={b.current ? "page" : undefined}
        >
          {b.label}
        </a>
      ))}
      <span className={styles.note}>ESP32-S3 = 完整 32 课 · ESP32-C3 = 上手页</span>
    </nav>
  );
}
