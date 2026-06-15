import crypto from "crypto";
import { connectDb } from "./db.js";
import { DAR_LYS_TENANT_ID } from "./config.js";
import { Tenant } from "./models/Tenant.js";
import { Room } from "./models/Room.js";

const DAR_LYS_FAQ = `Cancellation: Free up to 7 days before check-in. Within 7 days: 50% of first night. No-show: full first night.
Breakfast: Traditional Moroccan breakfast included with every room.
Dietary: Vegetarian, vegan, gluten-free, halal available with 24h notice.
Private events: Riad privatization possible up to 30 guests.
Families: Welcome; extra beds & cribs available; open courtyard with fountain.
Cooking class: Daily 10:00, 60€/person, book 24h ahead.
Languages spoken: Arabic, French, English, some Spanish/Italian.
Airport transfer: Fès-Saïss airport ~15km, private transfer 25€/way.`;

const rooms = [
  {
    _id: "11111111-1111-1111-1111-111111110001",
    slug: "la-classique",
    name: "La Classique",
    category: "Standard",
    price_per_night: 150,
    size: "19 m²",
    max_guests: 2,
    description: "A comfortable room decorated in warm tones.",
    amenities: ["Wi-Fi", "Air conditioning", "Breakfast included"],
    inventory_count: 2,
  },
  {
    _id: "11111111-1111-1111-1111-111111110002",
    slug: "la-deluxe",
    name: "La Deluxe",
    category: "Deluxe",
    price_per_night: 230,
    size: "30 m²",
    max_guests: 3,
    description: "Spacious deluxe room with traditional zellige.",
    amenities: ["Wi-Fi", "Air conditioning", "Breakfast included", "Bathtub"],
    inventory_count: 2,
  },
  {
    _id: "11111111-1111-1111-1111-111111110003",
    slug: "la-superieure",
    name: "The Superior",
    category: "Suite",
    price_per_night: 350,
    size: "36 m²",
    max_guests: 3,
    description: "Spacious and bright suite.",
    amenities: ["Wi-Fi", "Air conditioning", "Breakfast included", "Living area", "Terrace"],
    inventory_count: 1,
  },
  {
    _id: "11111111-1111-1111-1111-111111110004",
    slug: "la-lys-family",
    name: "La Lys Family",
    category: "Suite",
    price_per_night: 450,
    size: "38 m²",
    max_guests: 5,
    description: "Spacious two-bedroom family suite.",
    amenities: ["Wi-Fi", "Air conditioning", "Breakfast included", "Two bathrooms"],
    inventory_count: 1,
  }
];

async function seed() {
  await connectDb();

  await Tenant.findByIdAndUpdate(
    DAR_LYS_TENANT_ID,
    {
      _id: DAR_LYS_TENANT_ID,
      slug: "dar-lys",
      name: "Dar Lys",
      contact_email: "contact@darlys.site",
      phone: "+212 535 366 423",
      address: "Medina of Fès, Morocco",
      location_lat: 34.0625,
      location_lng: -4.9745,
      primary_color: "#1e3a5f",
      accent_color: "#c9a84c",
      concierge_name: "Lys",
      driver_rate_per_km: 10,
      default_currency: "USD",
      allowed_origins: ["https://darlys.site", "https://www.darlys.site", "http://localhost:8080"],
      faq: DAR_LYS_FAQ,
      is_active: true,
    },
    { upsert: true },
  );

  for (const r of rooms) {
    await Room.findByIdAndUpdate(
      r._id,
      { ...r, tenant_id: DAR_LYS_TENANT_ID, is_available: true, images: [] },
      { upsert: true },
    );
  }

  console.log("Seeded Dar Lys tenant and rooms (1500 / 2300 / 3500 MAD)");
  process.exit(0);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
