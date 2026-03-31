'use client';

import { useMemo, useState } from 'react';
import { useAppAuth } from '@/lib/auth/context';
import {
  getPrimaryWallet,
  getUserDisplayName,
  truncateAddress,
} from '@/lib/auth/helpers';

const MOCK_MEMBERS = [
  { name: 'Emmanuel K.', role: 'Owner', wallet: '0x1a2b...9f3c' },
  { name: 'Amara O.', role: 'Admin', wallet: '0x4d5e...2a1b' },
  { name: 'Kofi M.', role: 'Member', wallet: '0x7f8g...5c3d' },
];

const MOCK_TEAMS = [
  { name: 'Kigali RE Fund', members: 5 },
  { name: 'West Africa Logistics', members: 3 },
];

export default function SettingsPage() {
  const { logout, user } = useAppAuth();
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState('My Workspace');
  const [inviteEmail, setInviteEmail] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [emailNotif, setEmailNotif] = useState(true);
  const [pushNotif, setPushNotif] = useState(false);
  const primaryWallet = getPrimaryWallet(user);

  const workspaceMembers = useMemo(() => {
    if (!user || !primaryWallet) {
      return MOCK_MEMBERS;
    }

    return [
      {
        name: getUserDisplayName(user),
        role: 'Owner',
        wallet: truncateAddress(primaryWallet.address),
      },
      ...MOCK_MEMBERS.slice(1),
    ];
  }, [primaryWallet, user]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-black text-2xl font-bold font-[family-name:var(--font-bricolage)]">Settings</h1>
        <p className="text-black/50 text-sm font-[family-name:var(--font-google-sans)] mt-1">
          Manage your account, preferences, and workspace.
        </p>
      </div>

      {/* Profile */}
      <div className="bg-white rounded-2xl border border-black/10 p-6">
        <h2 className="text-black text-lg font-semibold font-[family-name:var(--font-bricolage)] mb-4">Profile</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-black/60 text-sm font-[family-name:var(--font-google-sans)] mb-1.5">Wallet Address</label>
            <input
              type="text"
              value={primaryWallet?.address ?? 'Embedded wallet pending'}
              readOnly
              className="w-full px-4 py-2.5 rounded-xl bg-[#F8F9FA] border border-black/10 text-black text-sm font-mono font-[family-name:var(--font-google-sans)] cursor-not-allowed opacity-70"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-black/60 text-sm font-[family-name:var(--font-google-sans)] mb-1.5">Display Name</label>
              <input
                type="text"
                placeholder="Enter display name"
                value={displayName ?? user?.displayName ?? getUserDisplayName(user)}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-black/10 text-black text-sm font-[family-name:var(--font-google-sans)] placeholder:text-black/30 focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/10"
              />
            </div>
            <div>
              <label className="block text-black/60 text-sm font-[family-name:var(--font-google-sans)] mb-1.5">Email</label>
              <input
                type="email"
                placeholder="Enter email address"
                value={email ?? user?.primaryEmail ?? ''}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-black/10 text-black text-sm font-[family-name:var(--font-google-sans)] placeholder:text-black/30 focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/10"
              />
            </div>
          </div>
        </div>
      </div>

      {/* KYC Verification */}
      <div className="bg-white rounded-2xl border border-black/10 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-black text-lg font-semibold font-[family-name:var(--font-bricolage)]">KYC Verification</h2>
          <span className="text-xs font-medium font-[family-name:var(--font-google-sans)] px-3 py-1 rounded-full bg-amber-100 text-amber-700">
            Pending
          </span>
        </div>
        <p className="text-black/50 text-sm font-[family-name:var(--font-google-sans)] mb-4">
          Your identity verification is currently pending review. Visit the verification page to view your status and submitted documents.
        </p>
        <a
          href="/console/kyc"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black text-white text-sm font-medium font-[family-name:var(--font-google-sans)] hover:bg-black/90 transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 2L3 5V8.5C3 12 5.5 15.1 8 16C10.5 15.1 13 12 13 8.5V5L8 2Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M6 8L7.5 9.5L10.5 6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          View Verification Status
        </a>
      </div>

      {/* Preferences */}
      <div className="bg-white rounded-2xl border border-black/10 p-6">
        <h2 className="text-black text-lg font-semibold font-[family-name:var(--font-bricolage)] mb-4">Preferences</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-black text-sm font-medium font-[family-name:var(--font-google-sans)]">Email Notifications</p>
              <p className="text-black/40 text-xs font-[family-name:var(--font-google-sans)]">Receive updates via email</p>
            </div>
            <button
              onClick={() => setEmailNotif(!emailNotif)}
              className={`w-11 h-6 rounded-full transition-colors relative ${
                emailNotif ? 'bg-black' : 'bg-black/10'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                  emailNotif ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-black text-sm font-medium font-[family-name:var(--font-google-sans)]">Push Notifications</p>
              <p className="text-black/40 text-xs font-[family-name:var(--font-google-sans)]">Receive browser push notifications</p>
            </div>
            <button
              onClick={() => setPushNotif(!pushNotif)}
              className={`w-11 h-6 rounded-full transition-colors relative ${
                pushNotif ? 'bg-black' : 'bg-black/10'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                  pushNotif ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>
          <div className="border-t border-black/10 pt-4">
            <label className="block text-black/60 text-sm font-[family-name:var(--font-google-sans)] mb-1.5">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-black/10 text-black text-sm font-[family-name:var(--font-google-sans)] focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/10 bg-white"
            >
              <option value="USD">USD - US Dollar</option>
              <option value="EUR">EUR - Euro</option>
              <option value="GBP">GBP - British Pound</option>
            </select>
          </div>
        </div>
      </div>

      {/* Workspace */}
      <div className="bg-white rounded-2xl border border-black/10 p-6">
        <h2 className="text-black text-lg font-semibold font-[family-name:var(--font-bricolage)] mb-4">Workspace</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-black/60 text-sm font-[family-name:var(--font-google-sans)] mb-1.5">Workspace Name</label>
            <input
              type="text"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              className="w-full max-w-sm px-4 py-2.5 rounded-xl border border-black/10 text-black text-sm font-[family-name:var(--font-google-sans)] focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/10"
            />
          </div>
          <div>
            <p className="text-black/60 text-sm font-[family-name:var(--font-google-sans)] mb-3">Members</p>
            <div className="space-y-2">
              {workspaceMembers.map((member) => (
                <div
                  key={member.wallet}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#F8F9FA]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center">
                      <span className="text-black text-xs font-medium font-[family-name:var(--font-google-sans)]">
                        {member.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="text-black text-sm font-medium font-[family-name:var(--font-google-sans)]">{member.name}</p>
                      <p className="text-black/40 text-xs font-mono">{member.wallet}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-medium font-[family-name:var(--font-google-sans)] px-2.5 py-1 rounded-full ${
                    member.role === 'Owner'
                      ? 'bg-black/10 text-black'
                      : member.role === 'Admin'
                      ? 'bg-blue-50 text-blue-600'
                      : 'bg-gray-100 text-gray-500'
                  }`}>
                    {member.role}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-black/60 text-sm font-[family-name:var(--font-google-sans)] mb-1.5">Invite Member</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Wallet address or email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="flex-1 max-w-sm px-4 py-2.5 rounded-xl border border-black/10 text-black text-sm font-[family-name:var(--font-google-sans)] placeholder:text-black/30 focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/10"
              />
              <button className="px-5 py-2.5 rounded-xl bg-black text-white text-sm font-medium font-[family-name:var(--font-google-sans)] hover:bg-black/90 transition-colors">
                Invite
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Teams */}
      <div className="bg-white rounded-2xl border border-black/10 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-black text-lg font-semibold font-[family-name:var(--font-bricolage)]">Teams</h2>
          <button className="px-4 py-2 rounded-xl border border-black/10 text-black text-sm font-medium font-[family-name:var(--font-google-sans)] hover:bg-[#F8F9FA] transition-colors">
            Create Team
          </button>
        </div>
        <div className="space-y-2">
          {MOCK_TEAMS.map((team) => (
            <div
              key={team.name}
              className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#F8F9FA]"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-black/10 flex items-center justify-center">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="6" cy="6" r="3" stroke="currentColor" strokeWidth="1.3" />
                    <circle cx="11" cy="10" r="3" stroke="currentColor" strokeWidth="1.3" />
                  </svg>
                </div>
                <div>
                  <p className="text-black text-sm font-medium font-[family-name:var(--font-google-sans)]">{team.name}</p>
                  <p className="text-black/40 text-xs font-[family-name:var(--font-google-sans)]">{team.members} members</p>
                </div>
              </div>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-black/30">
                <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          ))}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-white rounded-2xl border border-red-200 p-6">
        <h2 className="text-red-600 text-lg font-semibold font-[family-name:var(--font-google-sans)] mb-2">Danger Zone</h2>
        <p className="text-black/50 text-sm font-[family-name:var(--font-google-sans)] mb-4">
          Sign out of Clue on this browser. Your linked identities and embedded
          wallet stay available when you come back.
        </p>
        <button
          onClick={() => void logout()}
          className="px-5 py-2.5 rounded-xl border border-red-300 text-red-600 text-sm font-medium font-[family-name:var(--font-google-sans)] hover:bg-red-50 transition-colors">
          Sign Out
        </button>
      </div>
    </div>
  );
}
