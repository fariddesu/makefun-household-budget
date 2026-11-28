// Realistic Indonesian family household budget dataset (Keluarga Santoso, South Jakarta).
// Covers 6 months: June 2026 through November 2026 (active month: 2026-11).

export const ACTIVE_DEFAULT_MONTH = '2026-11';

export const CATEGORIES = [
  { id: 'groceries', label: 'Kitchen & Groceries', local: 'Belanja Dapur', color: '#1B5E4B', type: 'expense' },
  { id: 'utilities', label: 'Electricity, Water & Net', local: 'PLN, PDAM & Biznet', color: '#2F7D6D', type: 'expense' },
  { id: 'education', label: 'School & Tuition', local: 'SPP & Les Anak', color: '#D96B43', type: 'expense' },
  { id: 'transport', label: 'Transport & Fuel', local: 'BBM, KRL & Tol', color: '#E09F3E', type: 'expense' },
  { id: 'housing', label: 'Home & Maintenance', local: 'IPL & Rumah Tangga', color: '#6E7F5B', type: 'expense' },
  { id: 'health', label: 'Health & BPJS', local: 'BPJS & Apotek', color: '#3E7CB1', type: 'expense' },
  { id: 'leisure', label: 'Dining & Family Leisure', local: 'Makan Luar & Hiburan', color: '#9C528B', type: 'expense' },
  { id: 'savings', label: 'Savings & Investments', local: 'Tabungan & RDPU', color: '#0E7C7B', type: 'expense' },
  { id: 'salary', label: 'Monthly Salary', local: 'Gaji Bulanan', color: '#1B5E4B', type: 'income' },
  { id: 'side', label: 'Side Income & Bonus', local: 'Freelance & Tunjangan', color: '#4F9D69', type: 'income' },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export function createSeedData() {
  const budgets = {
    groceries: 4200000,
    utilities: 1550000,
    education: 2600000,
    transport: 1500000,
    housing: 1350000,
    health: 850000,
    leisure: 1200000,
    savings: 3500000,
  };

  const bills = [
    { id: 'bill-pln', name: 'PLN Electricity Token (2200 VA)', category: 'utilities', amount: 720000, dueDay: 5, paid: true, paidDate: '2026-11-04', vendor: 'PLN Pascabayar' },
    { id: 'bill-biznet', name: 'Biznet Home Fiber 100 Mbps', category: 'utilities', amount: 425000, dueDay: 10, paid: true, paidDate: '2026-11-09', vendor: 'Biznet' },
    { id: 'bill-spp', name: 'SDN & SMP Tuition + Math Club', category: 'education', amount: 2150000, dueDay: 10, paid: true, paidDate: '2026-11-08', vendor: 'Yayasan Tunas Bangsa' },
    { id: 'bill-bpjs', name: 'BPJS Kesehatan Class 1 (4 members)', category: 'health', amount: 600000, dueDay: 10, paid: true, paidDate: '2026-11-07', vendor: 'BPJS Kesehatan' },
    { id: 'bill-pdam', name: 'PAM Jaya Clean Water', category: 'utilities', amount: 245000, dueDay: 20, paid: true, paidDate: '2026-11-18', vendor: 'PAM Jaya' },
    { id: 'bill-ipl', name: 'Neighborhood Security & Trash (IPL)', category: 'housing', amount: 350000, dueDay: 25, paid: false, paidDate: null, vendor: 'RT 04 / Cluster Melati' },
    { id: 'bill-gas', name: 'PGN City Gas & Drinking Water Galon', category: 'utilities', amount: 215000, dueDay: 28, paid: false, paidDate: null, vendor: 'PGN & Depot' },
    { id: 'bill-les', name: 'English & Piano Weekly Tutoring', category: 'education', amount: 550000, dueDay: 30, paid: false, paidDate: null, vendor: 'Studio Harmoni' },
  ];

  const goals = [
    {
      id: 'goal-emergency',
      name: '6-Month Emergency Fund',
      local: 'Dana Darurat Keluarga',
      target: 90000000,
      saved: 68500000,
      monthlyPlan: 2000000,
      deadline: '2027-09-30',
      note: 'Held in liquid RDPU money-market fund & Jenius Flexi Saver.',
    },
    {
      id: 'goal-bali',
      name: 'Family Holiday to Bali',
      local: 'Liburan Sekolah Juni',
      target: 18000000,
      saved: 12400000,
      monthlyPlan: 800000,
      deadline: '2027-06-15',
      note: 'Return flights for 4, Ubud family villa, and car rental.',
    },
    {
      id: 'goal-laptop',
      name: 'Study & Work Laptop Upgrade',
      local: 'Laptop Kerja & Sekolah',
      target: 14500000,
      saved: 11200000,
      monthlyPlan: 700000,
      deadline: '2027-03-01',
      note: 'Replacing 6-year-old laptop for remote work and coding homework.',
    },
    {
      id: 'goal-edu',
      name: 'Junior High Entrance Fund',
      local: 'Dana Masuk SMP',
      target: 25000000,
      saved: 14800000,
      monthlyPlan: 1000000,
      deadline: '2027-07-01',
      note: 'Registration fee, uniforms, and books for eldest child.',
    },
  ];

  const transactions = [
    // --- November 2026 (Current Month) ---
    { id: 'tx-2611-01', date: '2026-11-01', type: 'income', category: 'salary', description: 'Budi Monthly Salary (PT Nusantara Digital)', amount: 12800000, account: 'BCA Main' },
    { id: 'tx-2611-02', date: '2026-11-02', type: 'income', category: 'salary', description: 'Sari Monthly Salary (Design Studio)', amount: 7400000, account: 'Mandiri' },
    { id: 'tx-2611-03', date: '2026-11-03', type: 'expense', category: 'groceries', description: 'Super Indo Monthly Pantry & Rice (20kg)', amount: 1480000, account: 'BCA Main' },
    { id: 'tx-2611-04', date: '2026-11-04', type: 'expense', category: 'utilities', description: 'PLN Electricity Token 2200 VA', amount: 720000, account: 'BCA Main' },
    { id: 'tx-2611-05', date: '2026-11-06', type: 'expense', category: 'savings', description: 'Auto-Debit Dana Darurat (RDPU Bibit)', amount: 2000000, account: 'BCA Main' },
    { id: 'tx-2611-06', date: '2026-11-07', type: 'expense', category: 'health', description: 'BPJS Kesehatan Class 1 (4 Family Members)', amount: 600000, account: 'Mandiri' },
    { id: 'tx-2611-07', date: '2026-11-08', type: 'expense', category: 'education', description: 'Monthly School Tuition (SPP) — 2 Kids', amount: 2150000, account: 'BCA Main' },
    { id: 'tx-2611-08', date: '2026-11-09', type: 'expense', category: 'utilities', description: 'Biznet Home Fiber 100 Mbps', amount: 425000, account: 'BCA Main' },
    { id: 'tx-2611-09', date: '2026-11-10', type: 'expense', category: 'groceries', description: 'Pasar Minggu Fresh Produce, Fish & Chicken', amount: 960000, account: 'Cash / QRIS' },
    { id: 'tx-2611-10', date: '2026-11-12', type: 'expense', category: 'transport', description: 'Pertamax Fuel + E-Toll Top-Up (Jagorawi)', amount: 685000, account: 'Mandiri' },
    { id: 'tx-2611-11', date: '2026-11-14', type: 'expense', category: 'leisure', description: 'Family Dinner at Sate Khas Senayan', amount: 540000, account: 'QRIS' },
    { id: 'tx-2611-12', date: '2026-11-15', type: 'income', category: 'side', description: 'Sari Weekend Brand Illustration Project', amount: 1650000, account: 'Mandiri' },
    { id: 'tx-2611-13', date: '2026-11-16', type: 'expense', category: 'housing', description: 'AC Service (3 Units) & Kitchen Filter', amount: 920000, account: 'BCA Main' },
    { id: 'tx-2611-14', date: '2026-11-17', type: 'expense', category: 'groceries', description: 'Pasar & Indomaret Weekly Restock', amount: 1120000, account: 'QRIS' },
    { id: 'tx-2611-15', date: '2026-11-18', type: 'expense', category: 'utilities', description: 'PAM Jaya Monthly Water Bill', amount: 245000, account: 'BCA Main' },
    { id: 'tx-2611-16', date: '2026-11-19', type: 'expense', category: 'education', description: 'School Books, Lab Kit & English Club', amount: 580000, account: 'Mandiri' },
    { id: 'tx-2611-17', date: '2026-11-20', type: 'expense', category: 'savings', description: 'Holiday & Laptop Goal Deposit', amount: 1500000, account: 'BCA Main' },
    { id: 'tx-2611-18', date: '2026-11-21', type: 'expense', category: 'transport', description: 'KRL Commuter Card & Gojek School Runs', amount: 590000, account: 'GoPay' },
    { id: 'tx-2611-19', date: '2026-11-22', type: 'expense', category: 'leisure', description: 'Cinema XXI + Ice Cream Weekend Treat', amount: 465000, account: 'QRIS' },
    { id: 'tx-2611-20', date: '2026-11-24', type: 'expense', category: 'health', description: 'Kimia Farma Vitamins & Kids Pediatric Checkup', amount: 385000, account: 'Mandiri' },
    { id: 'tx-2611-21', date: '2026-11-25', type: 'expense', category: 'groceries', description: 'Weekly Vegetables, Fruit & Dairy Delivery', amount: 890000, account: 'QRIS' },
    { id: 'tx-2611-22', date: '2026-11-27', type: 'expense', category: 'leisure', description: 'Family Coffee & Bakery + Streaming Plan', amount: 345000, account: 'QRIS' },

    // --- October 2026 ---
    { id: 'tx-2610-01', date: '2026-10-01', type: 'income', category: 'salary', description: 'Budi & Sari Combined Monthly Salary', amount: 20200000, account: 'BCA Main' },
    { id: 'tx-2610-02', date: '2026-10-05', type: 'expense', category: 'groceries', description: 'Monthly Kitchen & Pasar Minggu Groceries', amount: 4050000, account: 'BCA Main' },
    { id: 'tx-2610-03', date: '2026-10-08', type: 'expense', category: 'utilities', description: 'PLN, PAM Jaya & Biznet Fiber', amount: 1410000, account: 'BCA Main' },
    { id: 'tx-2610-04', date: '2026-10-10', type: 'expense', category: 'education', description: 'School Tuition (SPP) & Tutoring', amount: 2550000, account: 'BCA Main' },
    { id: 'tx-2610-05', date: '2026-10-14', type: 'expense', category: 'transport', description: 'Fuel, Tolls & KRL Commuter', amount: 1380000, account: 'Mandiri' },
    { id: 'tx-2610-06', date: '2026-10-18', type: 'expense', category: 'housing', description: 'IPL Cluster Fee & Household Supplies', amount: 1120000, account: 'BCA Main' },
    { id: 'tx-2610-07', date: '2026-10-20', type: 'expense', category: 'health', description: 'BPJS Kesehatan & Pharmacy', amount: 740000, account: 'Mandiri' },
    { id: 'tx-2610-08', date: '2026-10-24', type: 'expense', category: 'leisure', description: 'Dining Out & Ragunan Family Outing', amount: 1080000, account: 'QRIS' },
    { id: 'tx-2610-09', date: '2026-10-26', type: 'expense', category: 'savings', description: 'Emergency Fund & Education Goal Transfer', amount: 3800000, account: 'BCA Main' },

    // --- September 2026 ---
    { id: 'tx-2609-01', date: '2026-09-01', type: 'income', category: 'salary', description: 'Budi & Sari Combined Monthly Salary', amount: 20200000, account: 'BCA Main' },
    { id: 'tx-2609-02', date: '2026-09-12', type: 'income', category: 'side', description: 'Quarterly Performance Allowance', amount: 2200000, account: 'BCA Main' },
    { id: 'tx-2609-03', date: '2026-09-06', type: 'expense', category: 'groceries', description: 'Kitchen Groceries & Bulk Pantry', amount: 3920000, account: 'BCA Main' },
    { id: 'tx-2609-04', date: '2026-09-09', type: 'expense', category: 'utilities', description: 'PLN, Water & Internet', amount: 1390000, account: 'BCA Main' },
    { id: 'tx-2609-05', date: '2026-09-10', type: 'expense', category: 'education', description: 'SPP & Extracurricular Fees', amount: 2480000, account: 'BCA Main' },
    { id: 'tx-2609-06', date: '2026-09-15', type: 'expense', category: 'transport', description: 'Fuel, Service & Commuter Rail', amount: 1620000, account: 'Mandiri' },
    { id: 'tx-2609-07', date: '2026-09-19', type: 'expense', category: 'housing', description: 'IPL & Plumbing Repair', amount: 1280000, account: 'BCA Main' },
    { id: 'tx-2609-08', date: '2026-09-22', type: 'expense', category: 'health', description: 'BPJS & Dental Checkup', amount: 950000, account: 'Mandiri' },
    { id: 'tx-2609-09', date: '2026-09-25', type: 'expense', category: 'leisure', description: 'Birthday Dinner & Kids Museum Trip', amount: 1190000, account: 'QRIS' },
    { id: 'tx-2609-10', date: '2026-09-28', type: 'expense', category: 'savings', description: 'Monthly RDPU & Bali Goal Deposit', amount: 4300000, account: 'BCA Main' },

    // --- August 2026 ---
    { id: 'tx-2608-01', date: '2026-08-01', type: 'income', category: 'salary', description: 'Budi & Sari Combined Monthly Salary', amount: 19800000, account: 'BCA Main' },
    { id: 'tx-2608-02', date: '2026-08-05', type: 'expense', category: 'groceries', description: 'Kitchen Groceries & Independence Day Gathering', amount: 4180000, account: 'BCA Main' },
    { id: 'tx-2608-03', date: '2026-08-09', type: 'expense', category: 'utilities', description: 'PLN, Water & Biznet Fiber', amount: 1460000, account: 'BCA Main' },
    { id: 'tx-2608-04', date: '2026-08-10', type: 'expense', category: 'education', description: 'SPP & New Semester Supplies', amount: 2790000, account: 'BCA Main' },
    { id: 'tx-2608-05', date: '2026-08-16', type: 'expense', category: 'transport', description: 'Fuel, Tolls & Online Transport', amount: 1310000, account: 'Mandiri' },
    { id: 'tx-2608-06', date: '2026-08-20', type: 'expense', category: 'housing', description: 'IPL & Home Cleaning Essentials', amount: 980000, account: 'BCA Main' },
    { id: 'tx-2608-07', date: '2026-08-22', type: 'expense', category: 'health', description: 'BPJS Kesehatan & Flu Medicine', amount: 680000, account: 'Mandiri' },
    { id: 'tx-2608-08', date: '2026-08-25', type: 'expense', category: 'leisure', description: 'Weekend Bandung Day Trip', amount: 1290000, account: 'QRIS' },
    { id: 'tx-2608-09', date: '2026-08-28', type: 'expense', category: 'savings', description: 'Emergency Fund & Laptop Savings', amount: 3400000, account: 'BCA Main' },

    // --- July 2026 ---
    { id: 'tx-2607-01', date: '2026-07-01', type: 'income', category: 'salary', description: 'Budi & Sari Combined Monthly Salary', amount: 19800000, account: 'BCA Main' },
    { id: 'tx-2607-02', date: '2026-07-14', type: 'income', category: 'side', description: 'UI Workshop Mentoring Fee', amount: 1500000, account: 'Mandiri' },
    { id: 'tx-2607-03', date: '2026-07-06', type: 'expense', category: 'groceries', description: 'Supermarket & Traditional Market', amount: 3880000, account: 'BCA Main' },
    { id: 'tx-2607-04', date: '2026-07-09', type: 'expense', category: 'utilities', description: 'PLN, Water & Internet', amount: 1430000, account: 'BCA Main' },
    { id: 'tx-2607-05', date: '2026-07-10', type: 'expense', category: 'education', description: 'School Re-registration & Uniforms', amount: 3150000, account: 'BCA Main' },
    { id: 'tx-2607-06', date: '2026-07-18', type: 'expense', category: 'transport', description: 'Fuel & Commuter Pass', amount: 1290000, account: 'Mandiri' },
    { id: 'tx-2607-07', date: '2026-07-21', type: 'expense', category: 'housing', description: 'IPL & Garden Maintenance', amount: 1050000, account: 'BCA Main' },
    { id: 'tx-2607-08', date: '2026-07-24', type: 'expense', category: 'health', description: 'BPJS Kesehatan', amount: 600000, account: 'Mandiri' },
    { id: 'tx-2607-09', date: '2026-07-26', type: 'expense', category: 'leisure', description: 'School Break Family Outing', amount: 1120000, account: 'QRIS' },
    { id: 'tx-2607-10', date: '2026-07-29', type: 'expense', category: 'savings', description: 'Monthly Savings Allocation', amount: 3600000, account: 'BCA Main' },

    // --- June 2026 ---
    { id: 'tx-2606-01', date: '2026-06-01', type: 'income', category: 'salary', description: 'Budi & Sari Combined Monthly Salary', amount: 19800000, account: 'BCA Main' },
    { id: 'tx-2606-02', date: '2026-06-06', type: 'expense', category: 'groceries', description: 'Monthly Kitchen Groceries', amount: 3790000, account: 'BCA Main' },
    { id: 'tx-2606-03', date: '2026-06-09', type: 'expense', category: 'utilities', description: 'PLN, Water & Internet', amount: 1380000, account: 'BCA Main' },
    { id: 'tx-2606-04', date: '2026-06-10', type: 'expense', category: 'education', description: 'Monthly Tuition & Tutoring', amount: 2450000, account: 'BCA Main' },
    { id: 'tx-2606-05', date: '2026-06-15', type: 'expense', category: 'transport', description: 'Fuel, Tolls & KRL', amount: 1340000, account: 'Mandiri' },
    { id: 'tx-2606-06', date: '2026-06-19', type: 'expense', category: 'housing', description: 'IPL & Home Supplies', amount: 1100000, account: 'BCA Main' },
    { id: 'tx-2606-07', date: '2026-06-22', type: 'expense', category: 'health', description: 'BPJS & Eye Checkup', amount: 810000, account: 'Mandiri' },
    { id: 'tx-2606-08', date: '2026-06-25', type: 'expense', category: 'leisure', description: 'Family Dining & Streaming', amount: 980000, account: 'QRIS' },
    { id: 'tx-2606-09', date: '2026-06-28', type: 'expense', category: 'savings', description: 'Emergency Fund & Education Transfer', amount: 3500000, account: 'BCA Main' },
  ];

  return {
    household: {
      name: 'Keluarga Santoso',
      city: 'South Jakarta',
      currency: 'IDR',
    },
    activeMonth: ACTIVE_DEFAULT_MONTH,
    budgets,
    bills,
    goals,
    transactions,
  };
}
