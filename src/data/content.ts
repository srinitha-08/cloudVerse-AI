import type { AchievementDef, GuidedProject } from "../types/cloudverse";

export const GUIDED_PROJECTS: GuidedProject[] = [
  {
    id: "proj-first-website",
    title: "Deploy Your First Cloud Website",
    difficulty: "Absolute Beginner",
    duration: "15 min",
    xp: 180,
    description: "Publish a clean static welcome website onto simulated cloud object storage with public read access and HTTPS.",
    outcome: "A live simulated website URL ready to share in your portfolio walkthrough.",
    steps: [
      {
        id: "pw-1",
        title: "Create a storage bucket",
        instruction: "Open Virtual Lab → Storage and create a bucket named my-portfolio-site.",
        bubbluTip: "Think of a bucket like a tidy glass showcase box where your website files live!",
        checkLabel: "I created a cloud storage bucket",
        labHint: "lab",
      },
      {
        id: "pw-2",
        title: "Upload your index.html file",
        instruction: "Inside your bucket, upload a sample HTML file (like index.html).",
        bubbluTip: "Browsers always look for index.html first — it's the front door of your website!",
        checkLabel: "I uploaded an HTML file",
        labHint: "lab",
      },
      {
        id: "pw-3",
        title: "Allow public read access",
        instruction: "Switch the bucket visibility to Public Read so visitors can open the page.",
        bubbluTip: "Private buckets are great for secrets; public buckets are for websites everyone should see!",
        checkLabel: "I enabled Public Read visibility",
        labHint: "lab",
      },
      {
        id: "pw-4",
        title: "Deploy the simulated site",
        instruction: "Go to Virtual Lab → Deploy and publish your website using your new bucket.",
        bubbluTip: "Yayyy! Once deployed, anyone in the world can visit your shiny new link!",
        checkLabel: "I deployed my first sample website",
        labHint: "lab",
      },
    ],
  },
  {
    id: "proj-storage-system",
    title: "Create a Cloud Storage System",
    difficulty: "Absolute Beginner",
    duration: "12 min",
    xp: 150,
    description: "Organize student notes, PDFs, and images safely by separating private backups from shared public folders.",
    outcome: "A clean two-bucket cloud storage design following Least Privilege security.",
    steps: [
      {
        id: "ps-1",
        title: "Plan public vs private folders",
        instruction: "Decide which files (syllabus PDFs) are shared and which (ID copies) stay private.",
        bubbluTip: "Sorting files before uploading makes your cloud feel calm and super organized!",
        checkLabel: "I mapped out private vs public file types",
      },
      {
        id: "ps-2",
        title: "Create a Private vault bucket",
        instruction: "Add a bucket kept on Private visibility for personal backups.",
        bubbluTip: "Never put personal documents in a public bucket — keep them cozy and locked!",
        checkLabel: "I created a Private backup bucket",
        labHint: "lab",
      },
      {
        id: "ps-3",
        title: "Upload 2 sample documents",
        instruction: "Upload a PDF document and an Image into your storage buckets.",
        bubbluTip: "Nice! Object storage handles PDFs, images, videos, and backups with ease.",
        checkLabel: "I uploaded sample documents",
        labHint: "lab",
      },
    ],
  },
  {
    id: "proj-student-portfolio",
    title: "Build a Student Cloud Portfolio",
    difficulty: "Beginner",
    duration: "20 min",
    xp: 220,
    description: "Combine your degree background (B.Com, B.Sc, B.A., or Eng) with your CloudVerse skills into a polished resume & portfolio tracker.",
    outcome: "A complete resume draft and GitHub project entry ready for entry-level roles.",
    steps: [
      {
        id: "pp-1",
        title: "Write a beginner-friendly bio",
        instruction: "Open Job Preparation → Resume Builder and write a 2-sentence summary highlighting your curiosity.",
        bubbluTip: "Mentioning your degree plus cloud skills shows employers you bring a fresh perspective!",
        checkLabel: "I wrote my resume summary",
        labHint: "jobs",
      },
      {
        id: "pp-2",
        title: "Highlight a hands-on lab project",
        instruction: "Describe your simulated website deployment or server network setup in one clear bullet.",
        bubbluTip: "Start with action words like Deployed, Configured, or Organized!",
        checkLabel: "I added a project highlight",
        labHint: "jobs",
      },
      {
        id: "pp-3",
        title: "Log your project on Portfolio Tracker",
        instruction: "Add at least one project card inside Job Preparation → Portfolio Tracker.",
        bubbluTip: "Tracking finished wins makes interview preparation effortless!",
        checkLabel: "I added a portfolio item",
        labHint: "jobs",
      },
    ],
  },
  {
    id: "proj-cloud-app",
    title: "Create a Simple Cloud-Based App Architecture",
    difficulty: "Intermediate",
    duration: "25 min",
    xp: 260,
    description: "Connect a virtual web server, isolated VPC network, firewall rules, and cloud storage together like a real production setup.",
    outcome: "A connected mini cloud architecture inside your Virtual Cloud Lab.",
    steps: [
      {
        id: "pa-1",
        title: "Launch a Linux Virtual Server",
        instruction: "In Virtual Lab → Servers, create an Ubuntu Linux server.",
        bubbluTip: "Ubuntu Linux is super friendly and the #1 choice for beginner cloud labs!",
        checkLabel: "I created a Linux virtual server",
        labHint: "lab",
      },
      {
        id: "pa-2",
        title: "Create an isolated VPC network",
        instruction: "In Virtual Lab → Network, create a network and allow HTTPS traffic.",
        bubbluTip: "Opening HTTPS (443) lets visitors chat safely while keeping extra doors closed.",
        checkLabel: "I configured a VPC network with HTTPS",
        labHint: "lab",
      },
      {
        id: "pa-3",
        title: "Connect your server to the network",
        instruction: "Attach your virtual server to your VPC network and inspect the live topology map.",
        bubbluTip: "Look at those glowing lines connecting! You just designed a cloud network!",
        checkLabel: "I connected my VM to the VPC network",
        labHint: "lab",
      },
      {
        id: "pa-4",
        title: "Explain your architecture to Bubblu",
        instruction: "Ask Bubblu in AI Mentor to review why separating storage and servers is smart!",
        bubbluTip: "If you can explain your design simply, you are already ahead for interviews!",
        checkLabel: "I discussed my design with Bubblu",
        labHint: "mentor",
      },
    ],
  },
];

