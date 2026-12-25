import type { VirtualServer } from "../types/cloudverse";

export type VmOsOption = VirtualServer["os"];

export interface WorkshopSkillDef {
  id: string;
  label: string;
  description: string;
  checklistSkillId?: string;
}

export interface DemoStepDef {
  id: string;
  stepNumber: number;
  title: string;
  targetControlId: string;
  actionType:
    | "set-name"
    | "select-os"
    | "select-cpu"
    | "select-ram"
    | "select-storage"
    | "launch"
    | "inspect"
    | "stop";
  actionLabel: string;
  actionValue?: string | number;
  narration: string;
  caption: string;
  whyItMatters: string;
  estimatedSec: number;
}

export interface PracticeStepDef {
  id: string;
  stepNumber: number;
  title: string;
  instruction: string;
  targetControlId: string;
  bubbluHint: string;
  successNote: string;
}

export interface ChallengeCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ChallengeEvalResult {
  passed: boolean;
  score: number;
  checks: ChallengeCheckItem[];
  summary: string;
  demonstratedSkillIds: string[];
}

export interface VmDraftConfig {
  name: string;
  os: VmOsOption;
  cpu: number;
  ramGb: number;
  storageGb: number;
}

export const VM_WORKSHOP_ID = "workshop-vm-basics";
export const VM_LINKED_LAB_ID = "lab-1-first-vm";
export const VM_LINKED_COURSE_ID = "course-3";
export const VM_LINKED_LESSON_ID = "c3-vms";

export const VM_OS_OPTIONS: { value: VmOsOption; label: string; tagline: string; monthlyBase: number }[] = [
  { value: "Ubuntu Linux", label: "Ubuntu Linux 24.04 LTS", tagline: "Beginner-friendly standard used across AWS, Azure & GCP", monthlyBase: 4 },
  { value: "Debian", label: "Debian 12 Stable", tagline: "Ultra-steady minimal Linux distribution", monthlyBase: 4 },
  { value: "Alpine Linux", label: "Alpine Linux 3.20", tagline: "Tiny footprint Linux for lightweight containers", monthlyBase: 2 },
];

export const VM_CPU_OPTIONS = [1, 2, 4] as const;
export const VM_RAM_OPTIONS = [1, 2, 4, 8] as const;
export const VM_STORAGE_OPTIONS = [20, 50, 100] as const;

export function estimateSimMonthlyCost(cpu: number, ramGb: number, storageGb: number, running: boolean): number {
  const compute = cpu * 7 + ramGb * 3.5;
  const storage = storageGb * 0.12;
  return Number(((running ? compute : 0) + storage).toFixed(2));
}

export function deriveServerSizeLabel(cpu: number, ramGb: number): VirtualServer["size"] {
  if (cpu >= 4 || ramGb >= 8) return "Large (4 CPU, 8 GB)";
  if (cpu >= 2 || ramGb >= 4) return "Medium (2 CPU, 4 GB)";
  return "Small (1 CPU, 1 GB)";
}

export const VM_WORKSHOP_META = {
  id: VM_WORKSHOP_ID,
  title: "Create and Verify a Virtual Machine",
  subtitle: "Hands-on cloud engineering workshop · Safe Browser Simulation",
  duration: "12–18 min",
  difficulty: "Beginner · Practical",
  xpDemo: 40,
  xpPractice: 70,
  xpChallenge: 120,
  simulationNotice:
    "Browser Simulation Only — every machine, IP address, and cost estimate runs locally inside CloudVerse AI. No real cloud resources are created and no charges occur.",
  scenario: {
    role: "Junior Cloud Support Associate",
    requester: "College Portal Engineering Team",
    ticketId: "TICKET-CV-104",
    summary:
      "The student portal team needs a clean Linux staging server to test their upcoming exam schedule update. Instead of buying a physical computer, you will configure a cost-effective virtual machine, launch it, confirm it boots healthy and inspect its IP and specs, then safely stop it so the team does not pay for idle compute overnight.",
  },
  prerequisites: [
    { lessonId: "c3-virtualization", courseId: "course-3", label: "Virtualization basics (how one server splits into VMs)" },
    { lessonId: "c3-vms", courseId: "course-3", label: "Virtual Machines lesson (recommended companion video)" },
    { lessonId: "c3-cpu-ram", courseId: "course-3", label: "CPU, RAM & Storage sizing lesson" },
  ],
  skills: [
    {
      id: "vm-rightsize",
      label: "Select OS & Right-Size Compute",
      description: "Pick Linux OS, vCPU, RAM, and SSD storage matching workload budget.",
    },
    {
      id: "vm-launch",
      label: "Launch & Boot a Virtual Machine",
      description: "Provision a running VM instance inside a simulated cloud console.",
    },
    {
      id: "vm-inspect",
      label: "Inspect VM Health, IP & Specs",
      description: "Verify running status, private IP address, region, and billing rate.",
    },
    {
      id: "vm-stop-cost",
      label: "Stop Idle Compute to Save Cost",
      description: "Safely stop running VMs when testing ends to avoid wasted cloud spend.",
      checklistSkillId: "sk-vm",
    },
  ] as WorkshopSkillDef[],
  futureRoadmapNote:
    "Additional mentor-led workshops will open sequentially after this foundation lab: Storage, Networking, Databases, Website Deployment, and Monitoring.",
};

