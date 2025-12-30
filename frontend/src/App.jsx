import { Routes, Route, Link } from "react-router-dom";

import Home from "./pages/Home";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import Activities from "./pages/Activities";

function App() {
  return (
    <div>
      <nav className="bg-white shadow px-6 py-4 flex gap-4">
        <Link className="text-blue-600 hover:underline" to="/">Home</Link>
        <Link className="text-blue-600 hover:underline" to="/register">Register</Link>
        <Link className="text-blue-600 hover:underline" to="/login">Login</Link>
        <Link className="text-blue-600 hover:underline" to="/activities">Activities</Link>
      </nav>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/activities" element={<Activities />} />
      </Routes>
    </div>
  );
}

export default App;
