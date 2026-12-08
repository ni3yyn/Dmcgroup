import HomeHero from "../components/sections/HomeHero";
import { UpdatesSection } from "../components/sections/UpdatesSection";
import HomeServices from "../components/sections/HomeServices";
import HomeSectors from "../components/sections/HomeSectors";
import HomeAbout from "../components/sections/HomeAbout";
import { ClosingStrip } from "../components/sections/ClosingStrip";

export default function HomePage() {
  return <>
    <HomeHero />
    <UpdatesSection />
    <HomeServices />
    <HomeSectors />
    <HomeAbout />
    <ClosingStrip />
  </>;
}
