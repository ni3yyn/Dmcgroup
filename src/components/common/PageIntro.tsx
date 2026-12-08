import { BrandDivider } from "../brand/BrandGraphics";
import { useSiteLanguage } from "../../contexts/LanguageContext";

export function PageIntro({ title, text }: { eyebrow?: string; title: string; text: string }) {
  const { lang } = useSiteLanguage();
  return <section className="page-intro">
    <div className="container">
      <h1>{title}</h1><p>{text}</p>
    </div>
    <BrandDivider className="intro-divider" />
  </section>;
}
