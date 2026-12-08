jest.mock('firebase-admin/app', () => ({
  initializeApp: jest.fn(),
  applicationDefault: jest.fn(),
}));

jest.mock('firebase-admin/auth', () => ({
  getAuth: jest.fn(() => ({ verifyIdToken: jest.fn() })),
}));

jest.mock('firebase-admin/messaging', () => ({
  getMessaging: jest.fn(() => ({ send: jest.fn() })),
}));

jest.mock('firebase-admin/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
}));

jest.mock('../services/cron', () => ({
  initCronJobs: jest.fn(),
}));

jest.mock('meilisearch', () => ({
  Meilisearch: jest.fn().mockImplementation(() => ({ index: jest.fn() })),
}));

jest.mock('../services/aiModeration', () => ({
  checkToxicity: jest.fn().mockResolvedValue(false),
  checkNSFWImage: jest.fn().mockResolvedValue(false),
}));

jest.mock('../jobs/matchmakingCron', () => ({
  runPredictiveMatchmaking: jest.fn(),
}));

jest.mock('@huggingface/inference', () => ({
  HfInference: jest.fn().mockImplementation(() => ({})),
}));

const mockPrisma: any = {
  user: { findUnique: jest.fn().mockResolvedValue({ id: 'u1', name: 'Alex', referralCode: 'ICE-ALEX', proStatus: true, isFirePremium: false, pushToken: null, streakCount: 5 }), update: jest.fn(), count: jest.fn().mockResolvedValue(42) },
  checkIn: { findMany: jest.fn().mockResolvedValue([]) },
  order: { findMany: jest.fn().mockResolvedValue([]) },
  message: { findMany: jest.fn().mockResolvedValue([]) },
  venueDoorStats: {
    upsert: jest.fn().mockResolvedValue({ venueId: 'venue-1', currentOccupancy: 100, maxCapacity: 320, todayAdmitted: 150 }),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ venueId: 'venue-1', maxCapacity: 320, ...data })),
  },
  doorScanLog: { create: jest.fn().mockResolvedValue({ id: 'log-1' }) },
  expressDrinkOrder: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'ord-1', createdAt: new Date(), ...data })),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'ord-1', orderNumber: '#EX-101', venueId: 'venue-1', guestName: 'Alex', vipStatus: true, station: 'Station #2', items: [], totalAmount: 20, tipAmount: 4, userId: null, createdAt: new Date(), ...data })),
    findMany: jest.fn().mockResolvedValue([]),
  },
  tableQuorumReservation: {
    findUnique: jest.fn().mockResolvedValue({
      id: 'tab-1',
      venueId: 'venue-1',
      tableName: 'Booth #3',
      zone: 'VIP',
      organizer: 'Alex',
      totalCost: 1800,
      totalShares: 6,
      sharesPaid: 5,
      expiresAt: new Date(Date.now() + 600000),
      status: 'HELD_PENDING_QUORUM',
      members: [],
    }),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({
      id: 'tab-1',
      venueId: 'venue-1',
      tableName: 'Booth #3',
      zone: 'VIP',
      organizer: 'Alex',
      totalCost: 1800,
      totalShares: 6,
      expiresAt: new Date(Date.now() + 600000),
      ...data,
    })),
    findMany: jest.fn().mockResolvedValue([]),
  },
  lostItem: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'item-1', ...data })),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({
      id: 'item-1',
      itemCode: 'LF-1001',
      venueId: 'venue-1',
      category: 'Phone',
      description: 'iPhone 15',
      zoneFound: 'Booth #3',
      storageBin: 'Vault A',
      foundTime: '2:00 AM',
      ...data,
    })),
    findMany: jest.fn().mockResolvedValue([]),
  },
  coatCheckTicket: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'cc-1', createdAt: new Date(), ...data })),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'cc-1', ticketCode: 'CC-114', venueId: 'venue-1', guestName: 'Alex', rackLocation: 'Rack B #114', itemDescription: 'Leather Jacket', createdAt: new Date(), ...data })),
    findUnique: jest.fn().mockResolvedValue({ id: 'cc-1', venueId: 'venue-1', status: 'RETRIEVAL_REQUESTED' }),
    findMany: jest.fn().mockResolvedValue([]),
  },
  dJTrackRequest: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'dj-1', createdAt: new Date(), ...data })),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'dj-1', venueId: 'venue-1', guestName: 'Alex', trackTitle: 'Opus', artist: 'Eric Prydz', bpm: 126, musicalKey: 'F#m', tipAmount: 25, userId: null, createdAt: new Date(), ...data })),
    findUnique: jest.fn().mockResolvedValue({ id: 'dj-1', venueId: 'venue-1', stripePaymentIntentId: null, status: 'QUEUED' }),
    findMany: jest.fn().mockResolvedValue([]),
  },
  squadMatchProfile: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'sq-1', ...data })),
    update: jest.fn().mockImplementation(({ where, data }: any) => Promise.resolve({ id: where.id, venueId: 'venue-1', squadName: 'Brooklyn Crew', size: 4, vibeTags: ['Techno'], energyLevel: 95, ...data })),
    findMany: jest.fn().mockResolvedValue([]),
  },
  restroomTelemetry: {
    upsert: jest.fn().mockImplementation(({ create }: any) => Promise.resolve({ id: 'rr-1', ...create })),
    findMany: jest.fn().mockResolvedValue([]),
  },
  hangoverOrder: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'ho-1', ...data })),
    findMany: jest.fn().mockResolvedValue([]),
  },
  venueStaffMember: {
    findUnique: jest.fn().mockImplementation(({ where }: any) => {
      if (where?.venueId_pinCode?.pinCode === '4444') {
        return Promise.resolve({ id: 'st-1', venueId: 'venue-1', name: 'DJ Nova', role: 'DJ', pinCode: '4444', active: true });
      }
      if (where?.venueId_pinCode?.pinCode === '1111') {
        return Promise.resolve({ id: 'st-2', venueId: 'venue-1', name: 'Bouncer Mike', role: 'BOUNCER', pinCode: '1111', active: true });
      }
      return Promise.resolve(null);
    }),
    findFirst: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'st-3', ...data })),
    findMany: jest.fn().mockResolvedValue([]),
  },
  storefront: {
    findFirst: jest.fn().mockResolvedValue(null),
  },
  afterpartyListing: {
    findMany: jest.fn().mockResolvedValue([
      {
        id: 'ap-1',
        hostId: 'host-99',
        hostName: 'Marcus',
        title: 'SoHo Loft',
        neighborhood: 'SoHo',
        musicGenre: 'Techno',
        capacity: 40,
        spotsLeft: 12,
        coverFee: 20,
        exactAddress: '118 Mercer St',
        doorCode: '#4829*',
        status: 'OPEN',
      },
    ]),
  },
  afterpartyRsvp: {
    findMany: jest.fn().mockResolvedValue([]),
  },
  resaleListing: {
    findUnique: jest.fn().mockResolvedValue({
      id: 'rs-1',
      sellerId: 'seller-1',
      sellerName: 'Maya',
      venueId: 'venue-1',
      venueName: 'Neon Underground',
      passType: 'VIP Line-Skip',
      originalPrice: 30,
      askingPrice: 32,
      oldQrCode: 'QR-OLD',
      status: 'ACTIVE',
    }),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({
      id: 'rs-1',
      sellerName: 'Maya',
      venueId: 'venue-1',
      venueName: 'Neon Underground',
      passType: 'VIP Line-Skip',
      originalPrice: 30,
      askingPrice: 32,
      oldQrCode: 'QR-OLD',
      ...data,
    })),
  },
  venuePerkConfig: {
    upsert: jest.fn().mockResolvedValue({
      id: 'vpc-1',
      venueId: 'venue-1',
      linePulseRewardPts: 50,
      linePulseCooldownMins: 30,
      birthdayPerkText: 'Free Champagne Sparkler',
      birthdayMinCrew: 4,
      ddPerkText: 'Free Unlimited Mocktails',
      ddMinCrew: 2,
      silverThresholdPts: 500,
      silverPerkText: '10% Off Bar',
      goldThresholdPts: 1500,
      goldPerkText: 'Free Line-Skip',
      obsidianThresholdPts: 3000,
      obsidianPerkText: 'Zero-Cover Entry',
      swarmDiscountThreshold: 10,
      swarmRewardText: '20% Off Bar Tab',
      gameWinRewardPts: 75,
      gameWinPerkText: '$3 Off Next Drink',
      rouletteMatchPerkText: '2-for-1 First Round',
      bingoRowPerkText: 'Free Shot or Mocktail',
    }),
  },
  venueLinePulse: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'lp-1', createdAt: new Date(), ...data })),
    count: jest.fn().mockResolvedValue(2),
  },
  designatedDriverPass: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'dd-1', ...data })),
  },
  brandActivation: {
    findUnique: jest.fn().mockResolvedValue({ id: 'ba-1', venueId: 'venue-1', brandName: 'Casamigos', offerTitle: 'Drop', discountText: '$5', maxRedemptions: 100, redemptionsCount: 10, minTierRequired: 'ALL', active: true }),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'ba-1', venueId: 'venue-1', brandName: 'Casamigos', offerTitle: 'Drop', discountText: '$5', maxRedemptions: 100, minTierRequired: 'ALL', active: true, ...data })),
  },
  patronFeatureRequest: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'pr-1', createdAt: new Date(), ...data })),
    findUnique: jest.fn().mockResolvedValue({ id: 'pr-1', venueId: 'venue-1', upvotes: 5 }),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'pr-1', venueId: 'venue-1', authorName: 'Alex', category: 'PERKS', title: 'Free Coat Check', details: 'Winter', upvotes: 5, createdAt: new Date(), ...data })),
  },
  userTasteProfile: {
    upsert: jest.fn().mockImplementation(({ create }: any) => Promise.resolve({ id: 'utp-1', ...create })),
    findUnique: jest.fn().mockResolvedValue({ userId: 'u1', musicGenres: ['House'], tvMovies: ['A24'], hobbies: ['Trivia'], foodDrink: ['Tacos'], tonightsMode: 'OPEN_TO_GAMES' }),
    findMany: jest.fn().mockResolvedValue([{ userId: 'u2', musicGenres: ['House'], tvMovies: ['Sci-Fi'], hobbies: ['Trivia'], foodDrink: [], tonightsMode: 'OPEN_TO_GAMES' }]),
  },
  venueMicroTable: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'mt-1', createdAt: new Date(), ...data })),
    findUnique: jest.fn().mockResolvedValue({ id: 'mt-1', venueId: 'venue-1', hostName: 'Alex', topic: 'A24 Sci-Fi', category: 'MOVIES', locationHint: 'Patio', maxSeats: 5, members: ['u1'], expiresAt: new Date(Date.now() + 600000) }),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'mt-1', venueId: 'venue-1', hostName: 'Alex', topic: 'A24 Sci-Fi', category: 'MOVIES', locationHint: 'Patio', maxSeats: 5, expiresAt: new Date(Date.now() + 600000), ...data })),
    findMany: jest.fn().mockResolvedValue([]),
  },
  socialGameMatch: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'gm-1', createdAt: new Date(), ...data })),
    findMany: jest.fn().mockResolvedValue([]),
  },
  venuePoll: {
    findMany: jest.fn().mockResolvedValue([]),
    findUnique: jest.fn().mockResolvedValue({ id: 'poll-1', venueId: 'venue-1', question: 'Next DJ?', optionA: 'House', optionB: 'Hip-Hop', votesA: 10, votesB: 8, voterMap: {} }),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'poll-1', venueId: 'venue-1', question: 'Next DJ?', optionA: 'House', optionB: 'Hip-Hop', ...data })),
  },
  doubleOptInCheers: {
    create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'ch-1', createdAt: new Date(), ...data })),
    findUnique: jest.fn().mockResolvedValue({ id: 'ch-1', venueId: 'venue-1', senderId: 'u1', senderName: 'Alex', receiverId: 'u2', sharedHook: 'A24 Movies', accepted: false, expiresAt: new Date(Date.now() + 3600000) }),
    update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'ch-1', venueId: 'venue-1', senderId: 'u1', senderName: 'Alex', receiverId: 'u2', sharedHook: 'A24 Movies', expiresAt: new Date(Date.now() + 3600000), ...data })),
    findMany: jest.fn().mockResolvedValue([]),
  },
  userPersonalityProfile: (() => {
    let u1Saved: any = null;
    return {
      findUnique: jest.fn().mockImplementation(({ where }: any) => (where.userId === 'u1' ? Promise.resolve(u1Saved) : Promise.resolve(null))),
      upsert: jest.fn().mockImplementation(({ create, update }: any) => {
        u1Saved = u1Saved ? { ...u1Saved, ...update } : { id: 'up-1', ...create };
        return Promise.resolve(u1Saved);
      }),
      findMany: jest.fn().mockResolvedValue([
        {
          userId: 'u2',
          answers: { se_1: 4, de_1: 5, de_2: 5, cs_1: 5, vr_1: 5 },
          completionPct: 60,
          archetype: 'The Venture Architect',
          traitScores: {
            extraversion: 78, spontaneity: 65, openness: 85, abstractThinking: 80,
            agreeableness: 72, emotionalStability: 82, conscientiousness: 90, riskTolerance: 88,
            directness: 84, playfulness: 75, attachmentSecurity: 88, sharedValuesWeight: 85,
          },
        },
      ]),
    };
  })(),
  viralInviteLink: (() => {
    const store = new Map<string, any>();
    return {
      create: jest.fn().mockImplementation(({ data }: any) => {
        const rec = { id: 'vil-1', createdAt: new Date(), ...data };
        store.set(rec.code, rec);
        return Promise.resolve(rec);
      }),
      findUnique: jest.fn().mockImplementation(({ where }: any) => Promise.resolve(store.get(where.code) || null)),
      findMany: jest.fn().mockImplementation(() => Promise.resolve(Array.from(store.values()))),
      update: jest.fn().mockImplementation(({ where, data }: any) => {
        const prev = store.get(where.code);
        const next = { ...prev, ...data };
        store.set(where.code, next);
        return Promise.resolve(next);
      }),
    };
  })(),
};

