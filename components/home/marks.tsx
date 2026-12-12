/* eslint-disable @next/next/no-img-element */
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Project } from "@/lib/types";

/** A project's small square: its icon, or its first letter until it has one. */
export function ProjectMark({ project }: { project: Pick<Project, "title" | "icon"> }) {
  if (project.icon) return <img src={project.icon} alt="" width={20} height={20} className="mark mark-icon" />;
  return (
    <span className="mark mark-quiet" aria-hidden="true">
      {project.title.charAt(0)}
    </span>
  );
}

/** The arrow that slides in at the end of a row under the pointer: across for a page here, up and out for another site. */
export function EndArrow({ out = false }: { out?: boolean }) {
  const Icon = out ? ArrowUpRight : ArrowRight;
  return (
    <span className="row-end" data-out={out ? "" : undefined} aria-hidden="true">
      <Icon strokeWidth={2} />
    </span>
  );
}
