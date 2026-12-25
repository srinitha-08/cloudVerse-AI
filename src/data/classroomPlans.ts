import type { AcademyLesson, ClassroomLessonPlan, ClassroomTranscriptSegment, LectureChapter } from "../types/cloudverse";
import { HANDCRAFTED_LECTURES, estimateSpeechSeconds } from "./fullLectures";

export const DEFAULT_INSTRUCTOR = {
  name: "Dr. Maya Nair",
  role: "Principal Cloud Educator",
  bio: "University lecturer with 10+ years teaching cloud fundamentals to students from commerce, arts, science, and engineering backgrounds — complete explanations, everyday analogies, and zero rushed jargon.",
};

function inferLabChallengeId(lesson: AcademyLesson): string {
  const txt = `${lesson.id} ${lesson.title} ${lesson.assignment.title}`.toLowerCase();
  if (/bucket|storage|s3|blob|gcs/.test(txt)) return "lab-2-public-bucket";
  if (/firewall|network|vpc|https|dns|ip|security|iam/.test(txt)) return "lab-3-secure-vpc";
  if (/deploy|website|host|site|portfolio|resume/.test(txt)) return "lab-4-live-website";
  if (/docker|kuber|devops|architect|aws|azure|gcp|design/.test(txt)) return "lab-5-drag-drop-arch";
  return "lab-1-first-vm";
}

