// ─── Users ───────────────────────────────────────────────────────────────────

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  wallet: string;
  avatar: string;
  kycStatus: 'Verified' | 'Pending' | 'Suspended' | 'Not Started';
  assetsOwned: number;
  joinedDate: string;
  country: string;
}

export const mockUsers: AdminUser[] = [
  { id: 'U001', name: 'Amara Okafor', email: 'amara@example.com', wallet: '0x7a3B...4f2E', avatar: 'AO', kycStatus: 'Verified', assetsOwned: 3, joinedDate: '2025-08-12', country: 'Nigeria' },
  { id: 'U002', name: 'Kwame Mensah', email: 'kwame@example.com', wallet: '0x8c1D...9a3F', avatar: 'KM', kycStatus: 'Verified', assetsOwned: 5, joinedDate: '2025-07-03', country: 'Ghana' },
  { id: 'U003', name: 'Fatima Diallo', email: 'fatima@example.com', wallet: '0x3e5A...1b7C', avatar: 'FD', kycStatus: 'Pending', assetsOwned: 0, joinedDate: '2026-01-15', country: 'Senegal' },
  { id: 'U004', name: 'Tendai Moyo', email: 'tendai@example.com', wallet: '0x2f8B...6d4E', avatar: 'TM', kycStatus: 'Verified', assetsOwned: 2, joinedDate: '2025-09-22', country: 'Zimbabwe' },
  { id: 'U005', name: 'Nalini Patel', email: 'nalini@example.com', wallet: '0x5a9C...3e8F', avatar: 'NP', kycStatus: 'Verified', assetsOwned: 1, joinedDate: '2025-11-08', country: 'Kenya' },
  { id: 'U006', name: 'Chidi Eze', email: 'chidi@example.com', wallet: '0x1b4D...7c2A', avatar: 'CE', kycStatus: 'Suspended', assetsOwned: 0, joinedDate: '2025-06-19', country: 'Nigeria' },
  { id: 'U007', name: 'Asha Kimani', email: 'asha@example.com', wallet: '0x9d6E...2f5B', avatar: 'AK', kycStatus: 'Verified', assetsOwned: 4, joinedDate: '2025-05-30', country: 'Kenya' },
  { id: 'U008', name: 'Moussa Traoré', email: 'moussa@example.com', wallet: '0x4c7F...8a1D', avatar: 'MT', kycStatus: 'Pending', assetsOwned: 0, joinedDate: '2026-02-01', country: 'Mali' },
  { id: 'U009', name: 'Zainab Hassan', email: 'zainab@example.com', wallet: '0x6e2A...5d9C', avatar: 'ZH', kycStatus: 'Verified', assetsOwned: 2, joinedDate: '2025-10-14', country: 'Tanzania' },
  { id: 'U010', name: 'Obinna Nwosu', email: 'obinna@example.com', wallet: '0x8f3B...1a6E', avatar: 'ON', kycStatus: 'Verified', assetsOwned: 6, joinedDate: '2025-04-25', country: 'Nigeria' },
  { id: 'U011', name: 'Adama Coulibaly', email: 'adama@example.com', wallet: '0x2d5C...9e4F', avatar: 'AC', kycStatus: 'Pending', assetsOwned: 0, joinedDate: '2026-03-02', country: 'Ivory Coast' },
  { id: 'U012', name: 'Lindiwe Dlamini', email: 'lindiwe@example.com', wallet: '0x7f8D...3b2A', avatar: 'LD', kycStatus: 'Verified', assetsOwned: 1, joinedDate: '2025-12-11', country: 'South Africa' },
  { id: 'U013', name: 'Emeka Obi', email: 'emeka@example.com', wallet: '0x1a4E...6c8B', avatar: 'EO', kycStatus: 'Verified', assetsOwned: 3, joinedDate: '2025-08-05', country: 'Nigeria' },
  { id: 'U014', name: 'Mariama Bah', email: 'mariama@example.com', wallet: '0x5b9F...2d7C', avatar: 'MB', kycStatus: 'Not Started', assetsOwned: 0, joinedDate: '2026-03-18', country: 'Gambia' },
  { id: 'U015', name: 'Kofi Asante', email: 'kofi@example.com', wallet: '0x3c6A...8e1D', avatar: 'KA', kycStatus: 'Verified', assetsOwned: 2, joinedDate: '2025-09-30', country: 'Ghana' },
];

// ─── Assets ──────────────────────────────────────────────────────────────────

export interface AdminAsset {
  id: string;
  name: string;
  type: 'Property' | 'Business' | 'Investment';
  owner: string;
  totalValue: number;
  shares: number;
  status: 'Active' | 'Pending Review' | 'Suspended';
  createdDate: string;
  image: string;
}

export const mockAssets: AdminAsset[] = [
  { id: 'A001', name: 'Lagos Marina Apartments', type: 'Property', owner: 'Amara Okafor', totalValue: 450000, shares: 1000, status: 'Active', createdDate: '2025-08-20', image: '/assets/property1.jpg' },
  { id: 'A002', name: 'Accra Tech Hub', type: 'Business', owner: 'Kwame Mensah', totalValue: 320000, shares: 800, status: 'Active', createdDate: '2025-09-05', image: '/assets/business1.jpg' },
  { id: 'A003', name: 'Nairobi Solar Farm', type: 'Investment', owner: 'Asha Kimani', totalValue: 580000, shares: 2000, status: 'Active', createdDate: '2025-07-15', image: '/assets/invest1.jpg' },
  { id: 'A004', name: 'Cape Town Waterfront Villa', type: 'Property', owner: 'Lindiwe Dlamini', totalValue: 720000, shares: 1500, status: 'Active', createdDate: '2025-10-01', image: '/assets/property2.jpg' },
  { id: 'A005', name: 'Abuja Shopping Complex', type: 'Property', owner: 'Obinna Nwosu', totalValue: 290000, shares: 600, status: 'Pending Review', createdDate: '2026-02-28', image: '/assets/property3.jpg' },
  { id: 'A006', name: 'Dar es Salaam Logistics Co.', type: 'Business', owner: 'Zainab Hassan', totalValue: 185000, shares: 500, status: 'Active', createdDate: '2025-11-12', image: '/assets/business2.jpg' },
  { id: 'A007', name: 'Kumasi Cocoa Plantation', type: 'Investment', owner: 'Kofi Asante', totalValue: 410000, shares: 1200, status: 'Active', createdDate: '2025-06-20', image: '/assets/invest2.jpg' },
  { id: 'A008', name: 'Kigali Innovation Center', type: 'Business', owner: 'Tendai Moyo', totalValue: 250000, shares: 700, status: 'Active', createdDate: '2025-12-03', image: '/assets/business3.jpg' },
  { id: 'A009', name: 'Zanzibar Beach Resort', type: 'Property', owner: 'Zainab Hassan', totalValue: 630000, shares: 1800, status: 'Active', createdDate: '2025-08-30', image: '/assets/property4.jpg' },
  { id: 'A010', name: 'Lagos Fintech Startup Fund', type: 'Investment', owner: 'Emeka Obi', totalValue: 150000, shares: 400, status: 'Pending Review', createdDate: '2026-03-10', image: '/assets/invest3.jpg' },
  { id: 'A011', name: 'Johannesburg Office Tower', type: 'Property', owner: 'Lindiwe Dlamini', totalValue: 890000, shares: 2500, status: 'Active', createdDate: '2025-05-18', image: '/assets/property5.jpg' },
  { id: 'A012', name: 'Mombasa Port Warehouse', type: 'Business', owner: 'Nalini Patel', totalValue: 210000, shares: 550, status: 'Suspended', createdDate: '2025-10-22', image: '/assets/business4.jpg' },
];

// ─── KYC Submissions ─────────────────────────────────────────────────────────

export interface KYCSubmission {
  id: string;
  userId: string;
  userName: string;
  wallet: string;
  email: string;
  submissionDate: string;
  documentType: string;
  country: string;
  riskScore: 'Low' | 'Medium' | 'High';
  status: 'Pending' | 'Under Review' | 'Approved' | 'Rejected';
  aiChecks: {
    identityMatch: 'Pass' | 'Fail' | 'Warning';
    documentValidity: 'Pass' | 'Fail' | 'Warning';
    amlScreen: 'Pass' | 'Fail' | 'Warning';
    pepCheck: 'Pass' | 'Fail' | 'Warning';
    sanctionsCheck: 'Pass' | 'Fail' | 'Warning';
  };
  overallAiScore: number;
  auditTrail: { date: string; action: string; by: string }[];
}

