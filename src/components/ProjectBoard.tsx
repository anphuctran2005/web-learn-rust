import { MILESTONES } from '../data/milestones';
import { PROJECTS } from '../data/projects';
import type { ProgressPayload } from '../types';
import { CheckRow } from './ui';

interface ProjectBoardProps {
  progress: ProgressPayload;
  onToggleStep: (projectId: string, stepId: string) => void;
}

export default function ProjectBoard({ progress, onToggleStep }: ProjectBoardProps) {
  return (
    <div className="wrap pb-16 pt-10">
      <h1 className="font-slab text-4xl leading-tight">Dự án CLI &amp; Systems</h1>
      <p className="mt-3 max-w-xl text-lg text-muted">Làm từng bước theo thứ tự, commit sau mỗi bước, tự gõ và tự đọc lỗi trước khi tra cứu.</p>

      {PROJECTS.map((project) => {
        const steps = progress.projects[project.id]?.steps ?? {};
        const done = project.steps.filter((s) => steps[s.id]).length;
        return (
          <section
            key={project.id}
            data-ms={MILESTONES.find((m) => m.projectIds.includes(project.id))?.id}
            className="mt-14 grid gap-x-12 gap-y-4 lg:grid-cols-[17rem_minmax(0,1fr)]"
          >
            <div className="lg:sticky lg:top-24 lg:self-start">
              <h2 className="font-slab text-2xl leading-8 text-ms-ink">{project.title}</h2>
              <p className="mt-2">{project.summary}</p>
              <dl className="mt-4 space-y-1 text-[15px]">
                <div className="flex gap-2">
                  <dt className="text-muted">Crate</dt>
                  <dd className="font-mono text-sm leading-6">{project.crates.join(', ')}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-muted">Chương liên quan</dt>
                  <dd className="flex flex-wrap gap-x-2">
                    {project.chapterIds.map((id) => (
                      <a key={id} href={`#/chapter/${id}`} className="link">{id}</a>
                    ))}
                  </dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-muted">Đã xong</dt>
                  <dd>{done}/{project.steps.length} bước</dd>
                </div>
              </dl>
            </div>
            <ol className="border-t-2 border-ms">
              {project.steps.map((step) => (
                <CheckRow
                  key={step.id}
                  item={{ id: step.id, label: step.title }}
                  detail={step.detail}
                  checked={steps[step.id] === true}
                  onToggle={() => onToggleStep(project.id, step.id)}
                />
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
