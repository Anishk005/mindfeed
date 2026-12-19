
"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../lib/supabase";

const CATEGORIES = [
  "Technology", "Business", "Finance", "Science",
  "Psychology", "Productivity", "History", "Health",
  "Design", "Communication", "Education", "Geography",
];

type Video = {
  id: string;
  videoId: string;
  url: string;
  title: string;
  creator: string;
  category: string;
  status: "Pending" | "Published";
};

function extractVideoId(url: string) {
  try {
    const parsed = new URL(url);
    let id = "";

    if (parsed.hostname.includes("youtu.be")) {
      id = parsed.pathname.slice(1);
    } else if (parsed.pathname.includes("/shorts/")) {
      id = parsed.pathname.split("/shorts/")[1]?.split("/")[0] || "";
    } else if (parsed.pathname.includes("/embed/")) {
      id = parsed.pathname.split("/embed/")[1]?.split("/")[0] || "";
    } else {
      id = parsed.searchParams.get("v") || "";
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function mapVideo(row: any): Video {
  return {
    id: row.id,
    videoId: row.video_id,
    url: row.url,
    title: row.title,
    creator: row.creator,
    category: row.category,
    status: row.status === "published" ? "Published" : "Pending",
  };
}

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [videos, setVideos] = useState<Video[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [title, setTitle] = useState("");
  const [creator, setCreator] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState("Technology");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setCheckingAuth(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadVideos() {
    setLoadingVideos(true);
    setMessage("");

    const { data, error } = await supabase
      .from("videos")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Could not load videos: " + error.message);
    } else {
      setVideos((data || []).map(mapVideo));
    }

    setLoadingVideos(false);
  }

  useEffect(() => {
    if (user) {
      loadVideos();
    } else {
      setVideos([]);
    }
  }, [user]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setMessage("Login failed: " + error.message);
    }

    setLoginLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setPassword("");
    resetForm();
  }

  function resetForm() {
    setTitle("");
    setCreator("");
    setUrl("");
    setCategory("Technology");
    setEditingId(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const videoId = extractVideoId(url);

    if (!videoId) {
      setMessage("Please enter a valid YouTube video or Shorts link.");
      return;
    }

    if (!title.trim() || !creator.trim()) {
      setMessage("Please enter the video title and creator.");
      return;
    }

    setSaving(true);
    setMessage("");

    const videoData = {
      video_id: videoId,
      url: url.trim(),
      title: title.trim(),
      creator: creator.trim(),
      category,
    };

    if (editingId) {
      const { error } = await supabase
        .from("videos")
        .update(videoData)
        .eq("id", editingId);

      if (error) {
        setMessage("Update failed: " + error.message);
      } else {
        setMessage("Video updated successfully.");
        resetForm();
        await loadVideos();
      }
    } else {
      const { error } = await supabase
        .from("videos")
        .insert({
          ...videoData,
          status: "pending",
        });

      if (error) {
        setMessage("Could not add video: " + error.message);
      } else {
        setMessage("Video saved to your pending list!");
        resetForm();
        await loadVideos();
      }
    }

    setSaving(false);
  }

  function editVideo(video: Video) {
    setEditingId(video.id);
    setTitle(video.title);
    setCreator(video.creator);
    setUrl(video.url);
    setCategory(video.category);
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function togglePublish(video: Video) {
    const newStatus =
      video.status === "Published" ? "pending" : "published";

    const { error } = await supabase
      .from("videos")
      .update({ status: newStatus })
      .eq("id", video.id);

    if (error) {
      setMessage("Could not update publishing status: " + error.message);
    } else {
      setMessage(
        newStatus === "published"
          ? "Video published successfully!"
          : "Video moved back to pending."
      );
      await loadVideos();
    }
  }

  async function deleteVideo(id: string) {
    if (!window.confirm("Are you sure you want to delete this video?")) {
      return;
    }

    const { error } = await supabase
      .from("videos")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage("Delete failed: " + error.message);
      return;
    }

    if (editingId === id) resetForm();

    setMessage("Video deleted successfully.");
    await loadVideos();
  }

  const publishedCount = videos.filter(
    (video) => video.status === "Published"
  ).length;

  const pendingCount = videos.filter(
    (video) => video.status === "Pending"
  ).length;

  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      const term = search.toLowerCase();

      const matchesSearch =
        video.title.toLowerCase().includes(term) ||
        video.creator.toLowerCase().includes(term) ||
        video.category.toLowerCase().includes(term);

      const matchesFilter =
        filter === "All" || video.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [videos, search, filter]);

  if (checkingAuth) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#09090f] text-white">
        Checking admin session...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#09090f] px-5 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#11111b] p-8">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-violet-600 text-2xl font-black">
              M
            </div>
            <h1 className="text-2xl font-bold">MindFeed Admin</h1>
            <p className="mt-2 text-sm text-gray-400">
              Sign in to manage your video library.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm outline-none focus:border-violet-500"
                placeholder="Your admin email"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm outline-none focus:border-violet-500"
                placeholder="Your admin password"
              />
            </div>

            {message && (
              <p className="text-sm text-red-400">{message}</p>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold hover:bg-violet-500 disabled:opacity-50"
            >
              {loginLoading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#09090f] text-white">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#101019] p-6 md:flex md:flex-col">
          <div className="mb-12">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 text-xl font-black">
                M
              </div>
              <div>
                <h1 className="text-xl font-bold">MindFeed</h1>
                <p className="text-xs text-gray-500">Admin dashboard</p>
              </div>
            </div>
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
            Workspace
          </p>
          <div className="rounded-xl bg-violet-600/15 px-4 py-3 text-sm font-medium text-violet-300">
            ▣ Video Library
          </div>

          <div className="mt-auto border-t border-white/10 pt-5">
            <p className="text-sm font-medium">Administrator</p>
            <p className="mt-1 break-all text-xs text-gray-500">
              {user.email}
            </p>
            <button
              onClick={handleLogout}
              className="mt-4 text-sm text-red-400 hover:text-red-300"
            >
              Sign out
            </button>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-5 md:px-10">
            <div>
              <h2 className="text-xl font-bold">Video Library</h2>
              <p className="mt-1 text-sm text-gray-400">
                Manage and curate educational Shorts.
              </p>
            </div>
            <button
              onClick={loadVideos}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs text-gray-300 hover:bg-white/5"
            >
              Refresh videos
            </button>
          </header>

          <div className="mx-auto max-w-7xl space-y-8 p-5 md:p-10">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard label="Total videos" value={videos.length} />
              <StatCard label="Published" value={publishedCount} />
              <StatCard label="Pending review" value={pendingCount} />
            </div>

            <section className="rounded-2xl border border-white/10 bg-[#11111b] p-5 md:p-7">
              <div className="mb-6">
                <h3 className="text-lg font-bold">
                  {editingId ? "Edit video" : "Add a new video"}
                </h3>
                <p className="mt-1 text-sm text-gray-400">
                  Add an educational YouTube Short to your content library.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    YouTube Shorts URL
                  </label>
                  <input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://www.youtube.com/shorts/..."
                    className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm outline-none focus:border-violet-500"
                    required
                  />
                  {url && extractVideoId(url) && (
                    <p className="mt-2 text-xs text-green-400">
                      ✓ Valid YouTube video ID detected
                    </p>
                  )}
                </div>

                {url && extractVideoId(url) && (
                  <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-black/20 p-3">
                    <div
                      className="h-20 w-28 shrink-0 rounded-lg bg-cover bg-center"
                      style={{
                        backgroundImage: `url(https://i.ytimg.com/vi/${extractVideoId(url)}/hqdefault.jpg)`,
                      }}
                    />
                    <div>
                      <p className="text-sm font-medium">Video thumbnail</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Automatically retrieved from YouTube.
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Video title
                    </label>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Enter an informative title"
                      className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm outline-none focus:border-violet-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Creator name
                    </label>
                    <input
                      value={creator}
                      onChange={(e) => setCreator(e.target.value)}
                      placeholder="Original YouTube creator"
                      className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm outline-none focus:border-violet-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm outline-none focus:border-violet-500"
                    >
                      {CATEGORIES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {message && (
                  <p className="text-sm text-violet-300">{message}</p>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold hover:bg-violet-500 disabled:opacity-50"
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                      ? "Save changes"
                      : "Add to library"}
                  </button>

                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-xl border border-white/15 px-6 py-3 text-sm text-gray-300 hover:bg-white/5"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section>
              <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <h3 className="text-lg font-bold">Your videos</h3>
                  <p className="mt-1 text-sm text-gray-400">
                    Review, publish or remove videos.
                  </p>
                </div>

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search videos..."
                  className="w-full rounded-xl border border-white/10 bg-[#11111b] px-4 py-3 text-sm outline-none focus:border-violet-500 md:max-w-xs"
                />
              </div>

              <div className="mb-5 flex flex-wrap gap-2">
                {["All", "Pending", "Published"].map((item) => (
                  <button
                    key={item}
                    onClick={() => setFilter(item)}
                    className={`rounded-full px-4 py-2 text-sm ${
                      filter === item
                        ? "bg-violet-600 text-white"
                        : "border border-white/10 text-gray-400 hover:bg-white/5"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              {loadingVideos ? (
                <p className="py-12 text-center text-gray-400">
                  Loading videos...
                </p>
              ) : filteredVideos.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#11111b] px-6 py-16 text-center">
                  <div className="mb-3 text-4xl">▶</div>
                  <h4 className="font-semibold">No videos found</h4>
                  <p className="mt-2 text-sm text-gray-500">
                    Add your first educational Short using the form above.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {filteredVideos.map((video) => (
                    <article
                      key={video.id}
                      className="overflow-hidden rounded-2xl border border-white/10 bg-[#11111b]"
                    >
                      <div className="flex gap-4 p-4">
                        <div
                          className="h-28 w-24 shrink-0 rounded-xl bg-cover bg-center"
                          style={{
                            backgroundImage: `url(https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg)`,
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs ${
                                video.status === "Published"
                                  ? "bg-green-500/10 text-green-400"
                                  : "bg-amber-500/10 text-amber-400"
                              }`}
                            >
                              {video.status}
                            </span>
                            <span className="text-xs text-gray-500">
                              {video.category}
                            </span>
                          </div>

                          <h4 className="line-clamp-2 text-sm font-semibold">
                            {video.title}
                          </h4>
                          <p className="mt-2 truncate text-xs text-gray-400">
                            by {video.creator}
                          </p>

                          <a
                            href={video.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-block text-xs text-violet-400 hover:underline"
                          >
                            Open on YouTube ↗
                          </a>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 border-t border-white/10 p-3">
                        <button
                          onClick={() => togglePublish(video)}
                          className="rounded-lg bg-violet-600/15 px-3 py-2 text-xs font-medium text-violet-300 hover:bg-violet-600/25"
                        >
                          {video.status === "Published"
                            ? "Unpublish"
                            : "Approve & publish"}
                        </button>

                        <button
                          onClick={() => editVideo(video)}
                          className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 hover:bg-white/5"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteVideo(video.id)}
                          className="rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10"
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <p className="border-t border-white/10 pt-5 text-center text-xs text-gray-600">
              MindFeed Admin · Less scrolling. More learning.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
      <p className="text-sm text-gray-400">{label}</p>
      <p className="mt-3 text-3xl font-bold">{value}</p>
    </div>
  );
}
