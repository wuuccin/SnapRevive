import { Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { LibraryProvider } from "./library";
import Categories from "./pages/Categories";
import Detail from "./pages/Detail";
import Demo from "./pages/Demo";
import Folders from "./pages/Folders";
import Overview from "./pages/Overview";
import Todo from "./pages/Todo";
import Trips from "./pages/Trips";
import Workspace from "./pages/Workspace";

export default function App() {
  return (
    <Routes>
      <Route
        element={
          <LibraryProvider>
            <AppShell />
          </LibraryProvider>
        }
      >
        <Route path="/" element={<Workspace />} />
        <Route path="/overview" element={<Overview />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/trips" element={<Trips />} />
        <Route path="/folders" element={<Folders />} />
        <Route path="/todo" element={<Todo />} />
      </Route>
      <Route path="/s/:id" element={<Detail />} />
      <Route path="/demo" element={<Demo />} />
    </Routes>
  );
}
