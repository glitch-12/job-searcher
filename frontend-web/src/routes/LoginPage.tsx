import { useNavigate } from "react-router-dom";
import { AuthForm } from "../components/AuthForm";
import { useAuthStore } from "../store/authStore";

export function LoginPage() {
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  return (
    <AuthForm
      heading="Log in"
      submitLabel="Log in"
      onSubmit={async (email, password) => {
        await login({ email, password });
        navigate("/profile");
      }}
    />
  );
}
