"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { STUDY_LIBRARY } from "./studyData";

const APP_PIN = "1111";
const STORAGE_KEY = "class11:unlocked";

const unlockListeners = new Set();

function emitUnlockChange() {
  unlockListeners.forEach((listener) => listener());
}

function subscribeToUnlockChanges(listener) {
  unlockListeners.add(listener);
  if (typeof window === "undefined") {
    return () => unlockListeners.delete(listener);
  }
  const handleStorage = (event) => {
    if (event.key === STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    unlockListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getUnlockSnapshot() {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getUnlockServerSnapshot() {
  return false;
}

function clampPin(value) {
  return value.replace(/[^\d]/g, "").slice(0, 4);
}

function CardButton({ title, subtitle, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-2xl border border-black/10 bg-white px-4 py-4 text-left transition hover:bg-black/[.03] active:bg-black/[.05] dark:border-white/15 dark:bg-black dark:hover:bg-white/[.06]"
    >
      <div className="text-base font-semibold leading-6 text-black dark:text-zinc-50">
        {title}
      </div>
      {subtitle ? (
        <div className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {subtitle}
        </div>
      ) : null}
    </button>
  );
}

export default function Home() {
  const unlocked = useSyncExternalStore(
    subscribeToUnlockChanges,
    getUnlockSnapshot,
    getUnlockServerSnapshot,
  );
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");

  const [subjectId, setSubjectId] = useState(null);
  const [bookId, setBookId] = useState(null);
  const [chapterId, setChapterId] = useState(null);

  const subject = useMemo(
    () => STUDY_LIBRARY.find((s) => s.id === subjectId) ?? null,
    [subjectId],
  );

  const book = useMemo(() => {
    if (!subject) return null;
    return subject.books.find((b) => b.id === bookId) ?? null;
  }, [subject, bookId]);

  const chapter = useMemo(() => {
    if (!book) return null;
    return book.chapters.find((c) => c.id === chapterId) ?? null;
  }, [book, chapterId]);

  function lockApp() {
    window.localStorage.removeItem(STORAGE_KEY);
    emitUnlockChange();
    setPin("");
    setPinError("");
    setSubjectId(null);
    setBookId(null);
    setChapterId(null);
  }

  function handleUnlock() {
    if (pin === APP_PIN) {
      window.localStorage.setItem(STORAGE_KEY, "1");
      emitUnlockChange();
      setPinError("");
      return;
    }
    setPinError("Wrong PIN");
  }

  function goBack() {
    if (chapterId) {
      setChapterId(null);
      return;
    }
    if (bookId) {
      setBookId(null);
      return;
    }
    if (subjectId) {
      setSubjectId(null);
    }
  }

  const breadcrumb = [
    subject ? subject.title : null,
    book ? book.title : null,
    chapter ? chapter.title : null,
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-black dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-8 sm:py-14">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Class 11 Study
            </h1>
            <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {breadcrumb.length
                ? breadcrumb.join(" / ")
                : unlocked
                  ? "Subjects"
                  : "Unlock with PIN"}
            </div>
          </div>
          {unlocked ? (
            <button
              type="button"
              onClick={lockApp}
              className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-medium transition hover:bg-black/[.03] active:bg-black/[.05] dark:border-white/15 dark:bg-black dark:hover:bg-white/[.06]"
            >
              Lock
            </button>
          ) : null}
        </div>

        {!unlocked ? (
          <div className="rounded-3xl border border-black/10 bg-white p-6 dark:border-white/15 dark:bg-black">
            <div className="text-lg font-semibold">Enter PIN</div>
            <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              PIN sahi hoga tab subjects open honge.
            </div>

            <div className="mt-5 flex flex-col gap-3">
              <input
                value={pin}
                onChange={(e) => {
                  setPin(clampPin(e.target.value));
                  setPinError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleUnlock();
                }}
                type="password"
                inputMode="numeric"
                pattern="\d*"
                placeholder="Enter PIN"
                className="h-12 w-full rounded-2xl border border-black/10 bg-white px-4 text-base outline-none focus:border-black/40 dark:border-white/15 dark:bg-black dark:focus:border-white/40"
              />
              {pinError ? (
                <div className="text-sm font-medium text-red-600">
                  {pinError}
                </div>
              ) : null}
              <button
                type="button"
                onClick={handleUnlock}
                className="h-12 w-full rounded-2xl bg-foreground px-5 text-base font-medium text-background transition hover:bg-[#383838] dark:hover:bg-[#ccc]"
              >
                Unlock
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={goBack}
                disabled={!subjectId}
                className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-medium transition enabled:hover:bg-black/[.03] enabled:active:bg-black/[.05] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-black dark:enabled:hover:bg-white/[.06]"
              >
                Back
              </button>
              <div className="text-sm text-zinc-600 dark:text-zinc-400">
                {chapter
                  ? "Notes + YouTube"
                  : book
                    ? "Chapters"
                    : subject
                      ? "Books"
                      : "Subjects"}
              </div>
            </div>

            {!subject ? (
              <div className="grid gap-3">
                {STUDY_LIBRARY.map((s) => (
                  <CardButton
                    key={s.id}
                    title={s.title}
                    subtitle={`${s.books.length} book(s)`}
                    onClick={() => setSubjectId(s.id)}
                  />
                ))}
              </div>
            ) : !book ? (
              <div className="grid gap-3">
                {subject.books.map((b) => (
                  <CardButton
                    key={b.id}
                    title={b.title}
                    subtitle={`${b.chapters.length} chapter(s)`}
                    onClick={() => setBookId(b.id)}
                  />
                ))}
              </div>
            ) : !chapter ? (
              <div className="grid gap-3">
                {book.chapters.map((c) => (
                  <CardButton
                    key={c.id}
                    title={c.title}
                    subtitle="Open notes"
                    onClick={() => setChapterId(c.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-black/10 bg-white p-6 dark:border-white/15 dark:bg-black">
                <div className="text-xl font-semibold">{chapter.title}</div>

                <div className="mt-4 overflow-x-auto whitespace-pre font-mono text-base leading-7 text-zinc-800 dark:text-zinc-200">
                  {chapter.notes}
                </div>

                {chapter.youtube?.length ? (
                  <div className="mt-6">
                    <div className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">
                      YouTube references
                    </div>
                    <div className="mt-2 grid gap-2">
                      {chapter.youtube.map((yt) => (
                        <a
                          key={yt.url}
                          href={yt.url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-medium transition hover:bg-black/[.03] active:bg-black/[.05] dark:border-white/15 dark:bg-black dark:hover:bg-white/[.06]"
                        >
                          {yt.title}
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
