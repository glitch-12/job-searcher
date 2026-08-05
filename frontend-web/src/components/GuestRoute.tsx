import type { ReactElement } from "react";
import { Navigate } from "react-router";
import { useAuthStore } from "../store/authStore";

export function GuestRoute({ children }: { children: ReactElement }) {
  const accessToken = useAuthStore((state) => state.accessToken);

  if (accessToken) {
    return <Navigate to="/jobs" replace />;
  }

  return children;
}
