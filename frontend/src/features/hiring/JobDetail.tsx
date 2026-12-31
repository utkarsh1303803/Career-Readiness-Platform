import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  CalendarClock,
  Bookmark,
  ArrowRight,
} from "lucide-react";
import { BottomSheet, EvidenceBadge } from "../../components/ui/Kit";
import { MatchGauge } from "../../components/charts";
import { matchScore } from "../../components/charts/math";
import { date, display, Explanation, type Listing } from "./shared";
import { CompanyInfo } from "./CompanyForm";
import { TermSummary } from "./Terms";
import JobDocument from "./JobDocument";
import { splitDescription, daysLeft } from "./description";
import "./detail.css";

export function Countdown({ deadline }: { deadline: string }) {
  const days = daysLeft(deadline);
  return (
    <span className="closingDate" data-urgent={days < 3}>
      <CalendarClock size={16} />
      {days < 0
        ? "Closed"
        : days === 0
          ? "Closes today"
          : days === 1
            ? "1 day left"
            : days + " days left"}{" "}
      &middot; {date(deadline)} IST
    </span>
  );
}
function Description({ text }: { text: string }) {
  return (
    <>
      {splitDescription(text).map(({ heading, lines }, i) => (
        <section className="jdBlock" key={i}>
          <h3>{heading}</h3>
          {lines.map((line, k) =>
            line.bullet ? (
              <ul key={k}>
                <li>
                  <CheckCircle2 size={17} />
                  <span>{line.text}</span>
                </li>
              </ul>
            ) : (
              <p key={k} className="whitespace-pre-line">
                {line.text}
              </p>
            ),
          )}
        </section>
      ))}
    </>
  );
}
const label = (s: string) =>
  s === "ASSESSED" || s === "DEMONSTRATED" || s === "SELF_DECLARED"
    ? s
    : "MISSING";
type Props = {
  listing: Listing;
  others: Listing[];
  focus: number[];
  saved: boolean;
  toggle: () => void;
  children: ReactNode;
  pendingSheet: boolean;
  closeSheet: () => void;
  showSheet: () => void;
  openJob: (id: number) => void;
};
export function JobDetail({
  listing,
  others,
  focus,
  saved,
  toggle,
  children,
  pendingSheet,
  closeSheet,
  showSheet,
  openJob,
}: Props) {
  const { internship: j, match } = listing;
  const [mobile, setMobile] = useState(
    () => window.matchMedia("(max-width: 760px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const change = () => setMobile(mq.matches);
    mq.addEventListener("change", change);
    return () => mq.removeEventListener("change", change);
  }, []);
  const overlap = (other: Listing) =>
    other.match.items.filter((i) =>
      match.items.some((r) => r.skillId === i.skillId),
    ).length;
  const similar = others
    .filter((o) => o.internship.id !== j.id && overlap(o) > 0)
    .sort((a, b) => overlap(b) - overlap(a))
    .slice(0, 3);
  const summary = (
    <div className="jdSummary">
      <div className="jdScore">
        <MatchGauge match={match} size={122} />
        <div>
          <h3>Your match</h3>
          <p>
            {match.items.filter((i) => i.status === "MET").length} of{" "}
            {match.items.length} targets met
          </p>
        </div>
      </div>
      <Countdown deadline={j.deadline} />
      <Explanation match={match} />
      {children}
      <button className="jdSave" aria-pressed={saved} onClick={toggle}>
        <Bookmark size={17} />
        {saved ? "Remove bookmark" : "Save opening"}
      </button>
    </div>
  );
  return (
    <div className="jobDetail jdLayout">
      <div className="jdMain">
        <div className="jdBlock">
          <h3>Eligibility &amp; terms</h3>
          <TermSummary terms={j.terms} />
          <JobDocument job={j} />
        </div>
        <Description text={j.description} />
        {["REQUIRED", "PREFERRED"].map((kind) => {
          const items = match.items.filter((i) => i.requirementType === kind);
          return items.length ? (
            <section className="jdBlock" key={kind}>
              <h3>
                {kind === "REQUIRED" ? "Required skills" : "Preferred skills"}
              </h3>
              {items.map((i) => (
                <div className="skillRow" key={i.skillId}>
                  <div>
                    <b>{i.skill}</b>
                    <p>
                      Target {i.requiredLevel}/5 &middot; {display(i.status)}
                    </p>
                  </div>
                  <EvidenceBadge type={label(i.evidenceType)} />
                  <Link
                    to={"/student/assessments?skillId=" + i.skillId}
                    aria-label={"Take " + i.skill + " assessment"}
                  >
                    Take assessment
                  </Link>
                </div>
              ))}
            </section>
          ) : null;
        })}
        <div className="jdBlock">
          {focus.length > 0 && (
            <p>
              Skills in your target role &middot;{" "}
              {j.requirements
                .filter((r) => focus.includes(r.skillId))
                .map((r) => r.skill)
                .join(", ") || "None in common"}
            </p>
          )}
          <Link to={"/student/gap-report?internshipId=" + j.id}>
            Compare assessed skills
          </Link>
        </div>
      </div>
      <div className="jdAside">
        {!mobile && summary}
        <details className="jdBlock">
          <summary>About {j.company.name}</summary>
          <CompanyInfo company={j.company} />
        </details>
        {!!similar.length && (
          <div className="jdBlock">
            <h3>Similar openings</h3>
            {similar.map((o) => (
              <button
                className="relatedJob"
                key={o.internship.id}
                onClick={() => openJob(o.internship.id)}
              >
                <span>
                  {o.internship.title}
                  <p>{overlap(o)} shared skills</p>
                </span>
                <ArrowRight size={17} />
              </button>
            ))}
          </div>
        )}
      </div>
      {mobile && (
        <>
          <div className="jdBottom">
            <b>{matchScore(match)}% match</b>
            <button className="primary" onClick={showSheet}>
              Review &amp; apply
            </button>
          </div>
          {pendingSheet && (
            <BottomSheet title="Application details" onClose={closeSheet}>
              {summary}
            </BottomSheet>
          )}
        </>
      )}
    </div>
  );
}