function buildDetailedTwelveChapters(lesson: AcademyLesson): {
  whatWeLearn: string;
  whyItMatters: string;
  stepByStepHowItWorks: string[];
  chapters: LectureChapter[];
} {
  const termA = lesson.keyTerms[0];
  const termB = lesson.keyTerms[1];
  const mainVisual = lesson.scenes[0]?.visualKey || "cloud-sync-devices";
  const altVisual = lesson.scenes[2]?.visualKey || mainVisual;

  const whatWeLearn = `In this class on ${lesson.title}, we start from absolute zero and cover why this concept exists, how it operates step by step behind the scenes, a concrete real-world example you can picture immediately, plain-English meanings for every technical term, a hands-on demonstration inside CloudVerse AI, common beginner mistakes to avoid, and a full recap with revision questions.`;

  const whyItMatters = `${lesson.title} appears across real workplaces whether you apply for cloud support, cost analysis (FinOps), junior engineering, or operations roles. Mastering the 'why' behind ${lesson.title} keeps you from memorizing fragile buzzwords and gives you clear confidence when talking to teammates or interviewers.`;

  const stepByStepHowItWorks = [
    `Start with the real problem: ${lesson.summary}`,
    `Break the system into understandable roles using our anchor analogy (${lesson.analogyTitle}).`,
    `Trace how requests, files, or rules move across each stage: ${lesson.scenes.map((s) => s.title).join(" → ")}.`,
    `Apply a safe, repeatable habit: test changes in the Virtual Cloud Lab, check security settings, and document what happened.`,
  ];

  const termsNarration =
    lesson.keyTerms.length > 0
      ? lesson.keyTerms
          .map(
            (k, i) =>
              `Term number ${i + 1} is ${k.term}. In plain English, ${k.term} means: ${k.definition} Whenever you hear an engineer mention ${k.term}, connect it immediately back to that simple role rather than treating it like scary jargon.`
          )
          .join(" ")
      : `Even when cloud engineers use acronyms, remember every term behind ${lesson.title} simply describes a clear, practical job inside a system.`;

  const rawChapters: Omit<LectureChapter, "durationSec">[] = [
    {
      id: `${lesson.id}-ch1`,
      stepNumber: 1,
      stepLabel: "Friendly Introduction",
      title: `Welcome to ${lesson.title}`,
      visualKey: mainVisual,
      narration: `Hey everyone, welcome back to our CloudVerse AI classroom! I am Dr. Maya, and today we are taking our time to explore ${lesson.title} thoroughly from the very beginning. If you have never worked in IT before or if you felt lost watching fast-paced tutorials online, you are in the exact right room. We never rush through concepts using one-word labels here. Take a comfortable breath, keep a notebook handy if you like, and let us walk through this topic together step by step just like a real university lecture.`,
      annotation: `Welcome! Zero rush, complete beginner-friendly teaching`,
      highlight: `No prior coding or IT experience assumed`,
    },
    {
      id: `${lesson.id}-ch2`,
      stepNumber: 2,
      stepLabel: "What We Are Learning",
      title: "Clear Objectives for Today",
      visualKey: mainVisual,
      narration: `Before diving into any diagram, let us map out exactly what we are learning today. ${whatWeLearn} Notice how every stage builds calmly on the previous one. By the time we reach our recap, you should be able to explain ${lesson.title} in your own everyday words to a friend or recruiter without checking any notes.`,
      annotation: `Agenda: Problem → Analogy → Step-by-Step → Terms → Lab`,
      highlight: `Learn to explain ${lesson.title} in plain English`,
    },
    {
      id: `${lesson.id}-ch3`,
      stepNumber: 3,
      stepLabel: "Why It Matters",
      title: `Why ${lesson.title} Exists`,
      visualKey: altVisual,
      narration: `A great student always asks why a technology exists before memorizing how it works. ${whyItMatters} In our earlier lessons, we saw how devices communicate over the internet and how remote data centers replace fragile single laptops. ${lesson.title} builds directly on that foundation by solving an everyday reliability, organization, or cost problem that real companies run into the moment their apps start serving real customers.`,
      annotation: `Always ask WHY before memorizing HOW`,
      highlight: `Directly useful in real cloud jobs`,
    },
    {
      id: `${lesson.id}-ch4`,
      stepNumber: 4,
      stepLabel: "Absolute Zero Explanation",
      title: "Starting From Simple Everyday Logic",
      visualKey: mainVisual,
      narration: `Let us strip away every complicated word and start from absolute zero. Here is the clearest way to picture ${lesson.title}: ${lesson.summary} Read that idea slowly once more. Every time a company adopts ${lesson.title}, they are simply making their systems easier to understand, safer to operate, and more dependable when thousands of users visit at the same time. Nothing here is magic — it is thoughtful, practical organization built from ideas you already recognize from everyday life.`,
      annotation: `Plain-English core: ${lesson.summary}`,
      highlight: `Clear logic before technical labels`,
    },
    {
      id: `${lesson.id}-ch5`,
      stepNumber: 5,
      stepLabel: "How It Works Step by Step",
      title: "Walking Through the Complete Process",
      visualKey: altVisual,
      narration: `Now let us trace how ${lesson.title} works step by step from start to finish. ${lesson.scenes
        .map(
          (sc, i) =>
            `In step ${i + 1}, which we call ${sc.title}, here is what happens: ${sc.narration} That sets up the next stage cleanly so data and decisions never get lost along the way.`
        )
        .join(" ")} Notice how each step has one clear responsibility. Whenever something goes wrong in a real company, calm engineers simply walk along these exact steps one by one until they spot where the flow paused.`,
      annotation: `Flow: ${lesson.scenes.map((s) => s.title).join(" → ")}`,
      highlight: `Trace every step calmly when debugging`,
    },
    {
      id: `${lesson.id}-ch6`,
      stepNumber: 6,
      stepLabel: "Real-World Example",
      title: lesson.analogyTitle,
      visualKey: mainVisual,
      narration: `Whenever a technical concept feels abstract, a good everyday story brings it straight into focus. Let us look at ${lesson.analogyTitle}. ${lesson.analogyText} Keep that image tucked in your pocket! During exams or job interviews, explaining ${lesson.title} with a concrete everyday comparison shows interviewers that you genuinely understand the concept instead of reciting memorized textbook lines.`,
      annotation: `Memory Hook: ${lesson.analogyTitle}`,
      highlight: `Everyday analogies beat rote memorization`,
    },
    {
      id: `${lesson.id}-ch7`,
      stepNumber: 7,
      stepLabel: "Visual Demonstration",
      title: "Reading the Classroom Diagram",
      visualKey: altVisual,
      narration: `Look carefully at the animated classroom board right above your captions. As you watch the moving elements and connecting pathways, pay attention to the direction of the arrows. Every arrow represents either information traveling forward, a rule checking whether access is allowed, or a confirmation returning safely to the user. You can switch to the Diagram tab directly beneath this player after class to click through every individual stage at your own pace and verify you can narrate what each arrow is doing out loud.`,
      annotation: `Read arrows left-to-right: input → processing → safe output`,
      highlight: `Visual mental models speed up learning`,
    },
    {
      id: `${lesson.id}-ch8`,
      stepNumber: 8,
      stepLabel: "Technical Terminology",
      title: "Every Technical Word Explained",
      visualKey: mainVisual,
      narration: `Now let us slow down and explain the technical vocabulary you are most likely to see in documentation and job descriptions for ${lesson.title}. ${termsNarration} If any single word still feels blurry, pause right here and tap Ask Bubblu TA beside the video — ask for another everyday example using your college degree or favorite hobby!`,
      annotation: `Glossary: ${lesson.keyTerms.map((k) => k.term).join(" · ") || lesson.title}`,
      highlight: `No unexplained technical jargon`,
    },
    {
      id: `${lesson.id}-ch9`,
      stepNumber: 9,
      stepLabel: "Practical Demonstration",
      title: "Applying This Inside the Virtual Lab",
      visualKey: "vm-specs",
      narration: `Real cloud skills never come from watching passively alone — they grow the moment your hands try the workflow yourself! For this lesson, your connected practical activity is called ${lesson.assignment.title}. Here is your step-by-step plan: ${lesson.assignment.instruction} As you complete each click, notice carefully what changes on screen: observe the configuration details, check access permissions, and pay attention to how this task connects directly back to the diagram we just walked through together.`,
      annotation: `Lab Task: ${lesson.assignment.title}`,
      highlight: `Practice safely without real cloud bills`,
    },
    {
      id: `${lesson.id}-ch10`,
      stepNumber: 10,
      stepLabel: "Common Mistakes",
      title: "Mistakes to Avoid Early",
      visualKey: "security-shield",
      narration: `Before we wrap up, let me warn you about three super common beginner mistakes around ${lesson.title}. Mistake one is skipping the fundamentals and trying to jump straight to memorizing console buttons; understanding why ${termA?.term || lesson.title} exists helps you transfer your skills effortlessly across AWS, Azure, and Google Cloud. Mistake two is leaving resources wider open than necessary — always apply the habit of giving only the minimum access needed. And mistake three is feeling shy about asking questions! Every senior cloud engineer once wondered what ${termB?.term || "these exact basics"} meant on their very first day.`,
      annotation: `Stay safe: Fundamentals first · Least privilege · Ask questions`,
      highlight: `Build strong engineering habits early`,
    },
    {
      id: `${lesson.id}-ch11`,
      stepNumber: 11,
      stepLabel: "Detailed Recap",
      title: "Complete Summary of Today's Class",
      visualKey: mainVisual,
      narration: `Let us carefully review everything you learned in this class so it stays fresh long after you close your laptop. First, we started from the real problem that makes ${lesson.title} necessary in modern technology. Second, we built a simple mental model using ${lesson.analogyTitle} so you can picture the mechanics naturally. Third, we stepped through how the system operates in order from beginning to end: ${lesson.scenes.map((s) => s.title).join(", then ")}. Fourth, we unpacked every key technical term in plain English, walked through your connected Virtual Lab task, and flagged the exact beginner mistakes to steer clear of. You should feel genuinely proud — that is real, usable cloud knowledge!`,
      annotation: `Recap complete: Concept → Analogy → Flow → Lab → Security`,
      highlight: `Strong conceptual clarity achieved`,
    },
    {
      id: `${lesson.id}-ch12`,
      stepNumber: 12,
      stepLabel: "Questions & Reflection",
      title: "Pause, Reflect, and Practice",
      visualKey: "interview-chat",
      narration: `To finish today's class like a real university workshop, test yourself with three quick prompts. First, close your notes mentally and explain ${lesson.title} out loud in two or three full sentences as if teaching a curious friend. Second, explain one practical scenario where forgetting a security or sizing habit around ${lesson.title} could cause trouble for a business. Third, write your own concise takeaway inside the Short Reflection box in the Quiz and Lab tab — it gets saved right into your downloadable PDF study notes! Whenever you are ready, jump into the Knowledge Check quiz and open the Virtual Cloud Lab. Wonderful job showing up for your future today!`,
      annotation: `Action: Quiz → Short Reflection → Linked Virtual Lab`,
      highlight: `Ready for hands-on mastery`,
    },
  ];

  const chapters: LectureChapter[] = rawChapters.map((ch) => ({
    ...ch,
    durationSec: estimateSpeechSeconds(ch.narration),
  }));

  return { whatWeLearn, whyItMatters, stepByStepHowItWorks, chapters };
}

