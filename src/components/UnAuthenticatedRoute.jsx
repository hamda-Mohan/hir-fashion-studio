
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function UnAuthenticatedRoute({ children }) {
  const { isLoggedIn, isAdmin, isLoading } = useAuth();

  if (isLoading) {
    return <p>Checking authentication...</p>;
  }

  if (isLoggedIn && isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default UnAuthenticatedRoute;
