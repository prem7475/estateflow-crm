import { createClient } from "@supabase/supabase-js";
import { nanoid } from "nanoid";

type Env = {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  SEED_ORG_NAME: string;
  SEED_ADMIN_EMAIL: string;
  SEED_ADMIN_PASSWORD: string;
};

function requireEnv(name: keyof Env): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env var: ${name}`);
  return value;
}

function randomPhone(india = true) {
  if (!india) return `+1555${Math.floor(1000000 + Math.random() * 8999999)}`;
  return `+91${Math.floor(6000000000 + Math.random() * 3999999999)}`;
}

async function main() {
  const supabaseUrl = requireEnv("SUPABASE_URL");
  const serviceRoleKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

  const orgName = process.env.SEED_ORG_NAME ?? "EstateFlow Demo Realty";
  const adminEmail = requireEnv("SEED_ADMIN_EMAIL");
  const adminPassword = requireEnv("SEED_ADMIN_PASSWORD");

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: org, error: orgErr } = await admin
    .from("organizations")
    .insert({ name: orgName })
    .select("*")
    .single();
  if (orgErr) throw orgErr;

  async function ensureUser(email: string, password: string, fullName: string, role: string) {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (createErr) throw createErr;
    const userId = created.user.id;

    const { error: profileErr } = await admin.from("profiles").upsert({
      id: userId,
      organization_id: org.id,
      role,
      full_name: fullName,
      phone: randomPhone(true),
      is_active: true,
    });
    if (profileErr) throw profileErr;
    return userId;
  }

  const adminId = await ensureUser(adminEmail, adminPassword, "Admin Owner", "admin");
  const agent1Id = await ensureUser("agent1@estateflow.local", "Password123!", "Sales Agent 1", "sales_agent");
  const agent2Id = await ensureUser("agent2@estateflow.local", "Password123!", "Sales Agent 2", "sales_agent");
  const fieldId = await ensureUser("field@estateflow.local", "Password123!", "Field Executive", "field_executive");
  const smmId = await ensureUser("social@estateflow.local", "Password123!", "Social Media Manager", "social_media_manager");
  await ensureUser("manager@estateflow.local", "Password123!", "Sales Manager", "sales_manager");

  // lead sources
  const sources = [
    "36 Acre",
    "MagicBricks",
    "Housing",
    "Facebook",
    "Instagram",
    "Website",
    "Referral",
    "Manual",
    "Other",
  ];
  await admin.from("lead_sources").insert(
    sources.map((name) => ({
      organization_id: org.id,
      name,
    })),
  );

  // leads
  const leadNames = [
    "Rahul Sharma",
    "Priya Kapoor",
    "Amit Verma",
    "Neha Jain",
    "Arjun Mehta",
    "Ananya Iyer",
    "Vikram Singh",
    "Sneha Reddy",
    "Karan Malhotra",
    "Ishita Gupta",
    "Sanjay Khanna",
    "Pooja Bansal",
    "Rohit Chawla",
    "Ayesha Khan",
    "Manish Arora",
    "Divya Nair",
    "Nitin Joshi",
    "Ritika Sethi",
    "Abhishek Das",
    "Shreya Bose",
    "Harsh Vardhan",
    "Meera Kulkarni",
    "Gaurav Patel",
    "Simran Kaur",
    "Tushar Roy",
    "Nidhi Saxena",
    "Siddharth Rao",
    "Kriti Aggarwal",
    "Aditya Narang",
    "Tanvi Deshpande",
  ];
  const locations = ["Gurgaon", "Noida", "South Delhi", "Dwarka", "Sohna", "Greater Noida", "Golf Course Road", "Sector 62"];
  const leadPayloads = Array.from({ length: 30 }).map((_, i) => {
    const assigned = i % 2 === 0 ? agent1Id : agent2Id;
    const temps = ["cold", "warm", "hot"] as const;
    const statuses = ["new", "contacted", "interested", "site_visit_scheduled"] as const;
    const score = Math.max(5, Math.min(98, Math.round(18 + i * 3 + Math.random() * 28)));
    const engagement = Math.max(5, Math.min(98, Math.round(12 + i * 2 + Math.random() * 34)));
    const prob = Math.max(0.02, Math.min(0.92, Number(((score / 100) * 0.9).toFixed(2))));
    const name = leadNames[i % leadNames.length] ?? `Lead ${i + 1}`;
    const loc = locations[i % locations.length] ?? "Gurgaon";
    const base = 4500000 + i * 180000;
    const max = base + 2800000 + Math.round(Math.random() * 2500000);
    return {
      organization_id: org.id,
      full_name: name,
      phone: randomPhone(true),
      email: `lead${i + 1}@example.com`,
      source: (["facebook", "instagram", "website", "manual", "magicbricks"] as const)[i % 5],
      interested_property_type: (["apartment", "villa", "plot", "commercial", "rental"] as const)[i % 5],
      budget_min: base,
      budget_max: max,
      preferred_location: loc,
      status: statuses[i % statuses.length],
      temperature: temps[i % temps.length],
      assigned_agent_id: assigned,
      notes: "Seed lead notes",
      next_follow_up_at: new Date(Date.now() + (i % 5) * 24 * 3600 * 1000).toISOString(),
      last_contacted_at: new Date(Date.now() - (i % 3) * 24 * 3600 * 1000).toISOString(),
      score,
      engagement_score: engagement,
      conversion_probability: prob,
    };
  });

  const { data: leads, error: leadsErr } = await admin
    .from("leads")
    .insert(leadPayloads)
    .select("id,assigned_agent_id,full_name,phone");
  if (leadsErr) throw leadsErr;

  // properties
  const propertiesPayloads = Array.from({ length: 10 }).map((_, i) => ({
    organization_id: org.id,
    slug: `property-${i + 1}`,
    property_code: `EF-${String(i + 1).padStart(3, "0")}`,
    title: `Property ${i + 1} (3BHK)`,
    category: (["residential", "commercial", "land", "investment", "rental"] as const)[i % 5],
    listing_type: (["sale", "rent", "lease", "prelaunch"] as const)[i % 4],
    city: ["Gurgaon", "Noida", "Delhi", "Dwarka", "Sohna"][i % 5],
    locality: ["Golf Course Road", "Sector 62", "South Delhi", "Dwarka Mor", "Sohna Road"][i % 5],
    location: ["Gurgaon", "Noida", "South Delhi", "Dwarka", "Sohna"][i % 5],
    address: `Address line ${i + 1}`,
    property_type: (["apartment", "villa", "plot", "commercial", "rental"] as const)[i % 5],
    pincode: `1220${i}`,
    latitude: 28.45 + i * 0.01,
    longitude: 77.03 + i * 0.01,
    price: 8500000 + i * 600000,
    negotiable: i % 2 === 0,
    maintenance: 2500 + i * 150,
    booking_amount: 250000 + i * 10000,
    size_sqft: 1100 + i * 80,
    carpet_area: 920 + i * 65,
    builtup_area: 1100 + i * 85,
    bedrooms: (i % 4) + 1,
    bathrooms: (i % 3) + 1,
    balconies: (i % 2) + 1,
    total_floors: 18 + i,
    facing: (["north", "east", "west", "south"] as const)[i % 4],
    furnishing_status: ["Unfurnished", "Semi-furnished", "Furnished"][i % 3],
    furnishing: ["unfurnished", "semi_furnished", "furnished"][i % 3],
    availability_status: (["available", "hold", "sold", "rented"] as const)[i % 4],
    description: "Seed property description",
    amenities: ["Parking", "Gym", "Pool"],
    highlights: ["Prime location", "Ready for visit"],
    tags: ["premium", "new"],
    units_available: Math.max(1, 5 - (i % 5)),
    owner_name: ["Developer A", "Developer B", "Owner C"][i % 3],
    developer_name: ["Developer A", "Developer B", "Developer C"][i % 3],
    broker_name: ["Broker A", "Broker B", "Broker C"][i % 3],
    internal_tags: ["premium", "new"],
    share_slug: nanoid(10),
    views: 12 + i * 4,
    shares: 3 + i,
    enquiries: 2 + (i % 4),
    site_visits: i % 5,
    match_score: 68 + (i % 5) * 5,
  }));
  const { error: propErr } = await admin.from("properties").insert(propertiesPayloads).select("id,share_slug,title,location");
  if (propErr) throw propErr;

  const { data: seededProperties } = await admin
    .from("properties")
    .select("id,title,share_slug,organization_id")
    .eq("organization_id", org.id)
    .order("created_at", { ascending: true });

  await admin.from("property_owners").insert(
    (seededProperties ?? []).slice(0, 5).map((property, index) => ({
      organization_id: org.id,
      property_id: property.id,
      owner_kind: index % 2 === 0 ? "owner" : "developer",
      name: `Owner ${index + 1}`,
      phone: randomPhone(true),
      email: `owner${index + 1}@example.com`,
      notes: "Seed owner record",
    })),
  );

  for (const [index, property] of (seededProperties ?? []).entries()) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
        <defs>
          <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stop-color="#0f172a" />
            <stop offset="50%" stop-color="#1d4ed8" />
            <stop offset="100%" stop-color="#38bdf8" />
          </linearGradient>
        </defs>
        <rect width="1200" height="800" rx="48" fill="url(#g)" />
        <circle cx="980" cy="140" r="180" fill="rgba(255,255,255,0.12)" />
        <rect x="96" y="96" width="280" height="88" rx="24" fill="rgba(255,255,255,0.16)" />
        <text x="116" y="150" font-size="36" font-family="Arial, sans-serif" fill="white">${property.title}</text>
        <text x="96" y="720" font-size="28" font-family="Arial, sans-serif" fill="rgba(255,255,255,0.88)">${["Gurgaon", "Noida", "Delhi", "Dwarka", "Sohna"][index % 5]} • EstateFlow Demo</text>
      </svg>
    `.trim();
    const imagePath = `org/${org.id}/properties/${property.id}/hero-${index + 1}.svg`;
    await admin.storage.from("property-images").upload(imagePath, Buffer.from(svg), {
      contentType: "image/svg+xml",
      upsert: true,
    });
    await admin.from("property_images").insert({
      organization_id: org.id,
      property_id: property.id,
      bucket: "property-images",
      path: imagePath,
      sort_order: 0,
      file_name: `hero-${index + 1}.svg`,
      mime_type: "image/svg+xml",
      file_size: Buffer.byteLength(svg),
      caption: "Hero image",
      alt_text: property.title,
      title: property.title,
    });

    const brochure = `EstateFlow brochure placeholder for ${property.title}\nLocation: ${["Gurgaon", "Noida", "Delhi", "Dwarka", "Sohna"][index % 5]}\nPrice: ${8500000 + index * 600000}`;
    const brochurePath = `org/${org.id}/properties/${property.id}/brochure-${index + 1}.txt`;
    await admin.storage.from("property-documents").upload(brochurePath, Buffer.from(brochure), {
      contentType: "text/plain",
      upsert: true,
    });
    await admin.from("property_documents").insert({
      organization_id: org.id,
      property_id: property.id,
      bucket: "property-documents",
      path: brochurePath,
      label: "Brochure",
      document_type: "brochure",
      file_name: `brochure-${index + 1}.txt`,
      mime_type: "text/plain",
      file_size: Buffer.byteLength(brochure),
    });
  }

  await admin.from("property_views").insert(
    (seededProperties ?? []).slice(0, 8).map((property, index) => ({
      organization_id: org.id,
      property_id: property.id,
      lead_id: (leads ?? [])[index % (leads?.length ?? 1)]?.id ?? null,
      user_id: index % 2 === 0 ? agent1Id : agent2Id,
      session_id: `session-${index + 1}`,
      source: ["dashboard", "lead_match", "share_link"][index % 3],
      referrer: "https://estateflow.local",
    })),
  );

  await admin.from("property_matches").insert(
    (seededProperties ?? []).slice(0, 8).map((property, index) => ({
      organization_id: org.id,
      lead_id: (leads ?? [])[index % (leads?.length ?? 1)]?.id ?? null,
      property_id: property.id,
      match_score: 90 - index * 3,
      match_reasons: [{ reason: "Budget aligned" }, { reason: "Location matched" }],
      explanation: "Budget, locality, and type are aligned.",
      status: "recommended",
      created_by: adminId,
    })),
  );

  await admin.from("property_visits").insert(
    (seededProperties ?? []).slice(0, 6).map((property, index) => ({
      organization_id: org.id,
      property_id: property.id,
      lead_id: (leads ?? [])[index % (leads?.length ?? 1)]?.id ?? null,
      assigned_to: index % 2 === 0 ? fieldId : agent1Id,
      scheduled_at: new Date(now + (index + 1) * 24 * 3600 * 1000).toISOString(),
      status: index % 2 === 0 ? "scheduled" : "completed",
      notes: "Seed site visit",
      outcome: index % 2 === 0 ? null : "visited",
      visit_latitude: 28.4595,
      visit_longitude: 77.0266,
    })),
  );

  // sample activities + followups + calls + attendance + social posts
  const now = Date.now();
  await admin.from("activities").insert(
    (leads ?? []).slice(0, 10).map((l, idx) => ({
      organization_id: org.id,
      lead_id: l.id,
      activity_type: "note",
      message: `Seed note ${idx + 1}`,
      metadata: { source: "seed" },
      created_by: l.assigned_agent_id,
    })),
  );

  // lead tags + tag links (premium inbox chips)
  const tagSeed = [
    { name: "High intent", color: "#ef4444" },
    { name: "Investor", color: "#a855f7" },
    { name: "NRI", color: "#06b6d4" },
    { name: "Luxury", color: "#f59e0b" },
    { name: "Ready to move", color: "#10b981" },
    { name: "Needs loan", color: "#3b82f6" },
  ];
  const { data: tags, error: tagErr } = await admin
    .from("lead_tags")
    .insert(tagSeed.map((t) => ({ organization_id: org.id, name: t.name, color: t.color })))
    .select("id,name,color");
  if (tagErr) throw tagErr;

  function pickTags() {
    const picked: any[] = [];
    const count = Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const t = (tags ?? [])[Math.floor(Math.random() * (tags?.length ?? 1))];
      if (t && !picked.find((p) => p.id === t.id)) picked.push(t);
    }
    return picked;
  }

  await admin.from("lead_tag_links").insert(
    (leads ?? []).flatMap((l) =>
      pickTags().map((t) => ({
        organization_id: org.id,
        lead_id: l.id,
        tag_id: t.id,
      })),
    ),
  );

  // read states (unread indicators for inbox)
  await admin.from("lead_read_states").insert(
    (leads ?? []).map((l, idx) => ({
      organization_id: org.id,
      lead_id: l.id,
      user_id: l.assigned_agent_id,
      last_read_at: new Date(now - (idx % 6) * 3600 * 1000).toISOString(),
    })),
  );

  const { data: communicationThreads, error: threadErr } = await admin
    .from("communication_threads")
    .upsert(
      (leads ?? []).slice(0, 12).map((l, idx) => ({
        organization_id: org.id,
        lead_id: l.id,
        channel: (["whatsapp", "sms", "email"] as const)[idx % 3],
        thread_key: `lead:${l.id}`,
        title: l.full_name,
        participant_name: l.full_name,
        participant_phone: l.phone,
        assigned_agent_id: l.assigned_agent_id,
        unread_count: idx % 3,
        last_message_preview: "Seed conversation preview",
        last_event_at: new Date(now - idx * 45 * 60 * 1000).toISOString(),
        metadata: { seed: true },
      })),
      { onConflict: "organization_id,thread_key" },
    )
    .select("id,lead_id,thread_key");
  if (threadErr) throw threadErr;
  const threadByLeadId = new Map((communicationThreads ?? []).map((thread) => [thread.lead_id as string, thread.id as string]));

  await admin.from("message_templates").insert(
    [
      {
        organization_id: org.id,
        name: "Intro WhatsApp",
        category: "Introduction",
        channel: "whatsapp",
        subject: null,
        body: "Hi {{leadName}}, thanks for reaching out. I can share the best options for {{location}}.",
        variables: ["leadName", "location", "agentName"],
        is_active: true,
        created_by: adminId,
      },
      {
        organization_id: org.id,
        name: "Property Share",
        category: "Property Share",
        channel: "whatsapp",
        subject: null,
        body: "Hi {{leadName}}, sharing details of {{propertyTitle}} in {{location}}. Price: {{price}}.",
        variables: ["leadName", "propertyTitle", "location", "price", "shareLink"],
        is_active: true,
        created_by: adminId,
      },
      {
        organization_id: org.id,
        name: "Visit Reminder",
        category: "Visit Reminder",
        channel: "sms",
        subject: null,
        body: "Reminder: your site visit is scheduled for {{visitDate}}.",
        variables: ["leadName", "visitDate", "agentName"],
        is_active: true,
        created_by: adminId,
      },
      {
        organization_id: org.id,
        name: "Reactivation Email",
        category: "Reactivation",
        channel: "email",
        subject: "New options for {{location}}",
        body: "Hi {{leadName}}, we have fresh inventory matching your budget. Let me know when you're free.",
        variables: ["leadName", "location", "price"],
        is_active: true,
        created_by: adminId,
      },
    ],
  );

  const { data: sequenceRows, error: sequenceErr } = await admin
    .from("automation_sequences")
    .insert([
      {
        organization_id: org.id,
        name: "New lead nurture",
        description: "A 10-day real-estate nurture sequence",
        trigger_type: "lead_created",
        status: "active",
        is_default: true,
        created_by: adminId,
      },
      {
        organization_id: org.id,
        name: "Dormant lead reactivation",
        description: "Re-engage stale prospects with fresh inventory",
        trigger_type: "lead_reactivated",
        status: "draft",
        is_default: false,
        created_by: adminId,
      },
    ])
    .select("id,name");
  if (sequenceErr) throw sequenceErr;
  const sequenceByName = new Map((sequenceRows ?? []).map((row) => [row.name as string, row.id as string]));

  await admin.from("automation_steps").insert([
    {
      organization_id: org.id,
      sequence_id: sequenceByName.get("New lead nurture"),
      step_order: 0,
      step_type: "send_whatsapp",
      delay_hours: 0,
      channel: "whatsapp",
      title: "Day 0 WhatsApp",
      body: "Hi {{leadName}}, this is {{agentName}} from EstateFlow. Happy to help with {{location}} options.",
      condition: {},
      metadata: { seed: true },
    },
    {
      organization_id: org.id,
      sequence_id: sequenceByName.get("New lead nurture"),
      step_order: 1,
      step_type: "wait",
      delay_hours: 48,
      channel: null,
      title: "Wait 2 days",
      body: "Hold",
      condition: {},
      metadata: { seed: true },
    },
    {
      organization_id: org.id,
      sequence_id: sequenceByName.get("New lead nurture"),
      step_order: 2,
      step_type: "send_email",
      delay_hours: 96,
      channel: "email",
      title: "Share brochure",
      body: "Hi {{leadName}}, sharing a few fresh options with brochures attached.",
      condition: {},
      metadata: { seed: true },
    },
    {
      organization_id: org.id,
      sequence_id: sequenceByName.get("Dormant lead reactivation"),
      step_order: 0,
      step_type: "send_sms",
      delay_hours: 0,
      channel: "sms",
      title: "Reactivation SMS",
      body: "Hi {{leadName}}, we have new inventory matching your requirement in {{location}}.",
      condition: {},
      metadata: { seed: true },
    },
  ]);

  await admin.from("automation_runs").insert(
    (leads ?? []).slice(0, 6).map((l, idx) => ({
      const location = (l as { preferred_location?: string | null }).preferred_location ?? "Gurgaon";
      return {
      organization_id: org.id,
      sequence_id: sequenceByName.get("New lead nurture"),
      lead_id: l.id,
      status: idx % 3 === 0 ? "running" : idx % 3 === 1 ? "paused" : "completed",
      current_step_index: idx % 3,
      context: { leadName: l.full_name, location },
      last_ran_at: new Date(now - idx * 3600 * 1000).toISOString(),
      next_run_at: new Date(now + (idx + 1) * 12 * 3600 * 1000).toISOString(),
      started_at: new Date(now - idx * 24 * 3600 * 1000).toISOString(),
      completed_at: idx % 3 === 2 ? new Date(now - idx * 12 * 3600 * 1000).toISOString() : null,
      error: null,
    }; })),
  );

  await admin.from("followups").insert(
    (leads ?? []).slice(0, 12).map((l, idx) => ({
      organization_id: org.id,
      lead_id: l.id,
      assigned_to: l.assigned_agent_id,
      title: `Follow-up with ${l.full_name}`,
      channel: (["whatsapp", "sms", "email", "call"] as const)[idx % 4],
      template_key: "default_checkin",
      message: "Hi {{leadName}}, just checking in.",
      due_at: new Date(now + (idx % 5) * 3600 * 1000).toISOString(),
      status: "due",
      priority: (["high", "medium", "urgent", "low"] as const)[idx % 4],
      reminder_settings: { push: true, inApp: true, whatsapp: idx % 2 === 0 },
    })),
  );

  await admin.from("messages").insert(
    (leads ?? []).slice(0, 14).map((l, idx) => ({
      organization_id: org.id,
      lead_id: l.id,
      agent_id: l.assigned_agent_id,
      thread_id: threadByLeadId.get(l.id) ?? null,
      channel: (["whatsapp", "sms", "email"] as const)[idx % 3],
      status: "delivered",
      to_number: l.phone,
      subject: idx % 3 === 2 ? "Property shortlist" : null,
      body:
        idx % 3 === 0
          ? "Hi! Sharing 2 options in your budget. Want a site visit this week?"
          : idx % 3 === 1
            ? "Following up on your Gurgaon requirement. Best time to call?"
            : "Hi, attaching the shortlist and brochure. Happy to schedule a visit.",
      sent_at: new Date(now - idx * 2 * 3600 * 1000).toISOString(),
    })),
  );

  await admin.from("message_logs").insert(
    (leads ?? []).slice(0, 14).flatMap((l, idx) => {
      const channel = (["whatsapp", "sms", "email"] as const)[idx % 3];
      const base = new Date(now - idx * 2 * 3600 * 1000).toISOString();
      return [
        {
          organization_id: org.id,
          lead_id: l.id,
          thread_id: threadByLeadId.get(l.id) ?? null,
          event_type: "sent",
          provider_event_id: `seed_sent_${idx}`,
          status: "sent",
          metadata: { channel },
          occurred_at: base,
        },
        {
          organization_id: org.id,
          lead_id: l.id,
          thread_id: threadByLeadId.get(l.id) ?? null,
          event_type: idx % 3 === 2 ? "opened" : "delivered",
          provider_event_id: `seed_event_${idx}`,
          status: idx % 3 === 2 ? "opened" : "delivered",
          metadata: { channel },
          occurred_at: new Date(now - idx * 2 * 3600 * 1000 + 20 * 60 * 1000).toISOString(),
        },
      ];
    }),
  );

  await admin.from("communication_events").insert(
    (leads ?? []).slice(0, 10).flatMap((l, idx) => {
      const threadId = threadByLeadId.get(l.id) ?? null;
      return [
        {
          organization_id: org.id,
          thread_id: threadId,
          lead_id: l.id,
          channel: (["whatsapp", "sms", "email"] as const)[idx % 3],
          event_type: "message_sent",
          direction: "outbound",
          status: "sent",
          body: idx % 2 === 0 ? "Seed outbound message" : "Seed follow-up message",
          subject: null,
          attachments: [],
          metadata: { seed: true },
          actor_id: l.assigned_agent_id,
          occurred_at: new Date(now - idx * 90 * 60 * 1000).toISOString(),
        },
        {
          organization_id: org.id,
          thread_id: threadId,
          lead_id: l.id,
          channel: "note",
          event_type: "followup_created",
          direction: "system",
          status: "scheduled",
          body: "Seed follow-up scheduled",
          subject: null,
          attachments: [],
          metadata: { dueAt: new Date(now + 2 * 3600 * 1000).toISOString() },
          actor_id: adminId,
          occurred_at: new Date(now - idx * 90 * 60 * 1000 + 15 * 60 * 1000).toISOString(),
        },
      ];
    }),
  );

  await admin.from("calls").insert(
    (leads ?? []).slice(0, 8).map((l, idx) => ({
      organization_id: org.id,
      lead_id: l.id,
      agent_id: l.assigned_agent_id,
      call_sid: `CA_seed_${idx}`,
      conference_sid: `CF_seed_${idx}`,
      status: "completed",
      duration_seconds: 60 + idx * 12,
      started_at: new Date(now - idx * 3600 * 1000).toISOString(),
      ended_at: new Date(now - idx * 3600 * 1000 + (60 + idx * 12) * 1000).toISOString(),
      outcome: idx % 2 === 0 ? "connected" : "no_answer",
    })),
  );

  await admin.from("attendance").insert([
    {
      organization_id: org.id,
      user_id: agent1Id,
      check_in_time: new Date(now - 6 * 3600 * 1000).toISOString(),
      check_out_time: new Date(now - 2 * 3600 * 1000).toISOString(),
      check_in_latitude: 28.4595,
      check_in_longitude: 77.0266,
      check_out_latitude: 28.4596,
      check_out_longitude: 77.0267,
      status: "present",
      notes: "Seed attendance",
    },
    {
      organization_id: org.id,
      user_id: fieldId,
      check_in_time: new Date(now - 5 * 3600 * 1000).toISOString(),
      check_in_latitude: 28.61,
      check_in_longitude: 77.23,
      status: "late",
      notes: "Traffic",
    },
  ]);

  await admin.from("social_posts").insert(
    Array.from({ length: 6 }).map((_, idx) => ({
      organization_id: org.id,
      assigned_to: smmId,
      post_type: (["instagram_post", "instagram_reel", "facebook_post", "linkedin_post", "story"] as const)[idx % 5],
      caption: `Seed caption ${idx + 1}`,
      status: idx < 2 ? "idea" : idx < 4 ? "draft" : "scheduled",
      scheduled_at: new Date(now + idx * 24 * 3600 * 1000).toISOString(),
      notes: "Seed social post",
    })),
  );

  // initial integration settings row
  await admin.from("integration_settings").insert({
    organization_id: org.id,
    twilio_phone_number: null,
    whatsapp_sender_number: null,
    lead_assignment_mode: "round_robin",
  });

  console.log("Seed complete");
  console.log({ organizationId: org.id, adminId });
  console.log("Admin login:", adminEmail);
  console.log("Agent logins: agent1@estateflow.local / Password123!, agent2@estateflow.local / Password123!");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
