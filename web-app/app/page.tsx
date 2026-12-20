
"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Video = {
  id: string;
  video_id: string;
  url: string;
  title: string;
  creator: string;
  category: string;
  status: string;
};

function getYouTubeId(value: string) {
  try {
    const url = new URL(value);

    if (url.hostname.includes("youtu.be")) {
      return url.pathname.split("/").filter(Boolean)[0] || "";
    }

    if (url.pathname.includes("/shorts/")) {
      return url.pathname.split("/shorts/")[1]?.split("/")[0] || "";
    }

    return url.searchParams.get("v") || "";
  } catch {
    return value;
  }
}

export default function Home() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [activeCategory, setActiveCategory] = useState("For You");
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadVideos() {
      const { data, error } = await supabase
        .from("videos")
        .select("id, video_id, url, title, creator, category, status")
        .eq("status", "published")
        .order("created_at", { ascending: false });

      if (!active) return;

      if (error) {
        console.error("Supabase video error:", error.message);
        setError("We couldn't load the videos. Please try again.");
      } else {
        setVideos(data || []);
        setError("");
      }

      setLoading(false);
    }

    loadVideos();

    const channel = supabase
      .channel("mindfeed-web-videos")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "videos",
        },
        () => {
          loadVideos();
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const categories = useMemo(
    () => [
      "For You",
      ...Array.from(new Set(videos.map((video) => video.category))),
    ],
    [videos]
  );

  const filteredVideos =
    activeCategory === "For You"
      ? videos
      : videos.filter(
          (video) =>
            video.category.toLowerCase() === activeCategory.toLowerCase()
        );

  return (
    <main className="min-h-screen bg-[#09090f] text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#09090f]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-[1400px] items-center justify-between px-5 sm:px-8">
          <a href="#" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-xl font-black">
              M
            </div>
            <div>
              <div className="text-xl font-bold">
                MindFeed<span className="text-violet-400">.</span>
              </div>
              <div className="text-[10px] tracking-[0.2em] text-zinc-500">
                LESS SCROLLING. MORE LEARNING.
              </div>
            </div>
          </a>

          <nav className="hidden gap-8 text-sm text-zinc-400 md:flex">
            <a href="#discover" className="hover:text-white">Discover</a>
            <a href="#about" className="hover:text-white">About</a>
          </nav>

          <a
            href="#discover"
            className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-violet-200"
          >
            Explore Feed ↗
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/5">
        <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-violet-700/20 blur-[130px]" />
        <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-indigo-600/20 blur-[130px]" />

        <div className="relative mx-auto grid max-w-[1400px] items-center gap-14 px-5 py-20 sm:px-8 md:grid-cols-2 md:py-28">
          <div>
            <div className="mb-7 inline-flex rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-2 text-xs text-violet-300">
              ✦ YOUR DAILY DOSE OF KNOWLEDGE
            </div>

            <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              Make every
              <br />
              scroll count<span className="text-violet-400">.</span>
            </h1>

            <p className="mt-7 max-w-lg text-base leading-8 text-zinc-400 sm:text-lg">
              Discover ideas, skills and knowledge through carefully
              curated short videos. Less noise. More value.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#discover"
                className="rounded-full bg-violet-500 px-7 py-3.5 text-sm font-bold hover:bg-violet-400"
              >
                Start Exploring →
              </a>
              <a
                href="#about"
                className="rounded-full border border-white/15 px-7 py-3.5 text-sm font-semibold text-zinc-300 hover:text-white"
              >
                Discover MindFeed
              </a>
            </div>

            <div className="mt-12 flex gap-8 border-t border-white/10 pt-7">
              <div>
                <p className="text-xl font-bold">Curated</p>
                <p className="mt-1 text-xs text-zinc-500">Quality content</p>
              </div>
              <div>
                <p className="text-xl font-bold">Personal</p>
                <p className="mt-1 text-xs text-zinc-500">Your interests</p>
              </div>
              <div>
                <p className="text-xl font-bold">Focused</p>
                <p className="mt-1 text-xs text-zinc-500">Learn every day</p>
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#15151e] p-4 shadow-2xl">
              <div className="mb-4 flex items-center justify-between px-2">
                <span className="font-semibold">Your Feed</span>
                <span className="text-xs text-zinc-500">Curated for you</span>
              </div>

              <div className="relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-[24px] bg-gradient-to-br from-[#31205e] via-[#171a43] to-[#09090f] p-6">
                <div className="absolute -right-20 top-10 h-60 w-60 rounded-full border border-violet-300/20" />
                <div className="absolute -right-10 top-20 h-40 w-40 rounded-full border border-violet-300/20" />

                <div className="relative flex justify-between">
                  <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs">
                    ✦ MindFeed Picks
                  </span>
                  <span className="text-xs text-violet-200">LEARN</span>
                </div>

                <div className="relative">
                  <div className="mb-3 text-4xl">✦</div>
                  <p className="text-xs font-semibold tracking-[0.25em] text-violet-300">
                    LEARN SOMETHING NEW
                  </p>
                  <h2 className="mt-3 text-4xl font-bold leading-tight">
                    Feed your
                    <br />
                    curiosity.
                  </h2>
                  <p className="mt-4 text-sm leading-6 text-zinc-300">
                    A little knowledge today can change how you see tomorrow.
                  </p>
                </div>

                <div className="relative border-t border-white/15 pt-4 text-xs text-zinc-300">
                  Less scrolling. More learning.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Discovery */}
      <section
        id="discover"
        className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8"
      >
        <div className="mb-10">
          <p className="mb-3 text-xs font-bold tracking-[0.2em] text-violet-400">
            THE DISCOVERY SPACE
          </p>
          <h2 className="text-3xl font-bold sm:text-4xl">
            Find your next idea.
          </h2>
          <p className="mt-3 text-sm text-zinc-500">
            Explore knowledge across topics that matter.
          </p>
        </div>

        {/* Categories */}
        <div className="mb-9 flex gap-2 overflow-x-auto pb-3">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-medium transition ${
                activeCategory === category
                  ? "bg-violet-500 text-white"
                  : "border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div className="py-20 text-center text-zinc-400">
            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
            Loading your videos...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
            <p className="text-red-300">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-full bg-white px-5 py-2 text-sm font-semibold text-black"
            >
              Try again
            </button>
          </div>
        )}

        {/* Video cards */}
        {!loading && !error && (
          <>
            {filteredVideos.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredVideos.map((video) => {
                  const youtubeId = getYouTubeId(video.video_id || video.url);

                  return (
                    <button
                      key={video.id}
                      onClick={() => setSelectedVideo(video)}
                      className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] text-left transition hover:-translate-y-1 hover:border-violet-400/50"
                    >
                      <div
                        className="relative flex aspect-video items-center justify-center bg-cover bg-center"
                        style={{
                          backgroundImage: youtubeId
                            ? `linear-gradient(to top, rgba(0,0,0,.55), transparent), url(https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg)`
                            : undefined,
                        }}
                      >
                        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/40 bg-black/40 text-xl backdrop-blur transition group-hover:scale-110">
                          ▶
                        </div>
                        <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-[10px] font-semibold text-violet-200">
                          {video.category}
                        </span>
                      </div>

                      <div className="p-5">
                        <p className="text-xs text-zinc-500">
                          {video.creator}
                        </p>
                        <h3 className="mt-2 text-lg font-semibold">
                          {video.title}
                        </h3>
                        <p className="mt-4 text-xs font-semibold text-violet-400">
                          Watch video →
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] py-16 text-center">
                <p className="text-3xl">✦</p>
                <h3 className="mt-4 text-lg font-semibold">
                  {videos.length === 0
                    ? "Your feed is coming soon."
                    : `No videos in ${activeCategory} yet.`}
                </h3>
                <p className="mt-2 text-sm text-zinc-500">
                  We're curating more content for you.
                </p>
              </div>
            )}
          </>
        )}
      </section>

      {/* Video player modal */}
      {selectedVideo && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setSelectedVideo(null)}
        >
          <div
            className="relative w-full max-w-[420px] overflow-hidden rounded-2xl border border-white/10 bg-[#15151e] p-3"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {selectedVideo.title}
                </p>
                <p className="text-xs text-zinc-500">
                  {selectedVideo.creator}
                </p>
              </div>
              <button
                onClick={() => setSelectedVideo(null)}
                className="rounded-full bg-white/10 px-3 py-2 text-sm hover:bg-white/20"
                aria-label="Close video"
              >
                ✕
              </button>
            </div>

            <div className="overflow-hidden rounded-xl bg-black">
              <iframe
                key={selectedVideo.id}
                src={`https://www.youtube.com/embed/${getYouTubeId(
                  selectedVideo.video_id || selectedVideo.url
                )}?playsinline=1&controls=1&rel=0`}
                title={selectedVideo.title}
                className="aspect-[9/16] w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>

            <p className="px-2 pb-2 pt-3 text-xs text-zinc-400">
              {selectedVideo.category}
            </p>
          </div>
        </div>
      )}

      {/* About */}
      <section id="about" className="border-t border-white/10 bg-[#0d0d15]">
        <div className="mx-auto max-w-3xl px-5 py-20 text-center">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-2xl font-black">
            M
          </div>
          <p className="text-xs font-bold tracking-[0.2em] text-violet-400">
            ABOUT MINDFEED
          </p>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
            Your time deserves better content.
          </h2>
          <p className="mt-5 text-base leading-8 text-zinc-400">
            MindFeed is a curated short-video discovery platform built
            to make everyday scrolling more meaningful. Discover useful
            ideas, explore your interests and make room for learning.
          </p>
          <a
            href="#discover"
            className="mt-8 inline-flex rounded-full bg-white px-7 py-3.5 text-sm font-bold text-black hover:bg-violet-200"
          >
            Explore MindFeed →
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-5 py-7">
        <div className="mx-auto flex max-w-[1400px] flex-wrap justify-between gap-4 text-xs text-zinc-500">
          <span>© {new Date().getFullYear()} MindFeed. All rights reserved.</span>
          <span className="font-medium tracking-wider">
            LESS SCROLLING. MORE LEARNING.
          </span>
        </div>
      </footer>
    </main>
  );
}
