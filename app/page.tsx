import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { EggCounter } from "@/components/eggs/egg-ui";
import { AskLink } from "@/components/home/ask-link";
import { FooterClock } from "@/components/home/footer-clock";
import { Hobbies } from "@/components/home/hobbies";
import { HoverList, type PointerCardContent } from "@/components/home/hover-list";
import { Identity } from "@/components/home/identity";
import { EndArrow, ProjectMark } from "@/components/home/marks";
import { PlaceCard } from "@/components/home/place-card";
import { PostRows } from "@/components/home/posts";
import { Preview } from "@/components/home/preview";
import { Soon } from "@/components/home/soon";
import { GitHubIcon } from "@/components/icons";
import { SceneCanvas } from "@/components/scene/scene-canvas";
import { ProjectPreview } from "@/components/project-preview";
import { introParts, withDefaults } from "@/lib/profile";
import { scenesShown } from "@/lib/scenes";
import { getArticles, getPosts, getProfile, getProjects, getSceneSettings } from "@/lib/store";
import type { Job, Project } from "@/lib/types";

// The whole site on one page: who I am, what I've done, and everything I've made, with the agent in
// the corner for anyone who would rather ask. Each line rises in just after the one before (`.arrive`).

const year = (date: string) => date.match(/\d{4}/)?.[0] ?? date;
const count = (n: number) => String(n).padStart(2, "0");
const order = (i: number) => ({ "--i": i }) as React.CSSProperties;

