export const COURTS = [
  { id: "sc", name: "Supreme Court of India", shortName: "SC", city: "New Delhi", state: "Delhi", type: "SC" },
  { id: "hc_delhi", name: "High Court of Delhi", shortName: "Delhi HC", city: "New Delhi", state: "Delhi", type: "HC" },
  { id: "hc_bombay", name: "High Court of Bombay", shortName: "Bombay HC", city: "Mumbai", state: "Maharashtra", type: "HC" },
  { id: "hc_karnataka", name: "High Court of Karnataka", shortName: "Karnataka HC", city: "Bengaluru", state: "Karnataka", type: "HC" },
  { id: "dc_central", name: "District Court — Central Delhi", shortName: "Central DC", city: "New Delhi", state: "Delhi", type: "DISTRICT" },
  { id: "trib_ceat", name: "CEAT — Central Excise Tribunal", shortName: "CEAT", city: "New Delhi", state: "Delhi", type: "TRIBUNAL" },
] as const;

export const JUDGES = [
  { id: "j1", name: "Ananya Sharma", honorific: "Justice", courtId: "hc_delhi", specialization: ["CONSTITUTIONAL", "CIVIL"], experienceYears: 24 },
  { id: "j2", name: "Vikram Rathore", honorific: "Justice", courtId: "hc_delhi", specialization: ["CRIMINAL", "COMMERCIAL"], experienceYears: 19 },
  { id: "j3", name: "Meera Krishnan", honorific: "Justice", courtId: "hc_delhi", specialization: ["FAMILY", "CIVIL"], experienceYears: 22 },
  { id: "j4", name: "Rohit Malhotra", honorific: "Justice", courtId: "hc_delhi", specialization: ["TAX", "COMMERCIAL"], experienceYears: 17 },
  { id: "j5", name: "Priya Deshmukh", honorific: "Justice", courtId: "hc_bombay", specialization: ["CRIMINAL"], experienceYears: 21 },
  { id: "j6", name: "Arjun Nair", honorific: "Justice", courtId: "hc_karnataka", specialization: ["LABOUR", "CIVIL"], experienceYears: 18 },
  { id: "j7", name: "S. Balasubramanian", honorific: "Justice", courtId: "sc", specialization: ["CONSTITUTIONAL"], experienceYears: 27 },
  { id: "j8", name: "Farhan Ali", honorific: "Judge", courtId: "dc_central", specialization: ["CRIMINAL", "CIVIL"], experienceYears: 14 },
  { id: "j9", name: "Divya Menon", honorific: "Judge", courtId: "dc_central", specialization: ["FAMILY", "LABOUR"], experienceYears: 12 },
] as const;

export const LAWYERS = [
  { id: "l1", name: "Karan Mehta", firm: "Mehta & Associates", specialization: "Constitutional Law", cases: 34 },
  { id: "l2", name: "Shreya Iyer", firm: "Iyer Chambers", specialization: "Commercial Litigation", cases: 27 },
  { id: "l3", name: "Aditya Rao", firm: "Rao Law Partners", specialization: "Criminal Defense", cases: 41 },
  { id: "l4", name: "Nandini Ghosh", firm: "Ghosh & Co.", specialization: "Family Law", cases: 22 },
  { id: "l5", name: "Rahul Kapoor", firm: "Kapoor Legal", specialization: "Tax Litigation", cases: 18 },
  { id: "l6", name: "Tanvi Joshi", firm: "Joshi Associates", specialization: "Employment & Labour", cases: 25 },
  { id: "l7", name: "Ishaan Verma", firm: "Verma Law Chambers", specialization: "Corporate & Commercial", cases: 30 },
  { id: "l8", name: "Sana Khan", firm: "Khan & Partners", specialization: "Civil Litigation", cases: 19 },
] as const;

export const COURTROOMS = [
  { id: "cr1", name: "Courtroom 1", courtId: "hc_delhi", floor: 3, capacity: 60, equipment: ["Video conferencing", "Digital recording"] },
  { id: "cr2", name: "Courtroom 2", courtId: "hc_delhi", floor: 3, capacity: 45, equipment: ["Digital recording"] },
  { id: "cr3", name: "Courtroom 3", courtId: "hc_delhi", floor: 4, capacity: 50, equipment: ["Video conferencing", "Live streaming"] },
  { id: "cr4", name: "Courtroom 4", courtId: "hc_delhi", floor: 4, capacity: 35, equipment: ["Digital recording"] },
  { id: "cr5", name: "Courtroom 5", courtId: "hc_delhi", floor: 5, capacity: 40, equipment: ["Video conferencing", "Live streaming", "Digital recording"] },
  { id: "cr6", name: "Courtroom 6", courtId: "hc_delhi", floor: 5, capacity: 30, equipment: [] },
] as const;

export const CASE_TITLES: Record<string, string[]> = {
  CONSTITUTIONAL: [
    "Writ petition challenging validity of Section 66A",
    "Matter relating to privacy safeguards in digital services law",
    "Challenge to reservation policy in educational institutions",
    "Public interest litigation on air quality in the capital",
    "Validity of electoral bond transparency regime",
  ],
  CIVIL: [
    "Specific performance of agreement to sell",
    "Recovery of possession and mesne profits",
    "Partition suit of ancestral property",
    "Dispute over easement rights",
    "Declaration of title over disputed land",
  ],
  CRIMINAL: [
    "Criminal appeal against conviction under NDPS Act",
    "Anticipatory bail in economic offences matter",
    "Appeal against acquittal in cheque dishonour case",
    "Quashing of FIR for procedural irregularity",
    "Criminal revision in forgery matter",
  ],
  FAMILY: [
    "Divorce and ancillary proceedings",
    "Custody dispute of minor children",
    "Maintenance proceedings under Section 125",
    "Guardianship application",
    "Domestic violence protection order",
  ],
  TAX: [
    "Appeal against reassessment order",
    "GST input tax credit dispute",
    "Customs valuation challenge",
    "Income tax appeal on capital gains",
    "Service tax classification dispute",
  ],
  LABOUR: [
    "Industrial dispute on wrongful termination",
    "Bonus and gratuity computation challenge",
    "Regularisation of contract workers",
    "Retrenchment compensation dispute",
    "ESI contribution recovery matter",
  ],
  COMMERCIAL: [
    "Arbitration application under Section 11",
    "Shareholder oppression and mismanagement",
    "Contractual dispute in infrastructure project",
    "Trademark infringement suit",
    "Insolvency application under IBC",
  ],
};
