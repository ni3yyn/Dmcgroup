import { Eyebrow } from "./Eyebrow";

export function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return <div className="section-heading">
    <Eyebrow>{eyebrow}</Eyebrow>
    <div className="section-heading-main"><h2>{title}</h2><p>{text}</p></div>
  </div>;
}
