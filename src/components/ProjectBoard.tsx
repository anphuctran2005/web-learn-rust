import { PROJECTS } from '../data/projects';
import type { ProgressPayload } from '../types';
import { CheckRow, ProgressBar } from './ui';

interface ProjectBoardProps {
  progress: ProgressPayload;
  onToggleStep: (projectId: string, stepId: string) => void;
}

export default function ProjectBoard({ progress, onToggleStep }: ProjectBoardProps) {
  return (
    <div>
      <h1 className="text-2xl font-semibold sm:text-3xl">Dự án CLI &amp; Systems</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Làm từng bước theo thứ tự và commit sau mỗi bước. Luật No-AI vẫn áp dụng: tự gõ, tự đọc lỗi trước khi tra cứu.
      </p>
      <div className="mt-8 grid items-start gap-5 xl:grid-cols-2">
        {PROJECTS.map((project) => {
          const steps = progress.projects[project.id]?.steps ?? {};
          const done = project.steps.filter((s) => steps[s.id]).length;
          return (
            <section key={project.id} className="panel p-5">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-lg font-semibold">{project.title}</h2>
                <span className="shrink-0 font-mono text-sm tabular-nums text-muted">
                  {done}/{project.steps.length}
                </span>
              </div>
              <p className="mb-4 mt-1 text-sm text-muted">{project.summary}</p>
              <ProgressBar value={done} max={project.steps.length} label={`Dự án ${project.title}`} />
              <p className="mt-4 text-sm text-muted">
                Crate: <span className="font-mono text-ink">{project.crates.join(', ')}</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                Chương liên quan:{' '}
                {project.chapterIds.map((id, i) => (
                  <span key={id}>
                    {i > 0 && ', '}
                    <a href={`#/chapter/${id}`} className="font-mono text-rust-soft hover:underline">
                      {id}
                    </a>
                  </span>
                ))}
              </p>
              <ul className="mt-3 divide-y divide-line">
                {project.steps.map((step) => (
                  <CheckRow
                    key={step.id}
                    item={{ id: step.id, label: step.title }}
                    detail={step.detail}
                    checked={steps[step.id] === true}
                    onToggle={() => onToggleStep(project.id, step.id)}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
