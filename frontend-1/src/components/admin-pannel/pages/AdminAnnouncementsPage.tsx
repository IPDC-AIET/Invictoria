import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Megaphone,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  X,
} from "lucide-react";
import { Panel, StatusPill } from "@/components/dashboard/ui";
import type { StatusTone } from "@/components/dashboard/types";
import { AdminButton } from "../components/AdminButton";
import { useDocumentScrollLock } from "../components/useDocumentScrollLock";
import {
  createAdminAnnouncement,
  fetchAdminAnnouncements,
  fetchAdminEvents,
  updateAdminAnnouncement,
  type AdminAnnouncementItem,
  type AdminEventItem,
  type AnnouncementAudience,
  type AnnouncementStatus,
  type PaginatedResponse,
} from "../adminService";

const PAGE_SIZE = 20;

const STATUS_TONE: Record<AnnouncementStatus, StatusTone> = {
  PUBLISHED: "success",
  DRAFT: "warning",
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminAnnouncementsPage() {
  const [pageData, setPageData] =
    useState<PaginatedResponse<AdminAnnouncementItem> | null>(null);
  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [page, setPage] = useState(1);

  const [statusFilter, setStatusFilter] = useState<"ALL" | AnnouncementStatus>("ALL");
  const [audienceFilter, setAudienceFilter] = useState<"ANY" | AnnouncementAudience>("ANY");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [modal, setModal] = useState<{
    mode: "create" | "edit";
    announcement?: AdminAnnouncementItem;
  } | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchAdminEvents({}, controller.signal)
      .then((evRes) => {
        if (!cancelled) setEvents(evRes.results);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Failed to load events.",
          );
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [refreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetchAdminAnnouncements(
      {
        page,
        status: statusFilter,
        audience: audienceFilter,
        search,
      },
      controller.signal,
    )
      .then((annRes) => {
        if (cancelled) return;
        setPageData(annRes);
      })
      .catch((err) => {
        if (!cancelled && !controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load announcements.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [page, statusFilter, audienceFilter, search, refreshKey]);

  const eventMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const ev of events) map.set(ev.id, ev.title);
    return map;
  }, [events]);

  const items = useMemo(() => pageData?.results ?? [], [pageData]);
  const hasActiveFilters =
    statusFilter !== "ALL" || audienceFilter !== "ANY" || Boolean(search.trim());

  const handleToggleStatus = async (item: AdminAnnouncementItem) => {
    const nextStatus: AnnouncementStatus =
      item.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    setBusyId(item.id);
    setError(null);
    setNotice(null);
    try {
      await updateAdminAnnouncement(item.id, { status: nextStatus });
      setNotice(
        `"${item.title}" ${nextStatus === "PUBLISHED" ? "published" : "moved to draft"}.`,
      );
      refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update announcement status.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const totalPages = pageData
    ? Math.max(1, Math.ceil(pageData.count / PAGE_SIZE))
    : 1;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff4500]">
            Broadcast &amp; updates
          </p>
          <h1 className="mt-2 mb-0 text-3xl font-bold tracking-tight text-[#161716] sm:text-4xl">
            Announcements
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[#817f79] sm:text-base">
            Draft, publish, and update competition announcements across all participants or specific events.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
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
            New Announcement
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
            className="inv-btn inv-btn--ghost inv-btn--icon"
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
            className="inv-btn inv-btn--ghost inv-btn--icon"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <Panel
        title="Platform Announcements"
        subtitle="Backed by /api/v1/admin/announcements (announcements can be drafted, published, and edited; deletion is omitted by backend policy)"
        action={`${pageData?.count ?? 0} total`}
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#817f79]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, body, or event…"
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] pr-3 pl-9 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "ALL" | AnnouncementStatus);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716] outline-none focus:border-[#ff4500]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="DRAFT">DRAFT</option>
          </select>
          <select
            value={audienceFilter}
            onChange={(e) => {
              setAudienceFilter(e.target.value as "ANY" | AnnouncementAudience);
              setPage(1);
            }}
            aria-label="Filter by audience"
            className="h-10 rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm font-medium text-[#161716] outline-none focus:border-[#ff4500]"
          >
            <option value="ANY">All Audiences</option>
            <option value="ALL">Platform-wide (ALL)</option>
            <option value="EVENT">Event-specific (EVENT)</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#817f79]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading announcements…
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center">
            <Megaphone className="mx-auto h-7 w-7 text-[#ff4500]" />
            <p className="mt-2 mb-0 text-sm font-semibold text-[#161716]">
              No announcements found
            </p>
            <p className="mt-1 mb-0 text-xs text-[#817f79]">
              {hasActiveFilters
                ? "Try clearing or adjusting your search, status, or audience filters."
                : "Create a draft or published announcement using New Announcement."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-[#161716]/10 bg-[#fafafa] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill
                        label={item.status}
                        tone={STATUS_TONE[item.status]}
                      />
                      <span className="rounded-full bg-[#eae9e5] px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#161716]">
                        {item.audience === "EVENT"
                          ? `EVENT · ${item.event_id ? (eventMap.get(item.event_id) ?? item.event_id.slice(0, 8)) : "Selected"}`
                          : "ALL PARTICIPANTS"}
                      </span>
                    </div>
                    <h3 className="m-0 mt-2 text-base font-bold tracking-tight text-[#161716]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 mb-0 whitespace-pre-wrap text-sm leading-relaxed text-[#161716]/80">
                      {item.body}
                    </p>
                    <p className="m-0 mt-2 font-mono text-[11px] text-[#817f79]">
                      Created {formatDate(item.created_at)}
                      {item.published_at
                        ? ` · Published ${formatDate(item.published_at)}`
                        : " · Not published yet"}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    <AdminButton
                      variant="outline"
                      size="sm"
                      onClick={() => setModal({ mode: "edit", announcement: item })}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </AdminButton>
                    <AdminButton
                      variant={item.status === "PUBLISHED" ? "outline" : "primary"}
                      size="sm"
                      loading={busyId === item.id}
                      onClick={() => handleToggleStatus(item)}
                    >
                      {item.status === "PUBLISHED" ? (
                        "Unpublish"
                      ) : (
                        <>
                          <Send className="h-3.5 w-3.5" />
                          Publish
                        </>
                      )}
                    </AdminButton>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#161716]/10 pt-4">
          <span className="font-mono text-[11px] text-[#817f79]">
            {pageData?.count ?? 0} total · page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <AdminButton
              variant="outline"
              size="md"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </AdminButton>
            <AdminButton
              variant="outline"
              size="md"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              Next <ChevronRight className="h-4 w-4" />
            </AdminButton>
          </div>
        </div>
      </Panel>

      {modal ? (
        <AnnouncementFormModal
          mode={modal.mode}
          announcement={modal.announcement}
          events={events}
          onClose={() => setModal(null)}
          onSaved={(msg) => {
            setModal(null);
            setNotice(msg);
            refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function AnnouncementFormModal({
  mode,
  announcement,
  events,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  announcement?: AdminAnnouncementItem;
  events: AdminEventItem[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  useDocumentScrollLock(true);
  const [title, setTitle] = useState(announcement?.title ?? "");
  const [body, setBody] = useState(announcement?.body ?? "");
  const [status, setStatus] = useState<AnnouncementStatus>(
    announcement?.status ?? "DRAFT",
  );
  const [audience, setAudience] = useState<AnnouncementAudience>(
    announcement?.audience ?? "ALL",
  );
  const [eventId, setEventId] = useState(announcement?.event_id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!body.trim()) {
      setError("Announcement body is required.");
      return;
    }
    if (audience === "EVENT" && !eventId) {
      setError("Select an event when targeting an event-specific audience.");
      return;
    }

    setBusy(true);
    try {
      const payload = {
        title: title.trim(),
        body: body.trim(),
        status,
        audience,
        event_id: audience === "EVENT" ? eventId : null,
      };
      if (mode === "create") {
        await createAdminAnnouncement(payload);
        onSaved(`Created announcement "${title.trim()}".`);
      } else if (announcement) {
        await updateAdminAnnouncement(announcement.id, payload);
        onSaved(`Updated announcement "${title.trim()}".`);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save announcement.",
      );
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
        aria-label={mode === "create" ? "New Announcement" : "Edit Announcement"}
        data-lenis-prevent=""
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-[#161716]/10 bg-[#fefcf6] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#161716]/10 pb-3">
          <h2 className="m-0 text-lg font-bold tracking-tight text-[#161716]">
            {mode === "create" ? "New Announcement" : "Edit Announcement"}
          </h2>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="inv-btn inv-btn--ghost inv-btn--icon"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Title *
            </span>
            <input
              required
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#161716]">
              Message *
            </span>
            <textarea
              required
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 py-2 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Status
              </span>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as AnnouncementStatus)
                }
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Audience
              </span>
              <select
                value={audience}
                onChange={(e) =>
                  setAudience(e.target.value as AnnouncementAudience)
                }
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              >
                <option value="ALL">ALL (Platform-wide)</option>
                <option value="EVENT">EVENT (Specific event)</option>
              </select>
            </label>
          </div>

          {audience === "EVENT" ? (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#161716]">
                Target Event *
              </span>
              <select
                required
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className="h-10 w-full rounded border border-[#161716]/15 bg-[#fafafa] px-3 text-sm text-[#161716] outline-none focus:border-[#ff4500]"
              >
                <option value="">Select event…</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {error ? (
            <p role="alert" className="m-0 text-xs font-semibold text-[#ba1a1a]">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 border-t border-[#161716]/10 pt-4">
            <AdminButton variant="outline" size="lg" disabled={busy} onClick={onClose}>
              Cancel
            </AdminButton>
            <AdminButton type="submit" variant="primary" size="lg" accentDot loading={busy}>
              {mode === "create" ? "Create Announcement" : "Save Changes"}
            </AdminButton>
          </div>
        </form>
      </div>
    </div>
  );
}
