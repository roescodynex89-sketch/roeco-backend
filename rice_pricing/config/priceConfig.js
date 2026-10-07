const UNIT = { id: 'BDT_PER_MAUND', label: 'টাকা/মণ (40 কেজি)' };

const MARKETS = [
  { id: 'chapainawabganj', name: 'Chapainawabganj', name_bn: 'চাঁপাইনবাবগঞ্জ' },
  { id: 'naogaon', name: 'Naogaon', name_bn: 'নওগাঁ' },
  { id: 'dinajpur', name: 'Dinajpur', name_bn: 'দিনাজপুর' },
];

const VARIETIES = [
  // --- Fine / চিকন / Premium ---
  { id: 'miniket_jirashail', name: 'Miniket (Jirashail)', name_bn: 'মিনিকেট (জিরাশাইল)', category: 'fine' },
  { id: 'rod_miniket', name: 'Rod Miniket (Rod Jira)', name_bn: 'রড মিনিকেট (রড জিরা)', category: 'fine' },
  { id: 'kataribhog', name: 'Kataribhog', name_bn: 'কাটারিভোগ', category: 'fine' },
  { id: 'chinigura', name: 'Chinigura', name_bn: 'চিনিগুঁড়া', category: 'fine' },
  { id: 'brri_dhan_89', name: 'BRRI dhan 89', name_bn: 'ব্রি ধান ৮৯', category: 'fine' },

  // --- Medium / মাঝারি ---
  { id: 'brri_dhan_28', name: 'BRRI dhan 28', name_bn: 'ব্রি ধান ২৮', category: 'medium' },
  { id: 'brri_dhan_29', name: 'BRRI dhan 29', name_bn: 'ব্রি ধান ২৯', category: 'medium' },

  // --- Coarse / মোটা ---
  { id: 'swarna_guti', name: 'Swarna / Guti', name_bn: 'স্বর্ণা / গুটি', category: 'coarse' },
];

module.exports = { UNIT, MARKETS, VARIETIES };