export const VM_DEMO_STEPS: DemoStepDef[] = [
  {
    id: "demo-1-name",
    stepNumber: 1,
    title: "Give the VM a clear team name",
    targetControlId: "vm-name",
    actionType: "set-name",
    actionLabel: 'Set name to "staging-demo-01"',
    actionValue: "staging-demo-01",
    narration:
      "First, let's name our virtual machine clearly. In real cloud teams, naming a server something random like test-1 makes troubleshooting a nightmare. I will type staging-demo-01 so every teammate immediately knows this machine is for staging tests.",
    caption: "Name your VM descriptively (staging-demo-01) so teammates recognize its purpose.",
    whyItMatters: "Clear naming prevents accidental deletion of production servers later.",
    estimatedSec: 11,
  },
  {
    id: "demo-2-os",
    stepNumber: 2,
    title: "Choose the Ubuntu Linux operating system",
    targetControlId: "vm-os",
    actionType: "select-os",
    actionLabel: "Select Ubuntu Linux",
    actionValue: "Ubuntu Linux",
    narration:
      "Next, I select the operating system, which is the software foundation controlling files, apps, and memory. Ubuntu Linux is free, secure, and has the largest beginner documentation across AWS, Azure, and Google Cloud.",
    caption: "Choose Ubuntu Linux — free, secure, and standard across cloud providers.",
    whyItMatters: "Picking Linux keeps licensing costs low and gives you universal cloud skills.",
    estimatedSec: 11,
  },
  {
    id: "demo-3-cpu",
    stepNumber: 3,
    title: "Right-size CPU cores",
    targetControlId: "vm-cpu",
    actionType: "select-cpu",
    actionLabel: "Pick 2 vCPU",
    actionValue: 2,
    narration:
      "Now let's choose CPU power. Think of each virtual CPU core like a worker handling requests. One core works for tiny demos, while two virtual CPUs keep a staging portal responsive without paying for expensive unused capacity.",
    caption: "Select 2 vCPU cores for smooth staging performance at a sensible cost.",
    whyItMatters: "Right-sizing avoids both sluggish apps and surprise monthly cloud bills.",
    estimatedSec: 11,
  },
  {
    id: "demo-4-ram",
    stepNumber: 4,
    title: "Allocate working memory (RAM)",
    targetControlId: "vm-ram",
    actionType: "select-ram",
    actionLabel: "Pick 4 GB RAM",
    actionValue: 4,
    narration:
      "Next, I assign four gigabytes of RAM. Remember our study-desk analogy: RAM holds the programs currently open and working. Four gigabytes gives web services and databases comfortable breathing room while staying budget friendly.",
    caption: "Assign 4 GB RAM so active web apps run smoothly without crashing.",
    whyItMatters: "Running out of RAM causes sudden app crashes and slow page loads.",
    estimatedSec: 11,
  },
  {
    id: "demo-5-storage",
    stepNumber: 5,
    title: "Attach SSD disk storage",
    targetControlId: "vm-storage",
    actionType: "select-storage",
    actionLabel: "Pick 50 GB SSD",
    actionValue: 50,
    narration:
      "Now I attach fifty gigabytes of persistent SSD storage. Storage acts like a bookshelf that remembers the operating system, logs, and app files even after the server restarts or shuts down.",
    caption: "Attach 50 GB SSD storage for the OS, app files, and logs.",
    whyItMatters: "Storage persists even when compute is stopped — and bills at a low rate.",
    estimatedSec: 10,
  },
  {
    id: "demo-6-launch",
    stepNumber: 6,
    title: "Launch and boot the virtual machine",
    targetControlId: "vm-launch",
    actionType: "launch",
    actionLabel: "Click Launch Virtual Machine",
    narration:
      "With our specs ready, I click Launch Virtual Machine. Inside the simulated cloud data center, a hypervisor carves out our isolated slice, installs Ubuntu Linux, assigns a private IP address, and marks the machine Running.",
    caption: "Click Launch Virtual Machine to provision and boot your server.",
    whyItMatters: "In the real cloud, provisioning a machine takes seconds instead of weeks.",
    estimatedSec: 11,
  },
  {
    id: "demo-7-inspect",
    stepNumber: 7,
    title: "Inspect health status, IP, and specs",
    targetControlId: "vm-inspect",
    actionType: "inspect",
    actionLabel: "Click Inspect on the VM",
    narration:
      "Never assume a launch worked without verifying it. I click Inspect to open the status drawer and double-check that the state says Running, the private IP address is assigned, and CPU, RAM, and storage match our request.",
    caption: "Inspect the running VM to verify health, private IP, and specs.",
    whyItMatters: "Verification catches misconfigurations before handing servers to a team.",
    estimatedSec: 11,
  },
  {
    id: "demo-8-stop",
    stepNumber: 8,
    title: "Stop the VM to prevent idle cost",
    targetControlId: "vm-stop",
    actionType: "stop",
    actionLabel: "Click Stop Machine",
    narration:
      "Once testing finishes, good cloud engineers turn off idle machines. Clicking Stop halts compute charges while safely keeping our fifty-gigabyte disk intact so we can start it right back up tomorrow.",
    caption: "Stop the VM when testing ends so idle compute charges drop to zero.",
    whyItMatters: "Leaving staging servers running 24/7 is the #1 cause of wasted cloud spend.",
    estimatedSec: 11,
  },
];

