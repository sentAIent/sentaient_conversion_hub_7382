import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';
import {
  AVATAR_FACIAL_EXPRESSIONS,
  MI_AMOR_EXPRESSIONS,
  applyFacialExpressionToGlbMesh,
  applyFacialExpressionToVrm,
  normalizeExpressionId,
} from '../../src/lib/avatar-expressions';
import {
  AVATAR_BODY_POSES,
  AVATAR_STAGE_GESTURES,
  MI_AMOR_GESTURES,
  getAvatarBodyPose,
  normalizeBodyPoseId,
} from '../../src/lib/avatar-presence';
import {
  MI_AMOR_CASH_PACKS,
  MI_AMOR_CURRENCY,
  MI_AMOR_GIFTS,
} from '../../src/lib/mi-amor-catalog';

const require = createRequire(import.meta.url);
const rootDir = path.resolve(__dirname, '../../..');

describe('Mi Amor Catalog, Expressions (30) & Gestures (24)', () => {
  it('preserves exact core Maya array lengths for zero regressions', () => {
    expect(AVATAR_FACIAL_EXPRESSIONS).toHaveLength(12);
    expect(AVATAR_BODY_POSES).toHaveLength(12);
    expect(AVATAR_STAGE_GESTURES).toHaveLength(6);
  });

  it('defines 30 Mi Amor expressions (20 standard + 10 premium at $2.49)', () => {
    expect(MI_AMOR_EXPRESSIONS).toHaveLength(30);
    const standard = MI_AMOR_EXPRESSIONS.filter((e) => e.tier === 'standard');
    const premium = MI_AMOR_EXPRESSIONS.filter((e) => e.tier === 'premium');
    expect(standard).toHaveLength(20);
    expect(premium).toHaveLength(10);
    for (const p of premium) {
      expect(p.cashPrice).toBe(2.49);
    }
    const uniqueIds = new Set(MI_AMOR_EXPRESSIONS.map((e) => e.id));
    expect(uniqueIds.size).toBe(30);
  });

  it('defines 24 Mi Amor gestures (10 free + 14 unlockable/premium)', () => {
    expect(MI_AMOR_GESTURES).toHaveLength(24);
    const free = MI_AMOR_GESTURES.filter((g) => g.tier === 'free');
    const unlockable = MI_AMOR_GESTURES.filter((g) => g.tier !== 'free');
    expect(free).toHaveLength(10);
    expect(unlockable).toHaveLength(14);
    for (const g of MI_AMOR_GESTURES) {
      expect(normalizeBodyPoseId(g.id)).toBe(g.id);
      const resolved = getAvatarBodyPose(g.id);
      expect(resolved.id).toBe(g.id);
      expect(resolved.leftArm.elbowFlexionRad).toBeGreaterThanOrEqual(0);
      expect(resolved.rightArm.elbowFlexionRad).toBeGreaterThanOrEqual(0);
      expect(resolved.leftArm.elbowFlexionRad).toBeLessThanOrEqual(2.55);
      expect(resolved.rightArm.elbowFlexionRad).toBeLessThanOrEqual(2.55);
    }
  });

  it('defines 50 collectible animated gifts with Gold & Cash pricing tiers', () => {
    expect(MI_AMOR_GIFTS).toHaveLength(50);
    const uniqueIds = new Set(MI_AMOR_GIFTS.map((g) => g.id));
    expect(uniqueIds.size).toBe(50);
    const goldGifts = MI_AMOR_GIFTS.filter((g) => g.goldPrice > 0);
    const cashGifts = MI_AMOR_GIFTS.filter((g) => g.cashPrice > 0);
    expect(goldGifts).toHaveLength(25);
    expect(cashGifts).toHaveLength(25);
    for (const g of cashGifts) {
      expect(g.cashPrice).toBeGreaterThanOrEqual(0.99);
      expect(g.cashPrice).toBeLessThanOrEqual(2.99);
    }
    expect(MI_AMOR_CASH_PACKS).toHaveLength(4);
    expect(MI_AMOR_CURRENCY.NEW_AVATAR_SLOT_CASH_PRICE).toBe(3.99);
  });

  it('applies all 30 expressions cleanly across Rocketbox, VALID, ARKit, and VRM', () => {
    const arkitDict = {
      jawOpen: 0, mouthSmile: 1, mouthSmileLeft: 2, mouthSmileRight: 3,
      mouthFrownLeft: 4, mouthFrownRight: 5, browDownLeft: 6, browDownRight: 7,
      browInnerUp: 8, browOuterUpLeft: 9, browOuterUpRight: 10, eyeSquintLeft: 11,
      eyeSquintRight: 12, eyeWideLeft: 13, eyeWideRight: 14, cheekSquintLeft: 15,
      cheekSquintRight: 16, cheekPuff: 17, mouthPucker: 18, mouthFunnel: 19,
      noseSneerLeft: 20, noseSneerRight: 21, tongueOut: 22,
    };
    const rbDict = {
      AK_25_JawOpen: 0, AK_44_MouthSmileLeft: 1, AK_45_MouthSmileRight: 2,
      AK_01_BrowDownLeft: 3, AK_02_BrowDownRight: 4, AK_03_BrowInnerUp: 5,
      AK_04_BrowOuterUpLeft: 6, AK_05_BrowOuterUpRight: 7, AK_06_CheekPuff: 8,
      AK_07_CheekSquintLeft: 9, AK_08_CheekSquintRight: 10, AK_19_EyeSquintLeft: 11,
      AK_20_EyeSquintRight: 12, AK_21_EyeWideLeft: 13, AK_22_EyeWideRight: 14,
      AK_30_MouthFrownLeft: 15, AK_31_MouthFrownRight: 16, AK_32_MouthFunnel: 17,
      AK_36_MouthPressLeft: 18, AK_37_MouthPressRight: 19, AK_38_MouthPucker: 20,
      AK_48_MouthUpperUpLeft: 21, AK_49_MouthUpperUpRight: 22, AK_50_NoseSneerLeft: 23,
      AK_51_NoseSneerRight: 24, AK_52_TongueOut: 25,
    };
    const validDict = {
      'h_expressions.MouthOpen_h': 0, 'h_expressions.RsmileClose_h': 1,
      'h_expressions.LsmileClose_h': 2, 'h_expressions.RsmileOpen_h': 3,
      'h_expressions.LsmileOpen_h': 4, 'h_expressions.RbrowUp_h': 5,
      'h_expressions.LbrowUp_h': 6, 'h_expressions.RbrowDown_h': 7,
      'h_expressions.LbrowDown_h': 8, 'h_expressions.Rsquint_h': 9,
      'h_expressions.Lsquint_h': 10, 'h_expressions.Kiss_h': 11,
      'h_expressions.ReyeOpen_h': 12, 'h_expressions.LeyeOpen_h': 13,
      'h_expressions.Rpityful_h': 14, 'h_expressions.Lpityful_h': 15,
    };

    for (const expr of MI_AMOR_EXPRESSIONS) {
      expect(normalizeExpressionId(expr.id)).toBe(expr.id);
      const arkitMesh = { morphTargetDictionary: arkitDict, morphTargetInfluences: new Array(23).fill(0) } as any;
      const rbMesh = { morphTargetDictionary: rbDict, morphTargetInfluences: new Array(26).fill(0) } as any;
      const validMesh = { morphTargetDictionary: validDict, morphTargetInfluences: new Array(16).fill(0) } as any;
      applyFacialExpressionToGlbMesh(arkitMesh, expr.id, { isSpeaking: false, talkValue: 0, blinkVal: 0, lerpAlpha: 1 });
      applyFacialExpressionToGlbMesh(rbMesh, expr.id, { isSpeaking: false, talkValue: 0, blinkVal: 0, lerpAlpha: 1 });
      applyFacialExpressionToGlbMesh(validMesh, expr.id, { isSpeaking: false, talkValue: 0, blinkVal: 0, lerpAlpha: 1 });

      const arkitSum = arkitMesh.morphTargetInfluences.reduce((a: number, b: number) => a + b, 0);
      const rbSum = rbMesh.morphTargetInfluences.reduce((a: number, b: number) => a + b, 0);
      const validSum = validMesh.morphTargetInfluences.reduce((a: number, b: number) => a + b, 0);
      expect(arkitSum).toBeGreaterThan(0);
      expect(rbSum).toBeGreaterThan(0);
      expect(validSum).toBeGreaterThan(0);

      const vals: Record<string, number> = {};
      const mockVrm = {
        expressionManager: {
          expressionMap: {},
          getValue: (k: string) => vals[k] || 0,
          setValue: (k: string, v: number) => { vals[k] = v; },
        },
      };
      applyFacialExpressionToVrm(mockVrm, expr.id, { isSpeaking: false, talkValue: 0, blinkVal: 0, lerpAlpha: 1 });
      const vrmSum = Object.values(vals).reduce((a, b) => a + b, 0);
      expect(vrmSum).toBeGreaterThan(0);
    }
  });

  it('contains zero crypto, Solana, Phantom, Web3, or NFT references in Mi Amor files', () => {
    const filesToScan = [
      'src/services/miAmorCatalog.js',
      'src/services/miAmorStore.js',
      'src/services/miAmorRelationships.js',
      'src/services/miAmorSync.js',
      'src/components/mi-amor/MiAmorGiftVfxOverlay.jsx',
      'src/components/mi-amor/MiAmorSplitStage.jsx',
      'src/components/mi-amor/MiAmorPlaygroundWorkspace.jsx',
      'src/pages/MiAmorPage.jsx',
      'netlify/functions/mi-amor-api.js',
      'maya/src/lib/mi-amor-catalog.ts',
    ];
    const forbidden = /\b(solana|phantom|web3|nft|nfts|solana\s*pay|ava\s*token|crypto)\b/i;
    for (const rel of filesToScan) {
      const content = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      expect(content, `${rel} must not contain crypto/web3/NFT terms`).not.toMatch(forbidden);
    }
  });

  it('switches Ask Maya left main window to vertical split-level Mi Amor stage and expands notes', () => {
    const splitStage = fs.readFileSync(path.join(rootDir, 'src/components/mi-amor/MiAmorSplitStage.jsx'), 'utf8');
    const workspace = fs.readFileSync(path.join(rootDir, 'src/components/mi-amor/MiAmorPlaygroundWorkspace.jsx'), 'utf8');
    const askMaya = fs.readFileSync(path.join(rootDir, 'src/components/ecosystem/AskMayaConcierge.jsx'), 'utf8');

    expect(splitStage).toContain('data-testid="mi-amor-split-stage"');
    expect(splitStage).toContain('data-testid="mi-amor-stage-top"');
    expect(splitStage).toContain('data-testid="mi-amor-stage-bottom"');
    expect(splitStage).toContain('MiAmorGiftVfxOverlay');
    expect(splitStage).toContain('flex-col');

    expect(workspace).toContain('stageInExternalPane');
    expect(workspace).toContain('onStageStateChange');
    expect(workspace).toContain('data-testid="mi-amor-notes-panel"');
    expect(workspace).toContain('data-testid="mi-amor-keepsake-panel"');
    expect(workspace).toContain('!stageMovedToSide');

    expect(askMaya).toContain("import('../mi-amor/MiAmorSplitStage')");
    expect(askMaya).toContain("activePanel === 'mi_amor'");
    expect(askMaya).toContain('stageInExternalPane={!isStagePausedForGpu && !layout.hideStageForTinyHeight}');
    expect(askMaya).toContain('onStageStateChange={setMiAmorStageState}');
  });
});

