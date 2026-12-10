import { useEffect, useRef, useState } from "react";

type Props = { text: string; lang: "ar" | "fr"; className?: string };

export function PublicMarqueeText({ text, lang, className = "" }: Props) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const content = textRef.current;
    if (!container || !content) return;

    const measure = () => setOverflowing(content.scrollWidth > container.clientWidth + 1);
    measure();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(content);
    return () => observer.disconnect();
  }, [text]);

  return <span
    ref={containerRef}
    className={`public-marquee ${overflowing ? "is-overflowing" : ""} ${className}`.trim()}
    dir={lang === "ar" ? "rtl" : "ltr"}
    aria-label={text}
  >
    <span className="public-marquee-track" aria-hidden="true">
      <span ref={textRef}>{text}</span>
      {overflowing && <span>{text}</span>}
    </span>
  </span>;
}
