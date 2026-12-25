import type { LabChallengeDef } from "../types/cloudverse";

export const LAB_CHALLENGES: LabChallengeDef[] = [
  {
    id: "lab-1-first-vm",
    title: "Lab 1: Launch a Linux Virtual Machine",
    difficulty: "Beginner",
    xp: 60,
    mode: "state",
    objective: "Create at least one running Ubuntu or Linux virtual machine inside the Servers tab.",
    explanation: "Virtual machines (like AWS EC2 or Google Compute Engine) let you rent safe cloud computers in seconds.",
    instructions: [
      "Open the Servers tab inside Virtual Lab.",
      "Pick Ubuntu Linux and choose Small (1 CPU, 1 GB) to keep costs low.",
      "Click Launch Server and confirm its status is Running.",
    ],
    expectedResult: "At least 1 virtual server exists and is currently Running.",
    validate: (lab) => {
      const running = lab.servers.some((s) => s.status === "Running");
      if (running) {
        return { passed: true, score: 100, feedback: "Awesome! You have a running Linux virtual server ready for workloads." };
      }
      if (lab.servers.length > 0) {
        return { passed: false, score: 60, feedback: "Almost there! Click Start so your virtual server is Running." };
      }
      return { passed: false, score: 0, feedback: "No virtual servers found yet. Create one in the Servers tab!" };
    },
  },
  {
    id: "lab-2-cloud-storage",
    title: "Lab 2: Build a Cloud Storage Bucket & Upload Files",
    difficulty: "Beginner",
    xp: 70,
    mode: "state",
    objective: "Store at least 2 files inside simulated cloud object storage.",
    explanation: "Object storage buckets (like S3 or Cloud Storage) keep HTML files, images, PDFs, and backups protected.",
    instructions: [
      "Open the Storage tab inside Virtual Lab.",
      "Create a bucket or select an existing bucket.",
      "Upload at least 2 simulated files (e.g., index.html and resume.pdf).",
    ],
    expectedResult: "Total uploaded files across your buckets is 2 or more.",
    validate: (lab) => {
      const count = lab.buckets.reduce((s, b) => s + b.files.length, 0);
      if (count >= 2) {
        return { passed: true, score: 100, feedback: `Great work! ${count} files are safely organized in your cloud buckets.` };
      }
      return { passed: false, score: count * 40, feedback: `You currently have ${count} file(s). Upload ${2 - count} more to complete this lab.` };
    },
  },
  {
    id: "lab-3-secure-network",
    title: "Lab 3: Secure Your Cloud Network",
    difficulty: "Beginner",
    xp: 80,
    mode: "state",
    objective: "Allow safe encrypted web traffic (HTTPS 443) while keeping SSH (22) closed to the public.",
    explanation: "Good cloud security opens only the doors your website needs and keeps admin doors locked.",
    instructions: [
      "Open the Network tab inside Virtual Lab.",
      "Make sure HTTPS (Port 443) is Allowed.",
      "Ensure SSH (Port 22) stays Blocked for safer default protection.",
    ],
    expectedResult: "At least one VPC network has HTTPS allowed and SSH blocked.",
    validate: (lab) => {
      const safe = lab.networks.some((n) => n.firewallHttps && !n.firewallSsh);
      if (safe) {
        return { passed: true, score: 100, feedback: "Security champ! HTTPS is open and SSH stays safely restricted." };
      }
      return { passed: false, score: 45, feedback: "Check your Network firewall toggles: allow HTTPS (443) and keep SSH (22) Blocked." };
    },
  },
  {
    id: "lab-4-deploy-site",
    title: "Lab 4: Deploy Your First Sample Website",
    difficulty: "Beginner",
    xp: 90,
    mode: "state",
    objective: "Publish a simulated website using your storage bucket.",
    explanation: "Static cloud hosting puts your portfolio online fast, cheaply, and reliably with zero server upkeep.",
    instructions: [
      "Open the Deploy tab inside Virtual Lab.",
      "Pick a template like Student Portfolio and choose a bucket.",
      "Click Deploy Website and inspect the live simulated preview.",
    ],
    expectedResult: "At least 1 simulated website is deployed.",
    validate: (lab) => {
      if (lab.sites.length >= 1) {
        return { passed: true, score: 100, feedback: "Woohoo! Your simulated website is live and ready to preview." };
      }
      return { passed: false, score: 0, feedback: "Head to the Deploy tab and publish your first sample site!" };
    },
  },
  {
    id: "lab-5-drag-drop-arch",
    title: "Lab 5: Drag-and-Drop Cloud Architecture",
    difficulty: "Intermediate",
    xp: 110,
    mode: "canvas",
    objective: "Design a complete web app architecture containing Internet, Firewall, Virtual Server, Storage, and Database.",
    explanation: "Cloud architects visually sketch how users, security, compute, storage, and data connect before launching anything.",
    instructions: [
      "Open the Drag-and-Drop Builder tab.",
      "Drag or click to place: Internet, Firewall, Virtual Server, Storage Bucket, and Database.",
      "Click Check Lab Result to score your architecture!",
    ],
    expectedResult: "All 5 essential cloud blocks placed on the visual canvas.",
    requiredBlocks: ["internet", "firewall", "vm", "storage", "database"],
    validate: (_lab, blocks) => {
      const present = new Set(blocks.map((b) => b.type));
      const req = ["internet", "firewall", "vm", "storage", "database"];
      const matched = req.filter((r) => present.has(r as any));
      const score = Math.round((matched.length / req.length) * 100);
      if (matched.length === req.length) {
        return { passed: true, score: 100, feedback: "Brilliant architecture! Every essential cloud layer is on your canvas." };
      }
      const missing = req.filter((r) => !present.has(r as any)).join(", ");
      return { passed: false, score, feedback: `Score ${score}/100. Add missing block(s): ${missing}.` };
    },
  },
];
