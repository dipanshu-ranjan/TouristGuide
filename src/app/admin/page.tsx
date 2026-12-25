"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/frontend/components/providers/AppProviders";
import { formatDateShort, formatDateTime } from "@/frontend/utils/format";

interface AdminOverview {
  counts: {
    users: number;
    attractions: number;
    hotels: number;
    itineraries: number;
    subscribers: number;
    todaysRegistrations?: number;
    activeUsers?: number;
    totalSuccessfulLogins?: number;
    todaysSuccessfulLogins?: number;
    failedLoginAttempts?: number;
    uniqueUsersLoggedIn?: number;
  };
  states: {
    id: string;
    name: string;
    slug: string;
    bestTimeToVisit: string;
    isFeatured: boolean;
    lastUpdatedAt: string;
    updatedBy?: { name: string } | null;
  }[];
  attractions: {
    id: string;
    name: string;
    category: string;
    openingHours: string;
    entryFeeIndian: string;
    entryFeeForeign: string;
    isFeatured: boolean;
    lastUpdatedAt: string;
    state: { name: string };
    updatedBy?: { name: string } | null;
  }[];
  hotels: {
    id: string;
    name: string;
    category: string;
    indicativePriceMinInr: number | null;
    isFeatured: boolean;
    state: { name: string };
  }[];
  dataSources: {
    id: string;
    code: string;
    name: string;
    category: string;
    status: string;
    lastSyncedAt: string | null;
  }[];
  syncLogs: {
    id: string;
    status: string;
    recordsProcessed: number;
    message: string;
    startedAt: string;
    dataSource: { name: string };
  }[];
  corrections: {
    id: string;
    entityType: string;
    entityName: string;
    fieldName: string;
    suggestedValue: string;
    reason: string;
    status: string;
    createdAt: string;
  }[];
  providerStatus: { code: string; name: string; configured: boolean }[];
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string | null;
  role: string;
  emailVerified: boolean;
  accountStatus: string;
  homeCity: string | null;
  loginCount: number;
  lastLoginAt: string | null;
  createdAt: string;
}

interface UsersResponse {
  summary: {
    totalRegisteredUsers: number;
    activeUsersCount: number;
    verifiedUsersCount: number;
    suspendedUsersCount: number;
    todaysRegistrationsCount: number;
  };
  pagination: {
    page: number;
    limit: number;
    filteredCount: number;
    totalPages: number;
  };
  users: AdminUserRow[];
}

interface LoginAnalyticsResponse {
  summary: {
    totalSuccessfulLogins: number;
    uniqueUsersLoggedIn: number;
    todaysSuccessfulLogins: number;
    failedLoginAttempts: number;
    todaysFailedLogins: number;
  };
  dailyStats: {
    date: string;
    label: string;
    successCount: number;
    failedCount: number;
    uniqueUsers: number;
  }[];
  weeklyStats: {
    weekLabel: string;
    startDate: string;
    endDate: string;
    successCount: number;
    failedCount: number;
    uniqueUsers: number;
  }[];
  pagination: {
    page: number;
    limit: number;
    totalEvents: number;
    totalPages: number;
  };
  recentEvents: {
    id: string;
    userId: string | null;
    attemptedEmail: string | null;
    method: string;
    status: string;
    failureReason: string | null;
    ipAddress: string | null;
    createdAt: string;
    user: { name: string; email: string | null; role: string } | null;
  }[];
}