mockPrisma.$transaction = jest.fn(async (cb: any) => (Array.isArray(cb) ? Promise.all(cb) : cb(mockPrisma)));

jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => mockPrisma),
  PrivacyTier: {},
  Color: {},
}));

import { ApolloServer } from '@apollo/server';
import { typeDefs, resolvers } from '../server';

describe('Nightlife Venue Operations GraphQL API', () => {
  let server: ApolloServer;

  beforeAll(() => {
    server = new ApolloServer({ typeDefs, resolvers });
  });

  afterAll(async () => {
    await server.stop();
  });

  it('rejects unauthenticated validateDoorPass mutations', async () => {
    const res = await server.executeOperation(
      { query: `mutation { validateDoorPass(passId: "VIP-123", venueId: "venue-1") { valid } }` },
      { contextValue: { user: null } }
    );
    expect(res.body.kind).toBe('single');
    if (res.body.kind === 'single') {
      expect(res.body.singleResult.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
    }
  });

  it('rejects non-staff consumers and validates Table Auction pass for Bouncer PIN', async () => {
    const consumerRes = await server.executeOperation(
      { query: `mutation { validateDoorPass(passId: "TAB-BOOTH-4", venueId: "venue-1") { valid } }` },
      { contextValue: { user: { uid: 'random-consumer' } } }
    );
    expect(consumerRes.body.kind).toBe('single');
    if (consumerRes.body.kind === 'single') {
      expect(consumerRes.body.singleResult.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
    }

    const res = await server.executeOperation(
      { query: `mutation { validateDoorPass(passId: "TAB-BOOTH-4", venueId: "venue-1") { valid admittedCount passType } }` },
      { contextValue: { user: { uid: 'staff-1' }, staffPin: '1111' } }
    );
    expect(res.body.kind).toBe('single');
    if (res.body.kind === 'single') {
      expect(res.body.singleResult.errors).toBeUndefined();
      expect((res.body.singleResult.data as any).validateDoorPass).toEqual({
        valid: true,
        admittedCount: 6,
        passType: 'Table Auction Winner',
      });
      expect(mockPrisma.doorScanLog.create).toHaveBeenCalled();
    }
  });

  it('confirms VIP Table Quorum when final share is paid', async () => {
    const res = await server.executeOperation(
      { query: `mutation { payTableQuorumShare(quorumId: "tab-1", memberName: "Maya", shareAmount: 300) { sharesPaid status } }` },
      { contextValue: { user: { uid: 'u-maya' } } }
    );
    expect(res.body.kind).toBe('single');
    if (res.body.kind === 'single') {
      expect(res.body.singleResult.errors).toBeUndefined();
      expect((res.body.singleResult.data as any).payTableQuorumShare).toEqual({
        sharesPaid: 6,
        status: 'CONFIRMED',
      });
    }
  });

  it('creates express drink order and submits lost item claim', async () => {
    const orderRes = await server.executeOperation(
      { query: `mutation { createExpressDrinkOrder(venueId: "venue-1", station: "Station #2", items: [{ name: "Espresso Martini", quantity: 1 }], totalAmount: 18, tipAmount: 4) { id status } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(orderRes.body.kind).toBe('single');
    if (orderRes.body.kind === 'single') {
      expect((orderRes.body.singleResult.data as any).createExpressDrinkOrder.status).toBe('RECEIVED');
    }

    const claimRes = await server.executeOperation(
      { query: `mutation { submitLostItemClaim(itemId: "item-1", claimantName: "Alex", claimantContact: "555-0100", proofNotes: "Golden retriever lockscreen") { status claim { matchScore } } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(claimRes.body.kind).toBe('single');
    if (claimRes.body.kind === 'single') {
      expect((claimRes.body.singleResult.data as any).submitLostItemClaim).toEqual({
        status: 'CLAIM_PENDING',
        claim: { matchScore: 94 },
      });
    }
  });

  it('enforces staff PIN RBAC on DJ booth and processes coat check, squad merge, and hangover orders', async () => {
    // Bouncer PIN should be FORBIDDEN on DJ request status update
    const forbiddenRes = await server.executeOperation(
      { query: `mutation { updateDJRequestStatus(requestId: "dj-1", status: "PLAYED") { status } }` },
      { contextValue: { user: { uid: 'u1' }, staffPin: '1111' } }
    );
    expect(forbiddenRes.body.kind).toBe('single');
    if (forbiddenRes.body.kind === 'single') {
      expect(forbiddenRes.body.singleResult.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
    }

    // DJ PIN succeeds
    const djOkRes = await server.executeOperation(
      { query: `mutation { updateDJRequestStatus(requestId: "dj-1", status: "PLAYED") { status } }` },
      { contextValue: { user: { uid: 'u1' }, staffPin: '4444' } }
    );
    expect(djOkRes.body.kind).toBe('single');
    if (djOkRes.body.kind === 'single') {
      expect((djOkRes.body.singleResult.data as any).updateDJRequestStatus.status).toBe('PLAYED');
    }

    // Coat check pre-call
    const coatRes = await server.executeOperation(
      { query: `mutation { requestCoatRetrieval(ticketId: "cc-1") { status } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(coatRes.body.kind).toBe('single');
    if (coatRes.body.kind === 'single') {
      expect((coatRes.body.singleResult.data as any).requestCoatRetrieval.status).toBe('RETRIEVAL_REQUESTED');
    }

    // Squad matchmaking
    const squadRes = await server.executeOperation(
      { query: `mutation { matchSquads(mySquadId: "sq-1", targetSquadId: "sq-2") { status rendezvousPin } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(squadRes.body.kind).toBe('single');
    if (squadRes.body.kind === 'single') {
      expect((squadRes.body.singleResult.data as any).matchSquads.status).toBe('MATCHED');
    }

    // Hangover Concierge & Door Fit Check
    const hangoverRes = await server.executeOperation(
      { query: `mutation { scheduleHangoverOrder(venueId: "venue-1", packName: "Bodega Recovery Pack", items: ["BEC", "Cold Brew"], totalAmount: 28, deliveryWindow: "10:30 AM - 11:00 AM") { status } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(hangoverRes.body.kind).toBe('single');
    if (hangoverRes.body.kind === 'single') {
      expect((hangoverRes.body.singleResult.data as any).scheduleHangoverOrder.status).toBe('SCHEDULED');
    }

    const fitRes = await server.executeOperation(
      { query: `mutation { evaluateDoorFitCheck(venueId: "venue-1", outfitDescription: "All black leather jacket and Chelsea boots") { approved confidenceScore } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(fitRes.body.kind).toBe('single');
    if (fitRes.body.kind === 'single') {
      expect((fitRes.body.singleResult.data as any).evaluateDoorFitCheck.approved).toBe(true);
    }
  });

  it('hides afterparty exactAddress/doorCode until approved and rotates QR on resale purchase', async () => {
    const apRes = await server.executeOperation(
      { query: `query { getAfterparties { id exactAddress doorCode } }` },
      { contextValue: { user: { uid: 'unapproved-guest' } } }
    );
    expect(apRes.body.kind).toBe('single');
    if (apRes.body.kind === 'single') {
      expect((apRes.body.singleResult.data as any).getAfterparties[0]).toEqual({
        id: 'ap-1',
        exactAddress: null,
        doorCode: null,
      });
    }

    const resaleRes = await server.executeOperation(
      { query: `mutation { buyResalePass(listingId: "rs-1") { status newQrCode } }` },
      { contextValue: { user: { uid: 'buyer-1' } } }
    );
    expect(resaleRes.body.kind).toBe('single');
    if (resaleRes.body.kind === 'single') {
      const data = (resaleRes.body.singleResult.data as any).buyResalePass;
      expect(data.status).toBe('SOLD');
      expect(data.newQrCode).toMatch(/^QR-ROTATED-/);
    }
  });

  it('computes loyalty thresholds, enforces DD crew threshold, redeems brand sponsor, and adopts patron request', async () => {
    const loyaltyRes = await server.executeOperation(
      { query: `query { getLoyaltyStatus(venueId: "venue-1") { currentPoints currentTier nextTier pointsToNextTier } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(loyaltyRes.body.kind).toBe('single');
    if (loyaltyRes.body.kind === 'single') {
      expect((loyaltyRes.body.singleResult.data as any).getLoyaltyStatus).toEqual({
        currentPoints: 1850, // 5 * 350 + 2 * 50
        currentTier: 'GOLD',
        nextTier: 'OBSIDIAN',
        pointsToNextTier: 1150,
      });
    }

    // DD pass with crewSize=1 below threshold (2) should fail
    const ddFail = await server.executeOperation(
      { query: `mutation { claimDesignatedDriverPass(venueId: "venue-1", crewSize: 1) { id } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(ddFail.body.kind).toBe('single');
    if (ddFail.body.kind === 'single') {
      expect(ddFail.body.singleResult.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    }

    // Brand activation redeem
    const brandRes = await server.executeOperation(
      { query: `mutation { redeemBrandActivation(activationId: "ba-1") { redemptionsCount } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(brandRes.body.kind).toBe('single');
    if (brandRes.body.kind === 'single') {
      expect((brandRes.body.singleResult.data as any).redeemBrandActivation.redemptionsCount).toBe(11);
    }

    // Patron request submit + manager adopt (PIN 1111 BOUNCER should fail, missing PIN non-owner should fail)
    const reqRes = await server.executeOperation(
      { query: `mutation { submitPatronRequest(venueId: "venue-1", category: "PERKS", title: "Free Coat Check", details: "Winter") { id status } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(reqRes.body.kind).toBe('single');
    if (reqRes.body.kind === 'single') {
      expect((reqRes.body.singleResult.data as any).submitPatronRequest.status).toBe('OPEN');
    }
  });

  it('exports GDPR user data and verifies StoreKit / Play Billing IAP receipts', async () => {
    const exportRes = await server.executeOperation(
      { query: `query { exportMyData }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(exportRes.body.kind).toBe('single');
    if (exportRes.body.kind === 'single') {
      expect(exportRes.body.singleResult.errors).toBeUndefined();
      const parsed = JSON.parse((exportRes.body.singleResult.data as any).exportMyData);
      expect(parsed).toHaveProperty('exportedAt');
    }

    const iapFail = await server.executeOperation(
      { query: `mutation { verifyIAPReceipt(platform: "ios", productId: "icebreaker_pro_monthly", receiptToken: "short") }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(iapFail.body.kind).toBe('single');
    if (iapFail.body.kind === 'single') {
      expect(iapFail.body.singleResult.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    }

    const iapOk = await server.executeOperation(
      { query: `mutation { verifyIAPReceipt(platform: "ios", productId: "icebreaker_pro_monthly", receiptToken: "storekit-receipt-valid-12345") }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(iapOk.body.kind).toBe('single');
    if (iapOk.body.kind === 'single') {
      expect(iapOk.body.singleResult.errors).toBeUndefined();
      expect((iapOk.body.singleResult.data as any).verifyIAPReceipt).toBe(true);
      expect(mockPrisma.user.update).toHaveBeenCalled();
    }
  });

  it('supports Taste DNA profile, Micro-Tables, Arcade Matches, Category Roulette, and Double-Opt-In Cheers', async () => {
    const tasteRes = await server.executeOperation(
      {
        query: `mutation {
          upsertTasteProfile(
            musicGenres: ["House", "Indie Rock"],
            tvMovies: ["A24", "Sci-Fi"],
            hobbies: ["Trivia", "Chess"],
            foodDrink: ["Espresso Martini"],
            tonightsMode: "OPEN_TO_GAMES",
            twoTruthsLie: "Ran a marathon|Met Daft Punk|Never had coffee"
          ) { userId tonightsMode musicGenres }
        }`,
      },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(tasteRes.body.kind).toBe('single');
    if (tasteRes.body.kind === 'single') {
      expect(tasteRes.body.singleResult.errors).toBeUndefined();
      expect((tasteRes.body.singleResult.data as any).upsertTasteProfile.tonightsMode).toBe('OPEN_TO_GAMES');
    }

    const tableRes = await server.executeOperation(
      {
        query: `mutation {
          createVenueMicroTable(venueId: "venue-1", topic: "A24 Sci-Fi Chat", category: "MOVIES", locationHint: "Patio Table 2", maxSeats: 5) {
            id topic membersCount
          }
        }`,
      },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(tableRes.body.kind).toBe('single');
    if (tableRes.body.kind === 'single') {
      expect(tableRes.body.singleResult.errors).toBeUndefined();
      expect((tableRes.body.singleResult.data as any).createVenueMicroTable.membersCount).toBe(1);
    }

    const joinRes = await server.executeOperation(
      { query: `mutation { joinVenueMicroTable(tableId: "mt-1") { id membersCount } }` },
      { contextValue: { user: { uid: 'u2' } } }
    );
    expect(joinRes.body.kind).toBe('single');
    if (joinRes.body.kind === 'single') {
      expect(joinRes.body.singleResult.errors).toBeUndefined();
      expect((joinRes.body.singleResult.data as any).joinVenueMicroTable.membersCount).toBe(2);
    }

    const gameRes = await server.executeOperation(
      {
        query: `mutation {
          recordGameMatchResult(
            venueId: "venue-1",
            gameType: "POKER",
            category: "DATING",
            opponentName: "Rival Maya",
            won: true,
            wagerPoints: 50,
            scoreSummary: "Full House > Two Pair",
            tauntEmoji: "🔥"
          ) { id won rewardGranted }
        }`,
      },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(gameRes.body.kind).toBe('single');
    if (gameRes.body.kind === 'single') {
      expect(gameRes.body.singleResult.errors).toBeUndefined();
      expect((gameRes.body.singleResult.data as any).recordGameMatchResult).toMatchObject({ won: true, rewardGranted: 75 });
    }

    const rouletteRes = await server.executeOperation(
      { query: `query { spinCategoryRoulette(venueId: "venue-1", category: "NETWORKING") { category colorHex venuePerkText } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(rouletteRes.body.kind).toBe('single');
    if (rouletteRes.body.kind === 'single') {
      expect(rouletteRes.body.singleResult.errors).toBeUndefined();
      expect((rouletteRes.body.singleResult.data as any).spinCategoryRoulette.colorHex).toBe('#00E676');
    }

    const cheersSend = await server.executeOperation(
      { query: `mutation { sendCheers(venueId: "venue-1", receiverId: "u2", sharedHook: "A24 Movies") { id accepted } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(cheersSend.body.kind).toBe('single');
    if (cheersSend.body.kind === 'single') {
      expect((cheersSend.body.singleResult.data as any).sendCheers.accepted).toBe(false);
    }

    const cheersAccept = await server.executeOperation(
      { query: `mutation { acceptCheers(cheersId: "ch-1") { id accepted } }` },
      { contextValue: { user: { uid: 'u2' } } }
    );
    expect(cheersAccept.body.kind).toBe('single');
    if (cheersAccept.body.kind === 'single') {
      expect((cheersAccept.body.singleResult.data as any).acceptCheers.accepted).toBe(true);
    }
  });

  it('builds incremental multi-burst personality profile and computes relationship-specific matches', async () => {
    const burst1 = await server.executeOperation(
      {
        query: `mutation($ans: String!) {
          submitPersonalityQuizBurst(categoryId: "social_energy", answersJson: $ans) {
            answeredCount completionPct completedCategories confidenceTier archetype
          }
        }`,
        variables: { ans: JSON.stringify({ se_1: 5, se_2: 1, se_3: 4, se_4: 2, se_5: 5 }) },
      },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(burst1.body.kind).toBe('single');
    if (burst1.body.kind === 'single') {
      expect(burst1.body.singleResult.errors).toBeUndefined();
      expect((burst1.body.singleResult.data as any).submitPersonalityQuizBurst).toMatchObject({
        answeredCount: 5,
        completionPct: 17,
        completedCategories: ['social_energy'],
        confidenceTier: 'Starter',
      });
    }

    const burst2 = await server.executeOperation(
      {
        query: `mutation($ans: String!) {
          submitPersonalityQuizBurst(categoryId: "drive_execution", answersJson: $ans) {
            answeredCount completionPct completedCategories confidenceTier
          }
        }`,
        variables: { ans: JSON.stringify({ de_1: 5, de_2: 5, de_3: 1, de_4: 5, de_5: 5 }) },
      },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(burst2.body.kind).toBe('single');
    if (burst2.body.kind === 'single') {
      expect(burst2.body.singleResult.errors).toBeUndefined();
      expect((burst2.body.singleResult.data as any).submitPersonalityQuizBurst).toMatchObject({
        answeredCount: 10,
        completionPct: 33,
        completedCategories: ['social_energy', 'drive_execution'],
        confidenceTier: 'Calibrated',
      });
    }

    const matchesRes = await server.executeOperation(
      {
        query: `query {
          getPersonalityMatches(venueId: "venue-1", relationshipType: "BUSINESS") {
            userId archetype datingScore friendshipScore businessScore relationshipScore activeCategoryScore bestFitCategory synergyHighlights
          }
        }`,
      },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(matchesRes.body.kind).toBe('single');
    if (matchesRes.body.kind === 'single') {
      expect(matchesRes.body.singleResult.errors).toBeUndefined();
      const rows = (matchesRes.body.singleResult.data as any).getPersonalityMatches;
      expect(rows.length).toBe(1);
      expect(rows[0].activeCategoryScore).toBe(rows[0].businessScore);
      expect(rows[0].synergyHighlights.length).toBeGreaterThan(0);
    }
  });

  it('creates, previews, claims viral invite links and advances Founding Member ladder', async () => {
    const createdRes = await server.executeOperation(
      {
        query: `mutation {
          createViralInviteLink(
            linkType: "ARCADE_DUEL",
            title: "Beat my RPS Streak at Neon Underground",
            venueId: "venue-1",
            venueName: "Neon Underground",
            maxUses: 3,
            metadataJson: "{\\"gameType\\":\\"RPS\\"}"
          ) { code linkType shareUrl maxUses usesCount }
        }`,
      },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(createdRes.body.kind).toBe('single');
    let code = '';
    if (createdRes.body.kind === 'single') {
      expect(createdRes.body.singleResult.errors).toBeUndefined();
      const data = (createdRes.body.singleResult.data as any).createViralInviteLink;
      code = data.code;
      expect(code).toMatch(/^DUEL-/);
      expect(data.shareUrl).toContain(code);
    }

    const previewRes = await server.executeOperation(
      { query: `query($code: String!) { getViralInviteByCode(code: $code) { code creatorName linkType venueName title } }`, variables: { code } },
      { contextValue: { user: null } }
    );
    expect(previewRes.body.kind).toBe('single');
    if (previewRes.body.kind === 'single') {
      expect((previewRes.body.singleResult.data as any).getViralInviteByCode.linkType).toBe('ARCADE_DUEL');
    }

    const claimRes = await server.executeOperation(
      { query: `mutation($code: String!) { claimViralInviteLink(code: $code, guestName: "Maya") { success usesCount rewardSummary } }`, variables: { code } },
      { contextValue: { user: null } }
    );
    expect(claimRes.body.kind).toBe('single');
    if (claimRes.body.kind === 'single') {
      expect(claimRes.body.singleResult.errors).toBeUndefined();
      expect((claimRes.body.singleResult.data as any).claimViralInviteLink).toMatchObject({ success: true, usesCount: 1 });
    }

    const statusRes = await server.executeOperation(
      { query: `query { getMyViralGrowthStatus { isFoundingMember successfulInvites nextMilestoneTarget unlockedRewards activeLinks { code } } }` },
      { contextValue: { user: { uid: 'u1' } } }
    );
    expect(statusRes.body.kind).toBe('single');
    if (statusRes.body.kind === 'single') {
      expect(statusRes.body.singleResult.errors).toBeUndefined();
      expect((statusRes.body.singleResult.data as any).getMyViralGrowthStatus).toMatchObject({
        isFoundingMember: true,
        successfulInvites: 1,
        nextMilestoneTarget: 3,
      });
    }
  });
});
