import {
  db,
  categoriesTable,
  suppliersTable,
  itemsTable,
  movementsTable,
  pool,
} from "@workspace/db";

async function main() {
  console.log("Seeding inventory...");

  await db.delete(movementsTable);
  await db.delete(itemsTable);
  await db.delete(suppliersTable);
  await db.delete(categoriesTable);

  const categories = await db
    .insert(categoriesTable)
    .values([
      { name: "Power Tools", description: "Drills, saws, sanders, grinders" },
      { name: "Hand Tools", description: "Wrenches, screwdrivers, hammers" },
      {
        name: "Fasteners",
        description: "Screws, bolts, nails, anchors and washers",
      },
      { name: "Safety Gear", description: "PPE, eyewear, gloves, hearing protection" },
      {
        name: "Electrical",
        description: "Wire, breakers, outlets, conduit, junction boxes",
      },
      { name: "Plumbing", description: "Fittings, valves, pipe, sealants" },
      {
        name: "Adhesives & Sealants",
        description: "Glue, epoxy, caulk, tape",
      },
    ])
    .returning();

  const suppliers = await db
    .insert(suppliersTable)
    .values([
      {
        name: "Northbridge Industrial",
        contactName: "Marcus Holt",
        email: "orders@northbridge-industrial.com",
        phone: "+1 (415) 555-0188",
        address: "1820 Kearny St, San Francisco, CA",
      },
      {
        name: "Cascade Hardware Co.",
        contactName: "Priya Raman",
        email: "sales@cascadehw.com",
        phone: "+1 (503) 555-0142",
        address: "2200 NW Pettygrove St, Portland, OR",
      },
      {
        name: "Ironclad Supply",
        contactName: "Diego Alvarez",
        email: "diego@ironcladsupply.io",
        phone: "+1 (312) 555-0119",
        address: "541 W Lake St, Chicago, IL",
      },
      {
        name: "Meridian Safety Group",
        contactName: "Hana Sato",
        email: "hello@meridiansafety.com",
        phone: "+1 (212) 555-0166",
        address: "78 Greenwich Ave, New York, NY",
      },
      {
        name: "Atlas Electrical Wholesale",
        contactName: "Owen Becker",
        email: "owen@atlas-ew.com",
        phone: "+1 (602) 555-0173",
        address: "910 E Buckeye Rd, Phoenix, AZ",
      },
    ])
    .returning();

  const cat = (name: string) =>
    categories.find((c) => c.name === name)?.id ?? null;
  const sup = (name: string) =>
    suppliers.find((s) => s.name === name)?.id ?? null;

  const items = await db
    .insert(itemsTable)
    .values([
      {
        sku: "PT-DRL-18V",
        name: '18V Cordless Drill, 1/2"',
        description: "Brushless motor, 2-speed, with battery and charger.",
        categoryId: cat("Power Tools"),
        supplierId: sup("Northbridge Industrial"),
        unitPrice: "189.00",
        quantity: 24,
        reorderLevel: 8,
        location: "Aisle A · Bin 03",
        imageUrl: null,
      },
      {
        sku: "PT-CSW-71",
        name: '7-1/4" Circular Saw',
        description: "15A corded circular saw with carbide blade.",
        categoryId: cat("Power Tools"),
        supplierId: sup("Cascade Hardware Co."),
        unitPrice: "129.50",
        quantity: 6,
        reorderLevel: 6,
        location: "Aisle A · Bin 07",
        imageUrl: null,
      },
      {
        sku: "PT-ANG-45",
        name: '4.5" Angle Grinder',
        description: "11A angle grinder with side handle and guard.",
        categoryId: cat("Power Tools"),
        supplierId: sup("Ironclad Supply"),
        unitPrice: "79.00",
        quantity: 0,
        reorderLevel: 5,
        location: "Aisle A · Bin 11",
        imageUrl: null,
      },
      {
        sku: "HT-WRN-MET",
        name: "Metric Wrench Set, 14pc",
        description: "Combination wrenches, 8-22mm chrome vanadium.",
        categoryId: cat("Hand Tools"),
        supplierId: sup("Cascade Hardware Co."),
        unitPrice: "64.99",
        quantity: 18,
        reorderLevel: 6,
        location: "Aisle B · Bin 02",
        imageUrl: null,
      },
      {
        sku: "HT-HMR-22",
        name: "22oz Framing Hammer",
        description: "Smooth-face steel framing hammer with shock-absorbing grip.",
        categoryId: cat("Hand Tools"),
        supplierId: sup("Ironclad Supply"),
        unitPrice: "32.00",
        quantity: 41,
        reorderLevel: 10,
        location: "Aisle B · Bin 05",
        imageUrl: null,
      },
      {
        sku: "HT-SCR-PH2",
        name: "#2 Phillips Screwdriver",
        description: "Magnetic tip, cushion grip handle.",
        categoryId: cat("Hand Tools"),
        supplierId: sup("Cascade Hardware Co."),
        unitPrice: "8.50",
        quantity: 87,
        reorderLevel: 25,
        location: "Aisle B · Bin 09",
        imageUrl: null,
      },
      {
        sku: "FS-DCK-3IN",
        name: '3" Deck Screws, 5lb box',
        description: "Coated exterior deck screws, star drive.",
        categoryId: cat("Fasteners"),
        supplierId: sup("Ironclad Supply"),
        unitPrice: "29.95",
        quantity: 32,
        reorderLevel: 12,
        location: "Aisle C · Bin 01",
        imageUrl: null,
      },
      {
        sku: "FS-LAG-516",
        name: '5/16" x 3" Lag Bolts, 25ct',
        description: "Hot-dip galvanized lag bolts with hex head.",
        categoryId: cat("Fasteners"),
        supplierId: sup("Northbridge Industrial"),
        unitPrice: "14.25",
        quantity: 4,
        reorderLevel: 10,
        location: "Aisle C · Bin 04",
        imageUrl: null,
      },
      {
        sku: "FS-DWL-500",
        name: "Drywall Anchors, 100ct",
        description: "Self-drilling zinc drywall anchors with screws.",
        categoryId: cat("Fasteners"),
        supplierId: sup("Cascade Hardware Co."),
        unitPrice: "12.40",
        quantity: 56,
        reorderLevel: 20,
        location: "Aisle C · Bin 08",
        imageUrl: null,
      },
      {
        sku: "SF-GLV-NIT",
        name: "Nitrile Work Gloves, L (12pr)",
        description: "Coated palm, breathable back, abrasion resistant.",
        categoryId: cat("Safety Gear"),
        supplierId: sup("Meridian Safety Group"),
        unitPrice: "22.00",
        quantity: 14,
        reorderLevel: 15,
        location: "Aisle D · Bin 02",
        imageUrl: null,
      },
      {
        sku: "SF-GOG-Z87",
        name: "Z87+ Safety Glasses",
        description: "Anti-fog, scratch-resistant impact lenses.",
        categoryId: cat("Safety Gear"),
        supplierId: sup("Meridian Safety Group"),
        unitPrice: "6.75",
        quantity: 78,
        reorderLevel: 30,
        location: "Aisle D · Bin 04",
        imageUrl: null,
      },
      {
        sku: "SF-EAR-32",
        name: "32dB Earmuffs",
        description: "Adjustable padded earmuffs for high-noise environments.",
        categoryId: cat("Safety Gear"),
        supplierId: sup("Meridian Safety Group"),
        unitPrice: "18.00",
        quantity: 22,
        reorderLevel: 8,
        location: "Aisle D · Bin 07",
        imageUrl: null,
      },
      {
        sku: "EL-WIR-12-250",
        name: "12 AWG THHN Wire, 250ft Black",
        description: "Stranded copper THHN building wire.",
        categoryId: cat("Electrical"),
        supplierId: sup("Atlas Electrical Wholesale"),
        unitPrice: "84.00",
        quantity: 11,
        reorderLevel: 4,
        location: "Aisle E · Bin 01",
        imageUrl: null,
      },
      {
        sku: "EL-BRK-20A",
        name: "20A Single-Pole Breaker",
        description: "Standard residential single-pole circuit breaker.",
        categoryId: cat("Electrical"),
        supplierId: sup("Atlas Electrical Wholesale"),
        unitPrice: "9.20",
        quantity: 64,
        reorderLevel: 25,
        location: "Aisle E · Bin 04",
        imageUrl: null,
      },
      {
        sku: "EL-OUT-DUP",
        name: "Tamper-Resistant Duplex Outlet",
        description: "15A residential duplex receptacle, white.",
        categoryId: cat("Electrical"),
        supplierId: sup("Atlas Electrical Wholesale"),
        unitPrice: "3.40",
        quantity: 5,
        reorderLevel: 30,
        location: "Aisle E · Bin 07",
        imageUrl: null,
      },
      {
        sku: "PL-PVC-12",
        name: '1/2" PVC Pipe, 10ft',
        description: "Schedule 40 PVC pipe for cold water and drainage.",
        categoryId: cat("Plumbing"),
        supplierId: sup("Northbridge Industrial"),
        unitPrice: "4.95",
        quantity: 92,
        reorderLevel: 30,
        location: "Aisle F · Bin 02",
        imageUrl: null,
      },
      {
        sku: "PL-VLV-BAL",
        name: '3/4" Brass Ball Valve',
        description: "Full-port brass ball valve with stainless lever.",
        categoryId: cat("Plumbing"),
        supplierId: sup("Cascade Hardware Co."),
        unitPrice: "11.75",
        quantity: 28,
        reorderLevel: 10,
        location: "Aisle F · Bin 05",
        imageUrl: null,
      },
      {
        sku: "AD-SIL-CLR",
        name: "Clear Silicone Sealant, 10oz",
        description: "Waterproof clear silicone for kitchen and bath.",
        categoryId: cat("Adhesives & Sealants"),
        supplierId: sup("Northbridge Industrial"),
        unitPrice: "6.20",
        quantity: 47,
        reorderLevel: 20,
        location: "Aisle G · Bin 01",
        imageUrl: null,
      },
      {
        sku: "AD-EPX-2PT",
        name: "2-Part Epoxy, 25ml",
        description: "Fast-set 2-part epoxy adhesive in dual syringe.",
        categoryId: cat("Adhesives & Sealants"),
        supplierId: sup("Ironclad Supply"),
        unitPrice: "8.99",
        quantity: 33,
        reorderLevel: 12,
        location: "Aisle G · Bin 03",
        imageUrl: null,
      },
      {
        sku: "AD-DCT-2IN",
        name: '2" Heavy-Duty Duct Tape',
        description: "Cloth-backed all-purpose duct tape, 60yd.",
        categoryId: cat("Adhesives & Sealants"),
        supplierId: sup("Ironclad Supply"),
        unitPrice: "10.50",
        quantity: 19,
        reorderLevel: 8,
        location: "Aisle G · Bin 06",
        imageUrl: null,
      },
    ])
    .returning();

  const itemBySku = (sku: string) => items.find((i) => i.sku === sku)!.id;

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const movementSeed: Array<{
    sku: string;
    type: "in" | "out" | "adjustment";
    quantity: number;
    note?: string;
    daysAgo: number;
  }> = [
    { sku: "PT-DRL-18V", type: "in", quantity: 12, note: "Restock from Northbridge PO #2841", daysAgo: 26 },
    { sku: "PT-CSW-71", type: "in", quantity: 8, note: "Initial stock", daysAgo: 25 },
    { sku: "HT-HMR-22", type: "in", quantity: 50, note: "Bulk reorder", daysAgo: 23 },
    { sku: "FS-DCK-3IN", type: "in", quantity: 40, note: "Restock", daysAgo: 22 },
    { sku: "PT-DRL-18V", type: "out", quantity: 4, note: "Job site #117 — south frame", daysAgo: 20 },
    { sku: "PT-CSW-71", type: "out", quantity: 2, note: "Job site #117", daysAgo: 19 },
    { sku: "EL-WIR-12-250", type: "in", quantity: 18, note: "Atlas delivery", daysAgo: 18 },
    { sku: "SF-GLV-NIT", type: "in", quantity: 30, note: "Quarterly safety order", daysAgo: 17 },
    { sku: "SF-GOG-Z87", type: "in", quantity: 60, note: "Quarterly safety order", daysAgo: 17 },
    { sku: "HT-SCR-PH2", type: "in", quantity: 50, note: "Restock", daysAgo: 15 },
    { sku: "FS-DCK-3IN", type: "out", quantity: 8, note: "Deck install — Hartwell residence", daysAgo: 14 },
    { sku: "AD-SIL-CLR", type: "in", quantity: 24, note: "Restock", daysAgo: 12 },
    { sku: "EL-OUT-DUP", type: "out", quantity: 25, note: "Outlet replacement — office floor 3", daysAgo: 10 },
    { sku: "SF-GLV-NIT", type: "out", quantity: 16, note: "Crew issue — week 14", daysAgo: 9 },
    { sku: "PT-ANG-45", type: "out", quantity: 5, note: "Demo crew checkout", daysAgo: 8 },
    { sku: "FS-LAG-516", type: "out", quantity: 6, note: "Pergola install", daysAgo: 7 },
    { sku: "PL-PVC-12", type: "in", quantity: 60, note: "Reorder lot 0428", daysAgo: 6 },
    { sku: "PL-VLV-BAL", type: "out", quantity: 4, note: "Repair — basement supply", daysAgo: 5 },
    { sku: "EL-BRK-20A", type: "out", quantity: 6, note: "Panel upgrade", daysAgo: 4 },
    { sku: "AD-DCT-2IN", type: "in", quantity: 12, note: "Restock", daysAgo: 4 },
    { sku: "HT-HMR-22", type: "out", quantity: 3, note: "Crew issue", daysAgo: 3 },
    { sku: "PT-DRL-18V", type: "out", quantity: 4, note: "Job site #122", daysAgo: 2 },
    { sku: "SF-EAR-32", type: "out", quantity: 2, note: "New hire onboarding", daysAgo: 2 },
    { sku: "FS-DWL-500", type: "out", quantity: 4, note: "Drywall patch — break room", daysAgo: 1 },
    { sku: "AD-EPX-2PT", type: "out", quantity: 1, note: "Counter repair", daysAgo: 1 },
    { sku: "EL-WIR-12-250", type: "out", quantity: 2, note: "Garage circuit run", daysAgo: 0 },
    { sku: "SF-GOG-Z87", type: "in", quantity: 12, note: "Just-in-time top-up", daysAgo: 0 },
    { sku: "HT-WRN-MET", type: "out", quantity: 1, note: "Tool checkout — A. Mendez", daysAgo: 0 },
  ];

  for (const m of movementSeed) {
    await db.insert(movementsTable).values({
      itemId: itemBySku(m.sku),
      type: m.type,
      quantity: m.quantity,
      note: m.note ?? null,
      createdAt: new Date(now - m.daysAgo * dayMs),
    });
  }

  console.log(
    `Seeded ${categories.length} categories, ${suppliers.length} suppliers, ${items.length} items, ${movementSeed.length} movements.`,
  );

  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