interface SecurityAuditResponse {
  admin: {
    id: string;
    name: string;
    email: string | null;
    emailVerified: boolean;
  };
  sessionIssuedAt: string | null;
  sessionMaxFreshMinutes: number;
  sessionIsFresh: boolean;
  logs: {
    id: string;
    action: string;
    status: string;
    detail: string;
    ipAddress: string | null;
    createdAt: string;
  }[];
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, refreshUser, logout } = useApp();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<
    "users" | "logins" | "security" | "attractions" | "hotels" | "sources" | "corrections"
  >("users");
  const [msg, setMsg] = useState("");
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // User management state
  const [userSearchInput, setUserSearchInput] = useState("");
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState("ALL");
  const [userPage, setUserPage] = useState(1);
  const [usersData, setUsersData] = useState<UsersResponse | null>(null);

  // Login analytics & history state
  const [loginFilter, setLoginFilter] = useState<"ALL" | "SUCCESS" | "FAILED">("ALL");
  const [loginPage, setLoginPage] = useState(1);
  const [loginData, setLoginData] = useState<LoginAnalyticsResponse | null>(null);

  // Admin credential security state
  const [securityData, setSecurityData] = useState<SecurityAuditResponse | null>(null);
  const [secBusy, setSecBusy] = useState(false);
  const [secMsg, setSecMsg] = useState("");
  const [secErr, setSecErr] = useState("");
  const [emailCurrentPwd, setEmailCurrentPwd] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailOtpRequested, setEmailOtpRequested] = useState(false);
  const [passCurrentPwd, setPassCurrentPwd] = useState("");
  const [newAdminPass, setNewAdminPass] = useState("");
  const [confirmAdminPass, setConfirmAdminPass] = useState("");
  const [passOtp, setPassOtp] = useState("");
  const [passOtpRequested, setPassOtpRequested] = useState(false);

  // New Attraction form
  const [newName, setNewName] = useState("");
  const [newStateId, setNewStateId] = useState("");
  const [newCategory, setNewCategory] = useState("Heritage");
  const [newLocation, setNewLocation] = useState("");
  const [newLat, setNewLat] = useState("25.6");
  const [newLng, setNewLng] = useState("85.1");
  const [newHours, setNewHours] = useState("9:00 AM – 5:00 PM");
  const [newFeeIn, setNewFeeIn] = useState("INR 25");
  const [newFeeFor, setNewFeeFor] = useState("INR 300");
  const [newUrl, setNewUrl] = useState("https://asi.nic.in/");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setData(json);
      if (json.states?.[0]?.id && !newStateId) setNewStateId(json.states[0].id);
    }
  }, [newStateId]);

  const loadUsers = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(userPage),
      limit: "10",
      status: userStatusFilter,
    });
    if (userSearchQuery.trim()) params.set("q", userSearchQuery.trim());
    const res = await fetch(`/api/admin/users?${params.toString()}`, { cache: "no-store" });
    if (res.ok) {
      setUsersData(await res.json());
    }
  }, [userPage, userStatusFilter, userSearchQuery]);

  const loadLogins = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(loginPage),
      limit: "12",
      status: loginFilter,
    });
    const res = await fetch(`/api/admin/login-analytics?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      setLoginData(await res.json());
    }
  }, [loginPage, loginFilter]);

  const loadSecurity = useCallback(async () => {
    const res = await fetch("/api/admin/security/audit", { cache: "no-store" });
    if (res.ok) {
      setSecurityData(await res.json());
    }
  }, []);

  useEffect(() => {
    if (user?.role === "ADMIN") {
      load();
      loadSecurity();
    }
  }, [user, load, loadSecurity]);

  const requestAdminEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecErr("");
    setSecMsg("");
    setSecBusy(true);
    try {
      const res = await fetch("/api/admin/security/email/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: emailCurrentPwd,
          newEmail: newAdminEmail,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSecErr(json.error || "Unable to send Email OTP.");
      } else {
        setEmailOtpRequested(true);
        setSecMsg(json.message || "Verification OTP sent to new email.");
        loadSecurity();
      }
    } finally {
      setSecBusy(false);
    }
  };

  const confirmAdminEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecErr("");
    setSecMsg("");
    setSecBusy(true);
    try {
      const res = await fetch("/api/admin/security/email/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: emailCurrentPwd,
          newEmail: newAdminEmail,
          otp: emailOtp,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSecErr(json.error || "Unable to update admin email.");
      } else {
        setSecMsg(json.message || "Admin email updated safely.");
        setEmailCurrentPwd("");
        setNewAdminEmail("");
        setEmailOtp("");
        setEmailOtpRequested(false);
        await refreshUser();
        loadUsers();
        loadSecurity();
      }
    } finally {
      setSecBusy(false);
    }
  };

  const requestAdminPasswordOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecErr("");
    setSecMsg("");
    setSecBusy(true);
    try {
      const res = await fetch("/api/admin/security/password/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: passCurrentPwd }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSecErr(json.error || "Unable to send password-change OTP.");
      } else {
        setPassOtpRequested(true);
        setSecMsg(json.message || "OTP sent to admin email.");
        loadSecurity();
      }
    } finally {
      setSecBusy(false);
    }
  };

  const confirmAdminPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecErr("");
    setSecMsg("");
    if (newAdminPass !== confirmAdminPass) {
      setSecErr("New password and confirmation password do not match.");
      return;
    }
    setSecBusy(true);
    try {
      const res = await fetch("/api/admin/security/password/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passCurrentPwd,
          newPassword: newAdminPass,
          otp: passOtp,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSecErr(json.error || "Unable to change password.");
      } else {
        setPassCurrentPwd("");
        setNewAdminPass("");
        setConfirmAdminPass("");
        setPassOtp("");
        setPassOtpRequested(false);
        await refreshUser();
        router.push("/login?next=/admin");
        router.refresh();
      }
    } finally {
      setSecBusy(false);
    }
  };

  const revokeOtherAdminSessions = async () => {
    setSecErr("");
    setSecMsg("");
    setSecBusy(true);
    try {
      const res = await fetch("/api/admin/security/audit", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setSecErr(json.error || "Failed to revoke sessions.");
      } else {
        setSecMsg(json.message || "Previous admin sessions revoked.");
        loadSecurity();
      }
    } finally {
      setSecBusy(false);
    }
  };

  useEffect(() => {
    if (user?.role === "ADMIN") {
      loadUsers();
    }
  }, [user, loadUsers]);

  useEffect(() => {
    if (user?.role === "ADMIN") {
      loadLogins();
    }
  }, [user, loadLogins]);

  const toggleUserStatus = async (targetUserId: string, nextStatus: "ACTIVE" | "SUSPENDED") => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: targetUserId, accountStatus: nextStatus }),
    });
    const json = await res.json();
    if (res.ok) {
      setMsg(`User status updated to ${nextStatus}.`);
      loadUsers();
      load();
    } else {
      setMsg(json.error || "Unable to update user status.");
    }
  };

  const toggleFeatured = async (
    entityType: "ATTRACTION" | "HOTEL",
    id: string,
    current: boolean
  ) => {
    const res = await fetch("/api/admin/entities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType, id, updates: { isFeatured: !current } }),
    });
    if (res.ok) {
      setMsg("Featured flag updated with audit timestamp.");
      load();
    }
  };

  const updateAttractionFee = async (id: string, currentFee: string, currentHours: string) => {
    const nextFee = window.prompt("Update Indian Entry Fee:", currentFee);
    if (nextFee === null) return;
    const nextHours = window.prompt("Update Opening Hours:", currentHours);
    if (nextHours === null) return;

    const res = await fetch("/api/admin/entities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entityType: "ATTRACTION",
        id,
        updates: { entryFeeIndian: nextFee, openingHours: nextHours },
      }),
    });
    if (res.ok) {
      setMsg("Attraction fee & hours updated.");
      load();
    }
  };

  const handleCreateAttraction = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/entities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stateId: newStateId,
        name: newName,
        category: newCategory,
        summary: `${newName} located in ${newLocation}. Added via Curator Admin Panel.`,
        fullLocation: newLocation,
        latitude: Number(newLat),
        longitude: Number(newLng),
        openingHours: newHours,
        entryFeeIndian: newFeeIn,
        entryFeeForeign: newFeeFor,
        officialInfoUrl: newUrl,
      }),
    });
    if (res.ok) {
      setNewName("");
      setNewLocation("");
      setMsg("New verified attraction added.");
      load();
    }
  };

  const reviewCorrection = async (id: string, status: "APPROVED" | "REJECTED") => {
    const res = await fetch("/api/admin/corrections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setMsg(`Correction marked ${status}.`);
      load();
    }
  };

  const triggerSync = async (dataSourceId: string) => {
    setSyncingId(dataSourceId);
    try {
      const res = await fetch("/api/admin/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataSourceId }),
      });
      if (res.ok) {
        setMsg("Synchronization check logged.");
        load();
      }
    } finally {
      setSyncingId(null);
    }
  };

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <ShieldCheck className="h-10 w-10 text-gold-600 mx-auto" />
        <h1 className="font-serif text-3xl font-bold">Admin Curator Access Required</h1>
        <p className="text-sm opacity-80">
          This area is protected by role-based access control. Sign in with an ADMIN account to
          manage tourism records, data sources, and correction queues.
        </p>
        <Link
          href="/login"
          className="inline-block px-6 py-2.5 rounded-xl bg-forest-700 text-white text-sm font-semibold"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
            <ShieldCheck className="h-4 w-4" /> Role-Based Admin Console
          </span>
          <h1 className="font-serif text-4xl font-bold mt-1">Platform Curation & Sync</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {msg && (
            <span className="px-4 py-2 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-semibold">
              {msg}
            </span>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
              router.refresh();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-forest-900/20 dark:border-gold-300/25 text-xs font-bold hover:bg-sand-100 dark:hover:bg-forest-800"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Switch Account
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
              router.refresh();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {[
              {
                label: "Registered Users",
                val: data.counts.users,
                sub: `+${data.counts.todaysRegistrations ?? 0} today`,
              },
              {
                label: "Successful Logins",
                val: data.counts.totalSuccessfulLogins ?? 0,
                sub: `${data.counts.todaysSuccessfulLogins ?? 0} today`,
              },
              {
                label: "Unique Logins",
                val: data.counts.uniqueUsersLoggedIn ?? 0,
                sub: `${data.counts.activeUsers ?? 0} active verified`,
              },
              {
                label: "Failed Logins",
                val: data.counts.failedLoginAttempts ?? 0,
                sub: "Tracked securely",
              },
              { label: "Attractions", val: data.counts.attractions },
              { label: "Hotels", val: data.counts.hotels },
              { label: "Itineraries", val: data.counts.itineraries },
              { label: "Subscribers", val: data.counts.subscribers },
            ].map((k) => (
              <div
                key={k.label}
                className="p-3.5 rounded-2xl bg-white dark:bg-forest-900 border text-center"
              >
                <p className="font-serif text-2xl font-bold text-forest-800 dark:text-gold-300">
                  {k.val}
                </p>
                <p className="text-xs font-semibold opacity-85">{k.label}</p>
                {k.sub && <p className="text-[10px] opacity-65 mt-0.5">{k.sub}</p>}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 border-b pb-3">
            {[
              { id: "users", label: `Users & Accounts (${data.counts.users})` },
              {
                id: "logins",
                label: `Login Analytics (${data.counts.totalSuccessfulLogins ?? 0})`,
              },
              { id: "security", label: "Admin Security" },
              { id: "attractions", label: `Attractions (${data.attractions.length})` },
              { id: "hotels", label: `Hotels (${data.hotels.length})` },
              { id: "corrections", label: `Corrections (${data.corrections.length})` },
              { id: "sources", label: `Data Sources & Sync (${data.dataSources.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                  tab === t.id
                    ? "bg-forest-700 text-white"
                    : "bg-sand-100 dark:bg-forest-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "users" && (
            <div className="space-y-5">
              {usersData && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-white dark:bg-forest-900 border">
                    <p className="opacity-70">Total Registered</p>
                    <p className="font-serif text-xl font-bold mt-0.5">
                      {usersData.summary.totalRegisteredUsers}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white dark:bg-forest-900 border">
                    <p className="opacity-70">Today&apos;s Registrations</p>
                    <p className="font-serif text-xl font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                      {usersData.summary.todaysRegistrationsCount}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white dark:bg-forest-900 border">
                    <p className="opacity-70">Active Accounts</p>
                    <p className="font-serif text-xl font-bold mt-0.5">
                      {usersData.summary.activeUsersCount}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white dark:bg-forest-900 border">
                    <p className="opacity-70">Email Verified</p>
                    <p className="font-serif text-xl font-bold mt-0.5">
                      {usersData.summary.verifiedUsersCount}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white dark:bg-forest-900 border">
                    <p className="opacity-70">Suspended</p>
                    <p className="font-serif text-xl font-bold text-rose-600 mt-0.5">
                      {usersData.summary.suspendedUsersCount}
                    </p>
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setUserPage(1);
                  setUserSearchQuery(userSearchInput);
                }}
                className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-white dark:bg-forest-900 border text-xs"
              >
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="h-4 w-4 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearchInput}
                    onChange={(e) => setUserSearchInput(e.target.value)}
                    placeholder="Search registered users by name or email..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                </div>
                <select
                  value={userStatusFilter}
                  onChange={(e) => {
                    setUserPage(1);
                    setUserStatusFilter(e.target.value);
                  }}
                  className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950 font-semibold"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ACTIVE">Active Accounts</option>
                  <option value="VERIFIED">Email Verified</option>
                  <option value="UNVERIFIED">Email Unverified</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-forest-700 text-white font-bold"
                >
                  Search
                </button>
                {(userSearchQuery || userStatusFilter !== "ALL") && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserSearchInput("");
                      setUserSearchQuery("");
                      setUserStatusFilter("ALL");
                      setUserPage(1);
                    }}
                    className="px-3 py-2 rounded-xl border font-semibold"
                  >
                    Reset
                  </button>
                )}
              </form>

              <div className="overflow-x-auto rounded-2xl border bg-white dark:bg-forest-900">
                <table className="w-full text-left text-xs">
                  <thead className="bg-sand-100 dark:bg-forest-800 font-bold">
                    <tr>
                      <th className="p-3">User Name</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Role & Status</th>
                      <th className="p-3">Registered Date</th>
                      <th className="p-3">Last Login</th>
                      <th className="p-3">Logins</th>
                      <th className="p-3">Account Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {!usersData || usersData.users.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-6 text-center opacity-75">
                          No users matched your search or filter.
                        </td>
                      </tr>
                    ) : (
                      usersData.users.map((u) => (
                        <tr key={u.id}>
                          <td className="p-3 font-semibold">
                            <div>{u.name}</div>
                            {u.homeCity && (
                              <span className="text-[11px] font-normal opacity-70">
                                {u.homeCity}
                              </span>
                            )}
                          </td>
                          <td className="p-3">{u.email || "—"}</td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                  u.role === "ADMIN"
                                    ? "bg-gold-500 text-forest-950"
                                    : "bg-sand-200 dark:bg-forest-800"
                                }`}
                              >
                                {u.role}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                                  u.accountStatus === "ACTIVE"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {u.accountStatus}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                                  u.emailVerified
                                    ? "bg-forest-100 text-forest-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {u.emailVerified ? "OTP Verified" : "Unverified"}
                              </span>
                            </div>
                          </td>
                          <td className="p-3">{formatDateShort(u.createdAt)}</td>
                          <td className="p-3">{formatDateTime(u.lastLoginAt)}</td>
                          <td className="p-3 font-bold">{u.loginCount}</td>
                          <td className="p-3">
                            {u.id === user.id ? (
                              <span className="text-[11px] opacity-60 italic">Current Admin</span>
                            ) : u.accountStatus === "ACTIVE" ? (
                              <button
                                type="button"
                                onClick={() => toggleUserStatus(u.id, "SUSPENDED")}
                                className="px-2.5 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-800 font-semibold"
                              >
                                Suspend
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => toggleUserStatus(u.id, "ACTIVE")}
                                className="px-2.5 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-semibold"
                              >
                                Activate
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {usersData && usersData.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="opacity-75">
                    Showing page {usersData.pagination.page} of {usersData.pagination.totalPages} (
                    {usersData.pagination.filteredCount} matching users)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={userPage <= 1}
                      onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" /> Prev
                    </button>
                    <button
                      type="button"
                      disabled={userPage >= usersData.pagination.totalPages}
                      onClick={() => setUserPage((p) => p + 1)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border disabled:opacity-40"
                    >
                      Next <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "logins" && loginData && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="p-4 rounded-xl bg-white dark:bg-forest-900 border">
                  <p className="opacity-75 flex items-center gap-1">
                    <Activity className="h-3.5 w-3.5 text-emerald-600" /> Successful Logins
                  </p>
                  <p className="font-serif text-2xl font-bold mt-1">
                    {loginData.summary.totalSuccessfulLogins}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-forest-900 border">
                  <p className="opacity-75 flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-forest-600" /> Unique Users Logged In
                  </p>
                  <p className="font-serif text-2xl font-bold mt-1">
                    {loginData.summary.uniqueUsersLoggedIn}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-forest-900 border">
                  <p className="opacity-75 flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5 text-gold-600" /> Today&apos;s Logins
                  </p>
                  <p className="font-serif text-2xl font-bold mt-1">
                    {loginData.summary.todaysSuccessfulLogins}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-forest-900 border">
                  <p className="opacity-75 flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-600" /> Failed Attempts
                  </p>
                  <p className="font-serif text-2xl font-bold text-rose-600 mt-1">
                    {loginData.summary.failedLoginAttempts}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-forest-900 border">
                  <p className="opacity-75 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-amber-600" /> Today&apos;s Failed
                  </p>
                  <p className="font-serif text-2xl font-bold mt-1">
                    {loginData.summary.todaysFailedLogins}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                <div className="p-5 rounded-2xl bg-white dark:bg-forest-900 border space-y-3">
                  <h2 className="font-serif text-lg font-bold">Daily Login Activity (Last 7 Days)</h2>
                  <div className="space-y-2.5">
                    {loginData.dailyStats.map((d) => {
                      const maxVal = Math.max(
                        1,
                        ...loginData.dailyStats.map((x) => x.successCount + x.failedCount)
                      );
                      const successPct = Math.round((d.successCount / maxVal) * 100);
                      const failedPct = Math.round((d.failedCount / maxVal) * 100);
                      return (
                        <div key={d.date} className="space-y-1">
                          <div className="flex justify-between">
                            <span className="font-semibold">{d.label}</span>
                            <span className="opacity-80">
                              {d.successCount} success ({d.uniqueUsers} unique) • {d.failedCount}{" "}
                              failed
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-sand-100 dark:bg-forest-950 overflow-hidden flex">
                            <div
                              className="bg-emerald-600 h-full"
                              style={{ width: `${successPct}%` }}
                            />
                            <div
                              className="bg-rose-500 h-full"
                              style={{ width: `${failedPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-forest-900 border space-y-3">
                  <h2 className="font-serif text-lg font-bold">Weekly Login Summary (Last 4 Weeks)</h2>
                  <div className="space-y-2.5">
                    {loginData.weeklyStats.map((w) => (
                      <div
                        key={w.startDate}
                        className="p-3 rounded-xl bg-sand-100 dark:bg-forest-800 flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold">{w.weekLabel}</p>
                          <p className="text-[11px] opacity-70">
                            {w.startDate} to {w.endDate}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-emerald-700 dark:text-emerald-300">
                            {w.successCount} Logins ({w.uniqueUsers} users)
                          </p>
                          <p className="text-[11px] text-rose-600 dark:text-rose-300">
                            {w.failedCount} Failed attempts
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-lg font-bold">
                    Audit Login History (No Secrets Stored)
                  </h2>
                  <div className="flex gap-2">
                    {(["ALL", "SUCCESS", "FAILED"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => {
                          setLoginPage(1);
                          setLoginFilter(f);
                        }}
                        className={`px-3 py-1.5 rounded-lg font-semibold ${
                          loginFilter === f
                            ? "bg-forest-700 text-white"
                            : "bg-sand-100 dark:bg-forest-900 border"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border bg-white dark:bg-forest-900">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-sand-100 dark:bg-forest-800 font-bold">
                      <tr>
                        <th className="p-3">Timestamp</th>
                        <th className="p-3">User / Attempted Email</th>
                        <th className="p-3">Method</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Reason</th>
                        <th className="p-3">Client IP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {loginData.recentEvents.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-6 text-center opacity-75">
                            No login events recorded yet. Successful and failed logins will appear
                            here automatically.
                          </td>
                        </tr>
                      ) : (
                        loginData.recentEvents.map((ev) => (
                          <tr key={ev.id}>
                            <td className="p-3">{formatDateTime(ev.createdAt)}</td>
                            <td className="p-3">
                              <div className="font-semibold">
                                {ev.user?.name || "Unmatched / Guest Attempt"}
                              </div>
                              <div className="text-[11px] opacity-75">
                                {ev.attemptedEmail || ev.user?.email || "—"}
                              </div>
                            </td>
                            <td className="p-3 font-mono">{ev.method}</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                  ev.status === "SUCCESS"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {ev.status}
                              </span>
                            </td>
                            <td className="p-3 opacity-80">{ev.failureReason || "—"}</td>
                            <td className="p-3 font-mono">{ev.ipAddress || "local"}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {loginData.pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between">
                    <span className="opacity-75">
                      Page {loginData.pagination.page} of {loginData.pagination.totalPages} (
                      {loginData.pagination.totalEvents} events)
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={loginPage <= 1}
                        onClick={() => setLoginPage((p) => Math.max(1, p - 1))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border disabled:opacity-40"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" /> Prev
                      </button>
                      <button
                        type="button"
                        disabled={loginPage >= loginData.pagination.totalPages}
                        onClick={() => setLoginPage((p) => p + 1)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border disabled:opacity-40"
                      >
                        Next <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "security" && (
            <div className="space-y-6 text-xs">
              <div className="p-4 rounded-2xl bg-white dark:bg-forest-900 border flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-bold text-sm flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-gold-600" /> Admin Account Protection &
                    Session Controls
                  </p>
                  <p className="opacity-80">
                    Registered Admin Email: <strong>{securityData?.admin.email || user.email}</strong>{" "}
                    •{" "}
                    {securityData?.sessionIsFresh ? (
                      <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                        Fresh authentication verified (&lt; 15 min)
                      </span>
                    ) : (
                      <span className="text-amber-700 dark:text-amber-300 font-semibold">
                        Session older than 15 min —{" "}
                        <Link href="/login?next=/admin" className="underline font-bold">
                          sign in again
                        </Link>{" "}
                        before changing email or password.
                      </span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={secBusy}
                  onClick={revokeOtherAdminSessions}
                  className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-bold"
                >
                  Revoke All Other Sessions
                </button>
              </div>

              {secMsg && (
                <div className="p-3 rounded-xl bg-emerald-100 text-emerald-900 font-semibold">
                  {secMsg}
                </div>
              )}
              {secErr && (
                <div className="p-3 rounded-xl bg-rose-100 text-rose-900 font-semibold">
                  {secErr}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Change Admin Email */}
                <div className="p-6 rounded-2xl bg-white dark:bg-forest-900 border space-y-4">
                  <div>
                    <h2 className="font-serif text-xl font-bold flex items-center gap-2">
                      <Mail className="h-5 w-5 text-gold-600" /> Change Admin Email
                    </h2>
                    <p className="opacity-75 mt-1">
                      Requires current password + 6-digit verification OTP sent to the new email.
                      Your old email receives a security alert.
                    </p>
                  </div>

                  <form onSubmit={requestAdminEmailOtp} className="space-y-3">
                    <input
                      type="password"
                      required
                      value={emailCurrentPwd}
                      onChange={(e) => setEmailCurrentPwd(e.target.value)}
                      placeholder="Current Admin Password"
                      className="w-full px-3.5 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                    />
                    <input
                      type="email"
                      required
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="New Admin Email Address"
                      className="w-full px-3.5 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                    />
                    <button
                      type="submit"
                      disabled={secBusy}
                      className="w-full py-2.5 rounded-xl bg-forest-700 hover:bg-forest-600 text-white font-bold"
                    >
                      Send OTP to New Email
                    </button>
                  </form>

                  {emailOtpRequested && (
                    <form onSubmit={confirmAdminEmailChange} className="space-y-3 pt-2 border-t">
                      <div className="relative">
                        <KeyRound className="h-4 w-4 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          maxLength={6}
                          required
                          value={emailOtp}
                          onChange={(e) => setEmailOtp(e.target.value)}
                          placeholder="Enter 6-digit OTP from New Email"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950 tracking-widest font-bold"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={secBusy}
                        className="w-full py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold"
                      >
                        Verify OTP & Update Admin Email
                      </button>
                    </form>
                  )}
                </div>

                {/* Change Admin Password */}
                <div className="p-6 rounded-2xl bg-white dark:bg-forest-900 border space-y-4">
                  <div>
                    <h2 className="font-serif text-xl font-bold flex items-center gap-2">
                      <Lock className="h-5 w-5 text-gold-600" /> Change Admin Password
                    </h2>
                    <p className="opacity-75 mt-1">
                      Requires current password + Email OTP. All active sessions will be signed out
                      immediately after updating.
                    </p>
                  </div>

                  <form onSubmit={requestAdminPasswordOtp} className="space-y-3">
                    <input
                      type="password"
                      required
                      value={passCurrentPwd}
                      onChange={(e) => setPassCurrentPwd(e.target.value)}
                      placeholder="Current Admin Password"
                      className="w-full px-3.5 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                    />
                    <button
                      type="submit"
                      disabled={secBusy}
                      className="w-full py-2.5 rounded-xl bg-forest-700 hover:bg-forest-600 text-white font-bold"
                    >
                      Send Verification OTP to Registered Email
                    </button>
                  </form>

                  {passOtpRequested && (
                    <form onSubmit={confirmAdminPasswordChange} className="space-y-3 pt-2 border-t">
                      <input
                        type="password"
                        required
                        minLength={10}
                        value={newAdminPass}
                        onChange={(e) => setNewAdminPass(e.target.value)}
                        placeholder="New Strong Password (min 10 chars)"
                        className="w-full px-3.5 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                      />
                      <input
                        type="password"
                        required
                        minLength={10}
                        value={confirmAdminPass}
                        onChange={(e) => setConfirmAdminPass(e.target.value)}
                        placeholder="Confirm New Password"
                        className="w-full px-3.5 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                      />
                      <div className="relative">
                        <KeyRound className="h-4 w-4 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          maxLength={6}
                          required
                          value={passOtp}
                          onChange={(e) => setPassOtp(e.target.value)}
                          placeholder="Enter 6-digit Email OTP"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950 tracking-widest font-bold"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={secBusy}
                        className="w-full py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold"
                      >
                        Verify OTP & Update Password (Signs Out All Sessions)
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Admin Security Audit Log */}
              <div className="rounded-2xl border bg-white dark:bg-forest-900 overflow-hidden">
                <div className="p-4 border-b">
                  <h2 className="font-serif text-lg font-bold">
                    Admin Security Audit Log (No Secrets Stored)
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-sand-100 dark:bg-forest-800 font-bold">
                      <tr>
                        <th className="p-3">Timestamp</th>
                        <th className="p-3">Action</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Details</th>
                        <th className="p-3">IP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {!securityData || securityData.logs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-5 text-center opacity-75">
                            No admin credential security events logged yet.
                          </td>
                        </tr>
                      ) : (
                        securityData.logs.map((log) => (
                          <tr key={log.id}>
                            <td className="p-3">{formatDateTime(log.createdAt)}</td>
                            <td className="p-3 font-mono font-semibold">{log.action}</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  log.status === "SUCCESS"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {log.status}
                              </span>
                            </td>
                            <td className="p-3">{log.detail}</td>
                            <td className="p-3 font-mono">{log.ipAddress || "local"}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === "attractions" && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateAttraction}
                className="rounded-2xl p-5 bg-white dark:bg-forest-900 border space-y-3 text-xs"
              >
                <h2 className="font-serif text-lg font-bold flex items-center gap-1.5">
                  <Plus className="h-4 w-4 text-gold-600" /> Add Verified Attraction
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <select
                    value={newStateId}
                    onChange={(e) => setNewStateId(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  >
                    {data.states.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Attraction Name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Category (Heritage, Spiritual...)"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Full Location"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    type="url"
                    placeholder="Official URL"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Latitude"
                    value={newLat}
                    onChange={(e) => setNewLat(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Longitude"
                    value={newLng}
                    onChange={(e) => setNewLng(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Opening Hours"
                    value={newHours}
                    onChange={(e) => setNewHours(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Indian Entry Fee"
                    value={newFeeIn}
                    onChange={(e) => setNewFeeIn(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-forest-700 text-white font-bold"
                  >
                    Create Record
                  </button>
                </div>
              </form>

              <div className="overflow-x-auto rounded-2xl border bg-white dark:bg-forest-900">
                <table className="w-full text-left text-xs">
                  <thead className="bg-sand-100 dark:bg-forest-800 font-bold">
                    <tr>
                      <th className="p-3">Attraction</th>
                      <th className="p-3">State</th>
                      <th className="p-3">Entry Fee (IN)</th>
                      <th className="p-3">Hours</th>
                      <th className="p-3">Audit</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.attractions.map((a) => (
                      <tr key={a.id}>
                        <td className="p-3 font-semibold">{a.name}</td>
                        <td className="p-3">{a.state.name}</td>
                        <td className="p-3">{a.entryFeeIndian}</td>
                        <td className="p-3 max-w-[180px] truncate">{a.openingHours}</td>
                        <td className="p-3 opacity-75">
                          {formatDateShort(a.lastUpdatedAt)}
                          {a.updatedBy ? ` (${a.updatedBy.name})` : ""}
                        </td>
                        <td className="p-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => updateAttractionFee(a.id, a.entryFeeIndian, a.openingHours)}
                            className="px-2.5 py-1 rounded bg-sand-200 dark:bg-forest-800 font-semibold"
                          >
                            Edit Fee/Hours
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleFeatured("ATTRACTION", a.id, a.isFeatured)}
                            className={`px-2.5 py-1 rounded font-semibold ${
                              a.isFeatured ? "bg-gold-500 text-forest-950" : "border"
                            }`}
                          >
                            {a.isFeatured ? "Featured" : "Feature"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "hotels" && (
            <div className="overflow-x-auto rounded-2xl border bg-white dark:bg-forest-900">
              <table className="w-full text-left text-xs">
                <thead className="bg-sand-100 dark:bg-forest-800 font-bold">
                  <tr>
                    <th className="p-3">Property</th>
                    <th className="p-3">State</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Min Tariff</th>
                    <th className="p-3">Featured</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.hotels.map((h) => (
                    <tr key={h.id}>
                      <td className="p-3 font-semibold">{h.name}</td>
                      <td className="p-3">{h.state.name}</td>
                      <td className="p-3">{h.category}</td>
                      <td className="p-3">₹{h.indicativePriceMinInr ?? "N/A"}</td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => toggleFeatured("HOTEL", h.id, h.isFeatured)}
                          className={`px-2.5 py-1 rounded font-semibold ${
                            h.isFeatured ? "bg-gold-500 text-forest-950" : "border"
                          }`}
                        >
                          {h.isFeatured ? "Featured" : "Set Featured"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "corrections" && (
            <div className="space-y-3">
              {data.corrections.length === 0 ? (
                <p className="text-sm opacity-75">No user-submitted data corrections in queue.</p>
              ) : (
                data.corrections.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-white dark:bg-forest-900 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-gold-600">{c.status}</span> •{" "}
                      <strong>{c.entityName}</strong> ({c.fieldName})
                      <p className="mt-1">Suggested: {c.suggestedValue}</p>
                      <p className="opacity-75">Reason: {c.reason}</p>
                    </div>
                    {c.status === "PENDING" && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => reviewCorrection(c.id, "APPROVED")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => reviewCorrection(c.id, "REJECTED")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-700 text-white font-semibold"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "sources" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.dataSources.map((ds) => (
                  <div
                    key={ds.id}
                    className="p-4 rounded-2xl bg-white dark:bg-forest-900 border flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold flex items-center gap-1.5">
                        <Database className="h-3.5 w-3.5 text-gold-600" /> {ds.name}
                      </p>
                      <p className="opacity-75 mt-1">
                        Status: <strong>{ds.status}</strong> • Last Synced:{" "}
                        {ds.lastSyncedAt ? formatDateShort(ds.lastSyncedAt) : "Not synced yet"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={syncingId === ds.id}
                      onClick={() => triggerSync(ds.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-forest-700 text-white font-semibold shrink-0"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${syncingId === ds.id ? "animate-spin" : ""}`}
                      />
                      Verify / Sync
                    </button>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border space-y-2 text-xs">
                <h3 className="font-serif text-lg font-bold">Recent Synchronization Logs</h3>
                {data.syncLogs.map((l) => (
                  <div key={l.id} className="py-2 border-b last:border-0 flex justify-between gap-3">
                    <div>
                      <strong>{l.dataSource.name}</strong> — {l.message}
                    </div>
                    <span className="font-bold shrink-0">{l.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
