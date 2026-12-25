export type NavSection =
  | "dashboard"
  | "learn"
  | "daily"
  | "roadmap"
  | "lab"
  | "projects"
  | "mentor"
  | "jobs"
  | "achievements"
  | "profile"
  | "settings";

export type BubbluMood = "happy" | "thinking" | "cheering" | "helping" | "curious";

export type SceneVisualKey =
  | "computer-basics"
  | "internet-journey"
  | "website-request"
  | "server-waiter"
  | "datacenter-global"
  | "cloud-sync-devices"
  | "elastic-scaling"
  | "cloud-history"
  | "cloud-benefits"
  | "service-models"
  | "deployment-models"
  | "virtualization-slice"
  | "vm-specs"
  | "os-bridge"
  | "network-vpc"
  | "ip-addressing"
  | "dns-phonebook"
  | "firewall-guard"
  | "database-compare"
  | "aws-overview"
  | "storage-bucket"
  | "iam-keys"
  | "monitoring-watch"
  | "azure-overview"
  | "gcp-overview"
  | "linux-terminal"
  | "python-cloud"
  | "git-workflow"
  | "docker-box"
  | "k8s-fleet"
  | "devops-cicd"
  | "security-shield"
  | "career-path"
  | "portfolio-showcase"
  | "interview-chat";