export const VM_PRACTICE_STEPS: PracticeStepDef[] = [
  {
    id: "prac-os",
    stepNumber: 1,
    title: "Select Ubuntu Linux as the Operating System",
    instruction: "Choose Ubuntu Linux inside the Operating System selector.",
    targetControlId: "vm-os",
    bubbluHint: "Pick Ubuntu Linux 24.04 LTS — it's free, beginner-friendly, and used everywhere in cloud engineering!",
    successNote: "Great pick! Ubuntu Linux is now selected for your staging VM.",
  },
  {
    id: "prac-cpu",
    stepNumber: 2,
    title: "Choose 2 vCPU cores",
    instruction: "Select 2 vCPU so the portal test server stays responsive.",
    targetControlId: "vm-cpu",
    bubbluHint: "Click the '2 vCPU' button — 1 is a bit tight for staging, and 4 costs double!",
    successNote: "Spot on! 2 vCPU balances speed and budget nicely.",
  },
  {
    id: "prac-ram",
    stepNumber: 3,
    title: "Set memory to 4 GB RAM",
    instruction: "Pick 4 GB RAM so active services have breathing room.",
    targetControlId: "vm-ram",
    bubbluHint: "Think of RAM like a study desk — click '4 GB' so apps don't bump elbows.",
    successNote: "Nice! 4 GB RAM is locked in.",
  },
  {
    id: "prac-storage",
    stepNumber: 4,
    title: "Select 50 GB SSD storage",
    instruction: "Choose 50 GB SSD for the operating system, files, and logs.",
    targetControlId: "vm-storage",
    bubbluHint: "50 GB gives enough shelf space for Ubuntu plus staging logs without overspending.",
    successNote: "Awesome! 50 GB SSD storage is ready.",
  },
  {
    id: "prac-launch",
    stepNumber: 5,
    title: "Launch your virtual machine",
    instruction: "Click Launch Virtual Machine to create and start your server.",
    targetControlId: "vm-launch",
    bubbluHint: "Everything looks balanced! Hit that glowing Launch Virtual Machine button to boot it up.",
    successNote: "Woohoo! Your simulated VM is now Running in the console.",
  },
  {
    id: "prac-inspect",
    stepNumber: 6,
    title: "Inspect the running machine status",
    instruction: "Click Inspect on your running VM to confirm its IP address, specs, and status.",
    targetControlId: "vm-inspect",
    bubbluHint: "Real engineers always verify! Click 'Inspect' on your newly launched VM row.",
    successNote: "Verified! You confirmed its status, IP address, and allocated hardware.",
  },
  {
    id: "prac-stop",
    stepNumber: 7,
    title: "Stop the machine safely",
    instruction: "Click Stop on your VM to simulate ending the test shift and saving compute cost.",
    targetControlId: "vm-stop",
    bubbluHint: "Stopping pauses CPU/RAM charges while keeping your 50 GB disk safely saved!",
    successNote: "Practice complete! You configured, launched, verified, and stopped a virtual machine.",
  },
];

