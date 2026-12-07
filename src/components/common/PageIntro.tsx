import { BrandDivider } from "../brand/BrandGraphics";
import { Eyebrow } from "./Eyebrow";

export function PageIntro({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return <section className="page-intro"><div className="container">
    <Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{text}</p>
  </div><BrandDivider className="intro-divider" /></section>;
}
