import { LanguageProvider } from "./contexts/LanguageContext";
import SiteLayout from "./layout/SiteLayout";

export default function App() {
  return (
    <LanguageProvider>
      <SiteLayout />
    </LanguageProvider>
  );
}
