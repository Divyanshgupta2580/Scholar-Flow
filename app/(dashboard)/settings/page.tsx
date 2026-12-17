"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, Lock, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function SettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"profile" | "security" | "danger">("profile");

  // Profile state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);

  // Security state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [securityLoading, setSecurityLoading] = useState(false);

  // Danger zone state
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch("/api/auth/session");
        const data = await response.json();
        if (data.user) {
          setName(data.user.name || "");
          setEmail(data.user.email || "");
        }
      } catch {
        toast.error("Failed to load profile");
      }
    };
    fetchProfile();
  }, []);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);

    try {
      const response = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Failed to update profile");
        return;
      }

      toast.success("Profile updated");
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmNewPassword) {
      toast.error("New passwords do not match");
      return;
    }

    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setSecurityLoading(true);

    try {
      const response = await fetch("/api/user/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Failed to change password");
        return;
      }

      toast.success("Password changed");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch {
      toast.error("Failed to change password");
    } finally {
      setSecurityLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== "DELETE") {
      toast.error("Please type DELETE to confirm");
      return;
    }

    setDeleteLoading(true);

    try {
      const response = await fetch("/api/user/account", {
        method: "DELETE",
      });

      if (!response.ok) {
        toast.error("Failed to delete account");
        return;
      }

      toast.success("Account deleted");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to delete account");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 min-w-0">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFF] tracking-tight">
          Settings
        </h1>
        <p className="text-sm sm:text-base text-[#AAB5D1] mt-1">
          Manage your ScholarFlow profile, security, and account preferences
        </p>
      </div>

      <div className="sf-card overflow-hidden min-w-0">
        <div className="border-b border-[rgba(148,163,184,0.16)] bg-[#0B1233]/50">
          <nav className="flex flex-wrap sm:flex-nowrap overflow-x-auto" aria-label="Settings tabs">
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`px-4 sm:px-6 py-3 sm:py-4 border-b-2 font-medium text-sm transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "profile"
                  ? "border-[#247BFF] text-[#F8FAFF] bg-[#101A3D]"
                  : "border-transparent text-[#AAB5D1] hover:text-[#F8FAFF]"
              }`}
            >
              <User className="w-4 h-4 text-[#168BFF]" />
              Profile
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("security")}
              className={`px-4 sm:px-6 py-3 sm:py-4 border-b-2 font-medium text-sm transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "security"
                  ? "border-[#247BFF] text-[#F8FAFF] bg-[#101A3D]"
                  : "border-transparent text-[#AAB5D1] hover:text-[#F8FAFF]"
              }`}
            >
              <Lock className="w-4 h-4 text-[#744BFF]" />
              Security
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("danger")}
              className={`px-4 sm:px-6 py-3 sm:py-4 border-b-2 font-medium text-sm transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "danger"
                  ? "border-red-500 text-red-300 bg-[#101A3D]"
                  : "border-transparent text-[#AAB5D1] hover:text-red-300"
              }`}
            >
              <AlertCircle className="w-4 h-4 text-red-400" />
              Danger Zone
            </button>
          </nav>
        </div>

        <div className="p-6">
          {activeTab === "profile" && (
            <form onSubmit={handleProfileUpdate} className="space-y-5">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  Name
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] placeholder:text-[#7785A8] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF]"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  disabled
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#17234A]/60 text-[#7785A8] text-sm cursor-not-allowed"
                />
                <p className="text-xs text-[#7785A8] mt-1.5">
                  Email address is tied to your account and cannot be modified here.
                </p>
              </div>

              <button
                type="submit"
                disabled={profileLoading}
                className="px-6 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover disabled:opacity-50 inline-flex items-center gap-2"
              >
                {profileLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </form>
          )}

          {activeTab === "security" && (
            <form onSubmit={handlePasswordChange} className="space-y-5">
              <div>
                <label
                  htmlFor="currentPassword"
                  className="block text-sm font-medium text-[#AAB5D1] mb-1.5"
                >
                  Current Password
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF]"
                />
              </div>

              <div>
                <label
                  htmlFor="newPassword"
                  className="block text-sm font-medium text-[#AAB5D1] mb-1.5"
                >
                  New Password
                </label>
                <input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF]"
                />
                <p className="text-xs text-[#7785A8] mt-1.5">Must be at least 8 characters</p>
              </div>

              <div>
                <label
                  htmlFor="confirmNewPassword"
                  className="block text-sm font-medium text-[#AAB5D1] mb-1.5"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirmNewPassword"
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF]"
                />
              </div>

              <button
                type="submit"
                disabled={securityLoading}
                className="px-6 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover disabled:opacity-50 inline-flex items-center gap-2"
              >
                {securityLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Changing...
                  </>
                ) : (
                  "Change Password"
                )}
              </button>
            </form>
          )}

          {activeTab === "danger" && (
            <div className="space-y-5">
              <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-red-200">Danger Zone</h3>
                    <p className="text-sm text-red-300/90 mt-1 leading-relaxed">
                      Deleting your account is permanent. All your uploaded documents,
                      conversations, summaries, quizzes, and account data will be removed.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="deleteConfirm"
                  className="block text-sm font-medium text-[#AAB5D1] mb-1.5"
                >
                  Type &quot;DELETE&quot; to confirm
                </label>
                <input
                  id="deleteConfirm"
                  type="text"
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] placeholder:text-[#7785A8] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-red-500/60 focus:border-red-500"
                  placeholder="DELETE"
                />
              </div>

              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleteLoading || deleteConfirm !== "DELETE"}
                className="w-full px-6 py-2.5 rounded-xl font-semibold text-sm bg-red-600 text-white hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2"
              >
                {deleteLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete My Account"
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
