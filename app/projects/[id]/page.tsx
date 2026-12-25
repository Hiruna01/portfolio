/* eslint-disable @next/next/no-img-element */
import { ArrowLeft, ArrowRight, ArrowUpRight, CircleCheck, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GitHubIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Markdown } from "@/components/markdown";
import { ProjectPreview } from "@/components/project-preview";
import { videoSource } from "@/lib/media";
import { getProjects } from "@/lib/store";
import type { Project, ProjectMedia } from "@/lib/types";

// One page per project, opened from its card. Projects added in the admin after a build are rendered
// on their first visit and then served from the cache, like the rest of the site's content.

export async function generateStaticParams() {
  const projects = await getProjects();
  // The build needs at least one; with every project hidden, a name that matches none (it renders "not found").
  return projects.length ? projects.map((project) => ({ id: project.id })) : [{ id: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/projects/[id]">): Promise<Metadata> {
  const { id } = await params;
  const project = (await getProjects()).find((p) => p.id === id);
  return project ? { title: project.title, description: project.description } : { title: "Project" };
}

const FRAME = "rounded-[18px] bg-raise p-[6px] shadow-[var(--shadow-raised)]";
const MONO = "meta";

export default function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  return (
    <main className="column pt-[clamp(2.5rem,8vh,4.5rem)] pb-28 max-sm:pt-6">
      <div className="mb-12 flex items-center justify-between max-sm:mb-9">
        <Link href="/#projects" className="-my-2.5 inline-flex items-center gap-1.5 py-2.5 text-[14px] text-soft transition-colors hover:text-strong">
          <ArrowLeft className="size-4" strokeWidth={1.6} aria-hidden="true" />
          All projects
        </Link>
        <ThemeToggle />
      </div>
      {/* The id is read inside the boundary, so projects that are not in the build still get the page's shell at once. */}
      <Suspense fallback={<div className="h-[520px]" aria-hidden="true" />}>
        <ProjectDetail params={params} />
      </Suspense>
    </main>
  );
}

async function ProjectDetail({ params }: { params: PageProps<"/projects/[id]">["params"] }) {
  const { id } = await params;
  const projects = await getProjects();
  const index = projects.findIndex((p) => p.id === id);
  if (index < 0) notFound();
  const project = projects[index];
  const done = project.status === "completed";
  const media = project.media ?? [];
  const others = [projects[index - 1], projects[index + 1]].filter((p): p is Project => Boolean(p));

  return (
    <article>
      <header className="mb-10">
        <p className={`mb-4 ${MONO}`}>
          {project.category} · {project.date}
        </p>
        <h1 className="mb-3 text-[34px] font-medium leading-[1.1] tracking-[-0.03em] text-strong sm:text-[40px]">{project.title}</h1>
        <p className="max-w-[600px] text-[17px] leading-[1.55]">{project.description}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="flex items-center gap-1.5 text-[13.5px] text-strong">
            {done ? (
              <CircleCheck className="size-4 text-soft" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Clock className="size-4 text-soft" strokeWidth={1.5} aria-hidden="true" />
            )}
            {done ? "Completed" : "In progress"}
          </span>
          {project.links.live && (
            <a href={project.links.live} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13.5px] text-strong max-sm:px-4 max-sm:py-2.5 shadow-[inset_0_0_0_1px_var(--line)] transition-colors hover:bg-hover">
              Live link <ArrowUpRight className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
            </a>
          )}
          {project.links.github && (
            <a href={project.links.github} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13.5px] text-strong max-sm:px-4 max-sm:py-2.5 shadow-[inset_0_0_0_1px_var(--line)] transition-colors hover:bg-hover">
              GitHub <GitHubIcon className="size-3.5" />
            </a>
          )}
        </div>
      </header>

      <div className={`mb-12 ${FRAME}`}>
        {project.preview.kind === "image" ? (
          <ProjectPreview project={project} className="rounded-[12px]" />
        ) : (
          <>
            {/* The animated previews are laid out for a card about 320px wide. On wide screens the card-size
                preview is scaled up to fill the column, so it reads as the same picture, only larger. */}
            <div className="md:hidden">
              <ProjectPreview project={project} className="rounded-[12px]" />
            </div>
            <div className="hidden aspect-video overflow-hidden rounded-[12px] md:block">
              <div className="w-[320px] origin-top-left scale-[1.9625]">
                <ProjectPreview project={project} className="" />
              </div>
            </div>
          </>
        )}
      </div>

      {project.details && (
        <section className="mb-12 text-[16px] leading-[1.7]">
          <Markdown long>{project.details}</Markdown>
        </section>
      )}

      {media.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-4 text-[14px] text-soft">Pictures and videos</h2>
          <div className="space-y-6">
            {media.map((item, i) => (
              <MediaFigure key={`${item.src}-${i}`} item={item} title={project.title} />
            ))}
          </div>
        </section>
      )}

      {project.stack.length > 0 && (
        <section className="mb-12">
          <h2 className={`mb-3 ${MONO}`}>Built with</h2>
          <ul className="flex flex-wrap gap-[6px]">
            {project.stack.map((tech) => (
              <li key={tech} className="meta rounded-[6px] px-2 py-0.5 text-strong shadow-[inset_0_0_0_1px_var(--line)]">
                {tech}
              </li>
            ))}
          </ul>
        </section>
      )}

      {others.length > 0 && (
        <nav aria-label="More projects" className="grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
          {others.map((other) => {
            const previous = other === projects[index - 1];
            return (
              <Link
                key={other.id}
                href={`/projects/${other.id}`}
                className={`group rounded-[14px] px-4 py-3.5 shadow-[inset_0_0_0_1px_var(--line)] transition-colors hover:bg-hover ${previous ? "" : "sm:col-start-2 sm:text-right"}`}
              >
                <span className={`flex items-center gap-1 ${MONO} ${previous ? "" : "sm:justify-end"}`}>
                  {previous && <ArrowLeft className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
                  {previous ? "Previous" : "Next"}
                  {!previous && <ArrowRight className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
                </span>
                <span className="mt-1 block text-[16px] font-medium text-strong transition-colors ">{other.title}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </article>
  );
}

function MediaFigure({ item, title }: { item: ProjectMedia; title: string }) {
  const label = item.caption || `${title}, ${item.kind}`;
  let body: React.ReactNode;
  if (item.kind === "image") {
    body = (
      <a href={item.src} target="_blank" rel="noreferrer" aria-label={`Open full size: ${label}`}>
        <img src={item.src} alt={item.caption ?? ""} loading="lazy" className="block w-full rounded-[12px] bg-chip" />
      </a>
    );
  } else {
    const video = videoSource(item.src);
    body =
      video.type === "embed" ? (
        <iframe
          src={video.src}
          title={label}
          loading="lazy"
          allow="fullscreen; picture-in-picture; encrypted-media"
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          referrerPolicy="strict-origin-when-cross-origin"
          className="block aspect-video w-full rounded-[12px] bg-chip"
        />
      ) : video.type === "file" ? (
        <video src={video.src} controls playsInline preload="metadata" className="block w-full rounded-[12px] bg-chip" aria-label={label} />
      ) : (
        <a href={video.src} target="_blank" rel="noreferrer" className="flex aspect-video w-full items-center justify-center gap-1.5 rounded-[12px] bg-chip text-[14px] text-strong hover:text-accent">
          Watch the video <ArrowUpRight className="size-4" strokeWidth={1.5} aria-hidden="true" />
        </a>
      );
  }
  return (
    <figure className={FRAME}>
      {body}
      {item.caption && <figcaption className={`px-1 pb-0.5 pt-2.5 ${MONO}`}>{item.caption}</figcaption>}
    </figure>
  );
}