export const DAILY_MISSIONS = [
  { id: "dm-lesson", title: "Finish 1 visual cloud lesson", xp: 50, target: "learn" as const },
  { id: "dm-lab", title: "Try an action in Virtual Cloud Lab", xp: 40, target: "lab" as const },
  { id: "dm-bubblu", title: "Ask Bubblu one curious question", xp: 30, target: "mentor" as const },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "ach-first-step",
    title: "First Cloud Step",
    description: "Complete your very first visual cloud lesson.",
    xpReward: 50,
    category: "Learning",
    check: (s) => s.completedLessonIds.length >= 1,
  },
  {
    id: "ach-level-1",
    title: "Fundamentals Graduate",
    description: "Finish all 5 lessons in Course 1.",
    xpReward: 150,
    category: "Learning",
    check: (s) =>
      [
        "c1-computer",
        "c1-internet",
        "c1-websites",
        "c1-server",
        "c1-datacenter",
      ].every((id) => s.completedLessonIds.includes(id)),
  },
  {
    id: "ach-first-vm",
    title: "Server Starter",
    description: "Spin up your first virtual server in the Virtual Lab.",
    xpReward: 60,
    category: "Lab",
    check: (s) => s.lab.servers.length >= 1,
  },
  {
    id: "ach-bucket-pro",
    title: "Cloud Organizer",
    description: "Upload at least 2 files to simulated cloud storage.",
    xpReward: 60,
    category: "Lab",
    check: (s) => s.lab.buckets.reduce((sum, b) => sum + b.files.length, 0) >= 2,
  },
  {
    id: "ach-site-live",
    title: "Hello World Online",
    description: "Deploy a sample website in the Virtual Cloud Lab.",
    xpReward: 100,
    category: "Lab",
    check: (s) => s.lab.sites.length >= 1,
  },
  {
    id: "ach-streak-5",
    title: "Steady Climber",
    description: "Keep a 5-day learning streak alive.",
    xpReward: 90,
    category: "Streak",
    check: (s) => s.streakDays >= 5,
  },
  {
    id: "ach-project-fin",
    title: "Hands-On Builder",
    description: "Complete at least 3 guided project steps.",
    xpReward: 100,
    category: "Projects",
    check: (s) => Object.values(s.completedProjectSteps).reduce((acc, arr) => acc + arr.length, 0) >= 3,
  },
  {
    id: "ach-career-ready",
    title: "Interview Explorer",
    description: "Check off 5+ skills in the Job Preparation Centre.",
    xpReward: 100,
    category: "Career",
    check: (s) => s.checkedSkillIds.length >= 5,
  },
];

export const LEADERBOARD_SAMPLE = [
  { name: "Ananya R.", background: "B.Com Final Year", xp: 1240, streak: 14 },
  { name: "Rohan K.", background: "B.Sc Physics", xp: 980, streak: 11 },
  { name: "Meera S.", background: "B.A. Economics", xp: 810, streak: 9 },
  { name: "Daniel M.", background: "Mechanical Eng", xp: 640, streak: 6 },
  { name: "Priya T.", background: "BBA Student", xp: 520, streak: 5 },
];

