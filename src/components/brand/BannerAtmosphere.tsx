import { useEffect, useId, useMemo, useRef, useState } from "react";

const STEP_U = 46;
const STEP_V = 40;
const MARK_WIDTH = 30;
const MIN_SIZE = 0.4;

type BannerMark = {
  key: string;
  opacity: string;
  transform: string;
  lit: boolean;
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
  const edgeFilterId = "dmc-banner-edge-" + useId().replace(/:/g, "");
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
        const lit = Math.abs(Math.sin(row * 127.1 + column * 311.7) * 43758.5453) % 1 < 0.13;

        result.push({
          key: row + "-" + column,
          opacity: opacity.toFixed(3),
          lit,
          // Match the original banner mark sizing and upright placement.
          transform:
            "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ") " +
            "scale(" + scale.toFixed(4) + ") translate(-50 -42.5)",
        });
      }
    }

    return result;
  }, [size, variant, direction]);

  return (
    <div className={"dmc-banner-art dmc-banner-art--" + direction + (variant === "home-hero" ? " dmc-banner-art--home-hero" : "")} ref={artRef} aria-hidden="true">
      <div className="dmc-banner-wash" style={{ filter: "url(#" + edgeFilterId + ")" }} />
      <svg
        viewBox={"0 0 " + Math.max(1, size.width) + " " + Math.max(1, size.height)}
        focusable="false"
        style={{ filter: "url(#" + edgeFilterId + ")" }}
      >
        <defs>
          <filter id={edgeFilterId} x="-8%" y="-8%" width="116%" height="116%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.009 0.016" numOctaves="2" seed="19" result="contourNoise" />
            <feDisplacementMap in="SourceGraphic" in2="contourNoise" scale="12" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        {marks.map((mark) => (
          <image
            key={mark.key}
            href={import.meta.env.BASE_URL + (mark.lit ? "assets/dmc-logo-mark-atmosphere-lit.svg" : "assets/dmc-logo-mark-atmosphere-gold.svg")}
            x="0"
            y="0"
            width="100"
            height="85"
            preserveAspectRatio="xMidYMid meet"
            opacity={mark.lit ? mark.opacity : (Number(mark.opacity) * 0.64).toFixed(3)}
            transform={mark.transform}
          />
        ))}
      </svg>
    </div>
  );
}
