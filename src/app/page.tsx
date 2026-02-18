"use client";

import { supabase } from "@/lib/supabaseClient";
import { useEffect, useState } from "react";

export default function Home() {
  const [user, setUser] = useState<any>(null);

  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");

  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(false);

  // 🌙 Dark Mode
  const [darkMode, setDarkMode] = useState(false);

  // 🔔 Toast
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  // 🌐 Safe favicon
  const getFavicon = (link: string) => {
    try {
      const domain = new URL(link).hostname;
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
    } catch {
      return null;
    }
  };

  // ✅ Fetch bookmarks
  const fetchBookmarks = async () => {
    setLoading(true);

    const { data } = await supabase
      .from("bookmarks")
      .select("*")
      .order("created_at", { ascending: false });

    setBookmarks(data || []);
    setLoading(false);
  };

  // ✅ Auth Listener
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser(data.user);
        fetchBookmarks();
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setUser(session.user);
          fetchBookmarks();
        } else {
          setUser(null);
          setBookmarks([]);
        }
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  // ✅ Realtime Sync
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("realtime-bookmarks")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookmarks" },
        () => fetchBookmarks()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // ✅ Add bookmark
  const addBookmark = async () => {
    if (!title || !url) return showToast("⚠ Fill all fields!");

    setLoading(true);

    await supabase.from("bookmarks").insert([
      {
        title,
        url,
        user_id: user.id,
      },
    ]);

    setTitle("");
    setUrl("");
    setLoading(false);

    showToast("✨ Bookmark Added!");
  };

  // ✅ Delete bookmark
  const deleteBookmark = async (id: string) => {
    setLoading(true);

    await supabase.from("bookmarks").delete().eq("id", id);

    setLoading(false);
    showToast("🗑 Bookmark Deleted!");
  };

  // ✅ Login
  const loginWithGoogle = async () => {
    await supabase.auth.signInWithOAuth({ provider: "google" });
  };

  // ✅ Logout
  const logout = async () => {
    await supabase.auth.signOut();
    showToast("👋 Logged out!");
  };

  // 🔍 Search filter
  const filteredBookmarks = bookmarks.filter((bm) =>
    bm.title.toLowerCase().includes(search.toLowerCase())
  );

  // 🎨 Theme Colors (Raindrop Style)
  const bg = darkMode
    ? "bg-gradient-to-br from-black via-gray-900 to-zinc-950"
    : "bg-gradient-to-br from-indigo-200 via-white to-pink-100";

  const card = darkMode
    ? "bg-white/5 border-white/10"
    : "bg-white/60 border-gray-200";

  const input =
    "w-full px-4 py-3 rounded-xl border outline-none focus:ring-2 transition";

  return (
    <main className={`min-h-screen ${bg} flex justify-center px-6 py-10`}>
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 bg-black text-white px-5 py-3 rounded-xl shadow-xl">
          {toast}
        </div>
      )}

      {/* Main Container */}
      <div className="w-full max-w-4xl">
        {/* Header */}
        <header
          className={`flex justify-between items-center mb-10 px-6 py-4 rounded-2xl shadow-lg backdrop-blur-xl border ${card}`}
        >
          <h1 className="text-3xl font-extrabold tracking-tight">
            Smart Bookmark 🔖
          </h1>

          <div className="flex gap-3 items-center">
            {/* Dark mode toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="px-4 py-2 rounded-xl bg-black/10 hover:bg-black/20 transition"
            >
              {darkMode ? "☀ Light" : "🌙 Dark"}
            </button>

            {/* Logout */}
            {user && (
              <button
                onClick={logout}
                className="px-4 py-2 rounded-xl bg-red-500 text-white hover:bg-red-600 transition"
              >
                Logout
              </button>
            )}
          </div>
        </header>

        {/* Login Screen */}
        {!user ? (
          <div className="text-center mt-20">
            <h2 className="text-4xl font-bold mb-4">
              Welcome to Smart Bookmark ✨
            </h2>
            <p className="text-gray-600 mb-8">
              A bookmark manager with realtime sync.
            </p>

            <button
              onClick={loginWithGoogle}
              className="px-8 py-4 rounded-xl bg-black text-white font-semibold hover:opacity-90"
            >
              Sign in with Google
            </button>
          </div>
        ) : (
          <>
            {/* Add Bookmark Form */}
            <section
              className={`p-6 rounded-2xl shadow-md backdrop-blur-xl border mb-8 ${card}`}
            >
              <h2 className="text-xl font-bold mb-4">
                Add New Bookmark
              </h2>

              <div className="grid md:grid-cols-2 gap-4">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title"
                  className={`${input} ${
                    darkMode
                      ? "bg-gray-900 text-white border-gray-700"
                      : "bg-white text-black"
                  }`}
                />

                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="URL"
                  className={`${input} ${
                    darkMode
                      ? "bg-gray-900 text-white border-gray-700"
                      : "bg-white text-black"
                  }`}
                />
              </div>

              <button
                onClick={addBookmark}
                className="mt-5 w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition"
              >
                + Add Bookmark
              </button>
            </section>

            {/* Search */}
            <div className="relative mb-8">
              <span className="absolute left-4 top-3 text-gray-400">
                🔍
              </span>

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bookmarks..."
                className={`${input} pl-12 ${
                  darkMode
                    ? "bg-gray-900 text-white border-gray-700"
                    : "bg-white text-black"
                }`}
              />
            </div>

            {/* Loading Skeleton */}
            {loading && (
              <div className="space-y-4 animate-pulse">
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className="h-20 rounded-2xl bg-gray-300/40"
                  ></div>
                ))}
              </div>
            )}

            {/* Bookmark Grid */}
            <section className="grid md:grid-cols-2 gap-5">
              {filteredBookmarks.map((bm) => {
                const favicon = getFavicon(bm.url);

                return (
                  <div
                    key={bm.id}
                    className={`flex items-start gap-4 p-5 rounded-2xl shadow-md hover:shadow-xl transition border backdrop-blur-xl ${card}`}
                  >
                    {/* favicon */}
                    {favicon && (
                      <img
                        src={favicon}
                        alt="icon"
                        className="w-10 h-10 rounded-xl"
                      />
                    )}

                    {/* info */}
                    <div className="flex-1">
                      <a
                        href={bm.url}
                        target="_blank"
                        className="text-lg font-bold text-indigo-700 hover:underline"
                      >
                        {bm.title}
                      </a>

                      <p className="text-sm text-gray-500 mt-1">
                        {bm.url}
                      </p>
                    </div>

                    {/* delete */}
                    <button
                      onClick={() => deleteBookmark(bm.id)}
                      className="text-gray-400 hover:text-red-500 text-xl"
                    >
                      ✖
                    </button>
                  </div>
                );
              })}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