export const VM_CHALLENGE_BRIEF = {
  ticketId: "CHALLENGE-CV-201",
  title: "Ticket: Provision, Verify & Park the Portal Staging VM",
  requester: "Priya · Portal Release Lead",
  prompt:
    "Hi! Before tomorrow's demo, please spin up a staging virtual machine named portal-staging-01 running Ubuntu Linux with 2 vCPU, 4 GB RAM, and 50 GB SSD storage. Boot it up, inspect its live status drawer to record its IP address and confirm specs, and finally stop the VM before logging off so we aren't billed overnight.",
  requirements: [
    'Instance name must be exactly "portal-staging-01"',
    "Operating System: Ubuntu Linux",
    "Hardware size: 2 vCPU and 4 GB RAM",
    "Persistent disk: 50 GB SSD storage",
    "Inspect the VM status drawer at least once after launching",
    "Stop the VM when verification is done (final status: Stopped)",
  ],
};

export function evaluateVmChallenge(servers: VirtualServer[]): ChallengeEvalResult {
  const target = servers.find((s) => s.name.trim().toLowerCase() === "portal-staging-01") || servers[0];

  if (!target) {
    return {
      passed: false,
      score: 0,
      summary: "No virtual machine exists in the challenge console yet. Configure and launch portal-staging-01 first.",
      demonstratedSkillIds: [],
      checks: [
        { id: "name", label: 'VM named "portal-staging-01"', passed: false, detail: "Missing VM instance." },
        { id: "os", label: "Operating System is Ubuntu Linux", passed: false, detail: "Launch a VM to verify OS." },
        { id: "cpu-ram", label: "Specs set to 2 vCPU & 4 GB RAM", passed: false, detail: "Launch a VM to verify CPU/RAM." },
        { id: "storage", label: "Storage set to 50 GB SSD", passed: false, detail: "Launch a VM to verify storage." },
        { id: "inspect", label: "Inspected VM status & IP drawer", passed: false, detail: "Click Inspect on the launched VM." },
        { id: "stop", label: "Final status is Stopped (cost saved)", passed: false, detail: "Stop the VM after inspecting it." },
      ],
    };
  }

  const nameOk = target.name.trim().toLowerCase() === "portal-staging-01";
  const osOk = target.os === "Ubuntu Linux";
  const cpuRamOk = target.cpu === 2 && target.ramGb === 4;
  const storageOk = target.storageGb === 50;
  const inspectOk = Boolean(target.inspected);
  const stopOk = target.status === "Stopped";

  const checks: ChallengeCheckItem[] = [
    {
      id: "name",
      label: 'VM named "portal-staging-01"',
      passed: nameOk,
      detail: nameOk ? "Matched requested instance name." : `Found "${target.name}". Rename or recreate as "portal-staging-01".`,
    },
    {
      id: "os",
      label: "Operating System is Ubuntu Linux",
      passed: osOk,
      detail: osOk ? "Ubuntu Linux configured." : `Found ${target.os}. Switch OS to Ubuntu Linux.`,
    },
    {
      id: "cpu-ram",
      label: "Specs set to 2 vCPU & 4 GB RAM",
      passed: cpuRamOk,
      detail: cpuRamOk
        ? "Right-sized to 2 vCPU / 4 GB RAM."
        : `Found ${target.cpu ?? "?"} vCPU / ${target.ramGb ?? "?"} GB RAM. Ticket asks for 2 vCPU & 4 GB RAM.`,
    },
    {
      id: "storage",
      label: "Storage set to 50 GB SSD",
      passed: storageOk,
      detail: storageOk
        ? "50 GB SSD attached."
        : `Found ${target.storageGb ?? "?"} GB SSD. Select 50 GB SSD storage.`,
    },
    {
      id: "inspect",
      label: "Inspected VM status & IP drawer",
      passed: inspectOk,
      detail: inspectOk
        ? `Status verified (${target.ipAddress}).`
        : "Not verified yet — click Inspect on your VM row to check IP and specs.",
    },
    {
      id: "stop",
      label: "Final status is Stopped (cost saved)",
      passed: stopOk,
      detail: stopOk
        ? "Machine safely stopped — idle compute cost is $0.00/mo."
        : "Machine is still Running. Click Stop so the team avoids overnight charges.",
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);
  const passed = passedCount === checks.length;

  const demonstratedSkillIds: string[] = [];
  if (osOk && cpuRamOk && storageOk) demonstratedSkillIds.push("vm-rightsize");
  if (target) demonstratedSkillIds.push("vm-launch");
  if (inspectOk) demonstratedSkillIds.push("vm-inspect");
  if (stopOk) demonstratedSkillIds.push("vm-stop-cost");

  return {
    passed,
    score,
    checks,
    demonstratedSkillIds,
    summary: passed
      ? "Ticket resolved cleanly! Every requirement passed — you configured, booted, inspected, and safely stopped the staging VM."
      : `${passedCount} of ${checks.length} requirements passed (${score}/100). Review the failed item(s) below and retry anytime.`,
  };
}
