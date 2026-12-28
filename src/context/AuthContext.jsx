
import {
  createContext,
  useContext,
  useEffect,
  useReducer,
} from "react";

import {
  getUserProfile,
  onAuthChange,
  signOut,
} from "../lib/auth";

// Initial State
const initialState = {
  user: null,
  profile: null,
  isLoading: true,
};

// Reducer
function authReducer(state, action) {
  switch (action.type) {
    case "AUTH_LOADING":
      return {
        ...state,
        isLoading: true,
      };

    case "AUTH_SUCCESS":
      return {
        user: action.payload.user,
        profile: action.payload.profile,
        isLoading: false,
      };

    case "AUTH_LOGOUT":
      return {
        user: null,
        profile: null,
        isLoading: false,
      };

    case "AUTH_ERROR":
      return {
        ...state,
        profile: null,
        isLoading: false,
      };

    default:
      return state;
  }
}

// Context
const AuthContext = createContext(null);

// Provider
export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(
    authReducer,
    initialState
  );

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthChange(async (currentUser) => {
      if (!active) return;

      dispatch({ type: "AUTH_LOADING" });

      if (!currentUser) {
        dispatch({ type: "AUTH_LOGOUT" });
        return;
      }

      try {
        const userProfile = await getUserProfile(
          currentUser.id
        );

        if (active) {
          dispatch({
            type: "AUTH_SUCCESS",
            payload: {
              user: currentUser,
              profile: userProfile,
            },
          });
        }
      } catch (error) {
        console.error("Profile error:", error.message);

        if (active) {
          dispatch({ type: "AUTH_ERROR" });
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Logout
  const logout = async () => {
    await signOut();
  };

  // Context Values
  const value = {
    user: state.user,
    profile: state.profile,
    isLoading: state.isLoading,
    isLoggedIn: !!state.user,
    isAdmin: state.profile?.role === "admin",
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom Hook
export function useAuth() {
  const context = useContext(AuthContext);

  if (context === null) {
    throw new Error(
      "useAuth must be used within an AuthProvider"
    );
  }

  return context;
}
