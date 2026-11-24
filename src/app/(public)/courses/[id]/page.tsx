'use client';

import { use, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import type { CourseView, CurriculumView } from '@/lib/types';
import { VideoPlayer } from '@/components/media/video-player';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function CoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [course, setCourse] = useState<CourseView | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const courseData = await api.getCourse(id);
        if (cancelled) return;
        setCourse(courseData);
        try {
          const curriculumData = await api.getCurriculum(id);
          if (!cancelled) setCurriculum(curriculumData);
        } catch {
          // Curriculum is best-effort; the course itself is the core read.
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : 'Could not load this course.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <p className="text-sm text-destructive">
        {error}
      </p>
    );
  }

  if (!course) {
    return (
      <div className="grid gap-4">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const previewLesson = curriculum?.sections
    .flatMap((section) => section.lessons)
    .find((lesson) => lesson.isPreview && lesson.videoUrl);

  return (
    <div className="grid gap-6">
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            {course.title}
          </h1>
          {course.status !== 'published' && (
            <Badge variant="outline">{course.status}</Badge>
          )}
        </div>
        {course.description && (
          <p className="text-muted-foreground">{course.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>By {course.owner.username}</span>
          <span>·</span>
          <span>{formatPrice(course.priceCents)}</span>
          <span>·</span>
          <span>{course.enrollmentCount} enrolled</span>
        </div>
        {course.catalogs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {course.catalogs.map((catalog) => (
              <Badge key={catalog.id} variant="secondary">
                {catalog.name}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {previewLesson?.videoUrl && (
        <div className="grid gap-2">
          <h2 className="text-lg font-semibold">
            Preview: {previewLesson.title}
          </h2>
          {previewLesson.videoUrl.endsWith('.m3u8') ? (
            <VideoPlayer src={previewLesson.videoUrl} />
          ) : (
            <video
              src={previewLesson.videoUrl}
              controls
              playsInline
              className="aspect-video w-full rounded-lg bg-black"
            />
          )}
        </div>
      )}

      <div className="grid gap-3">
        <h2 className="text-lg font-semibold">Curriculum</h2>
        {!curriculum ? (
          <Skeleton className="h-24 w-full" />
        ) : curriculum.sections.length === 0 ? (
          <p className="text-sm text-muted-foreground">No content yet.</p>
        ) : (
          <div className="grid gap-4">
            {curriculum.sections.map((section) => (
              <Card key={section.id}>
                <CardContent className="grid gap-2 pt-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">{section.title}</h3>
                    <span className="text-xs text-muted-foreground">
                      {section.lessons.length} lessons
                    </span>
                  </div>
                  <ul className="grid gap-1">
                    {section.lessons.map((lesson) => (
                      <li
                        key={lesson.id}
                        className="flex items-center gap-2 rounded px-2 py-1 text-sm"
                      >
                        <span className="text-muted-foreground">
                          {lesson.position}.
                        </span>
                        <span className="flex-1">{lesson.title}</span>
                        {lesson.isPreview && (
                          <Badge variant="outline">Preview</Badge>
                        )}
                        {lesson.durationSeconds != null && (
                          <span className="text-xs text-muted-foreground">
                            {formatDuration(lesson.durationSeconds)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function formatPrice(cents: number): string {
  if (cents === 0) return 'Free';
  return `$${(cents / 100).toFixed(2)}`;
}

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
