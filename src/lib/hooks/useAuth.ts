import { useAuthContext } from "../../context/AuthContext";

export function useAuth() {
  const { user, userProfile, loading, loginAsDemo, logout, registerWithEmail, loginWithEmail } = useAuthContext();
  
  return {
    user,
    userProfile,
    loading,
    loginAsDemo,
    logout,
    registerWithEmail,
    loginWithEmail,
    isAuthenticated: !!userProfile,
    isAdmin: userProfile?.role === "admin"
  };
}
