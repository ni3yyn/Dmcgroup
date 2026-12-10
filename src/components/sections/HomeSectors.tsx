import { content } from "../../content";
import { useSiteLanguage } from "../../contexts/LanguageContext";
import { SectionHeading } from "../common/SectionHeading";
import "./home-sectors.css";

// Replace these paths with the final sector photography when the images are ready.
const sectorImagePlaceholders = [
  "/images/sectors/hotels-placeholder.jpg",
  "/images/sectors/residential-commercial-placeholder.jpg",
  "/images/sectors/property-management-placeholder.jpg",
  "/images/sectors/real-estate-projects-placeholder.jpg",
];

export default function HomeSectors() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  return <section className="section section-sectors">
    <div className="container">
      <SectionHeading eyebrow={t.home.sectorsEyebrow} title={t.home.sectorsTitle} text={t.home.sectorsText} />
      <div className="home-sector-grid">
        {t.sectors.map((sector, index) => <article
          className={`home-sector-card home-sector-card--${index + 1}`}
          key={sector.title}
          style={{ backgroundImage: `linear-gradient(180deg, rgba(9, 22, 38, .04) 12%, rgba(9, 22, 38, .88) 100%), url("${sectorImagePlaceholders[index]}")` }}
        >
          <div className="home-sector-copy">
            <span className="home-sector-index">0{index + 1}</span>
            <h3>{sector.title}</h3>
            <p>{sector.text}</p>
          </div>
        </article>)}
      </div>
    </div>
  </section>;
}
