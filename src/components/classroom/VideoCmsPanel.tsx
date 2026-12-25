import { useState } from "react";
import { Upload, Link2, RotateCcw, Video, CheckCircle2 } from "lucide-react";
import { getClassroomPlan } from "../../data/classroomPlans";
import type { AcademyLesson, CustomVideoSource } from "../../types/cloudverse";

interface VideoCmsPanelProps {
  lesson: AcademyLesson;
  customVideo?: CustomVideoSource;
  onSaveVideo: (lessonId: string, source: CustomVideoSource | null) => void;
}

export function VideoCmsPanel({ lesson, customVideo, onSaveVideo }: VideoCmsPanelProps) {
  const plan = getClassroomPlan(lesson);
  const [embedUrl, setEmbedUrl] = useState(customVideo?.kind === "embed" ? customVideo.url : "");
  const [instructorName, setInstructorName] = useState(customVideo?.instructorName || plan.instructorName);
  const [instructorBio, setInstructorBio] = useState(customVideo?.instructorBio || plan.instructorBio);
  const [description, setDescription] = useState(customVideo?.customDescription || lesson.summary);
  const [transcript, setTranscript] = useState(
    customVideo?.customTranscript ||
      plan.chapters
        .map((ch) => `[Step ${ch.stepNumber} · ${ch.title}] ${ch.narration}`)
        .join("\n\n")
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setStatusMsg("Please select an MP4, WebM, or MOV video file.");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    onSaveVideo(lesson.id, {
      kind: "upload",
      url: objectUrl,
      fileName: file.name,
      qualityLabel: "Auto (HD)",
      instructorName,
      instructorBio,
      customDescription: description,
      customTranscript: transcript,
    });
    setStatusMsg(`Loaded "${file.name}" into this classroom player.`);
    e.target.value = "";
  };

  const handleSaveEmbed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/youtube\.com|youtu\.be|vimeo\.com/i.test(embedUrl)) {
      setStatusMsg("Please paste a valid YouTube or Vimeo lecture link.");
      return;
    }
    onSaveVideo(lesson.id, {
      kind: "embed",
      url: embedUrl.trim(),
      instructorName,
      instructorBio,
      customDescription: description,
      customTranscript: transcript,
    });
    setStatusMsg("Embedded educational lecture saved for this lesson!");
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#131934] border border-[#38BDF8]/30 p-4 flex items-start gap-3">
        <Video className="w-5 h-5 text-[#7DD3FC] shrink-0 mt-0.5" />
        <div className="text-[13px] text-[#CBD5E1] leading-relaxed">
          <p className="font-semibold text-white">Video Content Manager (Honest Media Source)</p>
          <p className="mt-0.5">
            CloudVerse AI never invents fake video links. When no instructor video is attached yet, the lesson plays our clearly labeled{" "}
            <strong className="text-white">Interactive Classroom Demo</strong>. Upload your own MP4 lecture or paste a real YouTube/Vimeo embed below to switch this lesson instantly.
          </p>
        </div>
      </div>

      {/* Upload or Embed Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-4 space-y-3">
          <p className="text-[13.5px] font-semibold text-white">Upload Instructor Video File</p>
          <p className="text-[12.5px] text-[#94A3B8]">
            Choose a local MP4 or WebM recording. It plays right inside the classroom player with speed, volume, bookmarks, and teacher pause questions.
          </p>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[12.5px] font-semibold cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            Choose Video (MP4 / WebM)
            <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleFileUpload} className="hidden" />
          </label>
          {customVideo?.kind === "upload" && (
            <p className="text-[12px] text-[#34D399]">Active file: {customVideo.fileName}</p>
          )}
        </div>

        <form onSubmit={handleSaveEmbed} className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-4 space-y-3">
          <p className="text-[13.5px] font-semibold text-white">Embed Educational Video URL</p>
          <p className="text-[12.5px] text-[#94A3B8]">
            Paste a real YouTube or Vimeo lecture URL for this topic.
          </p>
          <input
            value={embedUrl}
            onChange={(e) => setEmbedUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full rounded-xl bg-[#0E1326] border border-[#242E52] px-3 py-2 text-[13px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#141B34] hover:bg-[#1E274A] border border-[#2E3A66] text-white text-[12.5px] font-semibold transition-colors"
          >
            <Link2 className="w-4 h-4" />
            Attach Embed Link
          </button>
        </form>
      </div>

      {/* Instructor & Metadata Editor */}
      <div className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-4 space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block space-y-1 text-[12px] text-[#CBD5E1]">
            Instructor Name
            <input
              value={instructorName}
              onChange={(e) => setInstructorName(e.target.value)}
              className="w-full rounded-lg bg-[#0E1326] border border-[#242E52] px-3 py-1.5 text-[13px] text-white focus:border-[#A78BFA] focus:outline-none"
            />
          </label>
          <label className="block space-y-1 text-[12px] text-[#CBD5E1]">
            Lesson Description
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg bg-[#0E1326] border border-[#242E52] px-3 py-1.5 text-[13px] text-white focus:border-[#A78BFA] focus:outline-none"
            />
          </label>
        </div>

        <label className="block space-y-1 text-[12px] text-[#CBD5E1]">
          Instructor Bio
          <input
            value={instructorBio}
            onChange={(e) => setInstructorBio(e.target.value)}
            className="w-full rounded-lg bg-[#0E1326] border border-[#242E52] px-3 py-1.5 text-[13px] text-white focus:border-[#A78BFA] focus:outline-none"
          />
        </label>

        <label className="block space-y-1 text-[12px] text-[#CBD5E1]">
          Transcript (with optional timestamps)
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={4}
            className="w-full rounded-lg bg-[#0E1326] border border-[#242E52] px-3 py-2 font-mono text-[12px] text-[#CBD5E1] focus:border-[#A78BFA] focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-[11.5px] text-[#94A3B8]">
            Uploaded local files last for this browser session; embeds & notes save locally.
          </p>
          {customVideo && (
            <button
              type="button"
              onClick={() => {
                onSaveVideo(lesson.id, null);
                setEmbedUrl("");
                setStatusMsg("Switched back to the Interactive Classroom Demo.");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12px] text-[#CBD5E1]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Use Demo Classroom
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <p className="inline-flex items-center gap-2 text-[12.5px] text-[#34D399]">
          <CheckCircle2 className="w-4 h-4" />
          {statusMsg}
        </p>
      )}
    </div>
  );
}
