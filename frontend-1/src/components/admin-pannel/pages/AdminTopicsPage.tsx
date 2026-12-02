import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Globe,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Panel, StatusPill } from "@/components/dashboard/ui";
import { AdminButton } from "../components/AdminButton";
import AdminConfirmDialog from "../components/AdminConfirmDialog";
import { useDocumentScrollLock } from "../components/useDocumentScrollLock";
import {
  createAdminTopic,
  deleteAdminTopic,
  fetchAdminEvents,
  fetchAdminTopics,
  updateAdminTopic,
  type AdminEventItem,
  type AdminTopicItem,
} from "../adminService";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminTopicsPage() {
  const [topics, setTopics] = useState<AdminTopicItem[]>([]);
  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [eventFilter, setEventFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "DRAFT" | "PUBLISHED">("ALL");
  const [search, setSearch] = useState("");

  const [modal, setModal] = useState<{
    mode: "create" | "edit";
    topic?: AdminTopicItem;
  } | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    run: () => Promise<void>;
  } | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    Promise.all([
      fetchAdminTopics(
        {
          eventId: eventFilter || undefined,
          status: statusFilter,
          search: search || undefined,
        },
        controller.signal,
      ),
      fetchAdminEvents({}, controller.signal).catch(() => ({ results: [] as AdminEventItem[] })),
    ])
      .then(([topicsRes, evRes]) => {
        if (cancelled) return;
        setTopics(topicsRes.results);
        setEvents(evRes.results);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Failed to load debate topics.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [eventFilter, statusFilter, search, refreshKey]);

  const handleTogglePublish = async (topic: AdminTopicItem) => {
    setNotice(null);
    setError(null);
    const nextStatus = topic.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      await updateAdminTopic(topic.id, { status: nextStatus });
      setNotice(
        `Topic "${topic.title}" is now ${nextStatus === "PUBLISHED" ? "published" : "a draft"}.`,
      );
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update topic status.");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Competition curriculum
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Topic Management
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Create, publish, scope to events or global use, and link debate motions to competition rounds.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AdminButton variant="secondary" size="lg" onClick={refresh}>
            <RefreshCw className="h-4 w-4 text-[#ff4500]" />
            Refresh
          </AdminButton>
          <AdminButton
            variant="primary"
            size="lg"
            accentDot
            onClick={() => setModal({ mode: "create" })}
          >
            <Plus className="h-4 w-4" />
            New Topic
          </AdminButton>
        </div>
      </header>

      {notice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="rounded p-1 hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#ba1a1a]/25 bg-[#ffdad6]/50 px-4 py-3 text-sm font-medium text-[#410002]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#ba1a1a]" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="rounded p-1 hover:bg-white/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <Panel
        title="Debate Topics"
        subtitle="Topics can be global or bound to a specific event, then assigned to rounds"
        action={`${topics.length} topics`}
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#817f79]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or description…"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] pr-3 pl-9 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </div>
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            aria-label="Filter by event scope"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716]"
          >
            <option value="">All Scopes &amp; Events</option>
            <option value="global">Global Topics Only</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | "DRAFT" | "PUBLISHED")
            }
            aria-label="Filter by publication status"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="DRAFT">DRAFT</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading topics…
          </div>
        ) : topics.length === 0 ? (
          <div className="py-10 text-center">
            <BookOpen className="mx-auto h-6 w-6 text-[#ff4500]" />
            <p className="mt-2 mb-0 text-xs text-[#817f79]">
              No debate topics match the current filters.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {topics.map((topic) => (
              <div
                key={topic.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="m-0 text-base font-bold tracking-tight text-[#161716]">
                      {topic.title}
                    </h3>
                    <StatusPill
                      label={topic.status}
                      tone={topic.status === "PUBLISHED" ? "success" : "warning"}
                    />
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#eae9e5] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#161716]/75">
                      {topic.event_title ? (
                        topic.event_title
                      ) : (
                        <>
                          <Globe className="h-3 w-3" /> Global
                        </>
                      )}
                    </span>
                    <span className="font-mono text-[11px] text-[#817f79]">
                      {topic.rounds_count} round(s)
                    </span>
                  </div>
                  {topic.description ? (
                    <p className="m-0 text-sm text-[#817f79]">{topic.description}</p>
                  ) : null}
                  <p className="m-0 font-mono text-[11px] text-[#817f79]">
                    Created by {topic.created_by_name ?? "Administrator"} ·{" "}
                    {topic.published_at
                      ? `Published ${formatDate(topic.published_at)}`
                      : `Updated ${formatDate(topic.updated_at)}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <AdminButton
                    variant={topic.status === "PUBLISHED" ? "outline" : "approve"}
                    size="sm"
                    onClick={() => handleTogglePublish(topic)}
                  >
                    {topic.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                  </AdminButton>
                  <AdminButton
                    variant="outline"
                    size="sm"
                    onClick={() => setModal({ mode: "edit", topic })}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </AdminButton>
                  <AdminButton
                    variant="destructive"
                    size="sm"
                    onClick={() =>
                      setConfirmState({
                        title: `Delete topic "${topic.title}"?`,
                        description:
                          topic.rounds_count > 0
                            ? "Topics assigned to rounds cannot be deleted until unlinked from those rounds."
                            : "This permanently removes the debate topic.",
                        run: async () => {
                          await deleteAdminTopic(topic.id);
                          setConfirmState(null);
                          setNotice(`Deleted topic "${topic.title}".`);
                          refresh();
                        },
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </AdminButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {modal ? (
        <TopicFormModal
          mode={modal.mode}
          topic={modal.topic}
          events={events}
          onClose={() => setModal(null)}
          onSaved={(msg) => {
            setModal(null);
            setNotice(msg);
            refresh();
          }}
        />
      ) : null}

      {confirmState ? (
        <AdminConfirmDialog
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel="Delete Topic"
          tone="danger"
          onClose={() => setConfirmState(null)}
          onConfirm={confirmState.run}
        />
      ) : null}
    </div>
  );
}

function TopicFormModal({
  mode,
  topic,
  events,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  topic?: AdminTopicItem;
  events: AdminEventItem[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  useDocumentScrollLock(true);
  const [eventId, setEventId] = useState<string>(topic?.event_id ?? "");
  const [title, setTitle] = useState(topic?.title ?? "");
  const [description, setDescription] = useState(topic?.description ?? "");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">(topic?.status ?? "DRAFT");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = {
        event_id: eventId ? eventId : null,
        title: title.trim(),
        description: description.trim() || "",
        status,
      };
      if (mode === "create") {
        await createAdminTopic(payload);
        onSaved(`Created topic "${title.trim()}".`);
      } else if (topic) {
        await updateAdminTopic(topic.id, payload);
        onSaved(`Updated topic "${title.trim()}".`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save topic.");
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161716]/70 p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "create" ? "Create Topic" : "Edit Topic"}
        data-lenis-prevent=""
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#161716]/10 pb-4">
          <h3 className="m-0 text-lg font-bold text-[#161716]">
            {mode === "create" ? "New Debate Topic" : `Edit "${topic?.title}"`}
          </h3>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="rounded p-2 text-[#161716] hover:bg-[#eae9e5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Topic Title *
            </span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. This House Would Regulate Foundation Models Under International Law"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Event Scope
              </span>
              <select
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
              >
                <option value="">Global (all events)</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Status
              </span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED")}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Motion Brief / Notes
            </span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 py-2 text-sm"
            />
          </label>

          {error ? (
            <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-[#161716]/10 pt-4">
            <AdminButton variant="outline" size="lg" disabled={busy} onClick={onClose}>
              Cancel
            </AdminButton>
            <AdminButton type="submit" variant="primary" size="lg" accentDot loading={busy}>
              {mode === "create" ? "Create Topic" : "Save Topic"}
            </AdminButton>
          </div>
        </form>
      </div>
    </div>
  );
}
