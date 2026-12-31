import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import "./hiring.css";

export type Company = {
  id: number | null;
  name: string;
  description: string;
  domain: string;
  headquarters?: string;
  companySize?: string;
  hiringEmail?: string;
  careersUrl?: string;
  website: string;
};
export type Need = {
  skillId: number;
  skill?: string;
  requirementType: "REQUIRED" | "PREFERRED";
  minLevel: number;
};
export type Draft = {
  terms?: import("./Terms").Terms;
  title: string;
  description: string;
  location: string;
  mode: string;
  deadline: string;
  requirements: Need[];
};
export type Job = Draft & { id: number; company: Company; status: string };
export type Match = {
  score: number;
  band: string;
  items: {
    skillId: number;
    skill: string;
    requirementType: string;
    requiredLevel: number;
    studentLevel: number | null;
    evidenceType: string;
    status: string;
    reason: string;
    factor: number;
    coverage: number;
    weight: number;
  }[];
};
export type Listing = {
  eligibilityIssues: string[];
  internship: Job;
  match: Match;
};
export type Entry = {
  evaluation?: {
    total: number;
    at: string;
    ai: boolean;
    missing: string[];
    factors: { name: string; max: number; points: number; matches: string[] }[];
    projects: {
      title: string;
      signals: string[];
      skills: string[];
      repository: string;
      repositorySignals: string[];
      excerpt: string;
      focus: string;
    }[];
  } | null;
  evidence?: {
    total: number;
    legacy: boolean;
    resumeState: string;
    keywordCount: number;
    factors: { name: string; max: number; points: number; matches: string[] }[];
  } | null;
  id: number;
  internship: Job;
  studentName: string;
  resumeAttached: boolean;
  uploadedResumeName?: string | null;
  resume?: import("../student/Resume").ResumeData | null;
  status: string;
  match: Match | null;
  recruiterNote: string | null;
  appliedOn: string;
  changedOn: string;
  projects: { title: string; description: string; link: string }[];
};
export const display = (s: string) => s.replaceAll("_", " ").toLowerCase();
export const date = (s: string) =>
  new Date(s).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
export function useHiringAction() {
  const cache = useQueryClient();
  const [busy, set] = useState(false);
  const [error, report] = useState("");
  async function run(action: () => Promise<unknown>, done?: () => void) {
    set(true);
    report("");
    try {
      await action();
      await cache.invalidateQueries({ queryKey: ["hiring"] });
      done?.();
    } catch (e) {
      const status = isAxiosError(e) ? e.response?.status : 0;
      report(
        status === 422
          ? "Review the academic requirements and update your education details."
          : status === 409
            ? "This action is no longer available. Check the deadline and current status."
            : status === 400
              ? "Check the dates, fields and skill requirements."
              : "Unable to save changes. Please retry.",
      );
      if (status === 409) cache.invalidateQueries({ queryKey: ["hiring"] });
    } finally {
      set(false);
    }
  }
  return { run, busy, error };
}
import { MatchGauge } from "../../components/charts";
export function Score({ match }: { match: Match }) {
  return (
    <div className="flex gap-3 items-center">
      <MatchGauge match={match} size={78} />
      <small>{match.band}</small>
    </div>
  );
}
export function Explanation({ match }: { match: Match }) {
  return (
    <details>
      <summary>Why this match?</summary>
      <p>
        Each skill earns its evidence factor times the fraction of the target
        reached, capped at the target. The score is the weighted average.
      </p>
      {match.items.map((i) => (
        <div key={i.skillId} className="factor">
          <b>
            {i.skill} &middot; {display(i.requirementType)} &middot;{" "}
            {display(i.status)}
          </b>
          <p>
            {display(i.evidenceType)} {i.studentLevel ?? ""} / target{" "}
            {i.requiredLevel} &middot; factor {i.factor} &middot; weight{" "}
            {i.weight} &middot; {Number((100 * i.coverage).toFixed(1))}%
            coverage
          </p>
          <p>{i.reason}</p>
        </div>
      ))}
    </details>
  );
}
