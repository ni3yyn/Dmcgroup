import { useEffect, useId, useMemo, useRef, useState } from "react";

const STEP_U = 46;
const STEP_V = 40;
const MARK_WIDTH = 30;
const MIN_SIZE = 0.4;

type BannerMark = {
  key: string;
  opacity: string;
  transform: string;
  tone: "white" | "gold" | "ivory" | "lit";
};

function smooth(start: number, end: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

/**
 * Repeated DMC wordmark atmosphere for page banners.
 * The mark itself stays upright; only the repeating lattice runs at 45 degrees.
 */
export function BannerAtmosphere({ variant = "banner", direction = "ltr" }: { variant?: "banner" | "home-hero"; direction?: "rtl" | "ltr" }) {
  const artRef = useRef<HTMLDivElement>(null);
  const markId = "dmc-banner-mark-" + useId().replace(/:/g, "");
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const node = artRef.current;
    if (!node) return;

    const measure = () => {
      const rect = node.getBoundingClientRect();
      const width = Math.round(rect.width);
      const height = Math.round(rect.height);
      setSize((current) =>
        current.width === width && current.height === height
          ? current
          : { width, height },
      );
    };

    measure();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const marks = useMemo<BannerMark[]>(() => {
    const { width, height } = size;
    if (width < 1 || height < 1) return [];

    const narrow = width <= 760;
    const reach = Math.ceil((width + height) / STEP_V) + 2;
    const result: BannerMark[] = [];

    for (let row = -reach; row <= reach; row += 1) {
      for (let column = -reach; column <= reach; column += 1) {
        const u = column * STEP_U + (row & 1 ? STEP_U / 2 : 0);
        const v = row * STEP_V;

        // The grid is inclined at 45 degrees, while each logo stays upright.
        const x = (u + v) * Math.SQRT1_2 + 8;
        const y = (v - u) * Math.SQRT1_2 + 8;
        if (x < -20 || x > width + 20 || y < -20 || y > height + 20) continue;

        const t =
          variant === "home-hero"
            ? (direction === "rtl" ? x / width : 1 - x / width) + (y / height) * 0.12
            : narrow
              ? y / height
              : ((direction === "rtl" ? x : width - x) + y * 0.55) / (width + 0.55 * height);
        const opacity = 0.96 * (1 - smooth(0.18, 0.98, t));
        if (opacity < 0.025) continue;

        const scale = (MARK_WIDTH / 100) * (1 - (1 - MIN_SIZE) * smooth(0.12, 1, t));
        const seed = Math.abs(Math.sin(row * 127.1 + column * 311.7) * 43758.5453) % 1;
        const tone = seed < 0.13 ? "lit" : seed < 0.39 ? "gold" : seed < 0.68 ? "ivory" : "white";
        const sizeVariation = 0.78 + (Math.abs(Math.sin(row * 41.7 + column * 19.3) * 9631.17) % 1) * 0.42;

        result.push({
          key: row + "-" + column,
          opacity: opacity.toFixed(3),
          tone,
          // No rotate() here: this is the upright variant from the supplied file.
          transform:
            "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ") " +
            "scale(" + (scale * sizeVariation).toFixed(4) + ") translate(-50 -45)",
          lit,
        });
      }
    }

    return result;
  }, [size, variant, direction]);

  return (
    <div className={"dmc-banner-art dmc-banner-art--" + direction + (variant === "home-hero" ? " dmc-banner-art--home-hero" : "")} ref={artRef} aria-hidden="true">
      <div className="dmc-banner-wash" />
      <svg viewBox={"0 0 " + Math.max(1, size.width) + " " + Math.max(1, size.height)} fill="currentColor" focusable="false">
        <defs>
          <image id={markId} href={import.meta.env.BASE_URL + "assets/dmc-logo-mark-white.svg"} x="0" y="0" width="100" height="90" preserveAspectRatio="xMidYMid meet" />
        </defs>
        {marks.map((mark) => (
          <use
            key={mark.key}
            href={"#" + markId}
            className={"tone-" + mark.tone}
            opacity={mark.opacity}
            transform={mark.transform}
          />
        ))}
      </svg>
    </div>
  );
}
