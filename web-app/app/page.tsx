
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

type Screen = "home" | "about" | "interests" | "feed";

const DEFAULT_INTERESTS = [
  "Productivity",
  "Technology",
  "Business",
  "Science",
  "Health",
  "Finance",
  "Personal Growth",
  "Design",
  "Education",
  "Lifestyle",
];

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
    return value.trim();
  }
}

function Brand({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="flex items-center gap-3 text-left">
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
    </button>
  );
}

export default function Home() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [screen, setScreen] = useState<Screen>("home");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [playingVideo, setPlayingVideo] = useState<string | null>(null);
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
        () => loadVideos()
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const interests = useMemo(() => {
    const databaseCategories = videos.map((video) => video.category);

    return Array.from(
      new Set([...DEFAULT_INTERESTS, ...databaseCategories])
    );
  }, [videos]);

  const feedVideos = useMemo(() => {
    return videos.filter((video) =>
      selectedInterests.some(
        (interest) =>
          interest.trim().toLowerCase() ===
          video.category.trim().toLowerCase()
      )
    );
  }, [videos, selectedInterests]);

  function toggleInterest(interest: string) {
    setSelectedInterests((current) =>
      current.includes(interest)
        ? current.filter((item) => item !== interest)
        : [...current, interest]
    );
  }

  function startExploring() {
    setSelectedInterests([]);
    setPlayingVideo(null);
    setScreen("interests");
  }

  function continueToFeed() {
    if (selectedInterests.length === 0) return;

    setPlayingVideo(null);
    setScreen("feed");
  }

  function goHome() {
    setPlayingVideo(null);
    setScreen("home");
  }

  function goBackToInterests() {
    setPlayingVideo(null);
    setScreen("interests");
  }

  // LANDING PAGE
  if (screen === "home") {
    return (
      <main className="min-h-screen bg-[#09090f] text-white">
        <header className="sticky top-0 z-50 border-b border-white/10 bg-[#09090f]/95 backdrop-blur-xl">
          <div className="mx-auto flex h-20 max-w-[1400px] items-center justify-between px-5 sm:px-8">
            <Brand onClick={goHome} />

            <nav className="hidden gap-8 text-sm text-zinc-400 md:flex">
              <button
                onClick={() => setScreen("about")}
                className="transition hover:text-white"
              >
                About MindFeed
              </button>
            </nav>

            <button
              onClick={startExploring}
              className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-200"
            >
              Explore Feed ↗
            </button>
          </div>
        </header>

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
                <button
                  onClick={startExploring}
                  className="rounded-full bg-violet-500 px-7 py-3.5 text-sm font-bold transition hover:bg-violet-400"
                >
                  Start Exploring →
                </button>

                <button
                  onClick={() => setScreen("about")}
                  className="rounded-full border border-white/15 px-7 py-3.5 text-sm font-semibold text-zinc-300 transition hover:border-violet-400 hover:text-white"
                >
                  About MindFeed
                </button>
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

        <footer className="border-t border-white/10 px-5 py-7">
          <div className="mx-auto flex max-w-[1400px] flex-wrap justify-between gap-4 text-xs text-zinc-500">
            <span>© 2026 MindFeed. All rights reserved.</span>
            <span className="font-medium tracking-wider">
              LESS SCROLLING. MORE LEARNING.
            </span>
          </div>
        </footer>
      </main>
    );
  }

  // ABOUT PAGE
  if (screen === "about") {
    return (
      <main className="min-h-screen bg-[#09090f] text-white">
        <header className="sticky top-0 z-50 border-b border-white/10 bg-[#09090f]/95 backdrop-blur-xl">
          <div className="mx-auto flex h-20 max-w-[1200px] items-center justify-between px-5 sm:px-8">
            <Brand onClick={goHome} />

            <button
              onClick={goHome}
              className="rounded-full border border-white/15 px-5 py-2.5 text-sm text-zinc-300 transition hover:border-violet-400 hover:text-white"
            >
              ← Back to Home
            </button>
          </div>
        </header>

        <section className="relative overflow-hidden border-b border-white/10">
          <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-violet-700/20 blur-[130px]" />

          <div className="relative mx-auto max-w-5xl px-5 py-24 text-center sm:py-32">
            <p className="text-xs font-bold tracking-[0.25em] text-violet-400">
              THE IDEA BEHIND MINDFEED
            </p>

            <h1 className="mt-6 text-5xl font-bold leading-tight sm:text-7xl">
              Your time deserves
              <span className="text-violet-400"> better content.</span>
            </h1>

            <p className="mx-auto mt-8 max-w-3xl text-lg leading-9 text-zinc-400">
              MindFeed is built around a simple idea: short-form content
              should do more than fill your time. It should help you discover
              ideas, learn useful things and grow a little every day.
            </p>

            <button
              onClick={startExploring}
              className="mt-10 rounded-full bg-violet-500 px-8 py-4 text-sm font-bold transition hover:bg-violet-400"
            >
              Find Your Interests →
            </button>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-24">
          <div className="grid gap-12 md:grid-cols-2 md:items-center">
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-violet-400">
                THE PROBLEM
              </p>
              <h2 className="mt-5 text-3xl font-bold leading-tight sm:text-4xl">
                Not every scroll needs to be wasted time.
              </h2>
              <p className="mt-6 leading-8 text-zinc-400">
                Short-form video has become a natural part of everyday life.
                It is convenient, engaging and easy to consume. But finding
                useful, educational content among an endless stream of
                entertainment can be difficult.
              </p>
              <p className="mt-4 leading-8 text-zinc-400">
                MindFeed aims to make that discovery easier by bringing
                knowledge-focused short videos into one curated experience.
              </p>
            </div>

            <div className="rounded-[32px] border border-white/10 bg-gradient-to-br from-violet-950/70 to-[#11111c] p-8 sm:p-10">
              <p className="text-sm font-semibold tracking-wider text-violet-300">
                OUR CORE BELIEF
              </p>
              <h3 className="mt-6 text-3xl font-bold leading-snug">
                Your feed should give you something to take away.
              </h3>
              <p className="mt-6 leading-7 text-zinc-400">
                A new idea. A useful skill. A different perspective.
                Even a short video can make learning part of your daily routine.
              </p>
              <div className="mt-9 h-px bg-white/10" />
              <p className="mt-6 text-sm font-semibold text-violet-300">
                LESS SCROLLING. MORE LEARNING.
              </p>
            </div>
          </div>
        </section>

        <section className="border-y border-white/10 bg-[#0d0d15]">
          <div className="mx-auto max-w-6xl px-5 py-24">
            <div className="mx-auto mb-14 max-w-3xl text-center">
              <p className="text-xs font-bold tracking-[0.2em] text-violet-400">
                OUR PURPOSE
              </p>
              <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
                Making everyday discovery more meaningful.
              </h2>
              <p className="mt-5 leading-8 text-zinc-400">
                MindFeed brings together curated educational videos and
                interest-based discovery in a familiar short-video format.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8">
                <div className="text-3xl">✦</div>
                <h3 className="mt-5 text-xl font-bold">Curated content</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                  Videos are selected and reviewed before publication.
                  The goal is to keep the feed focused on useful and
                  educational material.
                </p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8">
                <div className="text-3xl">◎</div>
                <h3 className="mt-5 text-xl font-bold">Interest-led discovery</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                  Choose the subjects you care about and explore videos
                  from those topics instead of an unrelated mix.
                </p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8">
                <div className="text-3xl">↗</div>
                <h3 className="mt-5 text-xl font-bold">Learning made simple</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                  A familiar vertical video experience makes discovering
                  ideas and knowledge feel natural and accessible.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 py-24">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-violet-400">
              OUR VISION
            </p>
            <h2 className="mt-5 text-3xl font-bold leading-tight sm:text-5xl">
              Turn small moments of scrolling into opportunities to grow.
            </h2>
            <p className="mx-auto mt-7 max-w-3xl text-base leading-8 text-zinc-400">
              We envision a place where people can use the time they already
              spend watching short videos to explore new subjects, discover
              practical knowledge and stay curious.
            </p>
          </div>
        </section>

        <section className="border-y border-white/10 bg-[#0d0d15]">
          <div className="mx-auto max-w-5xl px-5 py-24">
            <div className="text-center">
              <p className="text-xs font-bold tracking-[0.2em] text-violet-400">
                HOW MINDFEED WORKS
              </p>
              <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
                From interest to insight.
              </h2>
            </div>

            <div className="mt-14 grid gap-10 md:grid-cols-3">
              <div>
                <span className="text-sm font-bold text-violet-400">01</span>
                <h3 className="mt-3 text-xl font-bold">Choose your interests</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                  Select the topics you want to explore, from technology
                  and business to science, productivity and more.
                </p>
              </div>

              <div>
                <span className="text-sm font-bold text-violet-400">02</span>
                <h3 className="mt-3 text-xl font-bold">Explore curated videos</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                  MindFeed displays published videos that match your
                  selected categories.
                </p>
              </div>

              <div>
                <span className="text-sm font-bold text-violet-400">03</span>
                <h3 className="mt-3 text-xl font-bold">Keep discovering</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                  Scroll through short videos and discover something
                  useful whenever you visit.
                </p>
              </div>
            </div>

            <div className="mt-16 text-center">
              <button
                onClick={startExploring}
                className="rounded-full bg-white px-8 py-4 text-sm font-bold text-black transition hover:bg-violet-200"
              >
                Start Exploring MindFeed →
              </button>
            </div>
          </div>
        </section>

        <footer className="px-5 py-8 text-center text-xs text-zinc-500">
          © 2026 MindFeed. Less scrolling. More learning.
        </footer>
      </main>
    );
  }

  // INTEREST SELECTION PAGE
  if (screen === "interests") {
    return (
      <main className="flex min-h-screen flex-col bg-[#09090f] text-white">
        <header className="border-b border-white/10">
          <div className="mx-auto flex h-20 max-w-5xl items-center justify-between px-5">
            <Brand onClick={goHome} />
            <span className="text-xs text-zinc-500">STEP 1 OF 2</span>
          </div>
        </header>

        <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 py-16">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-violet-400">
              PERSONALISE YOUR EXPERIENCE
            </p>
            <h1 className="mt-5 text-4xl font-bold sm:text-5xl">
              What are you interested in?
            </h1>
            <p className="mx-auto mt-5 max-w-xl leading-7 text-zinc-400">
              Choose the topics you enjoy. Your feed will only show
              videos matching the interests you select.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {interests.map((interest) => {
              const selected = selectedInterests.includes(interest);

              return (
                <button
                  key={interest}
                  onClick={() => toggleInterest(interest)}
                  aria-pressed={selected}
                  className={`flex min-h-16 items-center justify-between rounded-2xl border px-4 py-4 text-left text-sm font-semibold transition ${
                    selected
                      ? "border-violet-400 bg-violet-500/15 text-white"
                      : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-violet-400/50 hover:text-white"
                  }`}
                >
                  {interest}
                  <span className={selected ? "text-violet-400" : "text-zinc-600"}>
                    {selected ? "✓" : "+"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
            <p className="text-sm text-zinc-500">
              {selectedInterests.length} topic
              {selectedInterests.length === 1 ? "" : "s"} selected
            </p>

            <button
              onClick={continueToFeed}
              disabled={selectedInterests.length === 0}
              className="rounded-full bg-violet-500 px-8 py-3.5 text-sm font-bold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Continue to Feed →
            </button>
          </div>

          <button
            onClick={goHome}
            className="mt-6 self-center text-sm text-zinc-500 transition hover:text-white"
          >
            ← Back to Home
          </button>
        </section>
      </main>
    );
  }

  // FULL-SCREEN VERTICAL VIDEO FEED
  return (
    <main className="h-[100dvh] overflow-hidden bg-black text-white">
      <header className="absolute left-0 right-0 top-0 z-30 flex items-center justify-between border-b border-white/10 bg-black/60 px-5 py-4 backdrop-blur-md">
        <Brand onClick={goHome} />

        <div className="flex items-center gap-3">
          <button
            onClick={goBackToInterests}
            className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/10"
          >
            Edit interests
          </button>

          <button
            onClick={goHome}
            className="rounded-full bg-white/10 px-3 py-2 text-xs text-white transition hover:bg-white/20"
          >
            Exit ✕
          </button>
        </div>
      </header>

      {loading ? (
        <div className="flex h-full items-center justify-center text-zinc-400">
          Loading your feed...
        </div>
      ) : error ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
          <p className="text-red-300">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-full bg-white px-5 py-2 text-sm font-bold text-black"
          >
            Try again
          </button>
        </div>
      ) : feedVideos.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center px-6 text-center">
          <div className="text-5xl text-violet-400">✦</div>
          <h2 className="mt-6 text-2xl font-bold">
            Your feed is being curated.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-7 text-zinc-400">
            There are no published videos for your selected interests yet.
            Try choosing different topics.
          </p>
          <button
            onClick={goBackToInterests}
            className="mt-7 rounded-full bg-violet-500 px-7 py-3 font-semibold transition hover:bg-violet-400"
          >
            Change interests
          </button>
        </div>
      ) : (
        <div
          className="h-full snap-y snap-mandatory overflow-y-auto"
          style={{ scrollbarWidth: "none" }}
        >
          {feedVideos.map((video) => {
            const youtubeId = getYouTubeId(video.video_id || video.url);
            const isPlaying = playingVideo === video.id;

            return (
              <section
                key={video.id}
                className="relative flex h-[100dvh] snap-start snap-always items-center justify-center overflow-hidden bg-[#09090f] px-3 pb-4 pt-20"
              >
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(91,33,182,0.18),_transparent_65%)]" />

                <div className="relative flex h-full max-h-[850px] w-full max-w-[480px] items-center justify-center">
                  <div className="relative flex h-full max-h-[82dvh] aspect-[9/16] w-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-[#15151e] shadow-2xl">
                    {isPlaying ? (
                      <iframe
                        key={video.id}
                        src={`https://mindfeed-chi.vercel.app/watch.html?id=${encodeURIComponent(youtubeId)}`}
                        title={video.title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    ) : (
                      <button
                        onClick={() => setPlayingVideo(video.id)}
                        className="group relative flex h-full w-full items-center justify-center bg-black"
                        aria-label={`Play ${video.title}`}
                      >
                        <img
                          src={`https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`}
                          alt={video.title}
                          className="absolute inset-0 h-full w-full object-cover opacity-80 transition group-hover:opacity-100"
                        />

                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/20" />

                        <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-white/50 bg-black/40 text-2xl backdrop-blur-md transition group-hover:scale-110">
                          ▶
                        </div>

                        <div className="absolute bottom-6 left-5 right-5 text-left">
                          <span className="rounded-full bg-violet-500/80 px-3 py-1 text-xs font-semibold">
                            {video.category}
                          </span>

                          <h2 className="mt-4 text-2xl font-bold leading-tight">
                            {video.title}
                          </h2>

                          <p className="mt-2 text-sm text-zinc-300">
                            {video.creator}
                          </p>

                          <p className="mt-5 text-xs text-zinc-400">
                            Tap to play
                          </p>
                        </div>
                      </button>
                    )}
                  </div>

                  <div className="absolute bottom-5 right-1 flex flex-col items-center gap-2">
                    <span className="text-xl">✦</span>
                    <span className="text-[10px] text-zinc-400">LEARN</span>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
