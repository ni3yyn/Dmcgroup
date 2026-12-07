import { Route, Routes } from "react-router-dom";
import { LanguageProvider } from "./contexts/LanguageContext";
import SiteLayout from "./layout/SiteLayout";
import AdminApp from "./admin/AdminApp";

export default function App() {
  return <Routes>
    <Route path="/admin/*" element={<AdminApp/>}/>
    <Route path="*" element={<LanguageProvider><SiteLayout/></LanguageProvider>}/>
  </Routes>;
}
