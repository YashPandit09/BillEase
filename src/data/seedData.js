// Default data seeded into localStorage on first run.
// Seller facts for Kulswamini are taken from the legacy bill (bill no 582).
// Product rates are keyed by diameter (Ø) so selecting a product + size auto-fills the rate.

export const HSN_CODE = '9988';

export const defaultSellers = [
  {
    id: 1,
    name: 'KULSWAMINI GRINDING WORKS',
    logo: '🛠️',
    description: 'Carbide cutter re-grinding & solid carbide cutting tools',
    regdAddress:
      'Regd.Add.-Plot No. 268,Near Thakur Engg. Works,Pokharan Road No. 1,Upvan Thane (W)',
    place: 'Maharashtra-400606',
    mobile: '9326277064',
    udyogAadhaar: 'MH33A0001667',
    gstin: '27AKKPP7759B1ZR',
    stateCode: '27',
  },
  {
    id: 2,
    name: 'YASH ENTERPRISES',
    logo: '⚙️',
    description: 'Complete range of industrial tools and equipment',
    // Placeholders — edit these in the in-app Company Settings screen.
    regdAddress: 'Regd.Add.- [Update address in Company Settings]',
    place: 'Maharashtra-400606',
    mobile: '0000000000',
    udyogAadhaar: 'UPDATE-IN-SETTINGS',
    gstin: '27XXXXX0000X1ZX',
    stateCode: '27',
  },
];

// Products: the base tool name; the operator picks a diameter per line which sets the rate.
export const defaultProducts = {
  1: [
    {
      id: 1,
      name: 'Carbide Endmill Cutter Face',
      hsn: HSN_CODE,
      defaultRate: 60,
      rates: {
        '20': 110, '14': 95, '12': 140, '10': 70, '8': 65,
        '6': 60, '5.5': 60, '5': 55, '4.5': 55, '4': 50,
        '3': 45, '2': 45, '1.5': 45,
      },
    },
    {
      id: 2,
      name: 'Carbide Ballnose Cutter',
      hsn: HSN_CODE,
      defaultRate: 145,
      rates: { '10': 185, '8': 145, '7': 145, '6': 120, '5': 150, '4.5': 120, '4': 125, '3': 125 },
    },
    {
      id: 3,
      name: 'Carbide Endmill Cutter Cut & Face',
      hsn: HSN_CODE,
      defaultRate: 140,
      rates: { '12': 140, '10': 140, '6': 95 },
    },
    {
      id: 4,
      name: 'Carbide Chamfer Cutter 45°',
      hsn: HSN_CODE,
      defaultRate: 175,
      rates: { '10': 200, '8': 175, '6': 175, '5': 175, '4': 150 },
    },
    {
      id: 5,
      name: 'Carbide Center 15°',
      hsn: HSN_CODE,
      defaultRate: 75,
      rates: { '4': 75, '3': 60 },
    },
  ],
  2: [
    {
      id: 101,
      name: 'Carbide Endmill Cutter Face',
      hsn: HSN_CODE,
      defaultRate: 62,
      rates: { '12': 82, '10': 72, '8': 67 },
    },
    {
      id: 102,
      name: 'Carbide Ballnose Cutter',
      hsn: HSN_CODE,
      defaultRate: 155,
      rates: { '6': 155, '5': 155 },
    },
    {
      id: 103,
      name: 'Carbide Chamfer Cutter 45°',
      hsn: HSN_CODE,
      defaultRate: 180,
      rates: { '6': 180 },
    },
    {
      id: 104,
      name: 'Carbide Center 15°',
      hsn: HSN_CODE,
      defaultRate: 78,
      rates: { '4': 78 },
    },
  ],
};

export const defaultCustomers = [
  {
    id: 1,
    name: 'Yogeshwar Implants (I) Pvt.Ltd.',
    address: 'Bhiwandi',
    stateCode: '27',
    gstin: '27AAACY1874B1ZG',
  },
  {
    id: 2,
    name: 'Max Spare Ltd.',
    address: 'Plot No. C-44, Road No 28 Wagle Estate Thane-400604',
    stateCode: '27',
    gstin: '27AADCS6349E2Z5',
  },
];
