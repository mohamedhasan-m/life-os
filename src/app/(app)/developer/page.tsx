"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  Code2,
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle2,
  Circle,
  Briefcase,
  FolderGit2,
  Cpu,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  LoadingSpinner,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
} from "@/components/ui/primitives";

type Tab = "dsa" | "skills" | "projects" | "career";

interface Skill {
  id: string;
  name: string;
  category: string;
  proficiency: number;
  targetLevel: number;
  hoursPracticed: number;
}

interface DSAProblem {
  id: string;
  title: string;
  platform: string;
  topic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  link: string | null;
  solved: boolean;
  needsRevision: boolean;
  solvedDate: string;
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  techStack: string | null;
  githubUrl: string | null;
  liveUrl: string | null;
  status: string;
  progress: number;
  hoursLogged: number;
  milestones: Array<{ id: string; title: string; completed: boolean }>;
}

interface JobApp {
  id: string;
  company: string;
  role: string;
  status: string;
  resumeVersion: string | null;
  appliedDate: string | null;
}

export default function DeveloperPage() {
  const [tab, setTab] = useState<Tab>("dsa");
  const [loading, setLoading] = useState(true);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [dsa, setDsa] = useState<DSAProblem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [apps, setApps] = useState<JobApp[]>([]);
  const [modal, setModal] = useState<Tab | null>(null);

  const [dsaForm, setDsaForm] = useState({
    title: "",
    platform: "LeetCode",
    topic: "Arrays",
    difficulty: "MEDIUM",
    link: "",
    needsRevision: false,
  });

  const [skillForm, setSkillForm] = useState({
    name: "",
    category: "PROGRAMMING",
    proficiency: "50",
    targetLevel: "85",
  });

  const [projForm, setProjForm] = useState({
    name: "",
    description: "",
    techStack: "",
    githubUrl: "",
    liveUrl: "",
    status: "IN_PROGRESS",
  });

  const [appForm, setAppForm] = useState({
    company: "",
    role: "Software Engineer",
    status: "APPLIED",
    resumeVersion: "v1.0",
    location: "",
  });

  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true);
    const res = await fetch("/api/developer");
    if (res.ok) {
      const json = await res.json();
      setSkills(json.skills || []);
      setDsa(json.dsaProblems || []);
      setProjects(json.projects || []);
      setApps(json.applications || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function submitDSA(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/developer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "dsa", data: dsaForm }),
    });
    setModal(null);
    setDsaForm({ title: "", platform: "LeetCode", topic: "Arrays", difficulty: "MEDIUM", link: "", needsRevision: false });
    load();
  }

  async function submitSkill(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/learning", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "skill",
        data: {
          ...skillForm,
          proficiency: Number(skillForm.proficiency),
          targetLevel: Number(skillForm.targetLevel),
        },
      }),
    });
    setModal(null);
    setSkillForm({ name: "", category: "PROGRAMMING", proficiency: "50", targetLevel: "85" });
    load();
  }

  async function updateSkillLevel(skillId: string, proficiency: number) {
    await fetch("/api/learning", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "skill", id: skillId, data: { proficiency } }),
    });
    load();
  }

  async function submitProject(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/developer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "project", data: projForm }),
    });
    setModal(null);
    setProjForm({ name: "", description: "", techStack: "", githubUrl: "", liveUrl: "", status: "IN_PROGRESS" });
    load();
  }

  async function submitApp(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/developer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "application",
        data: { ...appForm, appliedDate: new Date().toISOString() },
      }),
    });
    setModal(null);
    setAppForm({ company: "", role: "Software Engineer", status: "APPLIED", resumeVersion: "v1.0", location: "" });
    load();
  }

  async function toggleRevision(p: DSAProblem) {
    await fetch("/api/developer", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "dsa", id: p.id, data: { needsRevision: !p.needsRevision } }),
    });
    load();
  }

  async function addProjectMilestone(projectId: string) {
    const title = (milestoneInputs[projectId] || "").trim();
    if (!title) return;
    await fetch("/api/developer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "projectMilestone", projectId, title }),
    });
    setMilestoneInputs((prev) => ({ ...prev, [projectId]: "" }));
    load();
  }

  async function toggleProjectMilestone(id: string) {
    await fetch("/api/developer", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "toggleProjectMilestone", id }),
    });
    load();
  }

  async function del(entity: string, id: string) {
    await fetch(`/api/developer?entity=${entity}&id=${id}`, { method: "DELETE" });
    load();
  }

  const easy = dsa.filter((p) => p.difficulty === "EASY").length;
  const medium = dsa.filter((p) => p.difficulty === "MEDIUM").length;
  const hard = dsa.filter((p) => p.difficulty === "HARD").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Developer Command Centre"
        subtitle="Track DSA mastery, technical skills, software projects, and career readiness."
        action={
          <Button onClick={() => setModal(tab)}>
            <Plus className="h-4 w-4" /> Add {tab === "dsa" ? "Problem" : tab === "skills" ? "Skill" : tab === "projects" ? "Project" : "Application"}
          </Button>
        }
      />

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="DSA Solved" value={dsa.length} sublabel={`E:${easy} · M:${medium} · H:${hard}`} icon={<Code2 className="h-4 w-4" />} accent="indigo" />
        <StatCard label="Technical Skills" value={skills.length} sublabel="Tracked stack" icon={<Cpu className="h-4 w-4" />} accent="blue" />
        <StatCard label="Projects" value={projects.length} sublabel={`${projects.filter((p) => p.status === "DEPLOYED" || p.status === "COMPLETED").length} shipped`} icon={<FolderGit2 className="h-4 w-4" />} accent="violet" />
        <StatCard label="Applications" value={apps.length} sublabel={`${apps.filter((a) => a.status === "INTERVIEWING").length} interviewing`} icon={<Briefcase className="h-4 w-4" />} accent="emerald" />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {([
          ["dsa", "DSA Tracker"],
          ["skills", "Tech Skills"],
          ["projects", "Projects"],
          ["career", "Career Readiness"],
        ] as Array<[Tab, string]>).map(([key, label]) => (
          <Button key={key} size="sm" variant={tab === key ? "primary" : "outline"} onClick={() => setTab(key)}>
            {label}
          </Button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tab === "dsa" ? (
        dsa.length === 0 ? (
          <EmptyState
            icon={<Code2 className="h-5 w-5" />}
            title="No DSA problems logged"
            description="Log solved problems from LeetCode, GFG, or HackerRank with topic and revision status."
            action={<Button onClick={() => setModal("dsa")}>Log First Problem</Button>}
          />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Problem</th>
                  <th className="px-4 py-3 font-medium">Topic</th>
                  <th className="px-4 py-3 font-medium">Difficulty</th>
                  <th className="px-4 py-3 font-medium">Platform</th>
                  <th className="px-4 py-3 font-medium">Revision</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dsa.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <div className="flex items-center gap-1.5">
                        {p.title}
                        {p.link && (
                          <a href={p.link} target="_blank" rel="noreferrer" className="text-indigo-500 hover:text-indigo-700">
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.topic}</td>
                    <td className="px-4 py-3">
                      <Badge tone={p.difficulty === "HARD" ? "rose" : p.difficulty === "MEDIUM" ? "amber" : "emerald"}>
                        {p.difficulty}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.platform}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggleRevision(p)}>
                        <Badge tone={p.needsRevision ? "amber" : "slate"}>
                          {p.needsRevision ? "Needs Rev" : "Clear"}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => del("dsa", p.id)} className="text-slate-400 hover:text-rose-600">
                        <Trash2 className="h-4 w-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )
      ) : tab === "skills" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((s) => (
            <Card key={s.id} className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{s.name}</p>
                  <p className="text-[10px] uppercase tracking-wide text-slate-400">{s.category.replace("_", " ")}</p>
                </div>
                <span className="text-xs font-semibold text-indigo-600">{s.proficiency}%</span>
              </div>
              <ProgressBar value={s.proficiency} />
              <input
                type="range"
                min={0}
                max={100}
                value={s.proficiency}
                onChange={(e) => updateSkillLevel(s.id, Number(e.target.value))}
                className="w-full h-1.5 accent-indigo-600"
              />
              <p className="text-[11px] text-slate-400">
                Target: {s.targetLevel}% · {s.hoursPracticed.toFixed(1)}h practiced
              </p>
            </Card>
          ))}
        </div>
      ) : tab === "projects" ? (
        projects.length === 0 ? (
          <EmptyState
            icon={<FolderGit2 className="h-5 w-5" />}
            title="No projects tracked yet"
            description="Track repositories, live deployments, tech stacks, and project milestones."
            action={<Button onClick={() => setModal("projects")}>Add First Project</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {projects.map((proj) => (
              <Card key={proj.id}>
                <CardHeader>
                  <div>
                    <CardTitle>{proj.name}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge tone="indigo">{proj.status}</Badge>
                      {proj.techStack && <span className="text-[11px] text-slate-500">{proj.techStack}</span>}
                    </div>
                  </div>
                  <button onClick={() => del("project", proj.id)} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {proj.description && <p className="text-xs text-slate-600">{proj.description}</p>}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Progress</span>
                      <span className="font-semibold text-indigo-600">{proj.progress}%</span>
                    </div>
                    <ProgressBar value={proj.progress} />
                  </div>
                  <div className="flex gap-3 text-xs">
                    {proj.githubUrl && (
                      <a href={proj.githubUrl} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline flex items-center gap-1">
                        GitHub <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {proj.liveUrl && (
                      <a href={proj.liveUrl} target="_blank" rel="noreferrer" className="text-emerald-600 hover:underline flex items-center gap-1">
                        Live <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
                    {proj.milestones.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => toggleProjectMilestone(m.id)}
                        className="flex items-center gap-2 text-xs text-slate-700 w-full text-left"
                      >
                        {m.completed ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Circle className="h-3.5 w-3.5 text-slate-300" />}
                        <span className={m.completed ? "line-through text-slate-400" : ""}>{m.title}</span>
                      </button>
                    ))}
                    <div className="flex gap-2 pt-1">
                      <Input
                        placeholder="Add milestone..."
                        value={milestoneInputs[proj.id] || ""}
                        onChange={(e) => setMilestoneInputs((p) => ({ ...p, [proj.id]: e.target.value }))}
                        className="h-8 text-xs"
                      />
                      <Button size="sm" variant="outline" onClick={() => addProjectMilestone(proj.id)}>Add</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : apps.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No job applications tracked"
          description="Manage companies, roles, resume versions, and interview stages in one place."
          action={<Button onClick={() => setModal("career")}>Add Application</Button>}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Resume</th>
                <th className="px-4 py-3 font-medium">Applied</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {apps.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3 font-medium text-slate-900">{a.company}</td>
                  <td className="px-4 py-3 text-slate-600">{a.role}</td>
                  <td className="px-4 py-3"><Badge tone={a.status === "OFFER" ? "emerald" : "indigo"}>{a.status}</Badge></td>
                  <td className="px-4 py-3 text-slate-500">{a.resumeVersion || "—"}</td>
                  <td className="px-4 py-3 text-slate-500">{a.appliedDate ? format(new Date(a.appliedDate), "MMM d, yyyy") : "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => del("application", a.id)} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="h-4 w-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Modals */}
      <Modal open={modal === "dsa"} onClose={() => setModal(null)} title="Log DSA Problem">
        <form onSubmit={submitDSA} className="space-y-3">
          <Input required placeholder="Problem Title (e.g. Two Sum)" value={dsaForm.title} onChange={(e) => setDsaForm({ ...dsaForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input required placeholder="Topic (e.g. Arrays, DP)" value={dsaForm.topic} onChange={(e) => setDsaForm({ ...dsaForm, topic: e.target.value })} />
            <Select value={dsaForm.difficulty} onChange={(e) => setDsaForm({ ...dsaForm, difficulty: e.target.value })}>
              <option value="EASY">EASY</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HARD">HARD</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Platform" value={dsaForm.platform} onChange={(e) => setDsaForm({ ...dsaForm, platform: e.target.value })} />
            <Input placeholder="Problem URL" value={dsaForm.link} onChange={(e) => setDsaForm({ ...dsaForm, link: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input type="checkbox" checked={dsaForm.needsRevision} onChange={(e) => setDsaForm({ ...dsaForm, needsRevision: e.target.checked })} className="accent-indigo-600" />
            Mark for revision
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit">Save Problem</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === "skills"} onClose={() => setModal(null)} title="Add / Update Technical Skill">
        <form onSubmit={submitSkill} className="space-y-3">
          <Input required placeholder="Skill Name (e.g. GraphQL)" value={skillForm.name} onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })} />
          <Select value={skillForm.category} onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })}>
            {["PROGRAMMING", "FRONTEND", "BACKEND", "DATABASE", "API", "SYSTEM_DESIGN", "DEVOPS", "CLOUD", "AI_ENGINEERING", "OTHER"].map((c) => (
              <option key={c} value={c}>{c.replace("_", " ")}</option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-500">Proficiency %</label>
              <Input type="number" min={0} max={100} value={skillForm.proficiency} onChange={(e) => setSkillForm({ ...skillForm, proficiency: e.target.value })} />
            </div>
            <div>
              <label className="text-xs text-slate-500">Target %</label>
              <Input type="number" min={0} max={100} value={skillForm.targetLevel} onChange={(e) => setSkillForm({ ...skillForm, targetLevel: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit">Save Skill</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === "projects"} onClose={() => setModal(null)} title="Add Software Project">
        <form onSubmit={submitProject} className="space-y-3">
          <Input required placeholder="Project Name" value={projForm.name} onChange={(e) => setProjForm({ ...projForm, name: e.target.value })} />
          <Input placeholder="Description" value={projForm.description} onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} />
          <Input placeholder="Tech Stack (e.g. Next.js, PostgreSQL, Docker)" value={projForm.techStack} onChange={(e) => setProjForm({ ...projForm, techStack: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="GitHub URL" value={projForm.githubUrl} onChange={(e) => setProjForm({ ...projForm, githubUrl: e.target.value })} />
            <Input placeholder="Live URL" value={projForm.liveUrl} onChange={(e) => setProjForm({ ...projForm, liveUrl: e.target.value })} />
          </div>
          <Select value={projForm.status} onChange={(e) => setProjForm({ ...projForm, status: e.target.value })}>
            {["IDEA", "PLANNING", "IN_PROGRESS", "TESTING", "DEPLOYED", "COMPLETED"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit">Save Project</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === "career"} onClose={() => setModal(null)} title="Add Job Application">
        <form onSubmit={submitApp} className="space-y-3">
          <Input required placeholder="Company Name" value={appForm.company} onChange={(e) => setAppForm({ ...appForm, company: e.target.value })} />
          <Input required placeholder="Role" value={appForm.role} onChange={(e) => setAppForm({ ...appForm, role: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Select value={appForm.status} onChange={(e) => setAppForm({ ...appForm, status: e.target.value })}>
              {["SAVED", "APPLIED", "ASSESSMENT", "INTERVIEWING", "OFFER", "REJECTED"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
            <Input placeholder="Resume Version" value={appForm.resumeVersion} onChange={(e) => setAppForm({ ...appForm, resumeVersion: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit">Save Application</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