export default async function Home() {
  const [saved, projects, articles, posts, scene] = await Promise.all([getProfile(), getProjects(), getArticles(), getPosts(), getSceneSettings()]);
  const profile = withDefaults(saved);
  const project = (id: string) => projects.find((p) => p.id === id);

  // Where each block's first line falls in the entrance, counting every paragraph, heading and row above it.
  const introAt = 1;
  const experienceAt = introAt + profile.intro.length + (profile.hobbies.length ? 1 : 0);
  const projectsAt = experienceAt + (profile.experience.length ? profile.experience.length + 1 : 0);
  const writingAt = projectsAt + (projects.length ? projects.length + 1 : 0);
  const postsAt = writingAt + (articles.length ? articles.length + 1 : 0);
  const footerAt = postsAt + (posts.length ? posts.length + 1 : 0);

  const projectCards: Record<string, PointerCardContent> = Object.fromEntries(
    projects.map((p) => [
      `project:${p.id}`,
      {
        media: <ProjectPreview project={p} className="" />,
        body: (
          <>
            <span className="flex items-center gap-2 font-medium text-strong">
              <ProjectMark project={p} />
              {p.title}
              <span className="meta ml-auto">{p.status === "in-progress" ? "In progress" : year(p.date)}</span>
            </span>
            <span className="mt-1 block text-soft">{p.description}</span>
            {p.stack.length > 0 && (
              <span className="mt-2.5 flex flex-wrap gap-1">
                {p.stack.map((s) => (
                  <span key={s} className="rounded-md px-1.5 py-1 meta leading-none shadow-[inset_0_0_0_1px_var(--line)]">
                    {s}
                  </span>
                ))}
              </span>
            )}
          </>
        ),
      },
    ]),
  );

  const art = { scenes: scenesShown(scene), timeZone: profile.location.timeZone, grey: scene.colour === "grey", moving: scene.moving };

  return (
    <>
      {scene.hero && (
        <div className="scene-hero" aria-hidden="true">
          <SceneCanvas part="hero" {...art} />
        </div>
      )}
      <main className="column home" data-hero={scene.hero ? "" : undefined} data-scene={scene.foot ? "" : undefined}>
        <Identity name={profile.name} role={profile.role} photo={profile.photo} email={profile.email} links={profile.links} />

        <section className="intro">
          {profile.intro.map((paragraph, i) => (
            <div key={i} className="intro-p arrive" style={order(introAt + i)}>
              {introParts(paragraph).map((part, k) => {
                if (part.kind === "text") return part.text;
                if (part.kind === "location") return <PlaceCard key={k} place={profile.location} />;
                if (part.kind === "ask") return <AskLink key={k}>{part.text}</AskLink>;
                const p = project(part.id);
                return p ? <ProjectInline key={k} project={p} /> : part.id;
              })}
            </div>
          ))}
          <Hobbies hobbies={profile.hobbies} order={introAt + profile.intro.length} />
        </section>

        {profile.experience.length > 0 && (
          <section id="experience" className="section" aria-labelledby="experience-title">
            <div className="section-head arrive" style={order(experienceAt)}>
              <h2 id="experience-title">Experience</h2>
            </div>
            <ul className="jobs">
              {profile.experience.map((job, i) => (
                <li key={`${job.name}-${job.period}`} className="job arrive" style={order(experienceAt + 1 + i)}>
                  <JobMark job={job} projects={projects} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {job.url ? (
                        <a href={job.url} className="row-name hover:underline hover:decoration-dot hover:underline-offset-4 max-sm:flex-1 max-sm:truncate">
                          {job.name}
                        </a>
                      ) : (
                        <span className="row-name max-sm:flex-1 max-sm:truncate">{job.name}</span>
                      )}
                      <span className="shrink-0 text-soft max-sm:hidden">{job.role}</span>
                      <span className="leader max-sm:hidden" />
                      <span className="row-meta whitespace-nowrap">{job.period}</span>
                    </div>
                    <p className="mt-0.5">
                      <span className="sm:hidden">{job.role}. </span>
                      {job.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {projects.length > 0 && (
          <section id="projects" className="section" aria-labelledby="projects-title">
            <div className="section-head arrive" style={order(projectsAt)}>
              <h2 id="projects-title">Projects</h2>
              <span className="meta">{count(projects.length)}</span>
            </div>
            <HoverList cards={projectCards} slowEgg>
              {projects.map((p, i) => (
                <li key={p.id} className="arrive" style={order(projectsAt + 1 + i)}>
                  <Link href={`/projects/${p.id}`} className="row" data-id={p.id} data-card={`project:${p.id}`}>
                    <ProjectMark project={p} />
                    {/* One line on a wide screen; on a phone the tagline goes under the title (`.row-main`). */}
                    <span className="row-main">
                      <span className="row-name">{p.title}</span>
                      {p.status === "in-progress" && <span className="badge">Building</span>}
                      <span className="leader" />
                      <span className="row-meta">{year(p.date)}</span>
                      <EndArrow />
                    </span>
                    <span className="row-desc">{p.tagline || p.description}</span>
                  </Link>
                </li>
              ))}
            </HoverList>
          </section>
        )}

        {articles.length > 0 && (
          <section id="writing" className="section" aria-labelledby="writing-title">
            <div className="section-head arrive" style={order(writingAt)}>
              <h2 id="writing-title">Writing</h2>
              <span className="meta">{count(articles.filter((a) => !a.draft).length)}</span>
            </div>
            <HoverList>
              {articles.map((a, i) => (
                <li key={a.id} className="arrive" style={order(writingAt + 1 + i)}>
                  {a.draft ? (
                    <div className="row" data-id={a.id}>
                      <span className="row-title">{a.title}</span>
                      <span className="leader max-sm:hidden" />
                      <Soon />
                    </div>
                  ) : (
                    <a href={a.url} target="_blank" rel="noreferrer" className="row" data-id={a.id}>
                      <span className="row-title">{a.title}</span>
                      <span className="leader max-sm:hidden" />
                      <span className="row-meta">{a.date}</span>
                      <EndArrow out />
                    </a>
                  )}
                </li>
              ))}
            </HoverList>
          </section>
        )}

        {posts.length > 0 && (
          <section id="content" className="section" aria-labelledby="content-title">
            <div className="section-head arrive" style={order(postsAt)}>
              <h2 id="content-title">Videos and talks</h2>
              <span className="meta">{count(posts.length)}</span>
            </div>
            <PostRows posts={posts} from={postsAt + 1} />
          </section>
        )}

        <footer className="section meta arrive flex items-center justify-between gap-4 leading-5 max-sm:flex-col max-sm:items-start max-sm:gap-2" style={order(footerAt)}>
          <FooterClock place={profile.location} />
          <EggCounter />
        </footer>
      </main>
      {scene.foot && (
        <div className="scene-foot" aria-hidden="true">
          <SceneCanvas part="foot" {...art} />
        </div>
      )}
    </>
  );
}

/** A project named in the intro: its mark and title, with a card showing its preview. */
function ProjectInline({ project }: { project: Project }) {
  const href = `/projects/${project.id}`;
  return (
    <Preview
      trigger={
        <Link href={href} className="ent">
          <ProjectMark project={project} />
          {project.title}
        </Link>
      }
      card={
        <Link href={href} className="card-link block" tabIndex={-1}>
          <span className="card-media">
            <ProjectPreview project={project} className="" />
            <span className="card-open">
              <span>
                <ArrowUpRight className="size-4" strokeWidth={2} aria-hidden="true" />
              </span>
            </span>
          </span>
          <span className="card-line">
            {project.title}
            <span className="side">{project.status === "in-progress" ? "In progress" : year(project.date)}</span>
          </span>
          <span className="card-text">{project.description}</span>
        </Link>
      }
    />
  );
}

/** The square at the start of a job: the project's mark when it links to one, GitHub's logo for GitHub, else its first letter. */
function JobMark({ job, projects }: { job: Job; projects: Project[] }) {
  const linked = job.url?.startsWith("/projects/") ? projects.find((p) => `/projects/${p.id}` === job.url) : undefined;
  if (linked) return <ProjectMark project={linked} />;
  if (job.url?.includes("github.com"))
    return (
      <span className="mark mark-mono" aria-hidden="true">
        <GitHubIcon />
      </span>
    );
  return (
    <span className="mark mark-mono" aria-hidden="true">
      {job.name.charAt(0)}
    </span>
  );
}
