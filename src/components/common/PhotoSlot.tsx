import { PublicMarqueeText } from "./PublicMarqueeText";

type PhotoSlotProps = { title: string; category?: string; index?: number; className?: string; lang?: "ar" | "fr" };
export default function PhotoSlot({ title, category, index = 0, className = "", lang = "fr" }: PhotoSlotProps) {
  return <figure className={"photo-slot photo-slot--" + (index % 3) + " " + className} aria-label={title}>
    <div className="photo-slot-art" aria-hidden="true"><span className="photo-slot-mark">DMC</span><i /><b /></div>
    <figcaption><span>{category || "DMC GROUP"}</span><strong><PublicMarqueeText text={title} lang={/^[\u0600-\u06FF]/.test(title) ? "ar" : "fr"} /></strong></figcaption>
  </figure>;
}
