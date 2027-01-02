// Real attractions for discovery.
// Images are hosted in Cloudinary under nichelanka/attractions/<place-slug>/.
// Run: node seed/seedAttractions.js   (from /backend, with MONGODB_URI set in .env)
require('dotenv').config();
const mongoose = require('mongoose');
const Attraction = require('../models/Attraction');

const base = { district: 'Galle' };

// Older sample and smoke-test records to remove when re-seeding.
const legacyNames = [
  'Kottawa Rainforest Trail',
  'Hiyare Reservoir Viewpoint',
  'Koggala Lake Island Boat Ride',
  'Baddegama Old Church',
  'Village Pottery Workshop',
  'Unverified Hidden Waterfall',
  'Rumassala Hill',
  'Hiyare Rainforest',
  'Kanneliya Forest Reserve',
  'Rakadahenna Tea Estate',
  'Cinnamon Island',
  'Wakwalla Bund',
  'Buona Vista',
  'Rajaskanda Cinnamon Estate',
  'Japanese Peace Pagoda',
  'Sea Turtle Farm',
  'Lankagama Waterfall Complex',
  'Mirissa Whale Watching',
];

function image(url, caption) {
  return { url: url, caption: caption };
}

const data = [
  {
    ...base,
    name: 'Wakwella Bund',
    town: 'Wakwella',
    category: 'Nature',
    activities: ['Sightseeing', 'Photography', 'Walking', 'Boat Rides'],
    facilities: ['Parking', 'Viewpoint'],
    description:
      'A scenic riverside bund and bridge area where the Gin Ganga flows through Wakwella near Galle. The long bridge, green riverbanks and nearby park make it a popular spot for evening walks and photography.',
    images: [
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892350/nichelanka/attractions/wakwella-bund/wakwella-bridge-daylight.jpg',
        'Wakwella Bridge over the Gin River — Sri Lanka Navy / defence.lk'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892380/nichelanka/attractions/wakwella-bund/wakwella-bridge-river.jpg',
        'Wakwella Bridge and the Gin River — Dayoutbook.lk'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892379/nichelanka/attractions/wakwella-bund/wakwella-gin-river.jpg',
        'Gin River near Wakwella, Galle — Housez.lk'
      ),
    ],
    location: { latitude: 6.1022717, longitude: 80.1802338 },
    directions:
      'About 20 minutes from Galle city by bus or tuk-tuk along the Wakwella road; buses towards Wakwella stop near the bridge.',
    bestTimeToVisit: 'Late afternoon to sunset',
    entryFee: 'Free',
    openingHours: 'Open daily, daylight hours',
    featured: true,
    status: 'approved',
  },
  {
    ...base,
    name: 'Rajaskanda Cinnamon Estate and Tourist Bungalow',
    town: 'Horagampita',
    category: 'Estate',
    activities: ['Estate Walk', 'Bird Watching', 'Photography', 'Staying'],
    facilities: ['Bungalow accommodation', 'Parking'],
    description:
      'A lush cinnamon estate and heritage bungalow in Horagampita, Galle, managed by the Richmond College Old Boys Association. The estate offers quiet walks among cinnamon trees and wide views over the surrounding countryside.',
    images: [
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892378/nichelanka/attractions/rajaskanda-cinnamon-estate/rajaskanda-bungalow.jpg',
        'Rajaskanda Estate bungalow, Horagampita — Richmond College video'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892378/nichelanka/attractions/rajaskanda-cinnamon-estate/rajaskanda-estate-aerial.jpg',
        'Aerial view of Rajaskanda Estate, Horagampita — Richmond College video'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892379/nichelanka/attractions/rajaskanda-cinnamon-estate/rajaskanda-veranda.jpg',
        'Veranda of the Rajaskanda Estate bungalow — Richmond College video'
      ),
    ],
    directions:
      'Located near Horagampita, a short drive from Galle. Arrange visits and bungalow stays through the Richmond College Old Boys Association.',
    bestTimeToVisit: 'Morning or late afternoon for estate walks',
    entryFee: 'Check current visitor rates',
    openingHours: 'Visits by arrangement',
    status: 'approved',
  },
  {
    ...base,
    name: 'Hiyare Forest Reserve and Reservoir',
    town: 'Hiyare',
    category: 'Nature',
    activities: ['Nature Trails', 'Bird Watching', 'Photography', 'Research'],
    facilities: ['Forest Trails', 'Wildlife Research Centre'],
    description:
      'A rainforest reserve and peaceful reservoir in Hiyare, near Galle. Home to the Hiyare Biodiversity Research Centre and rich wildlife, it is a quiet spot for nature walks, birdwatching and lakeside photography.',
    images: [
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892441/nichelanka/attractions/hiyare-forest-reserve/hiyare-forest-shore.jpg',
        'Hiyare Forest Reserve and reservoir shore — Raviprabhath, CC BY-SA 4.0 (Wikimedia Commons)'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892379/nichelanka/attractions/hiyare-forest-reserve/hiyare-reservoir-morning.jpg',
        'Morning on Hiyare Reservoir — Lakpura'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892380/nichelanka/attractions/hiyare-forest-reserve/hiyare-reservoir-bank.jpg',
        'Hiyare Reservoir surrounded by rainforest — Tales of Ceylon'
      ),
    ],
    location: { latitude: 6.0588, longitude: 80.3193 },
    directions:
      'Around 45 minutes from Galle city by bus or tuk-tuk via Udugama Road; local transport is available from Hiyare junction.',
    bestTimeToVisit: 'Early morning or late afternoon',
    entryFee: 'Check locally for current entry fees',
    openingHours: 'Open daily, daylight hours',
    featured: true,
    status: 'approved',
  },
  {
    ...base,
    name: 'Thattu Ella Waterfall',
    town: 'Lankagama',
    category: 'Nature',
    activities: ['Hiking', 'Waterfall Viewing', 'Photography', 'Swimming'],
    facilities: ['Natural Pool'],
    description:
      'A multi-tiered waterfall on the Lankagama side of the Sinharaja rainforest, reached by a short forest trail. The wide cascades and rocky pools make it one of the area’s most photogenic stops.',
    images: [
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892443/nichelanka/attractions/thattu-ella-waterfall/thattu-ella-cascades.jpg',
        'Thattu Ella Waterfall, Lankagama — Travel Wicky video'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892446/nichelanka/attractions/thattu-ella-waterfall/thattu-ella-upper-cascades.jpg',
        'Upper cascades of Thattu Ella, Lankagama — Travel Wicky video'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892393/nichelanka/attractions/thattu-ella-waterfall/thattu-ella-pool.jpg',
        'Thattu Ella Waterfall and natural pool — Twins on Toes'
      ),
    ],
    location: { latitude: 6.3758854, longitude: 80.452351 },
    directions:
      'From Neluwa, take the road towards Lankagama and follow signs for Thattu Ella. A local guide is recommended for the trail.',
    bestTimeToVisit: 'Morning during the drier season',
    entryFee: 'Check locally',
    openingHours: 'Daylight hours',
    status: 'approved',
  },
  {
    ...base,
    name: 'Brahmana Ella Waterfall',
    town: 'Lankagama',
    category: 'Nature',
    activities: ['Hiking', 'Waterfall Viewing', 'Photography'],
    facilities: ['Guided Walks'],
    description:
      'A tall, picturesque waterfall in Lankagama on the Neluwa side of Sinharaja, where the water slides over a broad rock face into a cool pool. It is often visited on the same trail as Thattu Ella and the other Lankagama waterfalls.',
    images: [
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892395/nichelanka/attractions/brahmana-ella-waterfall/brahmana-ella-waterfall.jpg',
        'Brahmana Ella Waterfall, Lankagama — Ceylon Guide'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892393/nichelanka/attractions/brahmana-ella-waterfall/brahmana-ella-pool.jpg',
        'Brahmana Ella Waterfall and pool — Lakpura'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892393/nichelanka/attractions/brahmana-ella-waterfall/brahmana-ella-rocks.jpg',
        'Brahmana Ella cascading over rocks — Attractions in Sri Lanka'
      ),
    ],
    location: { latitude: 6.375223, longitude: 80.4527399 },
    directions:
      'Reach Lankagama from Neluwa and continue by trail towards Brahmana Ella. Hiring a local guide is recommended.',
    bestTimeToVisit: 'Morning after the rainy season',
    entryFee: 'Check locally',
    openingHours: 'Daylight hours',
    status: 'approved',
  },
  {
    ...base,
    name: 'Neluwa Doowili Ella (Dooli Ella)',
    town: 'Neluwa',
    category: 'Nature',
    activities: ['Waterfall Viewing', 'Swimming', 'Photography', 'Nature Walk'],
    facilities: ['Natural Pool'],
    description:
      'A beautiful waterfall near Neluwa with a natural rock pool, also known as Neluwa Dooli Ella or Doovili Ella. Set among dense green forest, it is a popular stop for travellers exploring the Sinharaja waterfalls around Lankagama.',
    images: [
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892394/nichelanka/attractions/neluwa-dooli-ella/neluwa-doowili-ella-falls.jpg',
        'Doowili Ella Waterfall, Neluwa — Green Country'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892393/nichelanka/attractions/neluwa-dooli-ella/neluwa-doowili-ella-stream.jpg',
        'Doowili Ella stream, Neluwa — Neluwa Pradeshiya Sabha'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892393/nichelanka/attractions/neluwa-dooli-ella/neluwa-doowili-ella-rocks.jpg',
        'Doowili Ella among rocks — Ruhunu Tourist Bureau'
      ),
    ],
    location: { latitude: 6.3919677, longitude: 80.392724 },
    directions:
      'From Neluwa, follow local directions or hire a tuk-tuk or guide to Doowili Ella.',
    bestTimeToVisit: 'Morning',
    entryFee: 'Check locally',
    openingHours: 'Daylight hours',
    status: 'approved',
  },
  {
    ...base,
    name: 'Sinharaja Forest Reserve (Neluwa / Lankagama Side)',
    town: 'Neluwa',
    category: 'Nature',
    activities: ['Hiking', 'Bird Watching', 'Wildlife Viewing', 'Photography', 'Guided Trekking'],
    facilities: ['Guided Walks'],
    description:
      'The Neluwa and Lankagama side of the Sinharaja Forest Reserve offers lush rainforest trails, streams and waterfalls on the edge of Sri Lanka’s renowned biodiversity hotspot. Local guides can arrange treks to viewpoints and waterfalls such as Thattu Ella and Brahmana Ella.',
    images: [
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892393/nichelanka/attractions/sinharaja-forest-reserve/sinharaja-canopy-aerial.jpg',
        'Aerial view of Sinharaja rainforest near Neluwa — Mist of Sinharaja'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892393/nichelanka/attractions/sinharaja-forest-reserve/sinharaja-mountain-aerial.jpg',
        'Sinharaja rainforest canopy near Neluwa — Mist of Sinharaja'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892393/nichelanka/attractions/sinharaja-forest-reserve/sinharaja-forest-stream.jpg',
        'Forest stream in the Sinharaja area near Neluwa — Mist of Sinharaja'
      ),
    ],
    location: { latitude: 6.3706243, longitude: 80.4556221 },
    directions:
      'Travel from Galle to Neluwa by bus or private vehicle, then continue towards Lankagama for the Sinharaja trails.',
    bestTimeToVisit: 'December to April, starting early in the morning',
    entryFee: 'Forest reserve fees apply; check at the entrance',
    openingHours: 'Daylight hours',
    featured: true,
    status: 'approved',
  },
  {
    ...base,
    district: 'Matara',
    name: 'Taprobane Island',
    town: 'Weligama',
    category: 'Coastal',
    activities: ['Sightseeing', 'Photography', 'Beach Walk', 'Boat Viewing'],
    facilities: ['Beach Access'],
    description:
      'A small private island just off Weligama beach, known for its villa and striking setting. While the island itself is a private property, visitors can photograph it from the shore and watch it change with the tides and sunset.',
    images: [
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892449/nichelanka/attractions/taprobane-island/taprobane-aerial.jpg',
        'Aerial view of Taprobane Island, Weligama — Rovin Shanila, CC BY-SA 4.0 (Wikimedia Commons)'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892451/nichelanka/attractions/taprobane-island/taprobane-sunset-boats.jpg',
        'Taprobane Island at sunrise with fishing boats — calflier001, CC BY-SA 2.0 (Wikimedia Commons)'
      ),
      image(
        'https://res.cloudinary.com/uos9o1h4/image/upload/v1798892454/nichelanka/attractions/taprobane-island/taprobane-daytime.jpg',
        'Taprobane Island seen from Weligama beach — Michael Coghlan, CC BY 2.0 (Wikimedia Commons)'
      ),
    ],
    location: { latitude: 5.9679335, longitude: 80.4257835 },
    directions:
      'Located just off Weligama beach, about 20–30 minutes by train, bus or tuk-tuk from Galle along the Matara Road.',
    bestTimeToVisit: 'Sunrise or late afternoon',
    entryFee: 'Free to view from the beach; island access is by arrangement only',
    openingHours: 'Viewable from the public beach daily',
    featured: true,
    status: 'approved',
  },
];

function getName(item) {
  return item.name;
}

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);

  let namesToReplace = legacyNames.concat(data.map(getName));
  let filter = { name: { $in: namesToReplace } };

  await Attraction.deleteMany(filter);
  await Attraction.insertMany(data);

  console.log(`Seeded ${data.length} approved attractions (removed legacy sample records if present)`);
  await mongoose.disconnect();
}

seed().catch(function (error) {
  console.error('Seeding failed:', error.message);
  process.exit(1);
});