export const CAREER_ROLES = [
  {
    title: "Cloud Support Associate",
    fit: "Great for ANY degree + strong patience",
    salaryRange: "Entry-level friendly",
    focus: "Helping customers troubleshoot VMs, storage, logins, and simple setup questions.",
    firstCert: "AWS Cloud Practitioner / AZ-900",
  },
  {
    title: "Cloud FinOps Analyst",
    fit: "Ideal for B.Com, BBA & Economics",
    salaryRange: "Fast-growing niche",
    focus: "Tracking cloud bills, forecasting budgets, and recommending smart cost savings.",
    firstCert: "Cloud Practitioner + FinOps Basics",
  },
  {
    title: "Junior Cloud Engineer",
    fit: "For hands-on builders from all majors",
    salaryRange: "Strong growth ladder",
    focus: "Setting up virtual machines, networks, storage buckets, and secure deployments.",
    firstCert: "AWS Solutions Architect Associate",
  },
  {
    title: "Junior DevOps / SRE",
    fit: "For learners who enjoy automation",
    salaryRange: "High demand",
    focus: "Automating CI/CD pipelines, Docker containers, monitoring alerts, and uptime.",
    firstCert: "Docker + Terraform + Cloud Associate",
  },
];

export const SKILLS_CHECKLIST = [
  { id: "sk-cloud-basics", group: "Foundations", label: "Explain cloud computing & pay-as-you-go clearly" },
  { id: "sk-internet", group: "Foundations", label: "Understand DNS, IP addresses, and HTTPS" },
  { id: "sk-vm", group: "Infrastructure", label: "Launch & resize a Linux virtual machine" },
  { id: "sk-storage", group: "Infrastructure", label: "Organize public vs private cloud storage buckets" },
  { id: "sk-network", group: "Infrastructure", label: "Configure basic VPC firewall rules (HTTP/HTTPS)" },
  { id: "sk-db", group: "Infrastructure", label: "Compare SQL tables vs NoSQL documents" },
  { id: "sk-security", group: "Security", label: "Explain MFA, Least Privilege, and Shared Responsibility" },
  { id: "sk-platform", group: "Platforms", label: "Recognize core services in AWS, Azure, and GCP" },
  { id: "sk-docker", group: "Modern Cloud", label: "Describe why Docker containers make apps portable" },
  { id: "sk-git", group: "Career", label: "Maintain a clean GitHub repo with a friendly README" },
  { id: "sk-resume", group: "Career", label: "Draft a 1-page cloud resume highlighting projects" },
  { id: "sk-interview", group: "Career", label: "Practice 5 cloud interview questions out loud" },
];

export const INTERVIEW_QUESTIONS = [
  {
    id: "iq-1",
    role: "Cloud Support Associate",
    question: "How would you explain 'the cloud' to a small bakery owner who has never studied IT?",
    hint: "Try using the electricity grid or rental kitchen analogy!",
  },
  {
    id: "iq-2",
    role: "Junior Cloud Engineer",
    question: "What is the difference between a Virtual Machine and Object Storage?",
    hint: "Think computer (processing apps) vs locker (saving photos/PDFs/backups).",
  },
  {
    id: "iq-3",
    role: "Cloud Support Associate",
    question: "A customer says their website stopped loading after changing firewall rules. What do you check first?",
    hint: "Check HTTP (80) / HTTPS (443) calmly step by step.",
  },
  {
    id: "iq-4",
    role: "Cloud FinOps Analyst",
    question: "Why do companies sometimes get unexpectedly high cloud bills, and what simple habit prevents it?",
    hint: "Mention idle servers left running, right-sizing, and budget alerts.",
  },
  {
    id: "iq-5",
    role: "Junior Cloud Engineer",
    question: "Why shouldn't every cloud storage bucket be set to Public Read?",
    hint: "Think privacy, backups, customer records, and Least Privilege.",
  },
];

export const BEGINNER_PROJECT_IDEAS = [
  {
    title: "Cloud Resume Website",
    effort: "Weekend project",
    skills: "HTML · Object Storage · HTTPS · DNS",
    summary: "Host your own interactive resume on cloud storage with a custom domain and clean README.",
  },
  {
    title: "Student Notes Locker",
    effort: "2 days",
    skills: "Storage Buckets · Access Rules · Organization",
    summary: "Design public syllabus folders and private backup folders for college study materials.",
  },
  {
    title: "Monthly Cloud Cost Sheet",
    effort: "1 day (Great for B.Com)",
    skills: "Budgeting · Pricing Calculator · FinOps",
    summary: "Compare running a small blog on AWS vs Azure vs GCP and explain how to save 40%.",
  },
  {
    title: "Simple Dockerized Welcome Page",
    effort: "2 days",
    skills: "Docker · Linux Basics · GitHub",
    summary: "Package a friendly webpage into a tiny container and document how anyone can run it.",
  },
];
