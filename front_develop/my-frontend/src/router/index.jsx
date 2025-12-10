import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "../pages/Home";
import Algorithm from "../pages/Algorithm";
import Settings from "../pages/Settings";
import Monitor from "../pages/Monitor";
import Sidebar from "../components/Sidebar";

export default function Router() {
  return (
    <BrowserRouter>
      <div className="flex">
        <Sidebar />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/monitor" element={<Monitor />} />
            <Route path="/algorithm" element={<Algorithm />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}

