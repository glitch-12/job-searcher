import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AuthCredentials,
  UpdateSkillsRequest,
  UserProfile,
} from "@job-matcher/shared";
import { api } from "../lib/api";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserProfile | null;
  signup: (credentials: AuthCredentials) => Promise<void>;
  login: (credentials: AuthCredentials) => Promise<void>;
  logout: () => void;
  updateSkills: (update: UpdateSkillsRequest) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,

      signup: async (credentials) => {
        const tokens = await api.signup(credentials);
        const user = await api.me(tokens.accessToken);
        set({ ...tokens, user });
      },

      login: async (credentials) => {
        const tokens = await api.login(credentials);
        const user = await api.me(tokens.accessToken);
        set({ ...tokens, user });
      },

      logout: () => set({ accessToken: null, refreshToken: null, user: null }),

      updateSkills: async (update) => {
        const accessToken = get().accessToken;
        if (!accessToken) throw new Error("Not authenticated");
        const user = await api.updateSkills(accessToken, update);
        set({ user });
      },
    }),
    { name: "job-matcher-auth" },
  ),
);
