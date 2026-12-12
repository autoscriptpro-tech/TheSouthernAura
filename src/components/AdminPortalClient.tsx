"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  KeyRound,
  LogOut,
  Menu,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
  ClipboardList,
} from "lucide-react";
import QrScanner from "./QrScanner";
import IdCard from "./IdCard";

interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "EVENT_ADMIN";
}

interface AdminEvent {
  id: number;
  slug: string;
  name: string;
  date: string;
  time: string;
  venue: string;
  location: string;
  gmapLink: string;
  description: string;
  maxMembers: number;
  registrationOpen: boolean;
  approvedCount: number;
  registeredCount: number;
  attendedCount: number;
}

interface AttendanceRow {
  id: number;
  qrToken: string;
  instaUsername: string;
  instaLink: string;
  fullNameAadhaar: string;
  whatsappNumber: string;
  isAttended: boolean;
  attendedAt: string | null;
  createdAt: string;
  bankAccountNo?: string;
  accountHolderName?: string;
  ifscCode?: string;
  branchName?: string;
}

interface ManagedAdmin {
  id: number;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "EVENT_ADMIN";
  assignedEventIds: number[];
}

export default function AdminPortalClient({
  initialAdmin,
}: {
  initialAdmin: AdminUser | null;
}) {
  const [admin, setAdmin] = useState<AdminUser | null>(initialAdmin);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [activeSection, setActiveSection] = useState<
    "dashboard" | "scanner" | "approved" | "events" | "users"
  >("dashboard");

  // Live attendance state
  const [stats, setStats] = useState({
    approvedCount: 0,
    registeredCount: 0,
    attendedCount: 0,
    maxMembers: 300,
  });
  const [registrations, setRegistrations] = useState<AttendanceRow[]>([]);
  const [notRegisteredUsernames, setNotRegisteredUsernames] = useState<
    string[]
  >([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "attended" | "pending" | "not_registered"
  >("all");

  // View Pass modal state
  const [viewingPassRow, setViewingPassRow] = useState<AttendanceRow | null>(
    null
  );

  // Change password modal state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPw, setSavingPw] = useState(false);
  const [pwMessage, setPwMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Approved list paste state
  const [approvedText, setApprovedText] = useState("");
  const [uploadingApproved, setUploadingApproved] = useState(false);
  const [approvedResult, setApprovedResult] = useState<string | null>(null);
  const [approvedList, setApprovedList] = useState<
    { id: number; instaUsername: string; createdAt: string }[]
  >([]);
  const [approvedSearch, setApprovedSearch] = useState("");

  // Edit member modal state
  const [editingMember, setEditingMember] = useState<AttendanceRow | null>(null);
  const [memberForm, setMemberForm] = useState({
    fullNameAadhaar: "",
    instaLink: "",
    whatsappNumber: "",
    accountHolderName: "",
    bankAccountNo: "",
    ifscCode: "",
    branchName: "",
    isAttended: false,
  });
  const [savingMember, setSavingMember] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);

  // Create/Edit event state
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [evForm, setEvForm] = useState({
    name: "",
    date: "",
    time: "12:00 PM IST",
    venue: "",
    location: "",
    gmapLink: "",
    description: "",
    maxMembers: 300,
    registrationOpen: true,
  });
  const [savingEvent, setSavingEvent] = useState(false);
  const [eventMessage, setEventMessage] = useState<string | null>(null);

  // Admin Users state
  const [managedUsers, setManagedUsers] = useState<ManagedAdmin[]>([]);
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    eventIds: [] as number[],
  });
  const [savingUser, setSavingUser] = useState(false);
  const [userMessage, setUserMessage] = useState<string | null>(null);

  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isSuperAdmin = admin?.role === "SUPER_ADMIN";

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  const loadEvents = useCallback(async () => {
    const res = await fetch("/api/admin/events");
    if (!res.ok) return;
    const data = await res.json();
    const list: AdminEvent[] = data.events || [];
    setEvents(list);
    setSelectedEventId((prev) => {
      if (prev && list.some((e) => e.id === prev)) return prev;
      return list[0]?.id ?? null;
    });
  }, []);

  const loadAttendance = useCallback(async () => {
    if (!selectedEventId) return;
    const res = await fetch(`/api/admin/events/${selectedEventId}/attendance`);
    if (!res.ok) return;
    const data = await res.json();
    if (data.stats) setStats(data.stats);
    if (data.registrations) setRegistrations(data.registrations);
    if (Array.isArray(data.notRegisteredUsernames)) {
      setNotRegisteredUsernames(data.notRegisteredUsernames);
    }
  }, [selectedEventId]);

  const loadUsers = useCallback(async () => {
    if (!isSuperAdmin) return;
    const res = await fetch("/api/admin/users");
    if (!res.ok) return;
    const data = await res.json();
    setManagedUsers(data.users || []);
  }, [isSuperAdmin]);

  const loadApprovedMembers = useCallback(async () => {
    if (!isSuperAdmin || !selectedEventId) return;
    const res = await fetch(`/api/admin/events/${selectedEventId}/approved`);
    if (!res.ok) return;
    const data = await res.json();
    setApprovedList(data.members || []);
  }, [isSuperAdmin, selectedEventId]);

  useEffect(() => {
    if (!admin) return;
    loadEvents();
    if (admin.role === "EVENT_ADMIN") {
      setActiveSection("scanner");
    }
    if (admin.role === "SUPER_ADMIN") {
      loadUsers();
    }
  }, [admin, loadEvents, loadUsers]);

  // Auto-refresh live attendance every 5 seconds
  useEffect(() => {
    if (!admin || !selectedEventId) return;
    loadAttendance();
    if (isSuperAdmin) loadApprovedMembers();
    const interval = setInterval(() => {
      loadAttendance();
      loadEvents();
    }, 5000);
    return () => clearInterval(interval);
  }, [admin, selectedEventId, isSuperAdmin, loadAttendance, loadEvents, loadApprovedMembers]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Login failed.");
        return;
      }
      setAdmin(data.admin);
    } catch {
      setLoginError("Network error during login.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAdmin(null);
    setEvents([]);
    setSelectedEventId(null);
  }

  async function handlePasteApproved(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEventId) return;
    setUploadingApproved(true);
    setApprovedResult(null);
    try {
      const res = await fetch(`/api/admin/events/${selectedEventId}/approved`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: approvedText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApprovedResult(data.error || "Failed to add approved members.");
        return;
      }
      setApprovedResult(
        `Added ${data.addedCount} new influencers. Skipped ${data.skippedDuplicates} duplicates.${
          data.invalidCount ? ` (${data.invalidCount} invalid lines ignored)` : ""
        }`
      );
      setApprovedText("");
      loadEvents();
      loadAttendance();
      loadApprovedMembers();
    } catch {
      setApprovedResult("Network error while uploading list.");
    } finally {
      setUploadingApproved(false);
    }
  }

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    setSavingEvent(true);
    setEventMessage(null);
    try {
      const url = editingEventId
        ? `/api/admin/events/${editingEventId}`
        : "/api/admin/events";
      const method = editingEventId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(evForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setEventMessage(data.error || "Failed to save event.");
        return;
      }
      setEventMessage(
        editingEventId
          ? "Event updated successfully!"
          : `Event created! Public URL: /event/${data.event.slug}`
      );
      setEditingEventId(null);
      setEvForm({
        name: "",
        date: "",
        time: "12:00 PM IST",
        venue: "",
        location: "",
        gmapLink: "",
        description: "",
        maxMembers: 300,
        registrationOpen: true,
      });
      await loadEvents();
      if (data.event?.id) setSelectedEventId(data.event.id);
    } catch {
      setEventMessage("Network error while saving event.");
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSavingUser(true);
    setUserMessage(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newUser,
          role: "EVENT_ADMIN",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUserMessage(data.error || "Failed to create Event Admin.");
        return;
      }
      setUserMessage(`Created Event Admin: ${data.user.email}`);
      setNewUser({ name: "", email: "", password: "", eventIds: [] });
      loadUsers();
    } catch {
      setUserMessage("Network error while creating user.");
    } finally {
      setSavingUser(false);
    }
  }

  async function toggleUserEventAssignment(
    userId: number,
    eventId: number,
    currentIds: number[]
  ) {
    const nextIds = currentIds.includes(eventId)
      ? currentIds.filter((id) => id !== eventId)
      : [...currentIds, eventId];

    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventIds: nextIds }),
    });
    if (res.ok) {
      loadUsers();
    }
  }

  async function handleDeleteEvent(ev: AdminEvent) {
    if (
      !window.confirm(
        `Delete "${ev.name}"? This will permanently remove the event, its approved list, and all registrations.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/events/${ev.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (editingEventId === ev.id) {
        setEditingEventId(null);
      }
      if (selectedEventId === ev.id) {
        setSelectedEventId(null);
      }
      setEventMessage(`Deleted event: ${ev.name}`);
      await loadEvents();
    } else {
      const data = await res.json().catch(() => ({}));
      setEventMessage(data.error || "Failed to delete event.");
    }
  }

  function startEditingEvent(ev: AdminEvent) {
    setEditingEventId(ev.id);
    setEventMessage(null);
    setEvForm({
      name: ev.name,
      date: ev.date,
      time: ev.time,
      venue: ev.venue,
      location: ev.location,
      gmapLink: ev.gmapLink,
      description: ev.description,
      maxMembers: ev.maxMembers,
      registrationOpen: ev.registrationOpen,
    });
    setActiveSection("events");
  }

  function openEditMember(row: AttendanceRow) {
    setEditingMember(row);
    setMemberError(null);
    setMemberForm({
      fullNameAadhaar: row.fullNameAadhaar,
      instaLink: row.instaLink || `@${row.instaUsername}`,
      whatsappNumber: row.whatsappNumber,
      accountHolderName: row.accountHolderName || "",
      bankAccountNo: row.bankAccountNo || "",
      ifscCode: row.ifscCode || "",
      branchName: row.branchName || "",
      isAttended: row.isAttended,
    });
  }

  async function handleSaveMember(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEventId || !editingMember) return;
    setSavingMember(true);
    setMemberError(null);
    try {
      const res = await fetch(
        `/api/admin/events/${selectedEventId}/registrations/${editingMember.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(memberForm),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setMemberError(data.error || "Failed to update member details.");
        return;
      }
      setEditingMember(null);
      loadAttendance();
      loadEvents();
    } catch {
      setMemberError("Network error while updating member.");
    } finally {
      setSavingMember(false);
    }
  }

  async function handleDeleteMember(row: AttendanceRow) {
    if (!selectedEventId) return;
    if (
      !window.confirm(
        `Delete registration for ${row.fullNameAadhaar} (@${row.instaUsername})? They will be able to re-register if still on the approved list.`
      )
    ) {
      return;
    }
    const res = await fetch(
      `/api/admin/events/${selectedEventId}/registrations/${row.id}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      loadAttendance();
      loadEvents();
    }
  }

  async function handleDeleteApprovedMember(memberId: number, username: string) {
    if (!selectedEventId) return;
    if (!window.confirm(`Remove @${username} from the approved list?`)) return;
    const res = await fetch(
      `/api/admin/events/${selectedEventId}/approved?memberId=${memberId}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      loadApprovedMembers();
      loadEvents();
      loadAttendance();
    }
  }

  function copyPublicUrl(slug: string) {
    const url = `${window.location.origin}/event/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMessage(null);
    if (pwForm.newPassword.length < 6) {
      setPwMessage({
        type: "error",
        text: "New password must be at least 6 characters.",
      });
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMessage({
        type: "error",
        text: "New passwords do not match.",
      });
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwMessage({
          type: "error",
          text: data.error || "Failed to update password.",
        });
        return;
      }
      setPwMessage({
        type: "success",
        text: "Password updated successfully!",
      });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch {
      setPwMessage({
        type: "error",
        text: "Network error while changing password.",
      });
    } finally {
      setSavingPw(false);
    }
  }

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((r) => {
      if (statusFilter === "attended" && !r.isAttended) return false;
      if (statusFilter === "pending" && r.isAttended) return false;
      if (!q) return true;
      return (
        r.fullNameAadhaar.toLowerCase().includes(q) ||
        r.instaUsername.toLowerCase().includes(q) ||
        r.whatsappNumber.toLowerCase().includes(q)
      );
    });
  }, [registrations, searchQuery, statusFilter]);

  const filteredNotRegistered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return notRegisteredUsernames;
    return notRegisteredUsernames.filter((u) => u.toLowerCase().includes(q));
  }, [notRegisteredUsernames, searchQuery]);

  // LOGIN SCREEN
  if (!admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070709] px-4">
        <div className="aura-glass w-full max-w-md rounded-3xl p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <img
              src="/brand_logo.png"
              alt="THE SOUTHERN AURA"
              className="mb-3 h-14 w-14 rounded-2xl border border-red-600/40 bg-black object-contain p-1"
            />
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-wide text-white">
              THE SOUTHERN <span className="text-red-500">AURA</span>
            </h1>
            <p className="mt-1 text-xs font-semibold tracking-widest text-zinc-400 uppercase">
              Admin & Scanner Portal
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-300 uppercase">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@thesouthernaura.com"
                className="w-full rounded-xl border border-zinc-800 bg-black/70 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-300 uppercase">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-zinc-800 bg-black/70 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
              />
            </div>

            {loginError && (
              <p className="rounded-xl border border-red-500/40 bg-red-950/40 px-3.5 py-2.5 text-sm text-red-200">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-gradient-to-r from-red-600 to-red-700 py-3 text-sm font-bold text-white shadow-lg shadow-red-600/25 transition hover:from-red-500 hover:to-red-600 disabled:opacity-50 cursor-pointer"
            >
              {loggingIn ? "Signing In..." : "Sign In to Admin Portal"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="text-xs font-semibold text-zinc-400 hover:text-white"
            >
              ← Back to Open Event Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: {
    id: "scanner" | "dashboard" | "approved" | "events" | "users";
    label: string;
    icon: typeof QrCode;
    superAdminOnly?: boolean;
  }[] = [
    { id: "scanner", label: "QR Scanner", icon: QrCode },
    { id: "dashboard", label: "Live Attendance", icon: Users },
    {
      id: "approved",
      label: "Approved List",
      icon: ClipboardList,
      superAdminOnly: true,
    },
    {
      id: "events",
      label: "Create / Edit Event",
      icon: Plus,
      superAdminOnly: true,
    },
    {
      id: "users",
      label: "Event Admins",
      icon: Shield,
      superAdminOnly: true,
    },
  ];

  const visibleNavItems = navItems.filter(
    (item) => !item.superAdminOnly || isSuperAdmin
  );

  return (
    <div className="min-h-screen bg-[#070709] text-white lg:flex">
      {/* Mobile Slide-Over Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Panel */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-red-900/30 bg-[#0a0a0e] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="flex items-center justify-between border-b border-red-900/30 px-4 py-4">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/brand_logo.png"
              alt="THE SOUTHERN AURA"
              className="h-9 w-9 shrink-0 rounded-lg border border-red-600/40 bg-black object-contain p-0.5"
            />
            <div className="min-w-0">
              <span className="block truncate font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-white">
                THE SOUTHERN <span className="text-red-500">AURA</span>
              </span>
              <span className="mt-0.5 inline-block rounded-full border border-red-500/40 bg-red-600/15 px-2 py-0.5 text-[10px] font-bold text-red-300">
                {admin.role === "SUPER_ADMIN" ? "SUPER ADMIN" : "EVENT ADMIN"}
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sidebar Navigation Menu */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          <p className="px-3 pb-1.5 text-[10px] font-bold tracking-widest text-zinc-500 uppercase">
            Menu
          </p>
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg shadow-red-600/25"
                    : "text-zinc-400 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-white" : "text-red-400"
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: User, Change Password & Logout */}
        <div className="border-t border-red-900/30 p-4 space-y-2.5">
          <div className="rounded-xl border border-zinc-800/80 bg-black/40 px-3 py-2.5">
            <p className="truncate text-xs font-bold text-white">{admin.name}</p>
            <p className="truncate text-[11px] text-zinc-400">{admin.email}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPwMessage(null);
              setShowPasswordModal(true);
              setMobileMenuOpen(false);
            }}
            className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-black/50 px-3 py-2 text-xs font-bold text-zinc-300 transition hover:border-red-500/50 hover:text-white cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5 text-red-400" />
            Change Password
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 transition hover:border-red-500/50 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (Mobile Menu Trigger + Active Event Selector) */}
        <header className="sticky top-0 z-30 border-b border-red-900/30 bg-black/85 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-red-500/50 lg:hidden cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="flex flex-1 flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                <label className="hidden text-xs font-bold tracking-wider text-zinc-400 uppercase sm:inline">
                  Event:
                </label>
                <select
                  value={selectedEventId ?? ""}
                  onChange={(e) => setSelectedEventId(Number(e.target.value))}
                  className="min-h-[40px] w-full sm:w-auto sm:max-w-xs truncate rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-base sm:text-sm font-semibold text-white focus:border-red-500 focus:outline-none"
                >
                  {events.length === 0 && (
                    <option value="">No events assigned</option>
                  )}
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name} ({ev.date})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedEvent && (
              <div className="flex w-full sm:w-auto items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyPublicUrl(selectedEvent.slug)}
                  className="inline-flex min-h-[38px] flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:border-red-500/40 hover:text-white cursor-pointer"
                >
                  {copiedSlug === selectedEvent.slug ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied Link
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-red-400" />
                      Copy Public Link
                    </>
                  )}
                </button>
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => startEditingEvent(selectedEvent)}
                    className="inline-flex min-h-[38px] flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:border-red-500/40 hover:text-white cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-red-400" />
                    Edit Event
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6">

        {/* Live Stats Bar */}
        {selectedEvent && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <div className="aura-glass rounded-2xl p-4">
              <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                Approved List
              </p>
              <p className="mt-1 text-3xl font-extrabold text-white">
                {stats.approvedCount}
              </p>
            </div>
            <div className="aura-glass rounded-2xl p-4">
              <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                Registered
              </p>
              <p className="mt-1 text-3xl font-extrabold text-red-400">
                {stats.registeredCount}
                <span className="ml-1.5 text-sm font-medium text-zinc-500">
                  / {stats.maxMembers}
                </span>
              </p>
            </div>
            <div className="aura-glass rounded-2xl p-4">
              <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                Attended (Checked In)
              </p>
              <p className="mt-1 text-3xl font-extrabold text-emerald-400">
                {stats.attendedCount}
              </p>
            </div>
            <div className="aura-glass flex items-center justify-between rounded-2xl p-4">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                  Auto-Sync
                </p>
                <p className="mt-1 text-xs text-emerald-400 font-semibold">
                  Live (every 5s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  loadAttendance();
                  loadEvents();
                }}
                className="rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-zinc-300 hover:text-white cursor-pointer"
                title="Refresh now"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* SECTION: QR SCANNER */}
        {activeSection === "scanner" && (
          <div className="aura-glass rounded-3xl p-6">
            {selectedEventId ? (
              <QrScanner
                eventId={selectedEventId}
                onScanSuccess={() => {
                  loadAttendance();
                  loadEvents();
                }}
              />
            ) : (
              <p className="text-sm text-zinc-400">
                No event selected or assigned to your account.
              </p>
            )}
          </div>
        )}

        {/* SECTION: LIVE ATTENDANCE DASHBOARD */}
        {activeSection === "dashboard" && (
          <div className="aura-glass rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, @username, or WhatsApp..."
                  className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-black/70 py-2.5 pr-4 pl-10 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
                />
              </div>

              {isSuperAdmin && selectedEventId && (
                <div className="grid grid-cols-2 sm:flex gap-2">
                  <a
                    href={`/api/admin/events/${selectedEventId}/export`}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-red-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Attended
                  </a>
                  <a
                    href={`/api/admin/events/${selectedEventId}/export?scope=all`}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-200 transition hover:bg-zinc-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export All
                  </a>
                </div>
              )}
            </div>

            {/* Participant Status Filter Pills */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {[
                { id: "all" as const, label: `All Registered (${registrations.length})` },
                {
                  id: "attended" as const,
                  label: `Attended (${registrations.filter((r) => r.isAttended).length})`,
                },
                {
                  id: "pending" as const,
                  label: `Pending Check-In (${registrations.filter((r) => !r.isAttended).length})`,
                },
                ...(isSuperAdmin
                  ? [
                      {
                        id: "not_registered" as const,
                        label: `Not Registered (${notRegisteredUsernames.length})`,
                      },
                    ]
                  : []),
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    statusFilter === pill.id
                      ? "bg-red-600 text-white"
                      : "border border-zinc-800 bg-black/50 text-zinc-400 hover:text-white"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {statusFilter === "not_registered" && isSuperAdmin ? (
              <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                {filteredNotRegistered.length === 0 ? (
                  <p className="col-span-full py-8 text-center text-sm text-zinc-500">
                    All approved influencers have registered!
                  </p>
                ) : (
                  filteredNotRegistered.map((username) => (
                    <div
                      key={username}
                      className="flex items-center justify-between rounded-xl border border-zinc-800 bg-black/50 px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-mono text-red-300">@{username}</span>
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                        Not Registered
                      </span>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <>
            {/* Mobile Card List View */}
            <div className="space-y-3 md:hidden">
              {filteredRegistrations.length === 0 ? (
                <p className="py-8 text-center text-sm text-zinc-500">
                  No registrations found.
                </p>
              ) : (
                filteredRegistrations.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-2xl border border-zinc-800 bg-black/50 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-white">
                          {row.fullNameAadhaar}
                        </p>
                        <p className="text-xs font-semibold text-red-300">
                          @{row.instaUsername}
                        </p>
                      </div>
                      {row.isAttended ? (
                        <span className="inline-flex shrink-0 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                          Attended
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-400">
                          Registered
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-zinc-300 space-y-1">
                      <p>WhatsApp: {row.whatsappNumber}</p>
                      <p className="font-mono text-red-300">
                        Pass ID: {row.qrToken.slice(0, 8).toUpperCase()}
                      </p>
                      {isSuperAdmin && (
                        <p className="font-mono text-zinc-400">
                          Bank: {row.accountHolderName} • {row.bankAccountNo} (
                          {row.ifscCode})
                        </p>
                      )}
                      {row.attendedAt && (
                        <p className="text-emerald-300/90">
                          Checked in: {new Date(row.attendedAt).toLocaleString()}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() => setViewingPassRow(row)}
                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-500/40 bg-red-600/15 px-3 py-1.5 text-xs font-bold text-red-200 hover:bg-red-600 hover:text-white cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Pass
                      </button>
                      {isSuperAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditMember(row)}
                            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-200 hover:border-red-500/50 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMember(row)}
                            className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-red-900/50 bg-red-950/40 px-3 py-1.5 text-xs font-bold text-red-400 hover:bg-red-600 hover:text-white cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                    <th className="py-3 pr-4">Influencer</th>
                    <th className="py-3 pr-4">Instagram</th>
                    <th className="py-3 pr-4">WhatsApp</th>
                    <th className="py-3 pr-4">Pass ID</th>
                    {isSuperAdmin && <th className="py-3 pr-4">Bank Details</th>}
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Check-In Time</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {filteredRegistrations.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isSuperAdmin ? 8 : 7}
                        className="py-8 text-center text-zinc-500"
                      >
                        No registrations found.
                      </td>
                    </tr>
                  ) : (
                    filteredRegistrations.map((row) => (
                      <tr key={row.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-4 font-semibold text-white">
                          {row.fullNameAadhaar}
                        </td>
                        <td className="py-3 pr-4 text-red-300">
                          @{row.instaUsername}
                        </td>
                        <td className="py-3 pr-4 text-zinc-300">
                          {row.whatsappNumber}
                        </td>
                        <td className="py-3 pr-4">
                          <span className="rounded-lg border border-red-500/30 bg-red-950/40 px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-red-200">
                            {row.qrToken.slice(0, 8).toUpperCase()}
                          </span>
                        </td>
                        {isSuperAdmin && (
                          <td className="py-3 pr-4 text-xs text-zinc-400">
                            <div>{row.accountHolderName}</div>
                            <div className="font-mono text-zinc-300">
                              {row.bankAccountNo} • {row.ifscCode}
                            </div>
                            <div>{row.branchName}</div>
                          </td>
                        )}
                        <td className="py-3 pr-4">
                          {row.isAttended ? (
                            <span className="inline-flex rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                              Attended
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-0.5 text-xs font-semibold text-zinc-400">
                              Registered
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-xs text-zinc-400">
                          {row.attendedAt
                            ? new Date(row.attendedAt).toLocaleString()
                            : "—"}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingPassRow(row)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-600/15 px-2.5 py-1.5 text-xs font-bold text-red-200 hover:bg-red-600 hover:text-white cursor-pointer"
                              title="View / Download ID Pass"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Pass
                            </button>
                            {isSuperAdmin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditMember(row)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-bold text-zinc-200 hover:border-red-500/50 hover:text-white cursor-pointer"
                                  title="Edit member details"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMember(row)}
                                  className="inline-flex items-center rounded-lg border border-red-900/50 bg-red-950/40 p-1.5 text-red-400 hover:bg-red-600 hover:text-white cursor-pointer"
                                  title="Delete registration"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
              </>
            )}
          </div>
        )}

        {/* SECTION: COPY-PASTE APPROVED LIST (SUPER ADMIN) */}
        {isSuperAdmin && activeSection === "approved" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="aura-glass rounded-3xl p-6 space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-white">
                  Copy-Paste Approved Instagram List
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Paste a single column of Instagram profile links or usernames
                  (one per line). Links are automatically normalized and
                  deduplicated with zero file storage.
                </p>
              </div>

              <form onSubmit={handlePasteApproved} className="space-y-4">
                <textarea
                  rows={10}
                  value={approvedText}
                  onChange={(e) => setApprovedText(e.target.value)}
                  placeholder={`https://www.instagram.com/_surya._003/?igsh=xyz\nhttps://instagram.com/creator_two\n@creator_three`}
                  className="w-full rounded-2xl border border-zinc-800 bg-black/70 p-4 font-mono text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
                />

                {approvedResult && (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200">
                    {approvedResult}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={uploadingApproved || !approvedText.trim() || !selectedEventId}
                  className="rounded-xl bg-red-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                >
                  {uploadingApproved
                    ? "Processing & Saving..."
                    : "Save Approved Influencers"}
                </button>
              </form>
            </div>

            <div className="aura-glass rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold text-white">
                  Approved Handles ({approvedList.length})
                </h2>
              </div>
              <input
                type="text"
                value={approvedSearch}
                onChange={(e) => setApprovedSearch(e.target.value)}
                placeholder="Filter approved @usernames..."
                className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
              />
              <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
                {approvedList
                  .filter((m) =>
                    m.instaUsername.includes(approvedSearch.trim().toLowerCase())
                  )
                  .map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl border border-zinc-800 bg-black/50 px-3.5 py-2 text-sm"
                    >
                      <span className="font-mono text-red-300">
                        @{m.instaUsername}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteApprovedMember(m.id, m.instaUsername)
                        }
                        className="rounded-lg p-1 text-zinc-400 hover:bg-red-600/20 hover:text-red-400 cursor-pointer"
                        title="Remove from approved list"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                {approvedList.length === 0 && (
                  <p className="py-6 text-center text-sm text-zinc-500">
                    No approved handles added for this event yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SECTION: CREATE / EDIT EVENTS (SUPER ADMIN) */}
        {isSuperAdmin && activeSection === "events" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="aura-glass rounded-3xl p-6">
              <h2 className="mb-4 text-xl font-extrabold text-white">
                {editingEventId ? "Edit Event" : "Create New Event"}
              </h2>
              <form onSubmit={handleSaveEvent} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    Event Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={evForm.name}
                    onChange={(e) =>
                      setEvForm({ ...evForm, name: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                      Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={evForm.date}
                      onChange={(e) =>
                        setEvForm({ ...evForm, date: e.target.value })
                      }
                      className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                      Time *
                    </label>
                    <input
                      type="text"
                      required
                      value={evForm.time}
                      onChange={(e) =>
                        setEvForm({ ...evForm, time: e.target.value })
                      }
                      placeholder="12:00 PM IST"
                      className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                      Venue *
                    </label>
                    <input
                      type="text"
                      required
                      value={evForm.venue}
                      onChange={(e) =>
                        setEvForm({ ...evForm, venue: e.target.value })
                      }
                      className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                      Location / City *
                    </label>
                    <input
                      type="text"
                      required
                      value={evForm.location}
                      onChange={(e) =>
                        setEvForm({ ...evForm, location: e.target.value })
                      }
                      className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                      Google Maps Link
                    </label>
                    <input
                      type="url"
                      value={evForm.gmapLink}
                      onChange={(e) =>
                        setEvForm({ ...evForm, gmapLink: e.target.value })
                      }
                      placeholder="https://maps.google.com/..."
                      className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                      Max Members Limit *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={evForm.maxMembers}
                      onChange={(e) =>
                        setEvForm({
                          ...evForm,
                          maxMembers: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    Description / Instructions
                  </label>
                  <textarea
                    rows={3}
                    value={evForm.description}
                    onChange={(e) =>
                      setEvForm({ ...evForm, description: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <label className="flex items-center gap-2.5 text-sm font-semibold text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={evForm.registrationOpen}
                    onChange={(e) =>
                      setEvForm({
                        ...evForm,
                        registrationOpen: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-red-600"
                  />
                  Registration Open
                </label>

                {eventMessage && (
                  <p className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2.5 text-sm text-emerald-200">
                    {eventMessage}
                  </p>
                )}

                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={savingEvent}
                    className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-bold text-white transition hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                  >
                    {savingEvent
                      ? "Saving..."
                      : editingEventId
                      ? "Update Event"
                      : "Create Event"}
                  </button>
                  {editingEventId && (
                    <button
                      type="button"
                      onClick={() => setEditingEventId(null)}
                      className="rounded-xl border border-zinc-700 px-4 py-3 text-sm font-bold text-zinc-300 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="aura-glass rounded-3xl p-6 space-y-4">
              <h2 className="text-xl font-extrabold text-white">All Events</h2>
              <div className="space-y-3">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-zinc-800 bg-black/50 p-4 flex items-start justify-between gap-3"
                  >
                    <div>
                      <h3 className="font-bold text-white">{ev.name}</h3>
                      <p className="text-xs text-zinc-400">
                        {ev.date} • {ev.time} • {ev.venue}
                      </p>
                      <p className="mt-1 font-mono text-xs text-red-400">
                        /event/{ev.slug}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEventId(ev.id);
                          setEvForm({
                            name: ev.name,
                            date: ev.date,
                            time: ev.time,
                            venue: ev.venue,
                            location: ev.location,
                            gmapLink: ev.gmapLink,
                            description: ev.description,
                            maxMembers: ev.maxMembers,
                            registrationOpen: ev.registrationOpen,
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-200 hover:border-red-500/50 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev)}
                        className="inline-flex items-center rounded-lg border border-red-900/50 bg-red-950/40 p-1.5 text-red-400 hover:bg-red-600 hover:text-white cursor-pointer"
                        title="Delete event"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SECTION: EVENT ADMIN MANAGEMENT (SUPER ADMIN) */}
        {isSuperAdmin && activeSection === "users" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="aura-glass rounded-3xl p-6">
              <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold text-white">
                <UserPlus className="h-5 w-5 text-red-500" />
                Create Event Admin
              </h2>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newUser.name}
                    onChange={(e) =>
                      setNewUser({ ...newUser, name: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={newUser.email}
                    onChange={(e) =>
                      setNewUser({ ...newUser, email: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    Password (min 6 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newUser.password}
                    onChange={(e) =>
                      setNewUser({ ...newUser, password: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold text-zinc-300 uppercase">
                    Assign Events
                  </label>
                  <div className="space-y-2 rounded-xl border border-zinc-800 bg-black/50 p-3">
                    {events.map((ev) => (
                      <label
                        key={ev.id}
                        className="flex items-center gap-2 text-sm text-zinc-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={newUser.eventIds.includes(ev.id)}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...newUser.eventIds, ev.id]
                              : newUser.eventIds.filter((id) => id !== ev.id);
                            setNewUser({ ...newUser, eventIds: next });
                          }}
                          className="accent-red-600"
                        />
                        {ev.name}
                      </label>
                    ))}
                  </div>
                </div>

                {userMessage && (
                  <p className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2.5 text-sm text-emerald-200">
                    {userMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingUser}
                  className="w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white transition hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                >
                  {savingUser ? "Creating..." : "Create Event Admin"}
                </button>
              </form>
            </div>

            <div className="aura-glass rounded-3xl p-6 space-y-4">
              <h2 className="text-xl font-extrabold text-white">
                Admin Accounts & Assignments
              </h2>
              <div className="space-y-3">
                {managedUsers.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-2xl border border-zinc-800 bg-black/50 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-white">{u.name}</p>
                        <p className="text-xs text-zinc-400">{u.email}</p>
                      </div>
                      <span className="rounded-full border border-red-500/40 bg-red-600/15 px-2.5 py-0.5 text-[10px] font-bold text-red-300">
                        {u.role}
                      </span>
                    </div>
                    {u.role === "EVENT_ADMIN" && (
                      <div className="pt-2 border-t border-zinc-800/80 space-y-1.5">
                        <p className="text-[11px] font-bold text-zinc-400 uppercase">
                          Assigned Events:
                        </p>
                        {events.map((ev) => (
                          <label
                            key={ev.id}
                            className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={u.assignedEventIds.includes(ev.id)}
                              onChange={() =>
                                toggleUserEventAssignment(
                                  u.id,
                                  ev.id,
                                  u.assignedEventIds
                                )
                              }
                              className="accent-red-600"
                            />
                            {ev.name}
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        </main>
      </div>

      {/* Edit Registered Member Modal (SuperAdmin) */}
      {isSuperAdmin && editingMember && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 sm:p-4 backdrop-blur-sm">
          <div className="aura-glass max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  Edit Member Registration
                </h3>
                <p className="text-xs text-zinc-400">
                  Update details for @{editingMember.instaUsername}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    Full Name (as per Aadhaar) *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberForm.fullNameAadhaar}
                    onChange={(e) =>
                      setMemberForm({
                        ...memberForm,
                        fullNameAadhaar: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    Instagram Link / Handle *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberForm.instaLink}
                    onChange={(e) =>
                      setMemberForm({ ...memberForm, instaLink: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    WhatsApp Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberForm.whatsappNumber}
                    onChange={(e) =>
                      setMemberForm({
                        ...memberForm,
                        whatsappNumber: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    Account Holder Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberForm.accountHolderName}
                    onChange={(e) =>
                      setMemberForm({
                        ...memberForm,
                        accountHolderName: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    Bank Account Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberForm.bankAccountNo}
                    onChange={(e) =>
                      setMemberForm({
                        ...memberForm,
                        bankAccountNo: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    IFSC Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberForm.ifscCode}
                    onChange={(e) =>
                      setMemberForm({
                        ...memberForm,
                        ifscCode: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm uppercase text-white focus:border-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                    Branch Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={memberForm.branchName}
                    onChange={(e) =>
                      setMemberForm({
                        ...memberForm,
                        branchName: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-semibold text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={memberForm.isAttended}
                  onChange={(e) =>
                    setMemberForm({
                      ...memberForm,
                      isAttended: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-red-600"
                />
                Mark as Attended (Checked In)
              </label>

              {memberError && (
                <p className="rounded-xl border border-red-500/40 bg-red-950/40 px-3.5 py-2 text-sm text-red-200">
                  {memberError}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingMember}
                  className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white transition hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                >
                  {savingMember ? "Saving..." : "Save Changes"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-bold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* View Participant ID Pass Modal */}
      {viewingPassRow && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="relative max-h-[95vh] w-full max-w-md overflow-y-auto rounded-3xl border border-red-900/40 bg-[#070709] p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold tracking-wider text-zinc-400 uppercase">
                Participant Pass
              </p>
              <button
                type="button"
                onClick={() => setViewingPassRow(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <IdCard
              card={{
                qrToken: viewingPassRow.qrToken,
                instaUsername: viewingPassRow.instaUsername,
                fullNameAadhaar: viewingPassRow.fullNameAadhaar,
                isAttended: viewingPassRow.isAttended,
                attendedAt: viewingPassRow.attendedAt,
                event: {
                  slug: selectedEvent.slug,
                  name: selectedEvent.name,
                  date: selectedEvent.date,
                  time: selectedEvent.time,
                  venue: selectedEvent.venue,
                  location: selectedEvent.location,
                },
              }}
            />
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 sm:p-4 backdrop-blur-sm">
          <div className="aura-glass w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  Change Password
                </h3>
                <p className="text-xs text-zinc-400">{admin.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                  Current Password *
                </label>
                <input
                  type="password"
                  required
                  value={pwForm.currentPassword}
                  onChange={(e) =>
                    setPwForm({ ...pwForm, currentPassword: e.target.value })
                  }
                  className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                  New Password (min 6 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwForm.newPassword}
                  onChange={(e) =>
                    setPwForm({ ...pwForm, newPassword: e.target.value })
                  }
                  className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-300 uppercase">
                  Confirm New Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwForm.confirmPassword}
                  onChange={(e) =>
                    setPwForm({ ...pwForm, confirmPassword: e.target.value })
                  }
                  className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-black/70 px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              {pwMessage && (
                <p
                  className={`rounded-xl border px-3.5 py-2 text-sm ${
                    pwMessage.type === "success"
                      ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-200"
                      : "border-red-500/40 bg-red-950/40 text-red-200"
                  }`}
                >
                  {pwMessage.text}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  disabled={savingPw}
                  className="min-h-[44px] flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white transition hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                >
                  {savingPw ? "Updating..." : "Update Password"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="min-h-[44px] rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-bold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