export interface VideoScene {
  id: string;
  title: string;
  durationSec: number;
  visualKey: SceneVisualKey;
  narration: string;
  subtitle: string;
  highlight: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface KeyTerm {
  term: string;
  definition: string;
}

export interface AcademyLesson {
  id: string;
  courseId: string;
  moduleTitle: string;
  title: string;
  duration: string;
  xp: number;
  summary: string;
  analogyTitle: string;
  analogyText: string;
  keyTerms: KeyTerm[];
  assignment: {
    title: string;
    instruction: string;
    actionLabel: string;
    targetSection: NavSection;
  };
  scenes: VideoScene[];
  quiz: QuizQuestion[];
}

export interface Course {
  id: string;
  number: number;
  title: string;
  levelLabel: string;
  badgeName: string;
  unlockXp: number;
  accent: "lavender" | "sky" | "cyan";
  description: string;
  outcomes: string[];
}

export interface LabChallengeDef {
  id: string;
  title: string;
  difficulty: "Beginner" | "Intermediate";
  xp: number;
  objective: string;
  explanation: string;
  instructions: string[];
  expectedResult: string;
  requiredBlocks?: string[];
  mode: "state" | "canvas";
  validate: (lab: LabState, canvasBlocks: CanvasBlock[]) => { passed: boolean; score: number; feedback: string };
}

export interface CanvasBlock {
  uid: string;
  type: "internet" | "firewall" | "vm" | "storage" | "database" | "cdn";
  label: string;
  x: number;
  y: number;
}

export interface VirtualServer {
  id: string;
  name: string;
  region: string;
  size: "Small (1 CPU, 1 GB)" | "Medium (2 CPU, 4 GB)" | "Large (4 CPU, 8 GB)";
  os: "Ubuntu Linux" | "Debian" | "Alpine Linux";
  status: "Running" | "Stopped";
  ipAddress: string;
  connectedNetworkId: string | null;
  createdAt: string;
  cpu?: number;
  ramGb?: number;
  storageGb?: number;
  inspected?: boolean;
  lastEvent?: string;
}

export interface StorageFile {
  id: string;
  name: string;
  sizeLabel: string;
  kind: "HTML" | "Image" | "Document" | "Config";
  uploadedAt: string;
}

export interface StorageBucket {
  id: string;
  name: string;
  region: string;
  visibility: "Private" | "Public Read";
  files: StorageFile[];
}

export interface VirtualNetwork {
  id: string;
  name: string;
  cidr: string;
  firewallHttp: boolean;
  firewallHttps: boolean;
  firewallSsh: boolean;
}

export interface DeployedSite {
  id: string;
  name: string;
  template: "Student Portfolio" | "Cloud Cafe Landing" | "Study Notes Hub";
  bucketId: string;
  serverId: string | null;
  url: string;
  status: "Live (Simulated)" | "Paused";
  deployedAt: string;
}

export type WorkshopMode = "demo" | "practice" | "challenge";

export interface WorkshopProgressRecord {
  workshopId: string;
  demoCompleted: boolean;
  practiceCompleted: boolean;
  challengePassed: boolean;
  bestChallengeScore: number;
  attempts: number;
  demonstratedSkillIds: string[];
  lastUpdated: string;
}

export interface LabState {
  servers: VirtualServer[];
  buckets: StorageBucket[];
  networks: VirtualNetwork[];
  sites: DeployedSite[];
  connections: { fromId: string; toId: string }[];
  canvasBlocks: CanvasBlock[];
  workshopResults?: Record<string, WorkshopProgressRecord>;
}

export interface LabBubbluContext {
  tab: string;
  workshopMode?: WorkshopMode;
  stepNumber?: number;
  totalSteps?: number;
  stepTitle?: string;
  stepInstruction?: string;
  draftConfig?: {
    name: string;
    os: string;
    cpu: number;
    ramGb: number;
    storageGb: number;
  };
  instanceSummary?: string;
  serverCount?: number;
  bucketCount?: number;
  networkCount?: number;
}

export interface ProjectStep {
  id: string;
  title: string;
  instruction: string;
  bubbluTip: string;
  checkLabel: string;
  labHint?: NavSection;
}

export interface GuidedProject {
  id: string;
  title: string;
  difficulty: "Absolute Beginner" | "Beginner" | "Intermediate";
  duration: string;
  xp: number;
  description: string;
  outcome: string;
  steps: ProjectStep[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  imagePreview?: string;
  mood?: BubbluMood;
  timestamp: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  repoUrl: string;
  techStack: string;
  status: "Idea" | "In Progress" | "Published";
}

export interface ResumeData {
  fullName: string;
  degree: string;
  targetRole: string;
  email: string;
  location: string;
  summary: string;
  skills: string;
  projectHighlight: string;
}

export interface AuthSession {
  mode: "firebase";
  uid: string;
  email: string;
  displayName: string;
  background: string;
  targetGoal: string;
  signedInAt: string;
  emailVerified: boolean;
  providerLabel: "Email & Password";
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  category: "Learning" | "Lab" | "Projects" | "Streak" | "Career";
  check: (state: UserProgressState) => boolean;
}

export interface UserSettings {
  bubbluVoiceEnabled: boolean;
  bubbluAutoGreet: boolean;
  dailyGoalMinutes: number;
  reducedMotion: boolean;
  learnerBackground: string;
  hintFirstMode: boolean;
}

export interface DailyProgressState {
  dateKey: string;
  completedStepIds: string[];
  activityMatched: boolean;
  dailyQuizAnswered: boolean;
  dailyQuizCorrect: boolean;
}

export interface VideoBookmark {
  id: string;
  lessonId: string;
  timestampSec: number;
  note: string;
  createdAt: string;
}

export interface CustomVideoChapter {
  timeSec: number;
  title: string;
}

export interface CustomVideoSource {
  kind: "demo" | "upload" | "embed";
  url: string;
  fileName?: string;
  qualityLabel?: string;
  instructorName?: string;
  instructorBio?: string;
  customDescription?: string;
  customTranscript?: string;
  customChapters?: CustomVideoChapter[];
}

export interface ClassroomCheckpoint {
  id: string;
  atSec: number;
  kind: "mcq" | "short";
  teacherPrompt: string;
  options?: string[];
  correctIndex?: number;
  hint: string;
  explanation: string;
}

export interface ClassroomTranscriptSegment {
  timeSec: number;
  speaker: string;
  text: string;
  annotation: string;
}

export interface LectureChapter {
  id: string;
  stepNumber: number;
  stepLabel: string;
  title: string;
  durationSec: number;
  visualKey: SceneVisualKey;
  narration: string;
  annotation: string;
  highlight: string;
}

export interface ClassroomLessonPlan {
  instructorName: string;
  instructorRole: string;
  instructorBio: string;
  estimatedMinutes: number;
  introduction: string;
  whatWeLearn: string;
  whyItMatters: string;
  basicExplanation: string;
  stepByStepHowItWorks: string[];
  realWorldExample: string;
  visualDemoNotes: string;
  technicalExplanation: string;
  practicalDemoSteps: string[];
  commonMistakes: string[];
  quickRecap: string[];
  reflectionPrompt: string;
  labChallengeId: string;
  checkpoints: ClassroomCheckpoint[];
  chapters: LectureChapter[];
  transcriptSegments: ClassroomTranscriptSegment[];
  practiceQuestions: string[];
}

export interface UserProgressState {
  auth: AuthSession | null;
  studentName: string;
  studentBackground: string;
  studentGoal: string;
  xp: number;
  streakDays: number;
  weeklyMinutes: number[];
  completedLessonIds: string[];
  watchedVideoIds: string[];
  videoProgress: Record<string, number>;
  lastWatchedLessonId: string | null;
  bookmarks: VideoBookmark[];
  customVideos: Record<string, CustomVideoSource>;
  passedModuleTests: string[];
  unlockedModulesOverride: string[];
  reflectionNotes: Record<string, string>;
  answeredCheckpoints: Record<string, boolean>;
  quizScores: Record<string, number>;
  completedLabIds: string[];
  labScores: Record<string, number>;
  completedProjectSteps: Record<string, string[]>;
  completedDailyMissions: string[];
  checkedSkillIds: string[];
  mockInterviewCount: number;
  portfolioItems: PortfolioItem[];
  resume: ResumeData;
  lab: LabState;
  chatMessages: ChatMessage[];
  unlockedAchievementIds: string[];
  activeLessonId: string;
  activeCourseId: string;
  daily: DailyProgressState;
  settings: UserSettings;
  lastUpdated: string;
}

export interface InterviewEvaluation {
  score: number;
  verdict: string;
  strengths: string[];
  improvements: string[];
  sampleAnswer: string;
}
