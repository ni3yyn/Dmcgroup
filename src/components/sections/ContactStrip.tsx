import { content } from "../../content";
import { useSiteLanguage } from "../../contexts/LanguageContext";
import { ClosingStrip } from "./ClosingStrip";

export function ContactStrip() {
  const { lang } = useSiteLanguage();
  return <ClosingStrip title={content[lang].common.contactTitle} text={content[lang].common.contactText} />;
}