export function getClassroomPlan(lesson: AcademyLesson): ClassroomLessonPlan {
  const handcrafted = HANDCRAFTED_LECTURES[lesson.id];
  const built = handcrafted
    ? {
        whatWeLearn: handcrafted.whatWeLearn,
        whyItMatters: handcrafted.whyItMatters,
        stepByStepHowItWorks: handcrafted.stepByStepHowItWorks,
        chapters: handcrafted.chapters.map((ch) => ({
          ...ch,
          durationSec: estimateSpeechSeconds(ch.narration),
        })),
      }
    : buildDetailedTwelveChapters(lesson);

  const totalSec = built.chapters.reduce((s, c) => s + c.durationSec, 0);
  const estimatedMinutes = Math.max(1, Math.round(totalSec / 60));

  // Build timestamped transcript segments straight from the real spoken 12-chapter script
  let cursor = 0;
  const transcriptSegments: ClassroomTranscriptSegment[] = built.chapters.map((ch) => {
    const seg: ClassroomTranscriptSegment = {
      timeSec: cursor,
      speaker: DEFAULT_INSTRUCTOR.name,
      text: ch.narration,
      annotation: `Step ${ch.stepNumber} (${ch.stepLabel}): ${ch.annotation}`,
    };
    cursor += ch.durationSec;
    return seg;
  });

  // Compute authentic interactive pause checkpoints at ~30% and ~68% into the full lecture
  const ch4Offset = built.chapters.slice(0, 4).reduce((s, c) => s + c.durationSec, 0);
  const ch8Offset = built.chapters.slice(0, 8).reduce((s, c) => s + c.durationSec, 0);
  const firstTerm = lesson.keyTerms[0]?.term || lesson.title;

  const checkpoints = [
    {
      id: `cp-${lesson.id}-1`,
      atSec: Math.max(25, ch4Offset - 10),
      kind: "mcq" as const,
      teacherPrompt:
        lesson.id === "c2-what-is-cloud"
          ? "Before we continue, can you guess where your Google Drive files are physically stored?"
          : lesson.quiz[0]?.question || `Before we move into the diagram, which statement best explains ${lesson.title}?`,
      options:
        lesson.id === "c2-what-is-cloud"
          ? [
              "Inside secure physical servers inside climate-controlled data centers",
              "Floating invisibly inside clouds above the city",
              "Stored only inside your mobile phone's battery",
            ]
          : lesson.quiz[0]?.options || [
              lesson.summary,
              "It only works without internet or hardware",
              "It is only used for offline word documents",
            ],
      correctIndex: lesson.id === "c2-what-is-cloud" ? 0 : lesson.quiz[0]?.correctIndex ?? 0,
      hint: `Remember our everyday example: ${lesson.analogyTitle}!`,
      explanation:
        lesson.id === "c2-what-is-cloud"
          ? "Exactly right! Even though we call it 'the cloud,' your documents live safely on real physical hard drives inside guarded, air-conditioned data centers around the world, with backup copies keeping them safe if your laptop ever breaks."
          : lesson.quiz[0]?.explanation ||
            `Well done! Understanding the real foundation behind ${lesson.title} helps everything else click together naturally.`,
    },
    {
      id: `cp-${lesson.id}-2`,
      atSec: Math.max(ch4Offset + 45, ch8Offset - 10),
      kind: "short" as const,
      teacherPrompt: `Quick class check-in: Using complete sentences, explain ${firstTerm} to a friend who has never studied IT — what problem does it solve and why does it matter?`,
      hint: `Try weaving in "${lesson.analogyTitle}" to make your explanation super clear and memorable!`,
      explanation:
        `Fantastic effort! Explaining technical topics in full, clear everyday sentences is the exact communication skill recruiters love most in entry-level cloud interviews.`,
    },
  ];

  const introCh = built.chapters[0];
  const zeroCh = built.chapters[3];
  const exampleCh = built.chapters[5];
  const visualCh = built.chapters[6];
  const techCh = built.chapters[7];
  const mistakeCh = built.chapters[9];

  return {
    instructorName: DEFAULT_INSTRUCTOR.name,
    instructorRole: DEFAULT_INSTRUCTOR.role,
    instructorBio: DEFAULT_INSTRUCTOR.bio,
    estimatedMinutes,
    introduction: introCh.narration,
    whatWeLearn: built.whatWeLearn,
    whyItMatters: built.whyItMatters,
    basicExplanation: zeroCh.narration,
    stepByStepHowItWorks: built.stepByStepHowItWorks,
    realWorldExample: exampleCh.narration,
    visualDemoNotes: visualCh.narration,
    technicalExplanation: techCh.narration,
    practicalDemoSteps: [
      `Open Virtual Cloud Lab → ${lesson.assignment.title}.`,
      lesson.assignment.instruction,
      "Observe carefully what changes in the simulated resource card, IP address, permissions, or topology diagram.",
      "Compare what you just observed against the real-world analogy and jot down a 2-sentence takeaway in your notes.",
    ],
    commonMistakes: mistakeCh.narration.split(/(?<=\.)\s+/).filter((s) => s.length > 25).slice(0, 4),
    quickRecap: [
      `Core idea: ${lesson.summary}`,
      `Why it matters: ${built.whyItMatters}`,
      `Everyday analogy: ${lesson.analogyTitle} — ${lesson.analogyText}`,
      ...lesson.keyTerms.map((k) => `**${k.term}**: ${k.definition}`),
    ],
    reflectionPrompt:
      `Write 2–3 complete sentences explaining ${lesson.title} in your own words, including one real-world example where it helps users or businesses.`,
    labChallengeId: inferLabChallengeId(lesson),
    checkpoints,
    chapters: built.chapters,
    transcriptSegments,
    practiceQuestions: [
      `In 2–3 complete sentences, explain what ${firstTerm} is and why it exists.`,
      `How would you describe ${lesson.title} to a B.Com or B.A. classmate using "${lesson.analogyTitle}"?`,
      `Walk through what happens step by step when a user interacts with a system relying on ${lesson.title}.`,
      `Identify one common beginner mistake related to ${lesson.title} and explain how to prevent it.`,
      `Describe how completing "${lesson.assignment.title}" in the Virtual Cloud Lab reinforces what you watched today.`,
    ],
  };
}