export const mockKYC: KYCSubmission[] = [
  { id: 'KYC001', userId: 'U003', userName: 'Fatima Diallo', wallet: '0x3e5A...1b7C', email: 'fatima@example.com', submissionDate: '2026-03-25', documentType: 'Passport', country: 'Senegal', riskScore: 'Low', status: 'Pending', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 95, auditTrail: [{ date: '2026-03-25T10:30:00', action: 'Submitted KYC documents', by: 'User' }] },
  { id: 'KYC002', userId: 'U008', userName: 'Moussa Traoré', wallet: '0x4c7F...8a1D', email: 'moussa@example.com', submissionDate: '2026-03-24', documentType: 'National ID', country: 'Mali', riskScore: 'Medium', status: 'Under Review', aiChecks: { identityMatch: 'Pass', documentValidity: 'Warning', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 72, auditTrail: [{ date: '2026-03-24T09:00:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-24T14:20:00', action: 'Assigned for review', by: 'System' }] },
  { id: 'KYC003', userId: 'U011', userName: 'Adama Coulibaly', wallet: '0x2d5C...9e4F', email: 'adama@example.com', submissionDate: '2026-03-23', documentType: 'Passport', country: 'Ivory Coast', riskScore: 'Low', status: 'Pending', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 91, auditTrail: [{ date: '2026-03-23T11:45:00', action: 'Submitted KYC documents', by: 'User' }] },
  { id: 'KYC004', userId: 'U014', userName: 'Mariama Bah', wallet: '0x5b9F...2d7C', email: 'mariama@example.com', submissionDate: '2026-03-22', documentType: 'Drivers License', country: 'Gambia', riskScore: 'Low', status: 'Approved', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 98, auditTrail: [{ date: '2026-03-22T08:15:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-22T16:30:00', action: 'Approved', by: 'admin@clue.finance' }] },
  { id: 'KYC005', userId: 'U006', userName: 'Chidi Eze', wallet: '0x1b4D...7c2A', email: 'chidi@example.com', submissionDate: '2026-03-20', documentType: 'National ID', country: 'Nigeria', riskScore: 'High', status: 'Rejected', aiChecks: { identityMatch: 'Fail', documentValidity: 'Warning', amlScreen: 'Warning', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 32, auditTrail: [{ date: '2026-03-20T10:00:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-20T15:45:00', action: 'Rejected — Identity mismatch detected', by: 'admin@clue.finance' }] },
  { id: 'KYC006', userId: 'U016', userName: 'Blessing Adeyemi', wallet: '0x9a2B...4e7F', email: 'blessing@example.com', submissionDate: '2026-03-25', documentType: 'Passport', country: 'Nigeria', riskScore: 'Low', status: 'Pending', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 93, auditTrail: [{ date: '2026-03-25T12:00:00', action: 'Submitted KYC documents', by: 'User' }] },
  { id: 'KYC007', userId: 'U017', userName: 'Sekou Keita', wallet: '0x6c3D...1f8A', email: 'sekou@example.com', submissionDate: '2026-03-24', documentType: 'National ID', country: 'Guinea', riskScore: 'Medium', status: 'Under Review', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Warning', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 68, auditTrail: [{ date: '2026-03-24T13:30:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-25T09:00:00', action: 'Assigned for review', by: 'System' }] },
  { id: 'KYC008', userId: 'U018', userName: 'Wanjiku Ngugi', wallet: '0x8d5E...2c9B', email: 'wanjiku@example.com', submissionDate: '2026-03-23', documentType: 'Passport', country: 'Kenya', riskScore: 'Low', status: 'Pending', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 96, auditTrail: [{ date: '2026-03-23T14:15:00', action: 'Submitted KYC documents', by: 'User' }] },
  { id: 'KYC009', userId: 'U019', userName: 'Abdoulaye Diop', wallet: '0x3f7A...5d1C', email: 'abdoulaye@example.com', submissionDate: '2026-03-22', documentType: 'Passport', country: 'Senegal', riskScore: 'High', status: 'Rejected', aiChecks: { identityMatch: 'Warning', documentValidity: 'Fail', amlScreen: 'Warning', pepCheck: 'Warning', sanctionsCheck: 'Pass' }, overallAiScore: 28, auditTrail: [{ date: '2026-03-22T09:30:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-23T11:00:00', action: 'Rejected — Fraudulent document detected', by: 'admin@clue.finance' }] },
  { id: 'KYC010', userId: 'U020', userName: 'Thandi Mkhize', wallet: '0x7b4C...9a3E', email: 'thandi@example.com', submissionDate: '2026-03-21', documentType: 'Drivers License', country: 'South Africa', riskScore: 'Low', status: 'Approved', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 97, auditTrail: [{ date: '2026-03-21T10:00:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-21T17:30:00', action: 'Approved', by: 'admin@clue.finance' }] },
  { id: 'KYC011', userId: 'U021', userName: 'Ibrahim Sesay', wallet: '0x4e8D...6b2F', email: 'ibrahim@example.com', submissionDate: '2026-03-25', documentType: 'National ID', country: 'Sierra Leone', riskScore: 'Low', status: 'Pending', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 89, auditTrail: [{ date: '2026-03-25T15:00:00', action: 'Submitted KYC documents', by: 'User' }] },
  { id: 'KYC012', userId: 'U022', userName: 'Nneka Okonkwo', wallet: '0x1c9E...3d5A', email: 'nneka@example.com', submissionDate: '2026-03-24', documentType: 'Passport', country: 'Nigeria', riskScore: 'Medium', status: 'Under Review', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Warning', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 74, auditTrail: [{ date: '2026-03-24T08:45:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-25T10:15:00', action: 'Assigned for review', by: 'System' }] },
  { id: 'KYC013', userId: 'U023', userName: 'Youssouf Camara', wallet: '0x5d2A...8e4B', email: 'youssouf@example.com', submissionDate: '2026-03-23', documentType: 'Passport', country: 'Mali', riskScore: 'Low', status: 'Approved', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 94, auditTrail: [{ date: '2026-03-23T07:30:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-23T16:45:00', action: 'Approved', by: 'reviewer@clue.finance' }] },
  { id: 'KYC014', userId: 'U024', userName: 'Akinyi Otieno', wallet: '0x9e6B...2f8C', email: 'akinyi@example.com', submissionDate: '2026-03-25', documentType: 'National ID', country: 'Kenya', riskScore: 'Low', status: 'Pending', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 90, auditTrail: [{ date: '2026-03-25T16:30:00', action: 'Submitted KYC documents', by: 'User' }] },
  { id: 'KYC015', userId: 'U025', userName: 'Mamadou Balde', wallet: '0x3a7C...5c1D', email: 'mamadou@example.com', submissionDate: '2026-03-22', documentType: 'Passport', country: 'Guinea-Bissau', riskScore: 'Medium', status: 'Under Review', aiChecks: { identityMatch: 'Pass', documentValidity: 'Warning', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 70, auditTrail: [{ date: '2026-03-22T11:00:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-23T08:30:00', action: 'Assigned for review', by: 'System' }] },
  { id: 'KYC016', userId: 'U026', userName: 'Chioma Igwe', wallet: '0x7d4E...1a9F', email: 'chioma@example.com', submissionDate: '2026-03-21', documentType: 'Drivers License', country: 'Nigeria', riskScore: 'Low', status: 'Approved', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 96, auditTrail: [{ date: '2026-03-21T09:15:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-21T14:00:00', action: 'Approved', by: 'admin@clue.finance' }] },
  { id: 'KYC017', userId: 'U027', userName: 'Ousmane Ndiaye', wallet: '0x2b8F...6d3A', email: 'ousmane@example.com', submissionDate: '2026-03-25', documentType: 'Passport', country: 'Senegal', riskScore: 'Low', status: 'Pending', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 92, auditTrail: [{ date: '2026-03-25T17:00:00', action: 'Submitted KYC documents', by: 'User' }] },
  { id: 'KYC018', userId: 'U028', userName: 'Amina Toure', wallet: '0x8c5D...4e7B', email: 'amina@example.com', submissionDate: '2026-03-24', documentType: 'National ID', country: 'Guinea', riskScore: 'Medium', status: 'Under Review', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Warning', sanctionsCheck: 'Pass' }, overallAiScore: 76, auditTrail: [{ date: '2026-03-24T10:45:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-25T11:30:00', action: 'Assigned for review', by: 'System' }] },
  { id: 'KYC019', userId: 'U029', userName: 'Sipho Ndlovu', wallet: '0x4a9E...8b2C', email: 'sipho@example.com', submissionDate: '2026-03-20', documentType: 'Passport', country: 'South Africa', riskScore: 'Low', status: 'Approved', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 99, auditTrail: [{ date: '2026-03-20T08:00:00', action: 'Submitted KYC documents', by: 'User' }, { date: '2026-03-20T12:30:00', action: 'Approved', by: 'admin@clue.finance' }] },
  { id: 'KYC020', userId: 'U030', userName: 'Femi Adesanya', wallet: '0x6e1A...3c5D', email: 'femi@example.com', submissionDate: '2026-03-25', documentType: 'National ID', country: 'Nigeria', riskScore: 'Low', status: 'Pending', aiChecks: { identityMatch: 'Pass', documentValidity: 'Pass', amlScreen: 'Pass', pepCheck: 'Pass', sanctionsCheck: 'Pass' }, overallAiScore: 88, auditTrail: [{ date: '2026-03-25T18:00:00', action: 'Submitted KYC documents', by: 'User' }] },
];

// ─── Transactions ────────────────────────────────────────────────────────────

export interface Transaction {
  id: string;
  type: 'Buy' | 'Sell' | 'Payout';
  user: string;
  asset: string;
  shares: number;
  amount: number;
  date: string;
  status: 'Completed' | 'Pending' | 'Failed';
  txHash: string;
}

export const mockTransactions: Transaction[] = [
  { id: 'TX001', type: 'Buy', user: 'Amara Okafor', asset: 'Lagos Marina Apartments', shares: 50, amount: 22500, date: '2026-03-25T14:30:00', status: 'Completed', txHash: '0xabc...def1' },
  { id: 'TX002', type: 'Buy', user: 'Kwame Mensah', asset: 'Nairobi Solar Farm', shares: 100, amount: 29000, date: '2026-03-25T12:15:00', status: 'Completed', txHash: '0xabc...def2' },
  { id: 'TX003', type: 'Sell', user: 'Asha Kimani', asset: 'Accra Tech Hub', shares: 30, amount: 12000, date: '2026-03-25T10:00:00', status: 'Completed', txHash: '0xabc...def3' },
  { id: 'TX004', type: 'Payout', user: 'Obinna Nwosu', asset: 'Johannesburg Office Tower', shares: 0, amount: 3200, date: '2026-03-24T16:45:00', status: 'Completed', txHash: '0xabc...def4' },
  { id: 'TX005', type: 'Buy', user: 'Tendai Moyo', asset: 'Kigali Innovation Center', shares: 75, amount: 26786, date: '2026-03-24T14:20:00', status: 'Completed', txHash: '0xabc...def5' },
  { id: 'TX006', type: 'Buy', user: 'Nalini Patel', asset: 'Zanzibar Beach Resort', shares: 40, amount: 14000, date: '2026-03-24T11:30:00', status: 'Pending', txHash: '0xabc...def6' },
  { id: 'TX007', type: 'Sell', user: 'Kofi Asante', asset: 'Kumasi Cocoa Plantation', shares: 60, amount: 20500, date: '2026-03-24T09:15:00', status: 'Completed', txHash: '0xabc...def7' },
  { id: 'TX008', type: 'Payout', user: 'Zainab Hassan', asset: 'Dar es Salaam Logistics Co.', shares: 0, amount: 1850, date: '2026-03-23T17:00:00', status: 'Completed', txHash: '0xabc...def8' },
  { id: 'TX009', type: 'Buy', user: 'Emeka Obi', asset: 'Lagos Fintech Startup Fund', shares: 25, amount: 9375, date: '2026-03-23T15:30:00', status: 'Failed', txHash: '0xabc...def9' },
  { id: 'TX010', type: 'Buy', user: 'Lindiwe Dlamini', asset: 'Cape Town Waterfront Villa', shares: 80, amount: 38400, date: '2026-03-23T13:00:00', status: 'Completed', txHash: '0xabc...defa' },
  { id: 'TX011', type: 'Sell', user: 'Amara Okafor', asset: 'Nairobi Solar Farm', shares: 20, amount: 5800, date: '2026-03-23T10:45:00', status: 'Completed', txHash: '0xabc...defb' },
  { id: 'TX012', type: 'Buy', user: 'Kwame Mensah', asset: 'Kumasi Cocoa Plantation', shares: 45, amount: 15375, date: '2026-03-22T16:20:00', status: 'Completed', txHash: '0xabc...defc' },
  { id: 'TX013', type: 'Payout', user: 'Asha Kimani', asset: 'Nairobi Solar Farm', shares: 0, amount: 4500, date: '2026-03-22T14:00:00', status: 'Completed', txHash: '0xabc...defd' },
  { id: 'TX014', type: 'Buy', user: 'Fatima Diallo', asset: 'Lagos Marina Apartments', shares: 35, amount: 15750, date: '2026-03-22T11:30:00', status: 'Completed', txHash: '0xabc...defe' },
  { id: 'TX015', type: 'Sell', user: 'Tendai Moyo', asset: 'Accra Tech Hub', shares: 50, amount: 20000, date: '2026-03-22T09:00:00', status: 'Completed', txHash: '0xabc...deff' },
  { id: 'TX016', type: 'Buy', user: 'Obinna Nwosu', asset: 'Zanzibar Beach Resort', shares: 90, amount: 31500, date: '2026-03-21T15:45:00', status: 'Completed', txHash: '0xabc...df10' },
  { id: 'TX017', type: 'Payout', user: 'Kofi Asante', asset: 'Kumasi Cocoa Plantation', shares: 0, amount: 2750, date: '2026-03-21T13:15:00', status: 'Pending', txHash: '0xabc...df11' },
  { id: 'TX018', type: 'Buy', user: 'Zainab Hassan', asset: 'Kigali Innovation Center', shares: 55, amount: 19643, date: '2026-03-21T10:30:00', status: 'Completed', txHash: '0xabc...df12' },
  { id: 'TX019', type: 'Sell', user: 'Emeka Obi', asset: 'Lagos Marina Apartments', shares: 15, amount: 6750, date: '2026-03-20T16:00:00', status: 'Completed', txHash: '0xabc...df13' },
  { id: 'TX020', type: 'Buy', user: 'Nalini Patel', asset: 'Cape Town Waterfront Villa', shares: 30, amount: 14400, date: '2026-03-20T12:30:00', status: 'Completed', txHash: '0xabc...df14' },
];

// ─── Payouts ─────────────────────────────────────────────────────────────────

export interface Payout {
  id: string;
  asset: string;
  period: string;
  totalAmount: number;
  recipients: number;
  status: 'Distributed' | 'Pending' | 'Failed';
  date: string;
}

export const mockPayouts: Payout[] = [
  { id: 'P001', asset: 'Lagos Marina Apartments', period: 'Mar 2026', totalAmount: 9000, recipients: 42, status: 'Distributed', date: '2026-03-15' },
  { id: 'P002', asset: 'Nairobi Solar Farm', period: 'Mar 2026', totalAmount: 11600, recipients: 78, status: 'Distributed', date: '2026-03-15' },
  { id: 'P003', asset: 'Johannesburg Office Tower', period: 'Mar 2026', totalAmount: 17800, recipients: 95, status: 'Pending', date: '2026-03-28' },
  { id: 'P004', asset: 'Kumasi Cocoa Plantation', period: 'Mar 2026', totalAmount: 8200, recipients: 56, status: 'Pending', date: '2026-03-28' },
  { id: 'P005', asset: 'Cape Town Waterfront Villa', period: 'Feb 2026', totalAmount: 14400, recipients: 65, status: 'Distributed', date: '2026-02-15' },
  { id: 'P006', asset: 'Accra Tech Hub', period: 'Feb 2026', totalAmount: 6400, recipients: 38, status: 'Distributed', date: '2026-02-15' },
  { id: 'P007', asset: 'Dar es Salaam Logistics Co.', period: 'Feb 2026', totalAmount: 3700, recipients: 24, status: 'Distributed', date: '2026-02-15' },
  { id: 'P008', asset: 'Zanzibar Beach Resort', period: 'Feb 2026', totalAmount: 12600, recipients: 72, status: 'Distributed', date: '2026-02-15' },
  { id: 'P009', asset: 'Kigali Innovation Center', period: 'Feb 2026', totalAmount: 5000, recipients: 31, status: 'Distributed', date: '2026-02-15' },
  { id: 'P010', asset: 'Lagos Marina Apartments', period: 'Feb 2026', totalAmount: 9000, recipients: 42, status: 'Distributed', date: '2026-02-15' },
  { id: 'P011', asset: 'Nairobi Solar Farm', period: 'Jan 2026', totalAmount: 11600, recipients: 74, status: 'Distributed', date: '2026-01-15' },
  { id: 'P012', asset: 'Johannesburg Office Tower', period: 'Jan 2026', totalAmount: 17800, recipients: 90, status: 'Distributed', date: '2026-01-15' },
  { id: 'P013', asset: 'Mombasa Port Warehouse', period: 'Jan 2026', totalAmount: 4200, recipients: 28, status: 'Failed', date: '2026-01-15' },
  { id: 'P014', asset: 'Kumasi Cocoa Plantation', period: 'Jan 2026', totalAmount: 8200, recipients: 52, status: 'Distributed', date: '2026-01-15' },
  { id: 'P015', asset: 'Cape Town Waterfront Villa', period: 'Jan 2026', totalAmount: 14400, recipients: 63, status: 'Failed', date: '2026-01-15' },
];

// ─── Marketplace Listings ────────────────────────────────────────────────────

export interface MarketListing {
  id: string;
  asset: string;
  seller: string;
  shares: number;
  pricePerShare: number;
  listedDate: string;
  status: 'Active' | 'Pending Approval' | 'Sold' | 'Removed';
}

export const mockListings: MarketListing[] = [
  { id: 'ML001', asset: 'Lagos Marina Apartments', seller: 'Emeka Obi', shares: 15, pricePerShare: 465, listedDate: '2026-03-24', status: 'Active' },
  { id: 'ML002', asset: 'Nairobi Solar Farm', seller: 'Asha Kimani', shares: 40, pricePerShare: 298, listedDate: '2026-03-23', status: 'Active' },
  { id: 'ML003', asset: 'Accra Tech Hub', seller: 'Kwame Mensah', shares: 25, pricePerShare: 412, listedDate: '2026-03-22', status: 'Pending Approval' },
  { id: 'ML004', asset: 'Cape Town Waterfront Villa', seller: 'Lindiwe Dlamini', shares: 50, pricePerShare: 492, listedDate: '2026-03-21', status: 'Active' },
  { id: 'ML005', asset: 'Kumasi Cocoa Plantation', seller: 'Kofi Asante', shares: 30, pricePerShare: 350, listedDate: '2026-03-20', status: 'Sold' },
  { id: 'ML006', asset: 'Zanzibar Beach Resort', seller: 'Zainab Hassan', shares: 20, pricePerShare: 358, listedDate: '2026-03-19', status: 'Active' },
  { id: 'ML007', asset: 'Kigali Innovation Center', seller: 'Tendai Moyo', shares: 35, pricePerShare: 365, listedDate: '2026-03-18', status: 'Active' },
  { id: 'ML008', asset: 'Johannesburg Office Tower', seller: 'Obinna Nwosu', shares: 60, pricePerShare: 362, listedDate: '2026-03-17', status: 'Removed' },
  { id: 'ML009', asset: 'Dar es Salaam Logistics Co.', seller: 'Nalini Patel', shares: 10, pricePerShare: 378, listedDate: '2026-03-25', status: 'Pending Approval' },
  { id: 'ML010', asset: 'Lagos Fintech Startup Fund', seller: 'Amara Okafor', shares: 20, pricePerShare: 385, listedDate: '2026-03-25', status: 'Active' },
];

// ─── Recent Activity ─────────────────────────────────────────────────────────

export interface ActivityItem {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  status: 'Completed' | 'Pending' | 'Failed';
}

export const mockActivity: ActivityItem[] = [
  { id: 'ACT001', timestamp: '2026-03-27T14:30:00', user: 'Amara Okafor', action: 'Bought 50 shares of Lagos Marina Apartments', status: 'Completed' },
  { id: 'ACT002', timestamp: '2026-03-27T13:45:00', user: 'Fatima Diallo', action: 'KYC submitted', status: 'Pending' },
  { id: 'ACT003', timestamp: '2026-03-27T12:20:00', user: 'Kwame Mensah', action: 'Created asset: Accra Tech Hub Phase 2', status: 'Pending' },
  { id: 'ACT004', timestamp: '2026-03-27T11:15:00', user: 'System', action: 'Payout distributed for Nairobi Solar Farm', status: 'Completed' },
  { id: 'ACT005', timestamp: '2026-03-27T10:30:00', user: 'Asha Kimani', action: 'Sold 30 shares of Accra Tech Hub', status: 'Completed' },
  { id: 'ACT006', timestamp: '2026-03-27T09:00:00', user: 'Moussa Traoré', action: 'KYC submitted', status: 'Pending' },
  { id: 'ACT007', timestamp: '2026-03-26T17:45:00', user: 'Tendai Moyo', action: 'Bought 75 shares of Kigali Innovation Center', status: 'Completed' },
  { id: 'ACT008', timestamp: '2026-03-26T16:30:00', user: 'Obinna Nwosu', action: 'Created asset: Abuja Shopping Complex', status: 'Pending' },
  { id: 'ACT009', timestamp: '2026-03-26T15:00:00', user: 'Emeka Obi', action: 'Bought 25 shares of Lagos Fintech Startup Fund', status: 'Failed' },
  { id: 'ACT010', timestamp: '2026-03-26T14:15:00', user: 'Lindiwe Dlamini', action: 'Bought 80 shares of Cape Town Waterfront Villa', status: 'Completed' },
];

// ─── Recent Trades (Marketplace) ─────────────────────────────────────────────

export interface RecentTrade {
  id: string;
  asset: string;
  buyer: string;
  seller: string;
  shares: number;
  pricePerShare: number;
  date: string;
}

export const mockRecentTrades: RecentTrade[] = [
  { id: 'RT001', asset: 'Kumasi Cocoa Plantation', buyer: 'Amara Okafor', seller: 'Kofi Asante', shares: 30, pricePerShare: 350, date: '2026-03-25T14:00:00' },
  { id: 'RT002', asset: 'Lagos Marina Apartments', buyer: 'Tendai Moyo', seller: 'Emeka Obi', shares: 10, pricePerShare: 460, date: '2026-03-24T11:30:00' },
  { id: 'RT003', asset: 'Nairobi Solar Farm', buyer: 'Obinna Nwosu', seller: 'Asha Kimani', shares: 25, pricePerShare: 295, date: '2026-03-23T16:15:00' },
  { id: 'RT004', asset: 'Cape Town Waterfront Villa', buyer: 'Kwame Mensah', seller: 'Lindiwe Dlamini', shares: 15, pricePerShare: 488, date: '2026-03-22T09:45:00' },
  { id: 'RT005', asset: 'Zanzibar Beach Resort', buyer: 'Nalini Patel', seller: 'Zainab Hassan', shares: 20, pricePerShare: 355, date: '2026-03-21T13:00:00' },
];

// ─── Detailed KYC Records (for detail pages) ────────────────────────────────

export interface KYCDocument {
  type: string;
  category: string;
  uploadDate: string;
  fileSize: string;
}

export interface DetailedKYC extends KYCSubmission {
  documents: KYCDocument[];
  previousSubmissions: { date: string; status: string; reason?: string }[];
}

export const detailedKYCRecords: DetailedKYC[] = [
  {
    ...mockKYC[0],
    documents: [
      { type: 'Passport', category: 'Identity Document', uploadDate: '2026-03-25', fileSize: '2.4 MB' },
      { type: 'Proof of Address', category: 'Utility Bill', uploadDate: '2026-03-25', fileSize: '1.1 MB' },
      { type: 'Bank Statement', category: 'Financial Document', uploadDate: '2026-03-25', fileSize: '890 KB' },
    ],
    previousSubmissions: [],
  },
  {
    ...mockKYC[1],
    documents: [
      { type: 'National ID', category: 'Identity Document', uploadDate: '2026-03-24', fileSize: '1.8 MB' },
      { type: 'Proof of Address', category: 'Electricity Bill', uploadDate: '2026-03-24', fileSize: '1.3 MB' },
    ],
    previousSubmissions: [
      { date: '2026-02-10', status: 'Rejected', reason: 'Blurry document image' },
    ],
  },
  {
    ...mockKYC[2],
    documents: [
      { type: 'Passport', category: 'Identity Document', uploadDate: '2026-03-23', fileSize: '2.1 MB' },
      { type: 'Proof of Address', category: 'Water Bill', uploadDate: '2026-03-23', fileSize: '950 KB' },
      { type: 'Bank Statement', category: 'Financial Document', uploadDate: '2026-03-23', fileSize: '1.2 MB' },
    ],
    previousSubmissions: [],
  },
  {
    ...mockKYC[3],
    documents: [
      { type: 'Drivers License', category: 'Identity Document', uploadDate: '2026-03-22', fileSize: '1.5 MB' },
      { type: 'Proof of Address', category: 'Internet Bill', uploadDate: '2026-03-22', fileSize: '780 KB' },
    ],
    previousSubmissions: [],
  },
  {
    ...mockKYC[4],
    documents: [
      { type: 'National ID', category: 'Identity Document', uploadDate: '2026-03-20', fileSize: '1.9 MB' },
      { type: 'Proof of Address', category: 'Utility Bill', uploadDate: '2026-03-20', fileSize: '1.0 MB' },
    ],
    previousSubmissions: [
      { date: '2026-01-05', status: 'Rejected', reason: 'Document expired' },
      { date: '2025-11-20', status: 'Rejected', reason: 'Name mismatch on documents' },
    ],
  },
  {
    ...mockKYC[5],
    documents: [
      { type: 'Passport', category: 'Identity Document', uploadDate: '2026-03-25', fileSize: '2.2 MB' },
      { type: 'Proof of Address', category: 'Bank Letter', uploadDate: '2026-03-25', fileSize: '650 KB' },
      { type: 'Bank Statement', category: 'Financial Document', uploadDate: '2026-03-25', fileSize: '1.4 MB' },
    ],
    previousSubmissions: [],
  },
];

export function getDetailedKYC(id: string): DetailedKYC | undefined {
  const detailed = detailedKYCRecords.find((k) => k.id === id);
  if (detailed) return detailed;
  const basic = mockKYC.find((k) => k.id === id);
  if (!basic) return undefined;
  return {
    ...basic,
    documents: [
      { type: basic.documentType, category: 'Identity Document', uploadDate: basic.submissionDate, fileSize: '1.8 MB' },
      { type: 'Proof of Address', category: 'Utility Bill', uploadDate: basic.submissionDate, fileSize: '1.0 MB' },
    ],
    previousSubmissions: [],
  };
}

// ─── User Detail Data ────────────────────────────────────────────────────────

export interface UserHolding {
  assetId: string;
  assetName: string;
  shares: number;
  value: number;
  yield: number;
}

export interface UserDetail extends AdminUser {
  totalInvested: number;
  yieldEarned: number;
  totalTransactions: number;
  holdings: UserHolding[];
  kycSubmissionId?: string;
  verificationDate?: string;
}

export const userDetails: Record<string, UserDetail> = {
  U001: { ...mockUsers[0], totalInvested: 67500, yieldEarned: 4200, totalTransactions: 12, holdings: [{ assetId: 'A001', assetName: 'Lagos Marina Apartments', shares: 100, value: 45000, yield: 1800 }, { assetId: 'A003', assetName: 'Nairobi Solar Farm', shares: 50, value: 14500, yield: 1200 }, { assetId: 'A007', assetName: 'Kumasi Cocoa Plantation', shares: 30, value: 10250, yield: 1200 }], verificationDate: '2025-08-20' },
  U002: { ...mockUsers[1], totalInvested: 112000, yieldEarned: 7800, totalTransactions: 18, holdings: [{ assetId: 'A002', assetName: 'Accra Tech Hub', shares: 120, value: 48000, yield: 2400 }, { assetId: 'A003', assetName: 'Nairobi Solar Farm', shares: 100, value: 29000, yield: 2400 }, { assetId: 'A007', assetName: 'Kumasi Cocoa Plantation', shares: 45, value: 15375, yield: 1200 }, { assetId: 'A009', assetName: 'Zanzibar Beach Resort', shares: 30, value: 10500, yield: 900 }, { assetId: 'A004', assetName: 'Cape Town Waterfront Villa', shares: 15, value: 7200, yield: 900 }], verificationDate: '2025-07-15' },
  U004: { ...mockUsers[3], totalInvested: 46429, yieldEarned: 2800, totalTransactions: 8, holdings: [{ assetId: 'A008', assetName: 'Kigali Innovation Center', shares: 75, value: 26786, yield: 1500 }, { assetId: 'A002', assetName: 'Accra Tech Hub', shares: 50, value: 20000, yield: 1300 }], verificationDate: '2025-10-01' },
  U005: { ...mockUsers[4], totalInvested: 14400, yieldEarned: 720, totalTransactions: 3, holdings: [{ assetId: 'A004', assetName: 'Cape Town Waterfront Villa', shares: 30, value: 14400, yield: 720 }], verificationDate: '2025-11-20' },
  U007: { ...mockUsers[6], totalInvested: 89000, yieldEarned: 6100, totalTransactions: 15, holdings: [{ assetId: 'A003', assetName: 'Nairobi Solar Farm', shares: 150, value: 43500, yield: 3600 }, { assetId: 'A002', assetName: 'Accra Tech Hub', shares: 30, value: 12000, yield: 600 }, { assetId: 'A009', assetName: 'Zanzibar Beach Resort', shares: 50, value: 17500, yield: 1050 }, { assetId: 'A001', assetName: 'Lagos Marina Apartments', shares: 35, value: 15750, yield: 850 }], verificationDate: '2025-06-10' },
  U009: { ...mockUsers[8], totalInvested: 33350, yieldEarned: 2200, totalTransactions: 6, holdings: [{ assetId: 'A006', assetName: 'Dar es Salaam Logistics Co.', shares: 80, value: 29600, yield: 1400 }, { assetId: 'A009', assetName: 'Zanzibar Beach Resort', shares: 10, value: 3500, yield: 800 }], verificationDate: '2025-10-28' },
  U010: { ...mockUsers[9], totalInvested: 156000, yieldEarned: 11200, totalTransactions: 24, holdings: [{ assetId: 'A011', assetName: 'Johannesburg Office Tower', shares: 200, value: 71200, yield: 4800 }, { assetId: 'A001', assetName: 'Lagos Marina Apartments', shares: 80, value: 36000, yield: 2400 }, { assetId: 'A009', assetName: 'Zanzibar Beach Resort', shares: 90, value: 31500, yield: 2100 }, { assetId: 'A003', assetName: 'Nairobi Solar Farm', shares: 20, value: 5800, yield: 600 }, { assetId: 'A007', assetName: 'Kumasi Cocoa Plantation', shares: 25, value: 8550, yield: 900 }, { assetId: 'A008', assetName: 'Kigali Innovation Center', shares: 10, value: 3571, yield: 400 }], verificationDate: '2025-05-05' },
  U012: { ...mockUsers[11], totalInvested: 38400, yieldEarned: 1800, totalTransactions: 4, holdings: [{ assetId: 'A004', assetName: 'Cape Town Waterfront Villa', shares: 80, value: 38400, yield: 1800 }], verificationDate: '2025-12-22' },
  U013: { ...mockUsers[12], totalInvested: 52125, yieldEarned: 3400, totalTransactions: 9, holdings: [{ assetId: 'A001', assetName: 'Lagos Marina Apartments', shares: 60, value: 27000, yield: 1400 }, { assetId: 'A010', assetName: 'Lagos Fintech Startup Fund', shares: 25, value: 9375, yield: 800 }, { assetId: 'A007', assetName: 'Kumasi Cocoa Plantation', shares: 46, value: 15750, yield: 1200 }], verificationDate: '2025-08-18' },
  U015: { ...mockUsers[14], totalInvested: 35875, yieldEarned: 2600, totalTransactions: 7, holdings: [{ assetId: 'A007', assetName: 'Kumasi Cocoa Plantation', shares: 60, value: 20500, yield: 1400 }, { assetId: 'A002', assetName: 'Accra Tech Hub', shares: 38, value: 15375, yield: 1200 }], verificationDate: '2025-10-10' },
};

export function getUserDetail(id: string): UserDetail | undefined {
  if (userDetails[id]) return userDetails[id];
  const user = mockUsers.find((u) => u.id === id);
  if (!user) return undefined;
  return { ...user, totalInvested: 0, yieldEarned: 0, totalTransactions: 0, holdings: [] };
}

// ─── Asset Detail Data ───────────────────────────────────────────────────────

export interface AssetHolder {
  userId: string;
  address: string;
  name: string;
  shares: number;
  percentage: number;
  joinedDate: string;
}

export interface AssetPayoutHistory {
  period: string;
  totalDistributed: number;
  date: string;
}

export interface AssetDetail extends AdminAsset {
  location: string;
  sharePrice: number;
  owners: number;
  sharesAvailable: number;
  monthlyYield: number;
  changePercent: number;
  holders: AssetHolder[];
  payoutHistory: AssetPayoutHistory[];
}

export const assetDetails: Record<string, AssetDetail> = {
  A001: { ...mockAssets[0], location: 'Victoria Island, Lagos', sharePrice: 450, owners: 42, sharesAvailable: 320, monthlyYield: 9000, changePercent: 3.2, holders: [{ userId: 'U001', address: '0x7a3B...4f2E', name: 'Amara Okafor', shares: 100, percentage: 10, joinedDate: '2025-08-25' }, { userId: 'U010', address: '0x8f3B...1a6E', name: 'Obinna Nwosu', shares: 80, percentage: 8, joinedDate: '2025-09-01' }, { userId: 'U013', address: '0x1a4E...6c8B', name: 'Emeka Obi', shares: 60, percentage: 6, joinedDate: '2025-08-20' }, { userId: 'U007', address: '0x9d6E...2f5B', name: 'Asha Kimani', shares: 35, percentage: 3.5, joinedDate: '2025-09-15' }], payoutHistory: [{ period: 'Mar 2026', totalDistributed: 9000, date: '2026-03-15' }, { period: 'Feb 2026', totalDistributed: 9000, date: '2026-02-15' }, { period: 'Jan 2026', totalDistributed: 8500, date: '2026-01-15' }] },
  A002: { ...mockAssets[1], location: 'East Legon, Accra', sharePrice: 400, owners: 38, sharesAvailable: 180, monthlyYield: 6400, changePercent: 2.8, holders: [{ userId: 'U002', address: '0x8c1D...9a3F', name: 'Kwame Mensah', shares: 120, percentage: 15, joinedDate: '2025-09-10' }, { userId: 'U004', address: '0x2f8B...6d4E', name: 'Tendai Moyo', shares: 50, percentage: 6.25, joinedDate: '2025-10-05' }, { userId: 'U015', address: '0x3c6A...8e1D', name: 'Kofi Asante', shares: 38, percentage: 4.75, joinedDate: '2025-09-30' }, { userId: 'U007', address: '0x9d6E...2f5B', name: 'Asha Kimani', shares: 30, percentage: 3.75, joinedDate: '2025-10-20' }], payoutHistory: [{ period: 'Feb 2026', totalDistributed: 6400, date: '2026-02-15' }, { period: 'Jan 2026', totalDistributed: 6100, date: '2026-01-15' }] },
  A003: { ...mockAssets[2], location: 'Athi River, Nairobi', sharePrice: 290, owners: 78, sharesAvailable: 450, monthlyYield: 11600, changePercent: 4.5, holders: [{ userId: 'U007', address: '0x9d6E...2f5B', name: 'Asha Kimani', shares: 150, percentage: 7.5, joinedDate: '2025-07-20' }, { userId: 'U002', address: '0x8c1D...9a3F', name: 'Kwame Mensah', shares: 100, percentage: 5, joinedDate: '2025-08-01' }, { userId: 'U001', address: '0x7a3B...4f2E', name: 'Amara Okafor', shares: 50, percentage: 2.5, joinedDate: '2025-09-15' }, { userId: 'U010', address: '0x8f3B...1a6E', name: 'Obinna Nwosu', shares: 20, percentage: 1, joinedDate: '2025-10-10' }], payoutHistory: [{ period: 'Mar 2026', totalDistributed: 11600, date: '2026-03-15' }, { period: 'Feb 2026', totalDistributed: 11600, date: '2026-02-15' }, { period: 'Jan 2026', totalDistributed: 11600, date: '2026-01-15' }] },
  A004: { ...mockAssets[3], location: 'V&A Waterfront, Cape Town', sharePrice: 480, owners: 65, sharesAvailable: 280, monthlyYield: 14400, changePercent: 1.9, holders: [{ userId: 'U012', address: '0x7f8D...3b2A', name: 'Lindiwe Dlamini', shares: 80, percentage: 5.3, joinedDate: '2025-10-05' }, { userId: 'U005', address: '0x5a9C...3e8F', name: 'Nalini Patel', shares: 30, percentage: 2, joinedDate: '2025-11-10' }, { userId: 'U002', address: '0x8c1D...9a3F', name: 'Kwame Mensah', shares: 15, percentage: 1, joinedDate: '2026-01-05' }], payoutHistory: [{ period: 'Feb 2026', totalDistributed: 14400, date: '2026-02-15' }, { period: 'Jan 2026', totalDistributed: 14400, date: '2026-01-15' }] },
  A005: { ...mockAssets[4], location: 'Wuse District, Abuja', sharePrice: 483, owners: 0, sharesAvailable: 600, monthlyYield: 0, changePercent: 0, holders: [], payoutHistory: [] },
  A006: { ...mockAssets[5], location: 'Kariakoo, Dar es Salaam', sharePrice: 370, owners: 24, sharesAvailable: 200, monthlyYield: 3700, changePercent: 2.1, holders: [{ userId: 'U009', address: '0x6e2A...5d9C', name: 'Zainab Hassan', shares: 80, percentage: 16, joinedDate: '2025-11-20' }], payoutHistory: [{ period: 'Feb 2026', totalDistributed: 3700, date: '2026-02-15' }, { period: 'Jan 2026', totalDistributed: 3500, date: '2026-01-15' }] },
  A007: { ...mockAssets[6], location: 'Ejisu, Kumasi', sharePrice: 342, owners: 56, sharesAvailable: 380, monthlyYield: 8200, changePercent: 3.8, holders: [{ userId: 'U015', address: '0x3c6A...8e1D', name: 'Kofi Asante', shares: 60, percentage: 5, joinedDate: '2025-06-25' }, { userId: 'U013', address: '0x1a4E...6c8B', name: 'Emeka Obi', shares: 46, percentage: 3.8, joinedDate: '2025-08-10' }, { userId: 'U002', address: '0x8c1D...9a3F', name: 'Kwame Mensah', shares: 45, percentage: 3.75, joinedDate: '2025-09-20' }, { userId: 'U001', address: '0x7a3B...4f2E', name: 'Amara Okafor', shares: 30, percentage: 2.5, joinedDate: '2025-10-15' }, { userId: 'U010', address: '0x8f3B...1a6E', name: 'Obinna Nwosu', shares: 25, percentage: 2.1, joinedDate: '2025-11-01' }], payoutHistory: [{ period: 'Mar 2026', totalDistributed: 8200, date: '2026-03-15' }, { period: 'Feb 2026', totalDistributed: 8200, date: '2026-02-15' }, { period: 'Jan 2026', totalDistributed: 8200, date: '2026-01-15' }] },
  A008: { ...mockAssets[7], location: 'Kigali Heights, Kigali', sharePrice: 357, owners: 31, sharesAvailable: 250, monthlyYield: 5000, changePercent: 2.4, holders: [{ userId: 'U004', address: '0x2f8B...6d4E', name: 'Tendai Moyo', shares: 75, percentage: 10.7, joinedDate: '2025-12-10' }, { userId: 'U009', address: '0x6e2A...5d9C', name: 'Zainab Hassan', shares: 55, percentage: 7.9, joinedDate: '2026-01-05' }, { userId: 'U010', address: '0x8f3B...1a6E', name: 'Obinna Nwosu', shares: 10, percentage: 1.4, joinedDate: '2026-02-01' }], payoutHistory: [{ period: 'Feb 2026', totalDistributed: 5000, date: '2026-02-15' }, { period: 'Jan 2026', totalDistributed: 4800, date: '2026-01-15' }] },
  A009: { ...mockAssets[8], location: 'Stone Town, Zanzibar', sharePrice: 350, owners: 72, sharesAvailable: 320, monthlyYield: 12600, changePercent: 5.1, holders: [{ userId: 'U010', address: '0x8f3B...1a6E', name: 'Obinna Nwosu', shares: 90, percentage: 5, joinedDate: '2025-09-05' }, { userId: 'U007', address: '0x9d6E...2f5B', name: 'Asha Kimani', shares: 50, percentage: 2.8, joinedDate: '2025-09-20' }, { userId: 'U002', address: '0x8c1D...9a3F', name: 'Kwame Mensah', shares: 30, percentage: 1.7, joinedDate: '2025-10-10' }, { userId: 'U009', address: '0x6e2A...5d9C', name: 'Zainab Hassan', shares: 10, percentage: 0.6, joinedDate: '2025-11-05' }], payoutHistory: [{ period: 'Feb 2026', totalDistributed: 12600, date: '2026-02-15' }, { period: 'Jan 2026', totalDistributed: 12000, date: '2026-01-15' }] },
  A010: { ...mockAssets[9], location: 'Lekki, Lagos', sharePrice: 375, owners: 0, sharesAvailable: 400, monthlyYield: 0, changePercent: 0, holders: [], payoutHistory: [] },
  A011: { ...mockAssets[10], location: 'Sandton, Johannesburg', sharePrice: 356, owners: 95, sharesAvailable: 500, monthlyYield: 17800, changePercent: 2.6, holders: [{ userId: 'U010', address: '0x8f3B...1a6E', name: 'Obinna Nwosu', shares: 200, percentage: 8, joinedDate: '2025-05-25' }], payoutHistory: [{ period: 'Mar 2026', totalDistributed: 17800, date: '2026-03-15' }, { period: 'Feb 2026', totalDistributed: 17800, date: '2026-02-15' }, { period: 'Jan 2026', totalDistributed: 17800, date: '2026-01-15' }] },
  A012: { ...mockAssets[11], location: 'Port Reitz, Mombasa', sharePrice: 382, owners: 28, sharesAvailable: 150, monthlyYield: 4200, changePercent: -1.2, holders: [{ userId: 'U005', address: '0x5a9C...3e8F', name: 'Nalini Patel', shares: 40, percentage: 7.3, joinedDate: '2025-10-28' }], payoutHistory: [{ period: 'Jan 2026', totalDistributed: 4200, date: '2026-01-15' }] },
};

export function getAssetDetail(id: string): AssetDetail | undefined {
  if (assetDetails[id]) return assetDetails[id];
  const asset = mockAssets.find((a) => a.id === id);
  if (!asset) return undefined;
  return { ...asset, location: 'N/A', sharePrice: asset.totalValue / asset.shares, owners: 0, sharesAvailable: asset.shares, monthlyYield: 0, changePercent: 0, holders: [], payoutHistory: [] };
}

// ─── Extended Transaction Details ──────────────────────────────────────────

export interface TransactionDetail extends Transaction {
  fromAddress: string;
  toAddress: string;
  assetId: string;
  pricePerShare: number;
  gasFee: number;
  network: string;
  blockNumber: number;
  fullTxHash: string;
  contractAddress: string;
  tokenId: string;
  confirmations: number;
  complianceChecks: {
    amlCheck: 'Passed' | 'Failed' | 'Pending';
    sanctionsCheck: 'Clear' | 'Flagged' | 'Pending';
    transactionLimitCheck: 'Within Limits' | 'Exceeded' | 'Pending';
    walletRiskScore: 'Low' | 'Medium' | 'High';
  };
  adminNotes: string;
}

export const transactionDetails: Record<string, TransactionDetail> = {
  TX001: { ...mockTransactions[0], fromAddress: '0x7a3B8c2D1e9F4a6B5c8D7e0F1a2B3c4D5e6F4f2E', toAddress: '0x1a2B3c4D5e6F7a8B9c0D1e2F3a4B5c6D7e8F9a0B', assetId: 'A001', pricePerShare: 450, gasFee: 0.0023, network: 'BNB Chain', blockNumber: 48293847, fullTxHash: '0xabc123def456789012345678901234567890abcdef1234567890abcdef123def1', contractAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', tokenId: 'ERC-1155 #1001', confirmations: 847, complianceChecks: { amlCheck: 'Passed', sanctionsCheck: 'Clear', transactionLimitCheck: 'Within Limits', walletRiskScore: 'Low' }, adminNotes: '' },
  TX002: { ...mockTransactions[1], fromAddress: '0x8c1D2e3F4a5B6c7D8e9F0a1B2c3D4e5F6a7B9a3F', toAddress: '0x2b3C4d5E6f7A8b9C0d1E2f3A4b5C6d7E8f9A0b1C', assetId: 'A003', pricePerShare: 290, gasFee: 0.0031, network: 'BNB Chain', blockNumber: 48293712, fullTxHash: '0xdef456789012345678901234567890abcdef1234567890abcdef123456789def2', contractAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', tokenId: 'ERC-1155 #1003', confirmations: 982, complianceChecks: { amlCheck: 'Passed', sanctionsCheck: 'Clear', transactionLimitCheck: 'Within Limits', walletRiskScore: 'Low' }, adminNotes: '' },
  TX003: { ...mockTransactions[2], fromAddress: '0x9d6E7f8A9b0C1d2E3f4A5b6C7d8E9f0A1b2C2f5B', toAddress: '0x3c4D5e6F7a8B9c0D1e2F3a4B5c6D7e8F9a0B1c2D', assetId: 'A002', pricePerShare: 400, gasFee: 0.0019, network: 'BNB Chain', blockNumber: 48293598, fullTxHash: '0x789012345678901234567890abcdef1234567890abcdef123456789012345def3', contractAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', tokenId: 'ERC-1155 #1002', confirmations: 1096, complianceChecks: { amlCheck: 'Passed', sanctionsCheck: 'Clear', transactionLimitCheck: 'Within Limits', walletRiskScore: 'Low' }, adminNotes: '' },
  TX004: { ...mockTransactions[3], fromAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', toAddress: '0x8f3B4c5D6e7F8a9B0c1D2e3F4a5B6c7D8e9F1a6E', assetId: 'A011', pricePerShare: 0, gasFee: 0.0012, network: 'BNB Chain', blockNumber: 48292443, fullTxHash: '0x012345678901234567890abcdef1234567890abcdef12345678901234567def4', contractAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', tokenId: 'ERC-1155 #1011', confirmations: 2251, complianceChecks: { amlCheck: 'Passed', sanctionsCheck: 'Clear', transactionLimitCheck: 'Within Limits', walletRiskScore: 'Low' }, adminNotes: 'Auto-distributed payout' },
  TX005: { ...mockTransactions[4], fromAddress: '0x2f8B3c4D5e6F7a8B9c0D1e2F3a4B5c6D7e8F6d4E', toAddress: '0x4d5E6f7A8b9C0d1E2f3A4b5C6d7E8f9A0b1C2d3E', assetId: 'A008', pricePerShare: 357, gasFee: 0.0027, network: 'BNB Chain', blockNumber: 48292201, fullTxHash: '0x345678901234567890abcdef1234567890abcdef1234567890123456789def5', contractAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', tokenId: 'ERC-1155 #1008', confirmations: 2493, complianceChecks: { amlCheck: 'Passed', sanctionsCheck: 'Clear', transactionLimitCheck: 'Within Limits', walletRiskScore: 'Low' }, adminNotes: '' },
  TX006: { ...mockTransactions[5], fromAddress: '0x5a9C4b5D6e7F8a9B0c1D2e3F4a5B6c7D8e9F3e8F', toAddress: '0x5e6F7a8B9c0D1e2F3a4B5c6D7e8F9a0B1c2D3e4F', assetId: 'A009', pricePerShare: 350, gasFee: 0.0024, network: 'BNB Chain', blockNumber: 48292089, fullTxHash: '0x678901234567890abcdef1234567890abcdef12345678901234567890abdef6', contractAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', tokenId: 'ERC-1155 #1009', confirmations: 2605, complianceChecks: { amlCheck: 'Passed', sanctionsCheck: 'Clear', transactionLimitCheck: 'Within Limits', walletRiskScore: 'Low' }, adminNotes: 'Pending — awaiting block confirmation' },
  TX007: { ...mockTransactions[6], fromAddress: '0x3c6A5b6C7d8E9f0A1b2C3d4E5f6A7b8C9d0E8e1D', toAddress: '0x6f7A8b9C0d1E2f3A4b5C6d7E8f9A0b1C2d3E4f5A', assetId: 'A007', pricePerShare: 342, gasFee: 0.0021, network: 'BNB Chain', blockNumber: 48291876, fullTxHash: '0x901234567890abcdef1234567890abcdef123456789012345678901234def7', contractAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', tokenId: 'ERC-1155 #1007', confirmations: 2818, complianceChecks: { amlCheck: 'Passed', sanctionsCheck: 'Clear', transactionLimitCheck: 'Within Limits', walletRiskScore: 'Low' }, adminNotes: '' },
  TX008: { ...mockTransactions[7], fromAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', toAddress: '0x6e2A3b4C5d6E7f8A9b0C1d2E3f4A5b6C7d8E5d9C', assetId: 'A006', pricePerShare: 0, gasFee: 0.0011, network: 'BNB Chain', blockNumber: 48290634, fullTxHash: '0xabcdef1234567890123456789012345678901234567890abcdef12345678def8', contractAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', tokenId: 'ERC-1155 #1006', confirmations: 4060, complianceChecks: { amlCheck: 'Passed', sanctionsCheck: 'Clear', transactionLimitCheck: 'Within Limits', walletRiskScore: 'Low' }, adminNotes: '' },
  TX009: { ...mockTransactions[8], fromAddress: '0x1a4E5b6C7d8E9f0A1b2C3d4E5f6A7b8C9d0E6c8B', toAddress: '0x7a8B9c0D1e2F3a4B5c6D7e8F9a0B1c2D3e4F5a6B', assetId: 'A010', pricePerShare: 375, gasFee: 0.0026, network: 'BNB Chain', blockNumber: 48290201, fullTxHash: '0x234567890abcdef12345678901234567890abcdef123456789012345678def9', contractAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', tokenId: 'ERC-1155 #1010', confirmations: 4493, complianceChecks: { amlCheck: 'Passed', sanctionsCheck: 'Clear', transactionLimitCheck: 'Within Limits', walletRiskScore: 'Medium' }, adminNotes: 'Transaction failed — insufficient gas. User notified.' },
  TX010: { ...mockTransactions[9], fromAddress: '0x7f8D6e7F8a9B0c1D2e3F4a5B6c7D8e9F0a1B3b2A', toAddress: '0x8b9C0d1E2f3A4b5C6d7E8f9A0b1C2d3E4f5A6b7C', assetId: 'A004', pricePerShare: 480, gasFee: 0.0035, network: 'BNB Chain', blockNumber: 48289967, fullTxHash: '0x567890abcdef1234567890123456789012345678901234567890abcdef1defa', contractAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd', tokenId: 'ERC-1155 #1004', confirmations: 4727, complianceChecks: { amlCheck: 'Passed', sanctionsCheck: 'Clear', transactionLimitCheck: 'Within Limits', walletRiskScore: 'Low' }, adminNotes: '' },
};

export function getTransactionDetail(id: string): TransactionDetail | undefined {
  if (transactionDetails[id]) return transactionDetails[id];
  const tx = mockTransactions.find((t) => t.id === id);
  if (!tx) return undefined;
  return {
    ...tx,
    fromAddress: '0x' + 'a'.repeat(40),
    toAddress: '0x' + 'b'.repeat(40),
    assetId: 'A001',
    pricePerShare: tx.shares > 0 ? tx.amount / tx.shares : 0,
    gasFee: 0.002,
    network: 'BNB Chain',
    blockNumber: 48290000,
    fullTxHash: '0x' + 'c'.repeat(64),
    contractAddress: '0xClue1a2b3c4d5e6f7890abcdef1234567890abcd',
    tokenId: 'ERC-1155 #1000',
    confirmations: 1000,
    complianceChecks: { amlCheck: 'Passed', sanctionsCheck: 'Clear', transactionLimitCheck: 'Within Limits', walletRiskScore: 'Low' },
    adminNotes: '',
  };
}

// ─── Extended Payout Details ───────────────────────────────────────────────

export interface PayoutRecipient {
  wallet: string;
  userId: string;
  userName: string;
  sharesHeld: number;
  ownershipPercent: number;
  amountReceived: number;
  txHash: string;
  status: 'Sent' | 'Pending' | 'Failed';
}

export interface PayoutDetail extends Payout {
  assetId: string;
  distributionMethod: string;
  incomeSource: string;
  recipientBreakdown: PayoutRecipient[];
  timeline: { label: string; date: string; status: 'completed' | 'active' | 'pending' }[];
  sourceVerification: { source: string; amount: number; verified: boolean; verifiedDate: string };
}

export const payoutDetails: Record<string, PayoutDetail> = {
  P001: {
    ...mockPayouts[0], assetId: 'A001', distributionMethod: 'Pro-rata', incomeSource: 'Rental Income',
    recipientBreakdown: [
      { wallet: '0x7a3B...4f2E', userId: 'U001', userName: 'Amara Okafor', sharesHeld: 100, ownershipPercent: 10, amountReceived: 900, txHash: '0xpay...a001', status: 'Sent' },
      { wallet: '0x8f3B...1a6E', userId: 'U010', userName: 'Obinna Nwosu', sharesHeld: 80, ownershipPercent: 8, amountReceived: 720, txHash: '0xpay...a002', status: 'Sent' },
      { wallet: '0x1a4E...6c8B', userId: 'U013', userName: 'Emeka Obi', sharesHeld: 60, ownershipPercent: 6, amountReceived: 540, txHash: '0xpay...a003', status: 'Sent' },
      { wallet: '0x9d6E...2f5B', userId: 'U007', userName: 'Asha Kimani', sharesHeld: 35, ownershipPercent: 3.5, amountReceived: 315, txHash: '0xpay...a004', status: 'Sent' },
      { wallet: '0x3e5A...1b7C', userId: 'U003', userName: 'Fatima Diallo', sharesHeld: 35, ownershipPercent: 3.5, amountReceived: 315, txHash: '0xpay...a005', status: 'Sent' },
    ],
    timeline: [
      { label: 'Payout Created', date: '2026-03-14T09:00:00', status: 'completed' },
      { label: 'Income Verified', date: '2026-03-14T14:30:00', status: 'completed' },
      { label: 'Processing Started', date: '2026-03-15T08:00:00', status: 'completed' },
      { label: 'Distributed to 42 holders', date: '2026-03-15T08:45:00', status: 'completed' },
    ],
    sourceVerification: { source: 'Monthly rent collection — Victoria Island units', amount: 9000, verified: true, verifiedDate: '2026-03-14' },
  },
  P002: {
    ...mockPayouts[1], assetId: 'A003', distributionMethod: 'Pro-rata', incomeSource: 'Energy Revenue',
    recipientBreakdown: [
      { wallet: '0x9d6E...2f5B', userId: 'U007', userName: 'Asha Kimani', sharesHeld: 150, ownershipPercent: 7.5, amountReceived: 870, txHash: '0xpay...b001', status: 'Sent' },
      { wallet: '0x8c1D...9a3F', userId: 'U002', userName: 'Kwame Mensah', sharesHeld: 100, ownershipPercent: 5, amountReceived: 580, txHash: '0xpay...b002', status: 'Sent' },
      { wallet: '0x7a3B...4f2E', userId: 'U001', userName: 'Amara Okafor', sharesHeld: 50, ownershipPercent: 2.5, amountReceived: 290, txHash: '0xpay...b003', status: 'Sent' },
      { wallet: '0x8f3B...1a6E', userId: 'U010', userName: 'Obinna Nwosu', sharesHeld: 20, ownershipPercent: 1, amountReceived: 116, txHash: '0xpay...b004', status: 'Sent' },
    ],
    timeline: [
      { label: 'Payout Created', date: '2026-03-14T10:00:00', status: 'completed' },
      { label: 'Income Verified', date: '2026-03-14T16:00:00', status: 'completed' },
      { label: 'Processing Started', date: '2026-03-15T09:00:00', status: 'completed' },
      { label: 'Distributed to 78 holders', date: '2026-03-15T09:30:00', status: 'completed' },
    ],
    sourceVerification: { source: 'Solar energy grid revenue — Kenya Power settlement', amount: 11600, verified: true, verifiedDate: '2026-03-14' },
  },
  P003: {
    ...mockPayouts[2], assetId: 'A011', distributionMethod: 'Pro-rata', incomeSource: 'Rental Income',
    recipientBreakdown: [
      { wallet: '0x8f3B...1a6E', userId: 'U010', userName: 'Obinna Nwosu', sharesHeld: 200, ownershipPercent: 8, amountReceived: 1424, txHash: '', status: 'Pending' },
    ],
    timeline: [
      { label: 'Payout Created', date: '2026-03-26T09:00:00', status: 'completed' },
      { label: 'Income Verified', date: '2026-03-27T10:00:00', status: 'completed' },
      { label: 'Processing', date: '2026-03-28T08:00:00', status: 'active' },
      { label: 'Distribution', date: '', status: 'pending' },
    ],
    sourceVerification: { source: 'Office lease payments — Sandton tenants', amount: 17800, verified: true, verifiedDate: '2026-03-27' },
  },
  P013: {
    ...mockPayouts[12], assetId: 'A012', distributionMethod: 'Pro-rata', incomeSource: 'Warehouse Lease',
    recipientBreakdown: [
      { wallet: '0x5a9C...3e8F', userId: 'U005', userName: 'Nalini Patel', sharesHeld: 40, ownershipPercent: 7.3, amountReceived: 0, txHash: '', status: 'Failed' },
    ],
    timeline: [
      { label: 'Payout Created', date: '2026-01-14T09:00:00', status: 'completed' },
      { label: 'Income Verified', date: '2026-01-14T15:00:00', status: 'completed' },
      { label: 'Processing Started', date: '2026-01-15T08:00:00', status: 'completed' },
      { label: 'Distribution Failed', date: '2026-01-15T08:12:00', status: 'completed' },
    ],
    sourceVerification: { source: 'Port warehouse lease — Mombasa Port Authority', amount: 4200, verified: true, verifiedDate: '2026-01-14' },
  },
  P015: {
    ...mockPayouts[14], assetId: 'A004', distributionMethod: 'Pro-rata', incomeSource: 'Rental Income',
    recipientBreakdown: [
      { wallet: '0x7f8D...3b2A', userId: 'U012', userName: 'Lindiwe Dlamini', sharesHeld: 80, ownershipPercent: 5.3, amountReceived: 0, txHash: '', status: 'Failed' },
      { wallet: '0x5a9C...3e8F', userId: 'U005', userName: 'Nalini Patel', sharesHeld: 30, ownershipPercent: 2, amountReceived: 0, txHash: '', status: 'Failed' },
      { wallet: '0x8c1D...9a3F', userId: 'U002', userName: 'Kwame Mensah', sharesHeld: 15, ownershipPercent: 1, amountReceived: 0, txHash: '', status: 'Failed' },
    ],
    timeline: [
      { label: 'Payout Created', date: '2026-01-14T10:00:00', status: 'completed' },
      { label: 'Income Verified', date: '2026-01-14T16:30:00', status: 'completed' },
      { label: 'Processing Started', date: '2026-01-15T09:00:00', status: 'completed' },
      { label: 'Distribution Failed — Contract error', date: '2026-01-15T09:05:00', status: 'completed' },
    ],
    sourceVerification: { source: 'Waterfront villa rental — Airbnb & long-term leases', amount: 14400, verified: true, verifiedDate: '2026-01-14' },
  },
};

export function getPayoutDetail(id: string): PayoutDetail | undefined {
  if (payoutDetails[id]) return payoutDetails[id];
  const payout = mockPayouts.find((p) => p.id === id);
  if (!payout) return undefined;
  return {
    ...payout,
    assetId: 'A001',
    distributionMethod: 'Pro-rata',
    incomeSource: 'Rental Income',
    recipientBreakdown: [],
    timeline: [
      { label: 'Payout Created', date: payout.date + 'T09:00:00', status: 'completed' },
      { label: 'Distributed', date: payout.date + 'T12:00:00', status: payout.status === 'Distributed' ? 'completed' : 'pending' },
    ],
    sourceVerification: { source: 'Income collection', amount: payout.totalAmount, verified: true, verifiedDate: payout.date },
  };
}

// ─── Extended Marketplace Listing Details ──────────────────────────────────

export interface MarketplaceOffer {
  buyerWallet: string;
  buyerName: string;
  offerPrice: number;
  shares: number;
  date: string;
  status: 'Pending' | 'Accepted' | 'Rejected';
}

export interface ListingDetail extends MarketListing {
  assetId: string;
  sellerUserId: string;
  originalPurchasePrice: number;
  expiresDate: string;
  sellerKycStatus: 'Verified' | 'Pending' | 'Not Started';
  sellerAccountAge: string;
  sellerPreviousTrades: number;
  offers: MarketplaceOffer[];
}

export const listingDetails: Record<string, ListingDetail> = {
  ML001: { ...mockListings[0], assetId: 'A001', sellerUserId: 'U013', originalPurchasePrice: 450, expiresDate: '2026-04-24', sellerKycStatus: 'Verified', sellerAccountAge: '7 months', sellerPreviousTrades: 9, offers: [
    { buyerWallet: '0x2f8B...6d4E', buyerName: 'Tendai Moyo', offerPrice: 460, shares: 15, date: '2026-03-25T10:00:00', status: 'Pending' },
    { buyerWallet: '0x3e5A...1b7C', buyerName: 'Fatima Diallo', offerPrice: 455, shares: 10, date: '2026-03-25T12:30:00', status: 'Pending' },
    { buyerWallet: '0x6e2A...5d9C', buyerName: 'Zainab Hassan', offerPrice: 458, shares: 15, date: '2026-03-24T16:00:00', status: 'Pending' },
  ] },
  ML002: { ...mockListings[1], assetId: 'A003', sellerUserId: 'U007', originalPurchasePrice: 290, expiresDate: '2026-04-23', sellerKycStatus: 'Verified', sellerAccountAge: '10 months', sellerPreviousTrades: 15, offers: [
    { buyerWallet: '0x8f3B...1a6E', buyerName: 'Obinna Nwosu', offerPrice: 295, shares: 20, date: '2026-03-24T14:00:00', status: 'Pending' },
    { buyerWallet: '0x1a4E...6c8B', buyerName: 'Emeka Obi', offerPrice: 290, shares: 40, date: '2026-03-23T09:30:00', status: 'Pending' },
  ] },
  ML003: { ...mockListings[2], assetId: 'A002', sellerUserId: 'U002', originalPurchasePrice: 400, expiresDate: '2026-04-22', sellerKycStatus: 'Verified', sellerAccountAge: '8 months', sellerPreviousTrades: 18, offers: [
    { buyerWallet: '0x5a9C...3e8F', buyerName: 'Nalini Patel', offerPrice: 408, shares: 25, date: '2026-03-23T11:00:00', status: 'Pending' },
  ] },
  ML004: { ...mockListings[3], assetId: 'A004', sellerUserId: 'U012', originalPurchasePrice: 480, expiresDate: '2026-04-21', sellerKycStatus: 'Verified', sellerAccountAge: '3 months', sellerPreviousTrades: 4, offers: [
    { buyerWallet: '0x7a3B...4f2E', buyerName: 'Amara Okafor', offerPrice: 488, shares: 30, date: '2026-03-22T15:00:00', status: 'Pending' },
    { buyerWallet: '0x4c7F...8a1D', buyerName: 'Moussa Traore', offerPrice: 485, shares: 20, date: '2026-03-21T10:00:00', status: 'Pending' },
    { buyerWallet: '0x2d5C...9e4F', buyerName: 'Adama Coulibaly', offerPrice: 490, shares: 50, date: '2026-03-22T09:00:00', status: 'Pending' },
  ] },
  ML005: { ...mockListings[4], assetId: 'A007', sellerUserId: 'U015', originalPurchasePrice: 342, expiresDate: '2026-04-20', sellerKycStatus: 'Verified', sellerAccountAge: '5 months', sellerPreviousTrades: 7, offers: [] },
};

export function getListingDetail(id: string): ListingDetail | undefined {
  if (listingDetails[id]) return listingDetails[id];
  const listing = mockListings.find((l) => l.id === id);
  if (!listing) return undefined;
  return {
    ...listing,
    assetId: 'A001',
    sellerUserId: 'U001',
    originalPurchasePrice: listing.pricePerShare * 0.9,
    expiresDate: '2026-04-30',
    sellerKycStatus: 'Verified',
    sellerAccountAge: '6 months',
    sellerPreviousTrades: 5,
    offers: [],
  };
}

// ─── Extended KYC Detail Data ──────────────────────────────────────────────

export interface KYCDocumentExtended {
  type: string;
  category: string;
  uploadDate: string;
  fileSize: string;
  fileName: string;
  verificationStatus: 'Verified' | 'Pending' | 'Rejected';
  aiConfidence: number;
}

export interface KYCAiCheckDetail {
  label: string;
  status: 'Pass' | 'Fail' | 'Warning';
  score: number;
  detail: string;
}

export interface KYCCommunicationLog {
  date: string;
  type: 'Email' | 'Notification' | 'SMS';
  subject: string;
  status: 'Sent' | 'Delivered' | 'Failed';
}

export interface KYCComplianceNote {
  date: string;
  author: string;
  note: string;
}

export interface ExtendedKYCDetail extends DetailedKYC {
  documentsExtended: KYCDocumentExtended[];
  aiCheckDetails: KYCAiCheckDetail[];
  communicationLog: KYCCommunicationLog[];
  complianceNotes: KYCComplianceNote[];
  faceMatchScore: number;
  documentExpiry: string;
  addressMatch: string;
  watchlistHits: number;
  transactionPatternAnalysis: string;
}

export function getExtendedKYCDetail(id: string): ExtendedKYCDetail | undefined {
  const detailed = getDetailedKYC(id);
  if (!detailed) return undefined;

  const documentsExtended: KYCDocumentExtended[] = detailed.documents.map((doc, i) => ({
    ...doc,
    fileName: doc.type.toLowerCase().replace(/\s+/g, '_') + '_' + detailed.userName.toLowerCase().replace(/\s+/g, '_') + (i === 0 ? '.jpg' : '.pdf'),
    verificationStatus: detailed.status === 'Rejected' && i === 0 ? 'Rejected' as const : detailed.status === 'Approved' ? 'Verified' as const : 'Pending' as const,
    aiConfidence: detailed.status === 'Rejected' ? (i === 0 ? 34.2 : 78.5) : 92 + Math.random() * 7,
  }));

  const aiCheckDetails: KYCAiCheckDetail[] = [
    { label: 'Face Match', status: detailed.aiChecks.identityMatch, score: detailed.aiChecks.identityMatch === 'Pass' ? 97.8 : detailed.aiChecks.identityMatch === 'Warning' ? 62.3 : 28.1, detail: detailed.aiChecks.identityMatch === 'Pass' ? 'Biometric face match from passport photo — 97.8% confidence' : detailed.aiChecks.identityMatch === 'Warning' ? 'Partial match — photo quality low, manual review suggested' : 'Face mismatch detected between document and selfie' },
    { label: 'Document Authenticity', status: detailed.aiChecks.documentValidity, score: detailed.aiChecks.documentValidity === 'Pass' ? 99.1 : detailed.aiChecks.documentValidity === 'Warning' ? 68.4 : 22.7, detail: detailed.aiChecks.documentValidity === 'Pass' ? 'Document integrity verified — no signs of tampering detected' : detailed.aiChecks.documentValidity === 'Warning' ? 'Minor image artifacts detected — possible compression issue' : 'Document appears to be altered — metadata inconsistencies found' },
    { label: 'AML Screening', status: detailed.aiChecks.amlScreen, score: detailed.aiChecks.amlScreen === 'Pass' ? 100 : 55.0, detail: detailed.aiChecks.amlScreen === 'Pass' ? 'No matches found in AML databases — screened against 47 global lists' : 'Partial name match found — requires manual review against OFAC list' },
    { label: 'PEP Check', status: detailed.aiChecks.pepCheck, score: detailed.aiChecks.pepCheck === 'Pass' ? 100 : 45.0, detail: detailed.aiChecks.pepCheck === 'Pass' ? 'Not a Politically Exposed Person — checked 192 jurisdictions' : 'Potential PEP association found — secondary relative match' },
    { label: 'Sanctions Screening', status: detailed.aiChecks.sanctionsCheck, score: detailed.aiChecks.sanctionsCheck === 'Pass' ? 100 : 30.0, detail: detailed.aiChecks.sanctionsCheck === 'Pass' ? 'Clear — no matches on UN, EU, US, or UK sanctions lists' : 'Match found on sanctions list — immediate review required' },
  ];

  const communicationLog: KYCCommunicationLog[] = [
    { date: detailed.submissionDate + 'T10:30:00', type: 'Email', subject: 'KYC Submission Received', status: 'Delivered' },
    { date: detailed.submissionDate + 'T10:31:00', type: 'Notification', subject: 'Documents under review', status: 'Delivered' },
  ];
  if (detailed.status === 'Approved') {
    communicationLog.push({ date: detailed.auditTrail[detailed.auditTrail.length - 1]?.date || detailed.submissionDate, type: 'Email', subject: 'KYC Verification Approved', status: 'Delivered' });
  }
  if (detailed.status === 'Rejected') {
    communicationLog.push({ date: detailed.auditTrail[detailed.auditTrail.length - 1]?.date || detailed.submissionDate, type: 'Email', subject: 'KYC Verification — Action Required', status: 'Delivered' });
  }

  const complianceNotes: KYCComplianceNote[] = [];
  if (detailed.status === 'Under Review') {
    complianceNotes.push({ date: detailed.submissionDate + 'T15:00:00', author: 'reviewer@clue.finance', note: 'Assigned for manual review — AI flagged minor inconsistency.' });
  }
  if (detailed.status === 'Rejected') {
    complianceNotes.push({ date: detailed.submissionDate + 'T14:00:00', author: 'admin@clue.finance', note: 'Document verification failed. Identity mismatch between submitted photo and document. User notified to resubmit.' });
  }

  return {
    ...detailed,
    documentsExtended,
    aiCheckDetails,
    communicationLog,
    complianceNotes,
    faceMatchScore: detailed.aiChecks.identityMatch === 'Pass' ? 97.8 : 28.1,
    documentExpiry: '2029-08-15',
    addressMatch: detailed.aiChecks.identityMatch === 'Pass' ? 'Matched to utility bill' : 'Unable to verify',
    watchlistHits: detailed.aiChecks.amlScreen === 'Pass' && detailed.aiChecks.sanctionsCheck === 'Pass' ? 0 : 1,
    transactionPatternAnalysis: detailed.overallAiScore >= 70 ? 'Normal' : 'Suspicious — unusual transaction velocity detected',
  };
}

// ─── User Extended Data ────────────────────────────────────────────────────

export interface UserLoginHistory {
  date: string;
  ip: string;
  device: string;
  location: string;
}

export interface UserWalletData {
  address: string;
  chain: string;
  balance: number;
  lastActivity: string;
}

export interface UserComplianceEvent {
  date: string;
  event: string;
  status: 'completed' | 'active' | 'flagged';
}

export interface UserAdminAction {
  date: string;
  action: string;
  by: string;
}

export interface UserExtendedData {
  riskLevel: 'Low' | 'Medium' | 'High';
  riskFactors: string[];
  loginHistory: UserLoginHistory[];
  wallets: UserWalletData[];
  complianceTimeline: UserComplianceEvent[];
  adminActions: UserAdminAction[];
}

export function getUserExtendedData(userId: string): UserExtendedData {
  const user = mockUsers.find(u => u.id === userId);
  const isHighRisk = user?.kycStatus === 'Suspended';
  const isMedium = user?.kycStatus === 'Pending';
  return {
    riskLevel: isHighRisk ? 'High' : isMedium ? 'Medium' : 'Low',
    riskFactors: isHighRisk
      ? ['KYC rejected — identity mismatch', 'Account suspended by admin', 'Multiple failed verification attempts']
      : isMedium
      ? ['KYC verification pending', 'New account — limited history']
      : ['KYC verified', 'Consistent transaction patterns', 'No compliance flags'],
    loginHistory: [
      { date: '2026-03-27T14:32:00', ip: '102.89.23.' + (parseInt(userId.slice(1)) + 100), device: 'Chrome / macOS', location: user?.country || 'Nigeria' },
      { date: '2026-03-26T09:15:00', ip: '102.89.23.' + (parseInt(userId.slice(1)) + 101), device: 'Safari / iOS 19', location: user?.country || 'Nigeria' },
      { date: '2026-03-25T18:45:00', ip: '102.89.23.' + (parseInt(userId.slice(1)) + 102), device: 'Chrome / macOS', location: user?.country || 'Nigeria' },
      { date: '2026-03-24T11:20:00', ip: '197.210.44.' + (parseInt(userId.slice(1)) + 50), device: 'Firefox / Windows', location: user?.country || 'Nigeria' },
      { date: '2026-03-22T08:00:00', ip: '102.89.23.' + (parseInt(userId.slice(1)) + 103), device: 'Chrome / Android', location: user?.country || 'Nigeria' },
    ],
    wallets: [
      { address: user?.wallet || '0x000...000', chain: 'BNB Chain', balance: 2450.80, lastActivity: '2026-03-27T14:30:00' },
    ],
    complianceTimeline: [
      { date: user?.joinedDate || '2025-08-01', event: 'Account created', status: 'completed' },
      { date: user?.joinedDate ? new Date(new Date(user.joinedDate).getTime() + 86400000).toISOString().split('T')[0] : '2025-08-02', event: 'KYC submitted', status: 'completed' },
      ...(user?.kycStatus === 'Verified' ? [{ date: user?.joinedDate ? new Date(new Date(user.joinedDate).getTime() + 172800000).toISOString().split('T')[0] : '2025-08-03', event: 'KYC approved', status: 'completed' as const }] : []),
      ...(user?.kycStatus === 'Suspended' ? [{ date: '2026-02-15', event: 'Account flagged — suspicious activity', status: 'flagged' as const }, { date: '2026-02-16', event: 'Account suspended by admin', status: 'flagged' as const }] : []),
    ],
    adminActions: [
      { date: '2026-03-20T10:00:00', action: 'Viewed user profile', by: 'admin@clue.finance' },
      ...(isHighRisk ? [
        { date: '2026-02-16T14:30:00', action: 'Suspended user account', by: 'admin@clue.finance' },
        { date: '2026-02-15T16:00:00', action: 'Flagged for review — suspicious activity', by: 'compliance@clue.finance' },
      ] : []),
    ],
  };
}

// ─── Asset Extended Data ───────────────────────────────────────────────────

export interface AssetDocument {
  type: string;
  name: string;
  fileSize: string;
  uploadDate: string;
  status: 'Verified' | 'Pending' | 'Expired';
}

export interface AssetComplianceStatus {
  assetVerified: boolean;
  documentsAuthenticated: boolean;
  regulatoryApproval: 'Approved' | 'Pending' | 'Rejected';
  lastAuditDate: string;
}

export interface AssetAdminLog {
  date: string;
  action: string;
  by: string;
}

export interface AssetPricePoint {
  month: string;
  price: number;
}

export interface AssetExtendedData {
  documents: AssetDocument[];
  compliance: AssetComplianceStatus;
  adminLog: AssetAdminLog[];
  priceHistory: AssetPricePoint[];
  recentTrades: { buyer: string; seller: string; shares: number; price: number; date: string }[];
  pendingListings: { seller: string; shares: number; askPrice: number; date: string }[];
}

export function getAssetExtendedData(assetId: string): AssetExtendedData {
  const asset = getAssetDetail(assetId);
  const basePrice = asset?.sharePrice || 350;
  return {
    documents: [
      { type: 'Legal Agreement', name: 'tokenization_agreement_' + assetId.toLowerCase() + '.pdf', fileSize: '3.2 MB', uploadDate: asset?.createdDate || '2025-08-01', status: 'Verified' },
      { type: 'Valuation Report', name: 'valuation_report_q1_2026.pdf', fileSize: '5.8 MB', uploadDate: '2026-01-15', status: 'Verified' },
      { type: 'Property Deed', name: 'title_deed_' + assetId.toLowerCase() + '.pdf', fileSize: '2.1 MB', uploadDate: asset?.createdDate || '2025-08-01', status: 'Verified' },
      { type: 'Insurance Certificate', name: 'insurance_cert_2026.pdf', fileSize: '1.4 MB', uploadDate: '2026-01-01', status: 'Verified' },
      { type: 'Regulatory Filing', name: 'sec_filing_' + assetId.toLowerCase() + '.pdf', fileSize: '4.5 MB', uploadDate: asset?.createdDate || '2025-08-01', status: asset?.status === 'Pending Review' ? 'Pending' : 'Verified' },
    ],
    compliance: {
      assetVerified: asset?.status === 'Active',
      documentsAuthenticated: asset?.status !== 'Pending Review',
      regulatoryApproval: asset?.status === 'Active' ? 'Approved' : asset?.status === 'Suspended' ? 'Rejected' : 'Pending',
      lastAuditDate: '2026-03-01',
    },
    adminLog: [
      { date: '2026-03-15T10:00:00', action: 'Monthly payout processed', by: 'system' },
      { date: '2026-03-01T09:00:00', action: 'Quarterly audit completed', by: 'compliance@clue.finance' },
      { date: '2026-01-15T14:00:00', action: 'Valuation report updated', by: 'admin@clue.finance' },
      { date: asset?.createdDate || '2025-08-01', action: 'Asset tokenized and listed', by: 'admin@clue.finance' },
    ],
    priceHistory: [
      { month: 'Oct', price: Math.round(basePrice * 0.92) },
      { month: 'Nov', price: Math.round(basePrice * 0.95) },
      { month: 'Dec', price: Math.round(basePrice * 0.97) },
      { month: 'Jan', price: Math.round(basePrice * 0.99) },
      { month: 'Feb', price: Math.round(basePrice * 1.0) },
      { month: 'Mar', price: basePrice },
    ],
    recentTrades: mockTransactions
      .filter(t => t.asset === asset?.name)
      .slice(0, 4)
      .map(t => ({ buyer: t.type === 'Buy' ? t.user : '--', seller: t.type === 'Sell' ? t.user : '--', shares: t.shares, price: t.amount, date: t.date })),
    pendingListings: mockListings
      .filter(l => l.asset === asset?.name && (l.status === 'Active' || l.status === 'Pending Approval'))
      .map(l => ({ seller: l.seller, shares: l.shares, askPrice: l.pricePerShare, date: l.listedDate })),
  };
}
