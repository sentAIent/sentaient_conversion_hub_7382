// Shredder Social Matching & Lift Line Platform
// Mountain Matchmaking, Squad Radar & Carpool Coordinates

export const RIDER_PROFILES = [
  {
    id: 'rider_1',
    name: 'Maya \"Frostbite\" Lindqvist',
    tag: '@mayafreeride',
    avatar: '🏂',
    stance: 'Goofy',
    style: 'Big Mountain / Freeride',
    skillLevel: 'Expert / FWT Pro',
    passType: 'Ikon Pass',
    homeMountain: 'Whistler Blackcomb',
    currentMountain: 'Whistler Blackcomb',
    daysOnSnow: 38,
    bio: 'Looking for partners to lap Symphony Bowl and hike the Peak to Creek before noon.',
    badge: 'FWT Certified',
    preferredTerrain: ['Alpine Spines', 'Glades', 'Natural Pillows'],
    isOnline: true,
  },
  {
    id: 'rider_2',
    name: 'Kai \"Send It\" Tanaka',
    tag: '@kaiterrain',
    avatar: '⚡',
    stance: 'Regular',
    style: 'Park & Slopestyle',
    skillLevel: 'Advanced',
    passType: 'Epic Pass',
    homeMountain: 'Mount Baker',
    currentMountain: 'Mount Baker',
    daysOnSnow: 45,
    bio: 'Stomping dub corks in the park. Down to trade follow-cams and film reels!',
    badge: 'Park Rat',
    preferredTerrain: ['Superpipe', 'Jib Rails', 'Road Gaps'],
    isOnline: true,
  },
  {
    id: 'rider_3',
    name: 'Elena Rostova',
    tag: '@elenasplitboard',
    avatar: '🏔️',
    stance: 'Regular',
    style: 'Splitboard Mountaineering',
    skillLevel: 'Guide (AIARE 2)',
    passType: 'Mountain Collective',
    homeMountain: 'Zermatt Matterhorn',
    currentMountain: 'Zermatt Matterhorn',
    daysOnSnow: 52,
    bio: 'Dawn patrol couloir missions with beacon, probe, shovel & harness. Safety first!',
    badge: 'SAR Responder',
    preferredTerrain: ['Couloirs', 'Glacial Chutes', 'Crevasses'],
    isOnline: false,
  },
  {
    id: 'rider_4',
    name: 'Declan \"The Carve\" Murphy',
    tag: '@declancalls',
    avatar: '🔥',
    stance: 'Goofy',
    style: 'Eurocarver & Speed Demon',
    skillLevel: 'Advanced',
    passType: 'Epic Pass',
    homeMountain: 'Whistler Blackcomb',
    currentMountain: 'Whistler Blackcomb',
    daysOnSnow: 29,
    bio: 'Ripping fresh corduroy trenches at 50+ mph. Let us lay down deep turns!',
    badge: 'Trench Carver',
    preferredTerrain: ['Steep Groomers', 'Banked Slalom', 'High-Speed Chutes'],
    isOnline: true,
  },
];

export const CARPOOL_BULLETIN = [
  {
    id: 'carpool_1',
    driver: 'Maya Lindqvist',
    departureLocation: 'Vancouver (Commercial-Broadway)',
    destinationResort: 'Whistler Blackcomb',
    departureTime: 'Saturday 05:45 AM',
    seatsAvailable: 2,
    gearCapacity: 'Roof Box (4 Boards)',
    passShare: 'Gas & Coffee Split ()',
    notes: 'AWD Subaru with fresh studded winter tires.',
  },
  {
    id: 'carpool_2',
    driver: 'Kai Tanaka',
    departureLocation: 'Bellingham (Fairhaven)',
    destinationResort: 'Mount Baker Wilderness',
    departureTime: 'Sunday 06:15 AM',
    seatsAvailable: 3,
    gearCapacity: 'Truck Bed (Padded)',
    passShare: 'Breakfast Burrito Split ()',
    notes: 'Toyota Tacoma 4x4 with chains ready.',
  },
];

export class ShredderSocialService {
  constructor() {
    this.profiles = [...RIDER_PROFILES];
    this.carpools = [...CARPOOL_BULLETIN];
    this.squadMembers = [
      { id: 'squad_1', name: 'Maya L.', vertFt: 24800, topSpeedMph: 51.2, runs: 11, status: 'Lifting on Harmony 6' },
      { id: 'squad_2', name: 'Kai T.', vertFt: 21300, topSpeedMph: 48.7, runs: 14, status: 'In Park lap' },
      { id: 'squad_3', name: 'You (Local Rider)', vertFt: 28450, topSpeedMph: 54.1, runs: 12, status: 'Tracking active' },
    ];
  }

  getRiders(mountainFilter = 'ALL') {
    if (mountainFilter === 'ALL') return this.profiles;
    return this.profiles.filter(p => p.currentMountain.toLowerCase().includes(mountainFilter.toLowerCase()));
  }

  getCarpools() {
    return this.carpools;
  }

  getSquadLeaderboard() {
    return [...this.squadMembers].sort((a, b) => b.vertFt - a.vertFt);
  }

  postCarpool(entry) {
    const newCarpool = {
      id: `carpool_${Date.now()}`,
      ...entry,
    };
    this.carpools.unshift(newCarpool);
    return newCarpool;
  }
}

export const shredderSocialService = new ShredderSocialService();
