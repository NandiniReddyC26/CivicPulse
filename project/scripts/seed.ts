/**
 * seed.ts — Insert demo complaints into Supabase using the real AI pipeline.
 * Run with:  npx tsx scripts/seed.ts   (with VITE_SUPABASE_* env loaded)
 * Safe to re-run: deletes existing rows first.
 */
import { createClient } from '@supabase/supabase-js';
import { analyzeComplaint, recomputePriority } from '../src/lib/ai.ts';

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in env.');
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

// Demo complaints with realistic Hyderabad-area coordinates.
// Several are intentionally near-duplicates (same pothole, same garbage pile)
// to showcase the duplicate-detection + community-support flow.
const DEMO = [
  {
    title: 'Large pothole near Govt School, Ameerpet',
    description:
      'There is a huge pothole right in front of the government school gate in Ameerpet. ' +
      'Children are at risk while crossing. Several two-wheeler riders have fallen and been injured. ' +
      'This has been ignored for over a week. Please fix it urgently before a serious accident happens.',
    address: 'Ameerpet, Hyderabad',
    lat: 17.4374, lng: 78.4487, locality: 'Ameerpet',
    submitted_by: 'Ramesh K.', phone: '9000011122',
  },
  {
    title: 'Dangerous pothole by Ameerpet school',
    description:
      'A dangerous pothole near the school in Ameerpet. Two wheelers skidding daily. ' +
      'Children crossing the road are unsafe. Needs immediate repair.',
    address: 'Ameerpet X Roads, Hyderabad',
    lat: 17.4376, lng: 78.4489, locality: 'Ameerpet',
    submitted_by: 'Sunita R.',
  },
  {
    title: 'Pothole causing accidents Ameerpet',
    description:
      'Big pothole near Ameerpet school causing accidents. Please repair immediately.',
    address: 'Greenlands, Ameerpet',
    lat: 17.4372, lng: 78.4485, locality: 'Ameerpet',
    submitted_by: 'Anonymous',
    anonymous: true,
  },
  {
    title: 'Street light not working for 5 days in Kukatpally',
    description:
      'The street light outside my house in KPHB Colony has not been working for 5 days. ' +
      'The whole lane is completely dark at night and it is unsafe for women returning from work. ' +
      'Please repair the street light immediately.',
    address: 'KPHB Colony, Kukatpally',
    lat: 17.4825, lng: 78.4138, locality: 'Kukatpally',
    submitted_by: 'Priya M.',
  },
  {
    title: 'Overflowing garbage bins near Begumpet market',
    description:
      'The garbage bins near Begumpet vegetable market are overflowing and stinking. ' +
      'Stray dogs are spreading the waste all over the road. It is unhygienic and smells terrible. ' +
      'GHMC has not cleared the bins for many days.',
    address: 'Begumpet Market, Hyderabad',
    lat: 17.4434, lng: 78.4597, locality: 'Begumpet',
    submitted_by: 'Abdul S.',
  },
  {
    title: 'Garbage piling up Begumpet market',
    description:
      'Garbage is piling up near Begumpet market. Stinking smell everywhere. Dogs roaming. ' +
      'Please clear the bins regularly.',
    address: 'Begumpet, Hyderabad',
    lat: 17.4436, lng: 78.4595, locality: 'Begumpet',
    submitted_by: 'Lakshmi V.',
  },
  {
    title: 'Live electric wire hanging dangerously in Secunderabad',
    description:
      'There is a live electric wire hanging low across the road in Secunderabad near the bus stop. ' +
      'It is sparking and someone could get electrocuted. This is an emergency. ' +
      'Please send a team immediately before someone dies.',
    address: 'Secunderabad Bus Stop',
    lat: 17.4399, lng: 78.4983, locality: 'Secunderabad',
    submitted_by: 'Krishna P.',
  },
  {
    title: 'No drinking water supply in Malkajgiri for 10 days',
    description:
      'We have not received drinking water supply in Malkajgiri for 10 days. ' +
      'The pipeline is leaking and the water board is not responding. ' +
      'Residents including elderly people are suffering without water. Please help urgently.',
    address: 'Malkajgiri, Hyderabad',
    lat: 17.4467, lng: 78.5293, locality: 'Malkajgiri',
    submitted_by: 'Farhana B.',
  },
  {
    title: 'Drainage overflow flooding the street in Alwal',
    description:
      'The drainage is overflowing and the entire street in Alwal is flooded with sewage water. ' +
      'It has been 3 days and the stinking water is entering houses. Mosquitoes are increasing. ' +
      'There is a high risk of dengue and other diseases.',
    address: 'Alwal, Secunderabad',
    lat: 17.5442, lng: 78.5345, locality: 'Alwal',
    submitted_by: 'Suresh G.',
  },
  {
    title: 'Stray dogs attacking residents in Banjara Hills',
    description:
      'A pack of stray dogs in Banjara Hills Road No 12 is attacking people and pets. ' +
      'Two children were bitten last week. The dogs are dangerous and rabid. ' +
      'Please send the animal control team immediately before more people are hurt.',
    address: 'Road No 12, Banjara Hills',
    lat: 17.4156, lng: 78.4347, locality: 'Banjara Hills',
    submitted_by: 'Deepa T.',
  },
  {
    title: 'Traffic signal not working at HiTech City junction',
    description:
      'The traffic signal at the HiTech City junction has not been working for 3 days. ' +
      'There is massive congestion during office hours and I saw a minor accident today. ' +
      'Traffic police need to manage this junction manually until the signal is fixed.',
    address: 'HiTech City, Madhapur',
    lat: 17.4435, lng: 78.3772, locality: 'Madhapur',
    submitted_by: 'Arjun N.',
  },
  {
    title: 'Illegal construction blocking footpath in Jubilee Hills',
    description:
      'Someone is doing illegal construction extending into the footpath at Jubilee Hills Road 36. ' +
      'Pedestrians are forced to walk on the road into traffic. This is an unauthorised encroachment ' +
      'and GHMC enforcement should take action immediately.',
    address: 'Road No 36, Jubilee Hills',
    lat: 17.4239, lng: 78.4083, locality: 'Jubilee Hills',
    submitted_by: 'Meena J.',
  },
];

