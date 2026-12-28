
import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

import ProtectedRoute from "./components/ProtectedRoute";
import UnAuthenticatedRoute from "./components/UnAuthenticatedRoute";
import Clients from "./pages/Clients";
import Measurements from "./pages/Measurements";
import Designs from "./pages/Designs";
import Orders from "./pages/Orders";
import Payments from "./pages/Payments";

function App() {
  return (
    <Routes>
      {/* Default page */}
      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      {/* Login page */}
      <Route
        path="/login"
        element={
          <UnAuthenticatedRoute>
            <Login />
          </UnAuthenticatedRoute>
        }
      />

      {/* Protected Dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      {/* Protected clients page */}
      <Route
        path="/clients"
        element={
          <ProtectedRoute>
            <Clients/>
          </ProtectedRoute>
        }
      />
      {/* Protected measurement page */}
      <Route
        path="/measurements"
        element={
          <ProtectedRoute>
            <Measurements/>
          </ProtectedRoute>
        }
      />
      {/* Protected designs page */}
      <Route
        path="/designs"
        element={
          <ProtectedRoute>
            <Designs/>
          </ProtectedRoute>
        }
      />
      {/* Protected orders page */}
      <Route
        path="/orders"
        element={
          <ProtectedRoute>
            <Orders/>
          </ProtectedRoute>
        }
      />
      {/* Protected orders page */}
      <Route
        path="/payments"
        element={
          <ProtectedRoute>
            <Payments/>
          </ProtectedRoute>
        }
      />

      {/* Unknown routes */}
      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}

export default App;
