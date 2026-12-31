import { Link, useLocation } from "react-router-dom";
import {
  Palette,
  House,
  ContactRound,
  BookOpenCheck,
  ChartNoAxesCombined,
  Route,
  BriefcaseBusiness,
  ClipboardList,
  Building2,
  Plus,
  GraduationCap,
  Settings2,
  NotebookPen,
  Compass,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  Menu,
  type LucideIcon,
} from "lucide-react";
import { paths, type User } from "./api/client";
import "./navigation.css";
type Destination = [string, string, LucideIcon];
const pages: Record<User["role"], Destination[]> = {
  STUDENT: [
    ["Profile", "/profile", ContactRound],
    ["Practice", "/assessments", BookOpenCheck],
    ["Gap report", "/gap-report", ChartNoAxesCombined],
    ["My plan", "/gap-report?view=plan", Route],
    ["Open positions", "/internships", BriefcaseBusiness],
    ["Track applications", "/internships?view=applications", ClipboardList],
  ],
  RECRUITER: [
    ["Postings hub", "/internships", BriefcaseBusiness],
    ["Create posting", "/internships?view=new", Plus],
    ["Company details", "/internships?view=profile", Building2],
  ],
  COLLEGE: [["Reports", "/analytics", GraduationCap]],
  ADMIN: [
    ["Records", "/manage", Settings2],
    ["Quiz editor", "/assessments", NotebookPen],
  ],
};
export function useDestinations(user: User) {
  const { pathname, search } = useLocation();
  const view = new URLSearchParams(search).get("view");
  const items: Destination[] = [["Overview", "", House], ...pages[user.role]];
  const links = items.map(([label, path, Icon]) => ({
    label,
    to: paths[user.role] + path,
    Icon,
  }));
  links.push({ label: "Design system", to: "/design-system", Icon: Palette });
  const current =
    links.find((l) => l.to === pathname + "?view=" + view) ??
    links.find((l) => l.to === pathname) ??
    links[0];
  return { links, current };
}
type Props = {
  user: User;
  compact: boolean;
  toggle: () => void;
  progress?: number;
  browse: () => void;
  palette: () => void;
  alerts: () => void;
};
export default function Navigation({
  user,
  compact,
  toggle,
  progress,
  palette,
  browse,
  alerts,
}: Props) {
  const { links, current } = useDestinations(user);
  const role = user.role.toLowerCase();
  return (
    <>
      <aside className="pw-side" aria-label="Workspace sidebar">
        <div className="pw-logo">
          <Link className="brand" aria-label="Pathwise home" to={links[0].to}>
            <Compass />
            <span>Pathwise</span>
          </Link>
          <button
            className="pw-icon"
            aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!compact}
            onClick={toggle}
          >
            {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
        </div>
        <small>{role} workspace</small>
        <nav aria-label="Workspace">
          {links.map(({ label, to, Icon }) => (
            <Link
              key={to}
              to={to}
              title={label}
              aria-label={label}
              aria-current={current.to === to ? "page" : undefined}
            >
              <Icon size={19} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="pw-sidecard">
          <div className="pw-orbit">
            <Compass size={24} />
          </div>
          <strong>
            {user.role === "STUDENT" ? "Profile completeness" : links[1].label}
          </strong>
          {progress !== undefined ? (
            <>
              <progress
                aria-label="Profile completeness"
                max={100}
                value={progress}
              />
              <p>{progress}% complete</p>
            </>
          ) : (
            <p>
              {
                {
                  STUDENT:
                    "Add your education and skills to see your progress.",
                  RECRUITER: "Review your postings and pending applicants.",
                  COLLEGE: "Explore readiness and training by department.",
                  ADMIN: "Manage users and department assignments.",
                }[user.role]
              }
            </p>
          )}
          <Link to={links[1].to}>
            {user.role === "STUDENT" ? "Review profile" : "Open workspace"}{" "}
            &rarr;
          </Link>
        </div>
      </aside>
      <nav className="pw-bottom" aria-label="Mobile navigation">
        {links.slice(0, 2).map(({ label, to, Icon }, i) => (
          <Link
            key={to}
            to={to}
            aria-current={current.to === to ? "page" : undefined}
          >
            <Icon />
            {i ? (user.role === "RECRUITER" ? "Postings" : label) : "Home"}
          </Link>
        ))}
        <button onClick={palette}>
          <Search />
          Search
        </button>
        <button onClick={alerts}>
          <Bell />
          Alerts
        </button>
        <button onClick={browse}>
          <Menu />
          Menu
        </button>
      </nav>
    </>
  );
}