const AGE_DAYS = [9, 8, 7, 5, 6, 4, 1, 10, 3, 2, 3, 4];

/** Per-complaint supporter counts. Duplicates + emergency get the most. */
function supportCountFor(i: number): number {
  if (i < 3) return 12 - i * 3;   // pothole cluster: 12, 9, 6
  if (i === 4 || i === 5) return 7; // garbage cluster
  if (i === 6) return 15;          // electric emergency
  if (i === 7) return 9;           // water
  if (i === 8) return 5;           // drainage
  return (i * 3) % 6;
}

async function main() {
  console.log('Clearing existing demo data…');
  await supabase.from('complaint_events').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('supports').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('complaints').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  console.log('Inserting demo complaints with AI analysis…');
  let inserted = 0;
  for (let i = 0; i < DEMO.length; i++) {
    const d = DEMO[i];
    const createdAt = new Date(Date.now() - AGE_DAYS[i] * 86400000);
    const supportCount = supportCountFor(i);
    const status = i % 5 === 0 ? 'resolved' : (i % 3 === 0 ? 'in_progress' : 'submitted');

    // First AI pass without supports (category/sentiment/summary are support-independent).
    const aiBase = analyzeComplaint({
      title: d.title, description: d.description, hasImages: false, createdAt,
    });

    // Recompute priority WITH the planned support count so the stored score
    // already reflects public impact.
    const prioWithSupports = recomputePriority({
      category: aiBase.category,
      sentiment_score: aiBase.sentiment_score,
      sentiment: aiBase.sentiment,
      description: d.description,
      support_count: supportCount,
      image_urls: [],
      created_at: createdAt.toISOString(),
      status,
    });

    const row = {
      title: d.title, description: d.description,
      category: aiBase.category, department: aiBase.department,
      sentiment: aiBase.sentiment, sentiment_score: aiBase.sentiment_score,
      severity: prioWithSupports.severity,
      priority: prioWithSupports.level, priority_score: prioWithSupports.score,
      summary: aiBase.summary, keywords: aiBase.keywords, intent: aiBase.intent,
      status,
      address: d.address, lat: d.lat, lng: d.lng, locality: d.locality,
      image_urls: [],
      support_count: supportCount,
      submitted_by: d.anonymous ? null : d.submitted_by,
      phone: d.anonymous ? null : (d.phone ?? null),
      anonymous: !!d.anonymous,
      created_at: createdAt.toISOString(),
    };

    const { data, error } = await supabase.from('complaints').insert(row).select().single();
    if (error) { console.error('Insert failed:', error.message); continue; }
    inserted += 1;

    // Timeline events.
    await supabase.from('complaint_events').insert({
      complaint_id: data.id, event_type: 'submitted',
      message: `Complaint filed and routed to ${aiBase.department} (AI category: ${aiBase.category}).`,
    });
    if (status === 'in_progress') {
      await supabase.from('complaint_events').insert({
        complaint_id: data.id, event_type: 'in_progress',
        message: 'Status updated to: In Progress.',
      });
    }
    if (status === 'resolved') {
      await supabase.from('complaint_events').insert({
        complaint_id: data.id, event_type: 'resolved',
        message: 'Marked resolved by officer.',
      });
    }

    // Insert support rows with unique names per complaint.
    for (let s = 0; s < supportCount; s++) {
      await supabase.from('supports').insert({
        complaint_id: data.id,
        supporter_name: `Citizen ${s + 1}`,
      });
    }

    console.log(`  ${i + 1}/${DEMO.length} ${d.title}  -> ${aiBase.category}/${prioWithSupports.level} (score ${prioWithSupports.score}, ${supportCount} supporters)`);
  }

  console.log(`\nDone. Inserted ${inserted} complaints.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
