import { Route, Routes } from "react-router-dom";
import Detail from "./pages/Detail";
import Demo from "./pages/Demo";
import Workspace from "./pages/Workspace";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Workspace />} />
      <Route path="/s/:id" element={<Detail />} />
      <Route path="/demo" element={<Demo />} />
    </Routes>
  );
}
