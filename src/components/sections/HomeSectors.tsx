import { content } from "../../content";
import { useSiteLanguage } from "../../contexts/LanguageContext";
import { SectionHeading } from "../common/SectionHeading";
import "./home-sectors.css";

// Temporary public Unsplash images for visual testing.
// Replace these URLs with the final approved DMC Group photography.
const sectorImages = [
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=85",
  "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=85",
  "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1600&q=85",
  "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1600&q=85",
];

export default function HomeSectors() {
  const { lang } = useSiteLanguage();
  const t = content[lang];

  return (
    <section className="section section-sectors">
      <div className="container">
        <SectionHeading
          eyebrow={t.home.sectorsEyebrow}
          title={t.home.sectorsTitle}
          text={t.home.sectorsText}
        />
      </div>

      <div className="home-sector-grid">
        {t.sectors.map((sector, index) => (
          <article
            className={`home-sector-card home-sector-card--${index + 1}`}
            key={sector.title}
          >
            <div
              className="home-sector-image"
              aria-hidden="true"
              style={{ backgroundImage: `url("${sectorImages[index]}")` }}
            />
            <div className="home-sector-copy">
              <span className="home-sector-index">0{index + 1}</span>
              <h3>{sector.title}</h3>
              <p>{sector.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
