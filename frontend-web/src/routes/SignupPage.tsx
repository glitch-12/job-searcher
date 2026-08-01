import { useNavigate } from "react-router-dom";
import { AuthForm } from "../components/AuthForm";
import { useAuthStore } from "../store/authStore";

export function SignupPage() {
  const signup = useAuthStore((state) => state.signup);
  const navigate = useNavigate();

  return (
    <AuthForm
      heading="Sign up"
      submitLabel="Create account"
      onSubmit={async (email, password) => {
        await signup({ email, password });
        navigate("/profile");
      }}
    />
  );
}