describe('Mi Amor Dual Currency Store, Relationships & Safety', () => {
  it('handles daily Gold streak, purchases, exchange, keepsake shelf & Admin CRUD', async () => {
    const storeMod = await import(path.join(rootDir, 'src/services/miAmorStore.js'));
    let s = storeMod.createInitialMiAmorState();
    expect(s.wallet.gold).toBe(500);
    expect(s.wallet.cash).toBe(0);

    // Claim daily reward + prevent double claim same day
    const day1 = new Date('2026-12-20T12:00:00Z');
    const c1 = storeMod.claimDailyGoldReward(s, day1);
    expect(c1.ok).toBe(true);
    expect(c1.streak).toBe(1);
    s = c1.state;
    const c1Dup = storeMod.claimDailyGoldReward(s, day1);
    expect(c1Dup.ok).toBe(false);

    // Day 2 streak bonus
    const day2 = new Date('2026-12-21T12:00:00Z');
    const c2 = storeMod.claimDailyGoldReward(s, day2);
    expect(c2.ok).toBe(true);
    expect(c2.streak).toBe(2);
    expect(c2.rewardGold).toBe(65);
    s = c2.state;

    // Purchase standard gesture with Gold
    const buyGesture = storeMod.purchaseCatalogItem(s, 'gesture_blow_kiss', 'gold');
    expect(buyGesture.ok).toBe(true);
    s = buyGesture.state;
    expect(storeMod.isItemOwned(s, 'gesture_blow_kiss')).toBe(true);

    // Credit Cash top-up, exchange 1 Cash -> 120 Gold, unlock premium expression
    const topup = storeMod.creditVirtualCashPack(s, 10, 400, 'Grand Romance');
    s = topup.state;
    const exch = storeMod.exchangeCashForGold(s, 1);
    expect(exch.ok).toBe(true);
    expect(exch.goldGained).toBe(120);
    s = exch.state;

    const buyPrem = storeMod.purchaseCatalogItem(s, 'expr_starstruck', 'cash');
    expect(buyPrem.ok).toBe(true);
    s = buyPrem.state;

    // Send gift & verify keepsake shelf
    const sent = storeMod.sendGiftFromInventory(s, 'gift_single_rose', { toName: 'Alex', note: 'For you!' });
    expect(sent.ok).toBe(true);
    s = sent.state;
    expect(s.keepsakes.sentGifts[0].giftId).toBe('gift_single_rose');

    // Buy extra avatar slot & save custom avatar
    const buySlot = storeMod.purchaseCatalogItem(s, 'slot_extra_avatar', 'cash');
    expect(buySlot.ok).toBe(true);
    expect(buySlot.state.inventory.avatarSlotsTotal).toBe(3);

    // Admin CRUD
    const upsert = storeMod.adminUpsertCatalogItem(buySlot.state, {
      id: 'custom_gift_starlight',
      kind: 'gift',
      name: 'Starlight Bouquet',
      emoji: '🌟',
      goldPrice: 120,
      cashPrice: 0,
      availability: 'free',
    });
    expect(upsert.ok).toBe(true);
    expect(storeMod.getMiAmorCatalog(upsert.state).gifts.some((g: any) => g.id === 'custom_gift_starlight')).toBe(true);
    const del = storeMod.adminDeleteCatalogItem(upsert.state, 'custom_gift_starlight');
    expect(del.ok).toBe(true);
    expect(storeMod.getMiAmorCatalog(del.state).gifts.some((g: any) => g.id === 'custom_gift_starlight')).toBe(false);
  });

  it('handles 18+ gate, compatibility, block/report purge, couples streak, quiz & photo likeness', async () => {
    const relMod = await import(path.join(rootDir, 'src/services/miAmorRelationships.js'));
    let r = relMod.createInitialRelationshipsState();
    expect(r.ageVerified18Plus).toBe(false);
    r = relMod.verifyAge18Plus(r, true);
    expect(r.ageVerified18Plus).toBe(true);

    const feedBefore = relMod.getDiscoveryFeed(r);
    expect(feedBefore.length).toBeGreaterThanOrEqual(6);
    expect(feedBefore[0].compatibility).toBeGreaterThanOrEqual(58);
    expect(feedBefore[0].compatibility).toBeLessThanOrEqual(99);

    // Like creates mutual match
    const liked = relMod.likeProfile(r, 'spark_liam_oconnor', { isSuperSpark: true });
    expect(liked.ok).toBe(true);
    expect(liked.isMutualMatch).toBe(true);
    r = liked.state;

    // Report & block immediately purges from discovery & matches
    const reported = relMod.reportProfile(r, 'spark_liam_oconnor', 'spam', 'test report');
    expect(reported.ok).toBe(true);
    r = reported.state;
    expect(r.singles.matches.some((m: any) => m.profileId === 'spark_liam_oconnor')).toBe(false);
    expect(relMod.getDiscoveryFeed(r).some((p: any) => p.id === 'spark_liam_oconnor')).toBe(false);

    // Couples check-in & quiz
    const paired = relMod.pairPartner(r, { partnerName: 'Jordan', inviteCode: 'MIAMOR-TEST99' });
    r = paired.state;
    expect(r.couples.partner.displayName).toBe('Jordan');
    const chk = relMod.submitCoupleCheckIn(r, { mood: 'Grateful', appreciation: 'Love you!' });
    expect(chk.ok).toBe(true);
    expect(chk.isFirstToday).toBe(true);
    r = chk.state;
    const quiz = relMod.answerCoupleQuiz(r, { questionId: 'q_ideal_evening', choiceIndex: 0 });
    expect(quiz.ok).toBe(true);
    expect(quiz.isFirstAnswer).toBe(true);

    // Photo likeness RGB summary
    const palette = relMod.summarizeSampledRgbStats([
      { r: 60, g: 42, b: 30, region: 'top' },
      { r: 215, g: 170, b: 140, region: 'mid' },
    ]);
    expect(palette.skinToneHex).toMatch(/^#[0-9a-f]{6}$/);
    expect(palette.hairToneHex).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('handles mi-amor-api.js serverless handler actions cleanly', async () => {
    const { handler } = require(path.join(rootDir, 'netlify/functions/mi-amor-api.js'));
    const catRes = await handler({ httpMethod: 'GET', queryStringParameters: { action: 'catalog' }, headers: {} });
    expect(catRes.statusCode).toBe(200);
    const catBody = JSON.parse(catRes.body);
    expect(catBody.ok).toBe(true);
    expect(catBody.cashPacks).toHaveLength(4);

    const buyRes = await handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({ action: 'purchase_item', userId: 'test_user_1', itemId: 'gift_single_rose', currency: 'gold', cost: 50 }),
    });
    expect(buyRes.statusCode).toBe(200);
    expect(JSON.parse(buyRes.body).wallet.gold).toBe(450);

    const reportRes = await handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({ action: 'safety_report', userId: 'test_user_1', targetId: 'bad_user', reason: 'spam' }),
    });
    expect(reportRes.statusCode).toBe(200);
    expect(JSON.parse(reportRes.body).ok).toBe(true);

    const photoRes = await handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({ action: 'photo_avatar_session', userId: 'test_user_1' }),
    });
    expect(photoRes.statusCode).toBe(200);
    expect(JSON.parse(photoRes.body).ok).toBe(true);
  });

  it('supports romantic backdrops, Top/Bottom avatar pickers, and cross-device room_sync', async () => {
    const splitStage = fs.readFileSync(path.join(rootDir, 'src/components/mi-amor/MiAmorSplitStage.jsx'), 'utf8');
    expect(splitStage).toContain('MI_AMOR_BACKDROPS');
    expect(splitStage).toContain('data-testid="mi-amor-backdrop-select"');
    expect(splitStage).toContain('data-testid="mi-amor-pick-top-avatar"');
    expect(splitStage).toContain('data-testid="mi-amor-pick-bottom-avatar"');
    for (const id of ['candlelit_velvet', 'moonlit_rooftop', 'parisian_sunset', 'starlight_ocean', 'rose_garden']) {
      expect(splitStage).toContain(id);
    }

    const syncMod = await import(path.join(rootDir, 'src/services/miAmorSync.js'));
    const merged = syncMod.mergeRoomSnapshots(
      {
        backdropId: 'candlelit_velvet',
        sharedMessages: [{ id: 'm1', senderName: 'You', text: 'Hi!', createdAt: '2026-12-27T10:00:00Z' }],
        keepsakes: [{ id: 'k1', giftName: 'Rose', createdAt: '2026-12-27T10:01:00Z' }],
        updatedAt: '2026-12-27T10:01:00Z',
      },
      {
        backdropId: 'moonlit_rooftop',
        sharedMessages: [
          { id: 'm1', senderName: 'You', text: 'Hi!', createdAt: '2026-12-27T10:00:00Z' },
          { id: 'm2', senderName: 'Alex', text: 'Hey!', createdAt: '2026-12-27T10:05:00Z' },
        ],
        keepsakes: [{ id: 'k2', giftName: 'Heart', createdAt: '2026-12-27T10:04:00Z' }],
        updatedAt: '2026-12-27T10:05:00Z',
      }
    );
    expect(merged.backdropId).toBe('moonlit_rooftop');
    expect(merged.sharedMessages).toHaveLength(2);
    expect(merged.keepsakes).toHaveLength(2);

    const { handler } = require(path.join(rootDir, 'netlify/functions/mi-amor-api.js'));
    const postSync = await handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({
        action: 'room_sync',
        roomCode: 'MIAMOR-TEST1',
        snapshot: {
          userName: 'You',
          partnerName: 'Alex',
          backdropId: 'parisian_sunset',
          sharedMessages: [{ id: 'rm_1', senderName: 'You', text: 'Sunset date?', createdAt: '2026-12-27T11:00:00Z' }],
        },
      }),
    });
    expect(postSync.statusCode).toBe(200);
    const postData = JSON.parse(postSync.body);
    expect(postData.ok).toBe(true);
    expect(postData.room.backdropId).toBe('parisian_sunset');
    expect(postData.room.sharedMessages).toHaveLength(1);

    const getSync = await handler({
      httpMethod: 'GET',
      headers: {},
      queryStringParameters: { action: 'room_sync', roomCode: 'MIAMOR-TEST1' },
    });
    expect(getSync.statusCode).toBe(200);
    expect(JSON.parse(getSync.body).room.sharedMessages[0].text).toBe('Sunset date?');
  });
});
