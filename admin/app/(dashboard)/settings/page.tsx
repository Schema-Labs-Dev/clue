'use client';

import { useState } from 'react';
import StatusBadge from '@/components/StatusBadge';

const adminUsers = [
  { name: 'Admin User', email: 'admin@clue.finance', role: 'Super Admin', lastActive: '2026-03-27' },
  { name: 'Sarah Reviewer', email: 'sarah@clue.finance', role: 'Reviewer', lastActive: '2026-03-27' },
  { name: 'James Manager', email: 'james@clue.finance', role: 'Admin', lastActive: '2026-03-26' },
];

export default function SettingsPage() {
  const [platformName, setPlatformName] = useState('Clue RWA Platform');
  const [description, setDescription] = useState('Tokenized real-world assets platform for the African market');
  const [commission, setCommission] = useState('2.5');
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [kycNotifs, setKycNotifs] = useState(true);
  const [payoutNotifs, setPayoutNotifs] = useState(true);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Platform settings */}
      <div className="bg-white rounded-[20px] border border-black/5 p-6">
        <h3 className="text-sm font-semibold text-[#223454] mb-5">Platform Settings</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#223454]/70 mb-1.5">Platform Name</label>
            <input
              type="text"
              value={platformName}
              onChange={(e) => setPlatformName(e.target.value)}
              className="w-full px-4 py-3 bg-[#F8F9FA] border border-black/[0.06] rounded-[14px] text-sm text-[#223454] focus:outline-none focus:border-[#223454]/20 transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#223454]/70 mb-1.5">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-[#F8F9FA] border border-black/[0.06] rounded-[14px] text-sm text-[#223454] focus:outline-none focus:border-[#223454]/20 transition-colors resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#223454]/70 mb-1.5">Commission Rate (%)</label>
            <input
              type="number"
              value={commission}
              onChange={(e) => setCommission(e.target.value)}
              step="0.1"
              min="0"
              max="10"
              className="w-full sm:w-40 px-4 py-3 bg-[#F8F9FA] border border-black/[0.06] rounded-[14px] text-sm text-[#223454] focus:outline-none focus:border-[#223454]/20 transition-colors"
            />
          </div>
          <button className="px-5 py-2.5 bg-[#223454] text-white rounded-[12px] text-sm font-semibold hover:bg-[#1a2840] transition-colors">
            Save Changes
          </button>
        </div>
      </div>

      {/* Admin users */}
      <div className="bg-white rounded-[20px] border border-black/5 p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-sm font-semibold text-[#223454]">Admin Users</h3>
          <button className="px-4 py-2 bg-[#223454] text-white rounded-[12px] text-xs font-semibold hover:bg-[#1a2840] transition-colors flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Admin
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/[0.06]">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Last Active</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {adminUsers.map((u) => (
                <tr key={u.email} className="border-b border-black/[0.04]">
                  <td className="py-3.5 px-4">
                    <div>
                      <p className="font-medium text-[#223454]">{u.name}</p>
                      <p className="text-xs text-gray-400">{u.email}</p>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                      u.role === 'Super Admin' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                      u.role === 'Admin' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                      'bg-teal-50 text-teal-700 border-teal-200'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-gray-500 text-xs">{new Date(u.lastActive).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                  <td className="py-3.5 px-4">
                    <button className="text-xs font-medium text-[#223454] hover:text-[#223454]/70 transition-colors">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* API Keys */}
      <div className="bg-white rounded-[20px] border border-black/5 p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-sm font-semibold text-[#223454]">API Keys</h3>
          <button className="px-4 py-2 bg-[#223454] text-white rounded-[12px] text-xs font-semibold hover:bg-[#1a2840] transition-colors">
            Generate Key
          </button>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-[#F8F9FA] rounded-[14px] border border-black/[0.04]">
            <div>
              <p className="text-sm font-medium text-[#223454]">Production Key</p>
              <p className="text-xs font-mono text-gray-400 mt-0.5">clue_prod_sk_••••••••••••••••</p>
            </div>
            <div className="flex gap-2">
              <StatusBadge status="Active" />
              <button className="text-xs font-medium text-red-500 hover:text-red-400 transition-colors">Revoke</button>
            </div>
          </div>
          <div className="flex items-center justify-between p-4 bg-[#F8F9FA] rounded-[14px] border border-black/[0.04]">
            <div>
              <p className="text-sm font-medium text-[#223454]">Test Key</p>
              <p className="text-xs font-mono text-gray-400 mt-0.5">clue_test_sk_••••••••••••••••</p>
            </div>
            <div className="flex gap-2">
              <StatusBadge status="Active" />
              <button className="text-xs font-medium text-red-500 hover:text-red-400 transition-colors">Revoke</button>
            </div>
          </div>
        </div>
      </div>

      {/* Notification preferences */}
      <div className="bg-white rounded-[20px] border border-black/5 p-6">
        <h3 className="text-sm font-semibold text-[#223454] mb-5">Notification Preferences</h3>
        <div className="space-y-4">
          {[
            { label: 'Email Notifications', desc: 'Receive email for critical alerts', value: emailNotifs, set: setEmailNotifs },
            { label: 'KYC Submissions', desc: 'Notify when new KYC submissions arrive', value: kycNotifs, set: setKycNotifs },
            { label: 'Payout Alerts', desc: 'Notify on payout distribution status', value: payoutNotifs, set: setPayoutNotifs },
          ].map((pref) => (
            <div key={pref.label} className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-[#223454]">{pref.label}</p>
                <p className="text-xs text-gray-400">{pref.desc}</p>
              </div>
              <button
                onClick={() => pref.set(!pref.value)}
                className={`relative w-11 h-6 rounded-full transition-colors ${pref.value ? 'bg-[#223454]' : 'bg-gray-200'}`}
              >
                <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${pref.value ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
