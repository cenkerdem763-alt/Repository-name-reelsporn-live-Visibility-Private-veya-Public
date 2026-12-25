import { Navigate } from "react-router-dom";

// Public registration and login pages are disabled.
export default function Login() {
  return <Navigate to="/" replace />;
}
