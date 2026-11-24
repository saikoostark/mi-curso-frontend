'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import type {
  CourseView,
  CurriculumView,
  LessonView,
  MediaAssetView,
  SectionView,
} from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';

interface VideoOption {
  id: string;
  label: string;
  url: string | null;
  duration: number | null;
}

export default function CurriculumPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <CurriculumBuilder courseId={id} />
  );
}

function CurriculumBuilder({ courseId }: { courseId: string }) {
  const [course, setCourse] = useState<CourseView | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumView | null>(null);
  const [videos, setVideos] = useState<VideoOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Section dialog state.
  const [sectionDialog, setSectionDialog] = useState<{
    open: boolean;
    section: SectionView | null;
  }>({ open: false, section: null });
  const [sectionTitle, setSectionTitle] = useState('');

  // Lesson dialog state.
  const [lessonDialog, setLessonDialog] = useState<{
    open: boolean;
    sectionId: string | null;
    lesson: LessonView | null;
  }>({ open: false, sectionId: null, lesson: null });
  const [lessonDialogKey, setLessonDialogKey] = useState(0);

  function openLessonDialog(sectionId: string, lesson: LessonView | null) {
    setLessonDialog({ open: true, sectionId, lesson });
    setLessonDialogKey((key) => key + 1);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [courseData, curriculumData, media] = await Promise.all([
          api.getCourse(courseId),
          api.getCurriculum(courseId),
          api.listMedia({ kind: 'video', limit: 100 }).catch(() => null),
        ]);
        if (cancelled) return;
        setCourse(courseData);
        setCurriculum(curriculumData);
        setVideos(toVideoOptions(media));
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : 'Could not load the curriculum.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  function openSectionDialog(section: SectionView | null) {
    setSectionTitle(section?.title ?? '');
    setSectionDialog({ open: true, section });
  }

  async function submitSection() {
    const title = sectionTitle.trim();
    if (!title) {
      toast.error('Enter a section title.');
      return;
    }
    try {
      if (sectionDialog.section) {
        await api.updateSection(courseId, sectionDialog.section.id, { title });
      } else {
        await api.createSection(courseId, { title });
      }
      setSectionDialog({ open: false, section: null });
      setCurriculum(await api.getCurriculum(courseId));
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not save the section.',
      );
    }
  }

  async function deleteSection(section: SectionView) {
    const confirmed = window.confirm(
      `Delete "${section.title}" and all its lessons?`,
    );
    if (!confirmed) return;
    try {
      await api.deleteSection(courseId, section.id);
      setCurriculum(await api.getCurriculum(courseId));
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not delete the section.',
      );
    }
  }

  async function moveSection(index: number, to: number) {
    if (!curriculum) return;
    const next = move(curriculum.sections, index, to);
    setCurriculum({ ...curriculum, sections: next });
    try {
      const result = await api.reorderSections(
        courseId,
        next.map((s) => s.id),
      );
      setCurriculum(result);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not reorder sections.',
      );
      setCurriculum(await api.getCurriculum(courseId).catch(() => curriculum));
    }
  }

  async function moveLesson(
    section: SectionView,
    index: number,
    to: number,
  ) {
    const next = move(section.lessons, index, to);
    setCurriculum(updateSectionLessons(curriculum, section.id, next));
    try {
      const result = await api.reorderLessons(
        courseId,
        section.id,
        next.map((l) => l.id),
      );
      setCurriculum(result);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not reorder lessons.',
      );
      setCurriculum(await api.getCurriculum(courseId).catch(() => curriculum));
    }
  }

  async function deleteLesson(section: SectionView, lesson: LessonView) {
    const confirmed = window.confirm(`Delete "${lesson.title}"?`);
    if (!confirmed) return;
    try {
      await api.deleteLesson(courseId, section.id, lesson.id);
      setCurriculum(await api.getCurriculum(courseId));
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not delete the lesson.',
      );
    }
  }

  if (loading || !course || !curriculum) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Curriculum</h1>
          <p className="text-sm text-muted-foreground">
            {course.title} · {curriculum.totalLessons} lessons
          </p>
        </div>
        <Button onClick={() => openSectionDialog(null)}>
          <Plus />
          Add section
        </Button>
      </div>

      {curriculum.sections.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <p className="text-sm text-muted-foreground">No sections yet.</p>
            <Button variant="outline" size="sm" onClick={() => openSectionDialog(null)}>
              <Plus />
              Add your first section
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {curriculum.sections.map((section, index) => (
            <Card key={section.id}>
              <CardContent className="grid gap-3 pt-4">
                <div className="flex items-center gap-2">
                  <h2 className="flex-1 font-medium">{section.title}</h2>
                  <span className="text-xs text-muted-foreground">
                    {section.lessons.length} lessons
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={index === 0}
                    onClick={() => moveSection(index, index - 1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={index === curriculum.sections.length - 1}
                    onClick={() => moveSection(index, index + 1)}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openSectionDialog(section)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteSection(section)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>

                {section.lessons.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No lessons yet.</p>
                ) : (
                  <ul className="grid gap-1">
                    {section.lessons.map((lesson, lessonIndex) => (
                      <li
                        key={lesson.id}
                        className="flex items-center gap-2 rounded px-2 py-1 text-sm"
                      >
                        <span className="text-muted-foreground">
                          {lesson.position}.
                        </span>
                        <span className="flex-1 truncate">{lesson.title}</span>
                        {lesson.isPreview && (
                          <Badge variant="outline">Preview</Badge>
                        )}
                        {lesson.videoUrl ? (
                          <Badge variant="secondary">Video</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            No video
                          </span>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={lessonIndex === 0}
                          onClick={() =>
                            moveLesson(section, lessonIndex, lessonIndex - 1)
                          }
                        >
                          <ArrowUp />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={lessonIndex === section.lessons.length - 1}
                          onClick={() =>
                            moveLesson(section, lessonIndex, lessonIndex + 1)
                          }
                        >
                          <ArrowDown />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openLessonDialog(section.id, lesson)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteLesson(section, lesson)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  className="w-fit"
                  onClick={() => openLessonDialog(section.id, null)}
                >
                  <Plus />
                  Add lesson
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <SectionDialog
        open={sectionDialog.open}
        title={sectionDialog.section?.title ?? null}
        value={sectionTitle}
        onChange={setSectionTitle}
        onClose={() => setSectionDialog({ open: false, section: null })}
        onSubmit={submitSection}
      />

      <LessonDialog
        key={lessonDialogKey}
        open={lessonDialog.open}
        lesson={lessonDialog.lesson}
        videos={videos}
        onClose={() =>
          setLessonDialog({ open: false, sectionId: null, lesson: null })
        }
        onSubmit={async (values) => {
          if (!lessonDialog.sectionId) return;
          try {
            if (lessonDialog.lesson) {
              await api.updateLesson(
                courseId,
                lessonDialog.sectionId,
                lessonDialog.lesson.id,
                values,
              );
            } else {
              await api.createLesson(courseId, lessonDialog.sectionId, values);
            }
            setLessonDialog({ open: false, sectionId: null, lesson: null });
            setCurriculum(await api.getCurriculum(courseId));
          } catch (err) {
            toast.error(
              err instanceof ApiError ? err.message : 'Could not save the lesson.',
            );
          }
        }}
      />

      <Button asChild variant="ghost" className="w-fit">
        <Link href={`/studio/courses/${courseId}`}>Back to course</Link>
      </Button>
    </div>
  );
}

function SectionDialog({
  open,
  title,
  value,
  onChange,
  onClose,
  onSubmit,
}: {
  open: boolean;
  title: string | null;
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title ? 'Rename section' : 'Add section'}</DialogTitle>
          <DialogDescription>
            Sections group your lessons into a logical order.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-1.5">
          <Label htmlFor="section-title">Title</Label>
          <Input
            id="section-title"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSubmit}>{title ? 'Save' : 'Add'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface LessonFormValues {
  title: string;
  description: string;
  videoUrl: string;
  durationSeconds: string;
  isPreview: boolean;
}

function LessonDialog({
  open,
  lesson,
  videos,
  onClose,
  onSubmit,
}: {
  open: boolean;
  lesson: LessonView | null;
  videos: VideoOption[];
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    description: string | null;
    videoUrl: string | null;
    durationSeconds: number | null;
    isPreview: boolean;
  }) => Promise<void>;
}) {
  const [values, setValues] = useState<LessonFormValues>({
    title: lesson?.title ?? '',
    description: lesson?.description ?? '',
    videoUrl: lesson?.videoUrl ?? '',
    durationSeconds:
      lesson?.durationSeconds != null ? String(lesson.durationSeconds) : '',
    isPreview: lesson?.isPreview ?? false,
  });

  function selectVideo(url: string) {
    const option = videos.find((v) => v.url === url);
    setValues((prev) => ({
      ...prev,
      videoUrl: url,
      durationSeconds:
        option?.duration != null ? String(option.duration) : prev.durationSeconds,
    }));
  }

  function submit() {
    const title = values.title.trim();
    if (!title) {
      toast.error('Enter a lesson title.');
      return;
    }
    void onSubmit({
      title,
      description: values.description.trim() || null,
      videoUrl: values.videoUrl.trim() || null,
      durationSeconds:
        values.durationSeconds.trim() === ''
          ? null
          : Number(values.durationSeconds),
      isPreview: values.isPreview,
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-svh overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{lesson ? 'Edit lesson' : 'Add lesson'}</DialogTitle>
          <DialogDescription>
            Attach a ready video from your media library.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="lesson-title">Title</Label>
            <Input
              id="lesson-title"
              value={values.title}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, title: e.target.value }))
              }
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="lesson-description">Description</Label>
            <Textarea
              id="lesson-description"
              rows={3}
              value={values.description}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, description: e.target.value }))
              }
            />
          </div>
          <div className="grid gap-1.5">
            <Label>Video</Label>
            <Select
              value={values.videoUrl || 'none'}
              onValueChange={(value) =>
                value === 'none' ? selectVideo('') : selectVideo(value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="No video" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No video</SelectItem>
                {videos.map((video) => (
                  <SelectItem key={video.id} value={video.url ?? ''}>
                    {video.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Only ready videos are listed. Upload them from the Media page.
            </p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="lesson-duration">Duration (seconds)</Label>
            <Input
              id="lesson-duration"
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Auto-filled from the video"
              value={values.durationSeconds}
              onChange={(e) =>
                setValues((prev) => ({
                  ...prev,
                  durationSeconds: e.target.value,
                }))
              }
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={values.isPreview}
              onCheckedChange={(checked) =>
                setValues((prev) => ({
                  ...prev,
                  isPreview: checked === true,
                }))
              }
            />
            Free preview for anonymous visitors
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>{lesson ? 'Save' : 'Add'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function toVideoOptions(page: { page: MediaAssetView[] } | null): VideoOption[] {
  if (!page) return [];
  return page.page
    .filter((asset) => asset.status === 'ready')
    .map((asset) => ({
      id: asset.id,
      label: asset.originalName,
      url: asset.playbackUrl ?? asset.publicUrl,
      duration: asset.durationSeconds,
    }));
}

function move<T>(arr: T[], from: number, to: number): T[] {
  const next = [...arr];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function updateSectionLessons(
  curriculum: CurriculumView | null,
  sectionId: string,
  lessons: LessonView[],
): CurriculumView | null {
  if (!curriculum) return null;
  return {
    ...curriculum,
    sections: curriculum.sections.map((section) =>
      section.id === sectionId ? { ...section, lessons } : section,
    ),
  };
}
