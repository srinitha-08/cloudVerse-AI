import { jsPDF } from "jspdf";
import type { AcademyLesson, ClassroomLessonPlan, Course } from "../types/cloudverse";

function plain(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1");
}

export function downloadLessonNotesPdf(
  course: Course,
  lesson: AcademyLesson,
  plan: ClassroomLessonPlan,
  reflectionNote?: string
): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 40) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const addHeading = (title: string) => {
    ensureSpace(34);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(76, 29, 149);
    doc.text(title, margin, y);
    y += 16;
  };

  const addParagraph = (text: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(plain(text), maxWidth) as string[];
    lines.forEach((line) => {
      ensureSpace(15);
      doc.text(line, margin, y);
      y += 13.5;
    });
    y += 8;
  };

  const addBullets = (items: string[]) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    items.forEach((item) => {
      const lines = doc.splitTextToSize(`• ${plain(item)}`, maxWidth - 8) as string[];
      lines.forEach((line) => {
        ensureSpace(14);
        doc.text(line, margin + 6, y);
        y += 13.5;
      });
    });
    y += 8;
  };

  // Header band
  doc.setFillColor(14, 19, 38);
  doc.rect(0, 0, pageWidth, 88, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(125, 211, 252);
  doc.text(`CloudVerse AI · Course ${course.number}: ${course.title}`, margin, 28);
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text(lesson.title, margin, 52);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${lesson.moduleTitle}  |  Instructor: ${plan.instructorName}  |  Complete Class: ~${plan.estimatedMinutes} min`,
    margin,
    72
  );

  y = 112;

  addHeading("1. Friendly Introduction");
  addParagraph(plan.introduction);

  addHeading("2. What We Are Learning Today");
  addParagraph(plan.whatWeLearn);

  addHeading("3. Why This Concept Matters");
  addParagraph(plan.whyItMatters);

  addHeading("4. Absolute Zero Explanation");
  addParagraph(plan.basicExplanation);

  addHeading("5. How It Works Step by Step");
  addBullets(plan.stepByStepHowItWorks);

  addHeading("6. Real-World Example");
  addParagraph(plan.realWorldExample);

  addHeading("7. Visual Diagram Walkthrough");
  addParagraph(plan.visualDemoNotes);

  addHeading("8. Technical Terminology Explained");
  addParagraph(plan.technicalExplanation);
  addBullets(lesson.keyTerms.map((k) => `${k.term}: ${k.definition}`));

  addHeading("9. Practical Demonstration Steps");
  addBullets(plan.practicalDemoSteps);

  addHeading("10. Common Beginner Mistakes");
  addBullets(plan.commonMistakes);

  addHeading("11. Detailed Lesson Recap");
  addBullets(plan.quickRecap);

  addHeading("12. Practice & Reflection Questions");
  addBullets(plan.practiceQuestions);

  if (reflectionNote && reflectionNote.trim()) {
    addHeading("My Personal Class Reflection");
    addParagraph(reflectionNote.trim());
  }

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `CloudVerse AI Complete Study Guide · ${lesson.title} · Page ${p} of ${totalPages}`,
      margin,
      pageHeight - 24
    );
  }

  const slug = lesson.id.replace(/[^a-z0-9-_]/gi, "-");
  doc.save(`cloudverse-complete-notes-${slug}.pdf`);
}
