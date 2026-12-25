"use client";

/* eslint-disable @next/next/no-img-element */
import { ArrowUpRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PlatformIcon, platformFor } from "@/components/icons";
import { Markdown } from "@/components/markdown";
import { postWhere } from "@/lib/content";
import type { Post } from "@/lib/types";
import { HoverList } from "./hover-list";
import { EndArrow } from "./marks";

// Videos and talks. Each row opens a popup with the post's details, and the address becomes /#id,
// so a link to that address (the agent's source chips use it) opens the same popup.

const tint = (hue: string, amount: number) => `color-mix(in srgb, ${hue} ${amount}%, var(--raise))`;

/** The uploaded thumbnail, or one drawn from the title in the platform's colour. */
export function Thumbnail({ post, large = false }: { post: Post; large?: boolean }) {
  const { platform, length } = postWhere(post);
  const { hue } = platformFor(platform, post.kind);
  const label = platform || post.kind;

  return (
    <span className="@container relative block aspect-video overflow-hidden rounded-[12px] bg-chip">
      {post.thumbnail ? (
        <img src={post.thumbnail} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <span aria-hidden="true" className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${tint(hue, 26)}, ${tint(hue, 7)} 70%)` }}>
          <span
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(${tint(hue, 45)} 1px, transparent 1.2px)`,
              backgroundSize: "14px 14px",
              maskImage: "linear-gradient(to bottom right, black, transparent 75%)",
            }}
          />
          <PlatformIcon platform={platform} kind={post.kind} className="absolute -right-[4cqw] -bottom-[6cqw] size-[38cqw] rotate-[-8deg] text-strong opacity-[0.06]" />
          <span className={`absolute right-[27%] bottom-[7cqw] left-[6cqw] line-clamp-3 font-medium leading-[1.15] tracking-[-0.02em] text-strong ${large ? "text-[5.4cqw]" : "text-[6.4cqw]"}`}>
            {post.title}
          </span>
        </span>
      )}
      {label && (
        <span className="absolute top-[3.5cqw] left-[3.5cqw] inline-flex items-center gap-1.5 rounded-full bg-raise/90 py-[3px] pr-2.5 pl-2 text-[11.5px] font-medium text-strong shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-black/5 backdrop-blur-sm">
          <PlatformIcon platform={platform} kind={post.kind} className="size-3" />
          {label}
        </span>
      )}
      {length && (
        <span className="absolute right-[3.5cqw] bottom-[3.5cqw] rounded-md bg-black/60 px-1.5 py-0.5 font-mono text-[11px] text-white backdrop-blur-sm">{length}</span>
      )}
    </span>
  );
}

/** The platform's logo in grey on a quiet square, at the start of a row. Its colours are kept for the thumbnail. */
export function PlatformMark({ post }: { post: Post }) {
  const { platform } = postWhere(post);
  return (
    <span className="mark mark-quiet" aria-hidden="true">
      <PlatformIcon platform={platform} kind={post.kind} />
    </span>
  );
}

function verbFor(kind: string) {
  const k = kind.toLowerCase();
  if (["video", "short", "talk", "live", "stream"].includes(k)) return "Watch";
  if (["podcast", "episode"].includes(k)) return "Listen";
  if (k === "newsletter") return "Subscribe";
  return "Read";
}

/** `from` is where the first row falls in the page's entrance (`.arrive`). */
export function PostRows({ posts, from }: { posts: Post[]; from: number }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const post = posts.find((p) => p.id === openId) ?? null;

  const open = useCallback((id: string) => {
    setOpenId(id);
    history.replaceState(history.state, "", `#${id}`);
  }, []);
  const close = useCallback(() => dialogRef.current?.close(), []);

  // Open the post named in the address on arrival and when the hash changes.
  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (posts.some((p) => p.id === id)) setOpenId(id);
    };
    const first = setTimeout(fromHash, 0);
    window.addEventListener("hashchange", fromHash);
    return () => {
      clearTimeout(first);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [posts]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && post && !dialog.open) dialog.showModal();
  }, [post]);

  const where = post ? postWhere(post) : null;
  const cards = Object.fromEntries(
    posts.map((p) => [
      `post:${p.id}`,
      {
        media: <Thumbnail post={p} />,
        body: (
          <>
            <span className="block font-medium text-strong">{p.title}</span>
            <span className="mt-0.5 line-clamp-2 block text-soft">{p.summary}</span>
          </>
        ),
      },
    ]),
  );

  return (
    <>
      <HoverList cards={cards}>
        {posts.map((p, i) => {
          const { platform, length } = postWhere(p);
          return (
            <li key={p.id} className="arrive" style={{ "--i": from + i } as React.CSSProperties}>
              <a
                href={`#${p.id}`}
                className="row"
                data-id={p.id}
                data-card={`post:${p.id}`}
                aria-haspopup="dialog"
                onClick={(event) => {
                  event.preventDefault();
                  open(p.id);
                }}
              >
                <PlatformMark post={p} />
                <span className="row-title">{p.title}</span>
                <span className="meta flex-none max-sm:hidden">
                  {p.kind}
                  {length ? `, ${length}` : platform ? `, ${platform}` : ""}
                </span>
                <span className="leader max-sm:hidden" />
                <span className="row-meta">{p.date || length}</span>
                <EndArrow />
              </a>
            </li>
          );
        })}
      </HoverList>

      <dialog
        ref={dialogRef}
        onClose={() => {
          setOpenId(null);
          history.replaceState(history.state, "", location.pathname + location.search);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        aria-labelledby="post-dialog-title"
        className="post-dialog m-auto max-h-[calc(100dvh-2rem)] w-[min(520px,calc(100%-2rem))] overflow-y-auto overscroll-contain rounded-[20px] bg-raise p-2 text-body shadow-[var(--shadow-float)] backdrop:bg-black/35 backdrop:backdrop-blur-[2px]"
      >
        {post && where && (
          <div className="relative">
            <Thumbnail post={post} large />
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="absolute top-2.5 right-2.5 grid size-8 cursor-pointer place-items-center rounded-full bg-raise/90 max-sm:size-10 text-strong shadow-[0_1px_3px_rgb(0_0_0/0.15)] ring-1 ring-black/5 backdrop-blur-sm transition-colors hover:bg-raise"
            >
              <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <div className="px-3 pt-4 pb-2">
              <h2 id="post-dialog-title" className="text-[18px] leading-snug font-medium text-strong">
                {post.title}
              </h2>
              <p className="mt-0.5 text-[14px] text-soft">
                {post.kind}
                {where.platform ? ` on ${where.platform}` : ""}
                {post.date ? `, ${post.date}` : ""}
                {where.length ? ` · ${where.length}` : ""}
              </p>
              <div className="mt-3 text-[15px] leading-relaxed">
                <Markdown>{post.details || post.summary}</Markdown>
              </div>
              <div className="mt-5 flex items-center justify-between gap-3">
                <button type="button" onClick={close} className="h-[34px] cursor-pointer rounded-[10px] px-3 text-[14px] text-soft max-sm:h-11 max-sm:px-4 shadow-[inset_0_0_0_1px_var(--line)] transition-colors hover:bg-hover hover:text-strong">
                  Close
                </button>
                <a
                  href={post.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-[34px] items-center gap-1.5 rounded-[10px] bg-strong px-3 text-[14px] max-sm:h-11 max-sm:flex-1 max-sm:justify-center max-sm:px-4 font-medium text-bg transition-opacity hover:opacity-85"
                >
                  {verbFor(post.kind)}
                  {where.platform ? ` on ${where.platform}` : ""}
                  <ArrowUpRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
