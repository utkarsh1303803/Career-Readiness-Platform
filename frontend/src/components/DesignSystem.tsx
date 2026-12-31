import { useState } from "react";
import {
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Layers,
  Users,
  Search,
  ArrowRight,
  Info,
  Compass,
  ClipboardCheck,
} from "lucide-react";
import {
  Avatar,
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  Drawer,
  Dropdown,
  EmptyState,
  ErrorState,
  EvidenceBadge,
  IconButton,
  Modal,
  ProgressBar,
  SearchBox,
  Skeleton,
  StatCard,
  Stepper,
  Switch,
  Table,
  Tabs,
  Timeline,
  Toast,
  Tooltip,
} from "./ui/Kit";
import {
  MatchGauge,
  ReadinessRing,
  SkillRadar,
  SkillBar,
  FunnelBars,
  StackedBars,
  Heatmap,
} from "./charts";
import { CommandPalette } from "./ui/CommandPalette";

const skills = [
  { name: "Java", required: 5, current: 4 },
  { name: "SQL", required: 4, current: 3 },
  { name: "Git", required: 4, current: 5 },
  { name: "REST APIs", required: 4, current: 2, declared: true },
  { name: "React", required: 3, current: 2, declared: true },
  { name: "Testing", required: 4, current: 3 },
];
const groups = ["Overview", "Charts", "Controls", "States"];
const demoRows = [
  ["Mira Shah", "Java", "ASSESSED"],
  ["Arjun Sen", "SQL", "SELF_DECLARED"],
  ["Riya Mehta", "Git", "DEMONSTRATED"],
  ["Isha Roy", "Testing", "MISSING"],
] as const;
export default function DesignSystem() {
  const [group, select] = useState(groups[0]);
  const [level, adjust] = useState(78);
  const [overlay, open] = useState("");
  const [message, tell] = useState("");
  const [search, find] = useState("");
  const [filter, setFilter] = useState("All skills");
  const [only, toggle] = useState(false);
  const [marked, mark] = useState(false);
  const [step, advance] = useState(0);
  const [recovered, retry] = useState(false);
  const rows = demoRows.filter(
    ([name, skill, e]) =>
      name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (filter === "All skills" || skill === filter) &&
      (!only || e === "ASSESSED"),
  );
  const close = () => open("");
  const Panel =
    overlay === "Drawer"
      ? Drawer
      : overlay === "Bottom sheet"
        ? BottomSheet
        : Modal;
  return (
    <main className="kit-page">
      <div className="kit-hero">
        <div>
          <small>Pathwise / Component library</small>
          <h1>Design system</h1>
          <p>Explore the building blocks of your workspace.</p>
        </div>
        <div>
          <Badge>Sample data</Badge>
          <Button variant="secondary" onClick={() => open("Search")}>
            <Search size={16} />
            Find a section
          </Button>
        </div>
      </div>
      <Tabs
        items={groups}
        value={group}
        onChange={select}
        label="Component sections"
      />
      {group === "Overview" && (
        <div className="kit-grid kit-stats">
          <StatCard
            icon={Layers}
            label="Assessed skills"
            value={12}
            helper="3 added this month"
            trend={[3, 4, 4, 6, 7, 9, 9, 12]}
          />
          <StatCard
            icon={ChartNoAxesCombined}
            label="Measured gaps"
            value={4}
            helper="2 fewer than last week"
            trend={[10, 9, 7, 8, 7, 6, 4]}
          />
          <StatCard
            icon={BriefcaseBusiness}
            label="Strong matches"
            value={8}
            helper="Across 5 companies"
            trend={[1, 3, 2, 3, 5, 4, 8]}
          />
          <StatCard
            icon={Users}
            label="Applications sent"
            value={24}
            helper="6 shortlisted"
            trend={[2, 4, 8, 8, 15, 19, 24]}
          />
        </div>
      )}
      {(group === "Overview" || group === "Charts") && (
        <div className="kit-grid" id="charts">
          <Card>
            <small>Student</small>
            <h2>Target readiness</h2>
            <div className="kit-ringWrap">
              <ReadinessRing value={level} size={160} />
            </div>
            <label>
              Preview readiness
              <input
                type="range"
                min={0}
                max={100}
                value={level}
                onChange={(e) => adjust(Number(e.target.value))}
              />
            </label>
            <p>Strong from 75%. Moderate from 50%.</p>
          </Card>
          <Card>
            <small>Career path</small>
            <h2>Skill radar</h2>
            <SkillRadar skills={skills} />
          </Card>
          <Card>
            <small>Skill evidence</small>
            <h2>Level comparison</h2>
            {skills.slice(0, 4).map((s) => (
              <SkillBar skill={s} key={s.name} />
            ))}
            <p>Red ticks mark the target level.</p>
          </Card>
          <Card>
            <small>Internship</small>
            <h2>Backend developer</h2>
            <div className="kit-ringWrap">
              <MatchGauge match={{ score: 82, band: "Strong" }} size={138} />
            </div>
            <p>
              Java meets the target. SQL is one level below the requirement.
            </p>
            <details>
              <summary>Why this match?</summary>
              <p>
                Java contributes 50 points. SQL contributes 32 points from a
                target of 50. The sample match is 82%.
              </p>
            </details>
          </Card>
          <Card>
            <small>Recruiter</small>
            <h2>Applications funnel</h2>
            <FunnelBars
              data={[
                { name: "Applied", value: 24 },
                { name: "Reviewed", value: 16 },
                { name: "Shortlisted", value: 6 },
              ]}
            />
          </Card>
          <Card>
            <small>Recruiter</small>
            <h2>Match distribution</h2>
            <StackedBars
              data={[
                { name: "Strong", value: 8 },
                { name: "Moderate", value: 10 },
                { name: "Developing", value: 6 },
              ]}
            />
            <p>Recruiters make the hiring decision.</p>
          </Card>
          <Card>
            <small>College</small>
            <h2>Skills by department</h2>
            <Heatmap
              columns={["Java", "SQL", "Git"]}
              rows={[
                { name: "CSE", values: [92, 48, 74] },
                { name: "IT", values: [78, 82, 60] },
                { name: "ECE", values: [32, 46, 79] },
              ]}
            />
            <p>Share of students meeting each target.</p>
          </Card>
          <Card>
            <small>Learning</small>
            <h2>Recent milestones</h2>
            <Timeline
              items={[
                { time: "Today", label: "Java assessment completed" },
                { time: "Yesterday", label: "Added a REST API project" },
                { time: "Monday", label: "Started the SQL learning plan" },
              ]}
            />
          </Card>
        </div>
      )}
      {(group === "Overview" || group === "Controls") && (
        <div id="controls" className="kit-grid">
          <Card className="kit-wide">
            <small>Table and filters</small>
            <h2>Candidate evidence</h2>
            <div className="kit-row">
              <SearchBox
                label="Find candidate"
                value={search}
                onChange={find}
              />
              <Dropdown
                label="Skill"
                items={["All skills", ...demoRows.map((r) => r[1])]}
                value={filter}
                onChange={setFilter}
              />
              <Switch label="Assessed only" checked={only} onChange={toggle} />
            </div>
            <Table aria-label="Candidate evidence">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Skill</th>
                  <th>Evidence</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, skill, e]) => (
                  <tr key={name}>
                    <td>
                      <div className="kit-row">
                        <Avatar name={name} />
                        {name}
                      </div>
                    </td>
                    <td>{skill}</td>
                    <td>
                      <EvidenceBadge type={e} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            {!rows.length && (
              <Button
                variant="quiet"
                onClick={() => {
                  find("");
                  toggle(false);
                  setFilter("All skills");
                }}
              >
                No results. Reset filters
              </Button>
            )}
          </Card>
          <Card>
            <small>Interaction</small>
            <h2>Actions and overlays</h2>
            <div className="kit-row">
              {["Modal", "Drawer", "Bottom sheet"].map((name, i) => (
                <Button
                  key={name}
                  variant={i === 0 ? "primary" : "secondary"}
                  onClick={() => open(name)}
                >
                  {name}
                </Button>
              ))}
              <IconButton
                label="Show toast"
                onClick={() => tell("Preview saved for this session.")}
              >
                <ClipboardCheck size={18} />
              </IconButton>
              <Tooltip text="This preview uses sample data.">
                <Info size={18} />
              </Tooltip>
              <Chip active={marked} onClick={() => mark(!marked)}>
                Saved
              </Chip>
            </div>
            <Stepper steps={["Details", "Review", "Ready"]} index={step} />
            <ProgressBar
              label="Setup"
              value={Math.round(((step + 1) * 100) / 3)}
            />
            <Button variant="quiet" onClick={() => advance((step + 1) % 3)}>
              {step === 2 ? "Restart" : "Next step"}
              <ArrowRight size={16} />
            </Button>
          </Card>
          <Card variant="gradient">
            <small>Foundations</small>
            <h2>Colour and type</h2>
            <div className="kit-row">
              {["Navy", "Blue", "Teal", "Indigo"].map((c, i) => (
                <div key={c}>
                  <div
                    className="kit-swatch"
                    style={{
                      background: ["#0b1830", "#2563eb", "#08776d", "#5142bf"][
                        i
                      ],
                    }}
                  />
                  {c}
                </div>
              ))}
            </div>
            <p>Plus Jakarta Sans for headings. Inter for body text.</p>
          </Card>
        </div>
      )}
      {(group === "Overview" || group === "States") && (
        <div id="states" className="kit-grid">
          <Card>
            <h2>Loading</h2>
            <Skeleton />
          </Card>
          <Card>
            <EmptyState
              title="No saved positions"
              message="Bookmark an opening to revisit it later."
              action={
                <Button onClick={() => select("Controls")}>
                  Try the save control
                </Button>
              }
            />
          </Card>
          <Card>
            {recovered ? (
              <>
                <Badge tone="green">Connected</Badge>
                <h2>Preview restored</h2>
                <Button variant="secondary" onClick={() => retry(false)}>
                  Show error again
                </Button>
              </>
            ) : (
              <ErrorState
                title="Unable to load results"
                message="Try again to refresh the preview."
                action={<Button onClick={() => retry(true)}>Retry</Button>}
              />
            )}
          </Card>
        </div>
      )}
      {overlay === "Search" ? (
        <CommandPalette
          entries={groups.map((label) => ({
            label,
            Icon: Compass,
            action: () => select(label),
          }))}
          onClose={close}
        />
      ) : (
        overlay && (
          <Panel title={overlay + " preview"} onClose={close}>
            <p>
              Try the controls or press Escape to return to the component
              library.
            </p>
            <Button
              onClick={() => {
                tell("Preview confirmed.");
                close();
              }}
            >
              Confirm preview
            </Button>
          </Panel>
        )
      )}
      {message && <Toast onClose={() => tell("")}>{message}</Toast>}
    </main>
  );
}
