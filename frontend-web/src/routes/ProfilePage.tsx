import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { ExperienceLevel } from "@job-matcher/shared";
import { ApiError } from "../lib/api";
import { useAuthStore } from "../store/authStore";

const EXPERIENCE_LEVELS: ExperienceLevel[] = ["entry", "mid", "senior", "lead"];

export function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const updateSkills = useAuthStore((state) => state.updateSkills);
  const navigate = useNavigate();

  const [skillsText, setSkillsText] = useState(user?.skills.join(", ") ?? "");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    user?.experienceLevel ?? "entry",
  );
  const [yearsExperience, setYearsExperience] = useState(user?.yearsExperience ?? 0);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setSubmitting(true);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await updateSkills({ skills, experienceLevel, yearsExperience });
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Profile</h1>
        <p>{user?.email}</p>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <label className="field">
          Skills (comma-separated)
          <input
            type="text"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder="TypeScript, React, Node.js"
          />
        </label>
        <div className="field-row">
          <label className="field">
            Experience level
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
            >
              {EXPERIENCE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Years of experience
            <input
              type="number"
              min={0}
              max={60}
              value={yearsExperience}
              onChange={(e) => setYearsExperience(Number(e.target.value))}
            />
          </label>
        </div>
        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}
        {saved && <p className="alert alert-success">Saved.</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? "..." : "Save"}
        </button>
      </form>

      <button
        type="button"
        className="btn-secondary"
        onClick={() => {
          logout();
          navigate("/login");
        }}
      >
        Log out
      </button>
    </div>
  );
}
