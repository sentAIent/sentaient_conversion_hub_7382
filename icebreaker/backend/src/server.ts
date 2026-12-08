import express from 'express';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import cors from 'cors';
import helmet from 'helmet';
import { globalLimiter } from './middleware/rateLimit';
import rateLimit from 'express-rate-limit';
import depthLimit from 'graphql-depth-limit';
import { PrismaClient, PrivacyTier, Color } from '@prisma/client';
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getMessaging } from 'firebase-admin/messaging';
import { getFirestore } from 'firebase-admin/firestore';
import { initCronJobs } from './services/cron';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import dotenv from 'dotenv';
import { GraphQLError } from 'graphql';
import path from 'path';
import { sendPushNotification } from './services/pushNotifications';
import { sendEmail } from './services/email';
import { runPredictiveMatchmaking } from './jobs/matchmakingCron';
const { Meilisearch } = require('meilisearch');

import { checkToxicity, checkNSFWImage } from './services/aiModeration';
import { routeAICompletion, routeAICompletionStream } from './services/aiRouter';
import { evaluatePersonalityAnswers, computeMultiRelationshipCompatibility, TraitScores } from './services/personalityEngine';
import { HfInference } from '@huggingface/inference';
import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

import { PostHog } from 'posthog-node';
import { createClient } from 'redis';
import { EventEmitter } from 'events';

export const venueEvents = new EventEmitter();
venueEvents.setMaxListeners(100);
const rekordboxDeckState = new Map<string, { trackTitle: string; artist: string; bpm: number; musicalKey: string; updatedAt: string }>();

export function emitVenueEvent(venueId: string, eventType: string, payload: any) {
  venueEvents.emit(`venue:${venueId}`, { type: eventType, payload, timestamp: new Date().toISOString() });
}

dotenv.config({ override: true });

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => console.error('Redis Client Error', err));

if (process.env.REDIS_URL) {
  redisClient.connect().catch(e => console.warn("Redis connection failed, continuing without cache.", e.message));
}

const posthogClient = new PostHog(
  process.env.POSTHOG_API_KEY || 'phc_placeholder_key_for_backend',
  { host: process.env.POSTHOG_HOST || 'https://app.posthog.com' }
);


Sentry.init({
  dsn: process.env.SENTRY_DSN || "https://examplePublicKey@o0.ingest.sentry.io/0",
  integrations: [
    nodeProfilingIntegration(),
  ],
  tracesSampleRate: 1.0, 
  profilesSampleRate: 1.0, 
});

const meiliClient = new Meilisearch({
  host: process.env.MEILISEARCH_HOST || 'http://localhost:7700',
  apiKey: process.env.MEILISEARCH_MASTER_KEY || 'generate_a_random_secure_key_here_for_production'
});

const prisma = new PrismaClient();

initializeApp({
  projectId: process.env.FIREBASE_PROJECT_ID || 'icebreaker-6fb93',
});

// Cloudflare R2 / S3 Setup
const s3 = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT || 'https://<ACCOUNT_ID>.r2.cloudflarestorage.com',
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
  },
});

const db = getFirestore();

export const typeDefs = `#graphql
  type User {
    id: ID!
    name: String!
    username: String!
    email: String!
    city: String
    trustScore: Float!
    opennessProfile: OpennessProfile
    matchScore: Float
    streakCount: Int!
    referralCode: String!
    profilePhotoUrl: String
    bio: String
    proStatus: Boolean
    proExpiresAt: String
    privacy: String
  }

  type OpennessProfile {
    activeColors: [String!]!
    showOnColorMap: Boolean!
  }

  type CheckIn {
    id: ID!
    userId: ID!
    privacyTier: String!
    latitude: Float!
    longitude: Float!
    fuzzyLatitude: Float!
    fuzzyLongitude: Float!
    createdAt: String!
    user: User!
  }

  type Content {
    id: ID!
    userId: ID!
    type: String!
    mediaUrl: String
    textBody: String
    sourceFlag: String!
    isMoment: Boolean!
    createdAt: String!
    user: User!
    productTags: [ProductTag!]
    likesCount: Int!
    commentsCount: Int!
    hasLiked: Boolean!
  }

  type ProductTag {
    id: ID!
    productId: ID!
    contentId: ID!
    product: Product!
  }

  union FeedItem = Content | CheckIn

  input LocationInput {
    latitude: Float!
    longitude: Float!
    privacyTier: String!
  }

  type MeetingRequest {
    id: ID!
    senderId: ID!
    receiverId: ID!
    status: String!
    proposedTime: String!
    locationName: String!
    createdAt: String!
  }

  type PresignedUrl {
    uploadUrl: String!
    fileKey: String!
  }

  type NearbyMatch {
    user: User!
    checkIn: CheckIn!
    matchScore: Float
  }

  type AdminAnalytics {
    totalUsers: Int!
    dau: Int!
    mau: Int!
    totalCheckIns: Int!
    totalMeetings: Int!
    meetingsAccepted: Int!
    totalReferrals: Int!
    averageTrustScore: Float!
    avgStreak: Float!
  }

  type WaitlistEntry {
    id: ID!
    email: String!
    timestamp: String!
  }

  type Notification {
    id: ID!
    type: String!
    message: String
    isRead: Boolean!
    createdAt: String!
    actor: User
  }

  type Wallet {
    id: ID!
    balance: Int!
    transactions: [Transaction!]!
  }

  type Transaction {
    id: ID!
    amount: Int!
    type: String!
    description: String
    createdAt: String!
  }

  type Storefront {
    id: ID!
    name: String!
    description: String
    products: [Product!]!
  }

  type Product {
    id: ID!
    name: String!
    description: String
    price: Int!
    imageUrl: String
  }

  type BountyClaim {
    id: ID!
    status: String!
    user: User!
    content: Content!
  }

  type Bounty {
    id: ID!
    venueId: ID!
    title: String!
    description: String!
    reward: Int!
    totalBudget: Int!
    latitude: Float!
    longitude: Float!
    isActive: Boolean!
    paymentStatus: String!
    checkoutUrl: String
    expiresAt: String!
    claimsCount: Int!
    claims: [BountyClaim!]
  }

  type SwarmCampaign {
    id: ID!
    venueId: ID!
    title: String!
    description: String!
    latitude: Float!
    longitude: Float!
    radiusMeters: Int!
    targetCheckIns: Int!
    maxDiscount: String!
    totalBudget: Int!
    paymentStatus: String!
    checkoutUrl: String
    isActive: Boolean!
    expiresAt: String!
  }

  type Like {
    id: ID!
    userId: ID!
    contentId: ID!
    createdAt: String!
    user: User!
  }

  type Comment {
    id: ID!
    userId: ID!
    contentId: ID!
    text: String!
    createdAt: String!
    user: User!
  }

  type UserProfile {
    user: User!
    contents: [Content!]!
  }

  type Message {
    id: ID!
    senderId: ID!
    receiverId: ID!
    text: String
    sharedContentId: ID
    sharedContent: Content
    isRead: Boolean!
    createdAt: String!
    sender: User!
  }

  type Conversation {
    otherUser: User!
    lastMessage: Message!
    unreadCount: Int!
  }

  type VenueAnalytics {
    totalImpressions: Int!
    storefrontSales: Int!
  }

  type SearchResult {
    bounties: [Bounty!]!
    venues: [User!]!
  }

  type FootTrafficROIType {
    venueId: ID!
    verifiedCheckIns: Int!
    avgDwellMinutes: Int!
    perkConversionRate: Float!
    attributedRevenueUsd: Float!
    roiMultiple: Float!
  }

  type Query {
    globalSearch(query: String!): SearchResult!
    me: User
    activeCheckIns: [CheckIn!]!
    myMeetingRequests: [MeetingRequest!]!
    nearbyUsers(latitude: Float!, longitude: Float!, radiusKm: Float!): [NearbyMatch!]!
    adminAnalytics(password: String!): AdminAnalytics!
    adminWaitlist(password: String!): [WaitlistEntry!]!
    followerFeed: [FeedItem!]!
    exploreFeed: [FeedItem!]!
    followerStories: [Content!]!
    pendingFollowRequests: [User!]!
    followStatus(userId: ID!): String!
    alerts: [Notification!]!
    userProfile(userId: ID!): UserProfile!
    myConversations: [Conversation!]!
    conversationMessages(userId: ID!): [Message!]!
    
    myWallet: Wallet
    activeBounties(latitude: Float!, longitude: Float!, radiusKm: Float!): [Bounty!]!
    myBounties: [Bounty!]!
    venueStorefront(venueId: ID!): Storefront
    activeSwarmCampaigns(latitude: Float!, longitude: Float!, radiusKm: Float!): [SwarmCampaign!]!
    mySwarmCampaigns: [SwarmCampaign!]!
    venueAnalytics(venueId: ID!): VenueAnalytics!
    getVenueDoorStats(venueId: String!): VenueDoorStats!
    getExpressOrders(venueId: String!, station: String): [ExpressOrderTicket!]!
    getTableQuorumReservations(venueId: String!): [TableQuorumReservation!]!
    getLostItems(venueId: String!, category: String): [LostItemTicket!]!
    getCoatCheckTickets(venueId: String!): [CoatCheckTicketType!]!
    getDJRequests(venueId: String!): [DJTrackRequestType!]!
    getActiveSquads(venueId: String!): [SquadMatchProfileType!]!
    getRestroomTelemetry(venueId: String!): [RestroomTelemetryType!]!
    getHangoverOrders: [HangoverOrderType!]!
    getVenueStaff(venueId: String!): [VenueStaffMemberType!]!

    getAfterparties: [AfterpartyListingType!]!
    getSharedBarTabs(venueId: String!): [SharedBarTabType!]!
    getMyDisposableRoll(venueId: String!): DisposableRollType!
    getResaleListings: [ResaleListingType!]!
    getSoundboardClips(venueId: String!): [SoundboardClipType!]!
    getMyPromoterLinks: [PromoterLinkType!]!
    getVenueYieldState(venueId: String!): VenueYieldRuleType!
    getNetworkSecurityAlerts: [NetworkSecurityAlertType!]!
    getVIPTableUpsells(venueId: String!): [VIPTableUpsellOrderType!]!
    getDaylightEvents(category: String): [DaylightEventType!]!
    getWalletPassPayload(passId: String!, passType: String!, venueName: String!): WalletPassPayloadType!
    getDJTopFans(venueId: String!): [DJTopFanType!]!
    getNightOutLedger: NightOutLedgerType!

    getVenuePerkConfig(venueId: String!): VenuePerkConfigType!
    getLinePulses(venueId: String!): [VenueLinePulseType!]!
    getBirthdayPools(venueId: String!): [BirthdayPoolType!]!
    getFestivalSets(eventName: String!): [FestivalStageSetType!]!
    getLoyaltyStatus(venueId: String!): LoyaltyStatusType!
    getBrandActivations(venueId: String!): [BrandActivationType!]!
    getPatronRequests(venueId: String!): [PatronFeatureRequestType!]!
    venueFootTrafficROI(venueId: ID!): FootTrafficROIType!
    exportMyData: String!
    getMyTasteProfile: UserTasteProfileType!
    getSharedTasteMatches(venueId: String!): [SharedTasteMatchType!]!
    getVenueMicroTables(venueId: String!): [VenueMicroTableType!]!
    getVenuePolls(venueId: String!): [VenuePollType!]!
    getVenueGameLeaderboard(venueId: String!): [GameLeaderboardEntryType!]!
    getActiveCheers(venueId: String!): [DoubleOptInCheersType!]!
    spinCategoryRoulette(venueId: String!, category: String!): CategoryRouletteResultType!
    getMyPersonalityProfile: PersonalityProfileType!
    getPersonalityMatches(venueId: String!, relationshipType: String!): [PersonalityMatchType!]!
    getViralInviteByCode(code: String!): ViralInviteLinkType
    getMyViralGrowthStatus: ViralGrowthStatusType!
  }

  type Mutation {
    syncUser(inviteCode: String!): User!
    syncContacts(phones: [String!]!): [User!]!
    createOrUpdateCheckIn(location: LocationInput!): CheckIn
    updateOpennessProfile(activeColors: [String!]!, showOnColorMap: Boolean!): OpennessProfile
    updateUserDetails(name: String, username: String, bio: String, profilePhotoUrl: String): User
    getPresignedUploadUrl(contentType: String!): PresignedUrl
    sendMeetingRequest(receiverId: ID!, proposedTime: String!, locationName: String!): MeetingRequest
    sendWaitlistEmail(emails: [String!]!, subject: String!, html: String!, password: String!): Boolean!
    respondToMeetingRequest(requestId: ID!, status: String!): MeetingRequest
    submitMeetingRating(targetUserId: ID!, rating: Float!): User
    updatePushToken(token: String!): User
    redeemReferralCode(code: String!): User
    followUser(userId: ID!): Boolean!
    unfollowUser(userId: ID!): Boolean!
    approveFollowRequest(userId: ID!): Boolean!
    rejectFollowRequest(userId: ID!): Boolean!
    markAlertRead(id: ID!): Boolean!
    updatePrivacy(isPrivate: Boolean!): User
    adminDeleteWaitlistEntry(password: String!, id: ID!): Boolean!
    
    createStorefront(name: String!, description: String): Storefront
    addProduct(storefrontId: ID!, name: String!, price: Int!, imageUrl: String): Product
    createBounty(title: String!, description: String!, reward: Int!, totalBudget: Int!, latitude: Float!, longitude: Float!): Bounty
    createBountyCheckout(title: String!, description: String!, reward: Int!, totalBudget: Int!, latitude: Float!, longitude: Float!): String!
    claimBounty(bountyId: ID!, contentId: ID!): Boolean!
    reviewBountyClaim(claimId: ID!, status: String!): Boolean!
    createSwarmCampaign(title: String!, description: String!, targetCheckIns: Int!, maxDiscount: String!, latitude: Float!, longitude: Float!, totalBudget: Int!): SwarmCampaign
    createContent(type: String!, textBody: String, mediaUrl: String, venueId: ID): Content
    autoMonetizeContent(contentId: ID!, venueId: ID!): [ProductTag!]
    likeContent(contentId: ID!): Boolean!
    unlikeContent(contentId: ID!): Boolean!
    commentContent(contentId: ID!, text: String!): Comment!
    sendMessage(receiverId: ID!, text: String, sharedContentId: ID): Message!
    markConversationRead(userId: ID!): Boolean!
    
    createPaymentIntent(amount: Int!): String!
    createOrder(items: [OrderItemInput!]!, paymentIntentId: String, shippingAddress: String): Order!
    exportWatermarkedVideo(contentId: ID!): String!
    payVenue(venueId: String!, amount: Int!): Boolean!
    cashOutWallet: CashOutResponse!
    deleteAccount: Boolean!
    blockUser(userId: ID!): Boolean!
    reportContent(reportedContentId: ID, reportedUserId: ID, reason: String!): Boolean!
    
    enhanceText(text: String!): String!
    transcribeAudio(audioUrl: String!): String!

    validateDoorPass(passId: String!, venueId: String!): DoorValidationResult!
    updateVenueOccupancy(venueId: String!, delta: Int!): VenueDoorStats!
    createExpressDrinkOrder(venueId: String!, station: String!, items: [ExpressOrderItemInput!]!, totalAmount: Float!, tipAmount: Float!): ExpressOrderTicket!
    updateExpressOrderStatus(orderId: String!, status: String!): ExpressOrderTicket!
    createTableQuorumHold(venueId: String!, tableName: String!, zone: String!, totalCost: Float!, totalShares: Int!): TableQuorumReservation!
    payTableQuorumShare(quorumId: String!, memberName: String!, shareAmount: Float!): TableQuorumReservation!
    updateTableQuorumStatus(quorumId: String!, status: String!): TableQuorumReservation!
    submitLostItem(venueId: String!, category: String!, description: String!, zoneFound: String!, storageBin: String): LostItemTicket!
    submitLostItemClaim(itemId: String!, claimantName: String!, claimantContact: String!, proofNotes: String!): LostItemTicket!
    updateLostItemStatus(itemId: String!, status: String!): LostItemTicket!

    checkInCoat(venueId: String!, rackLocation: String!, itemDescription: String!): CoatCheckTicketType!
    requestCoatRetrieval(ticketId: String!): CoatCheckTicketType!
    completeCoatPickup(ticketId: String!): CoatCheckTicketType!

    submitDJTrackRequest(venueId: String!, trackTitle: String!, artist: String!, bpm: Int!, musicalKey: String!, tipAmount: Float!, stripePaymentIntentId: String): DJTrackRequestType!
    updateDJRequestStatus(requestId: String!, status: String!): DJTrackRequestType!

    createSquadProfile(venueId: String!, squadName: String!, size: Int!, vibeTags: [String!]!, energyLevel: Int): SquadMatchProfileType!
    matchSquads(mySquadId: String!, targetSquadId: String!): SquadMatchProfileType!

    updateRestroomTelemetry(venueId: String!, zoneName: String!, waitMinutes: Int!, cleanlinessScore: Int): RestroomTelemetryType!
    scheduleHangoverOrder(venueId: String!, packName: String!, items: [String!]!, totalAmount: Float!, deliveryWindow: String!, deliveryAddress: String): HangoverOrderType!

    evaluateDoorFitCheck(venueId: String!, outfitDescription: String!): DoorFitCheckResult!
    verifyStaffPin(venueId: String!, pinCode: String!): VenueStaffMemberType!
    createVenueStaff(venueId: String!, name: String!, role: String!, pinCode: String!): VenueStaffMemberType!

    createAfterparty(title: String!, neighborhood: String!, musicGenre: String!, capacity: Int!, coverFee: Float!, exactAddress: String!, doorCode: String!): AfterpartyListingType!
    requestAfterpartyJoin(afterpartyId: String!): AfterpartyRsvpType!
    approveAfterpartyRsvp(rsvpId: String!, status: String!): AfterpartyRsvpType!

    addSharedTabItem(tabId: String, venueId: String!, venueName: String!, itemName: String!, price: Float!): SharedBarTabType!
    claimSharedTabItem(tabId: String!, itemIndex: Int!): SharedBarTabType!
    closeSharedBarTab(tabId: String!, tipPercent: Int): SharedBarTabType!

    snapDisposablePhoto(venueId: String!, caption: String, imageUrl: String): DisposableRollType!
    developDisposableRoll(venueId: String!): DisposableRollType!

    listPassForResale(venueId: String!, venueName: String!, passType: String!, originalPrice: Float!, askingPrice: Float!, oldQrCode: String!): ResaleListingType!
    buyResalePass(listingId: String!): ResaleListingType!

    createSoundboardClip(venueId: String!, djHandle: String!, trackTitle: String!, bpm: Int!, durationSec: Int): SoundboardClipType!

    createPromoterLink(venueId: String!, venueName: String!): PromoterLinkType!
    trackPromoterCheckIn(referralCode: String!, spendAmount: Float): PromoterLinkType!

    updateVenueYieldRule(venueId: String!, baseCover: Float!, surgeMultiplier: Float!, flashPromoActive: Boolean!, flashPromoText: String): VenueYieldRuleType!
    flagNetworkBan(venueId: String!, subjectName: String!, passId: String, reason: String!, severity: String!): NetworkSecurityAlertType!

    createVIPTableUpsell(venueId: String!, boothName: String!, items: [String!]!, totalAmount: Float!): VIPTableUpsellOrderType!
    updateVIPTableUpsellStatus(orderId: String!, status: String!): VIPTableUpsellOrderType!

    rsvpDaylightEvent(eventId: String!): DaylightEventType!
    sendDJFanDrop(venueId: String!, message: String!, promoCode: String!): Int!

    updateVenuePerkConfig(
      venueId: String!
      linePulseRewardPts: Int
      linePulseCooldownMins: Int
      birthdayPerkText: String
      birthdayMinCrew: Int
      ddPerkText: String
      ddMinCrew: Int
      silverThresholdPts: Int
      silverPerkText: String
      goldThresholdPts: Int
      goldPerkText: String
      obsidianThresholdPts: Int
      obsidianPerkText: String
      swarmDiscountThreshold: Int
      swarmRewardText: String
      gameWinRewardPts: Int
      gameWinPerkText: String
      rouletteMatchPerkText: String
      bingoRowPerkText: String
    ): VenuePerkConfigType!

    submitLinePulse(venueId: String!, waitMinutes: Int!, coverFee: Float!, doorVibe: String!): VenueLinePulseType!
    createBirthdayPool(venueId: String!, honoreeName: String!, targetAmount: Float!, crewSize: Int!): BirthdayPoolType!
    chipInBirthdayPool(poolId: String!, amount: Float!): BirthdayPoolType!
    claimDesignatedDriverPass(venueId: String!, crewSize: Int!): DesignatedDriverPassType!
    rsvpFestivalSet(setId: String!): FestivalStageSetType!
    createBrandActivation(venueId: String!, brandName: String!, offerTitle: String!, discountText: String!, maxRedemptions: Int!, minTierRequired: String!): BrandActivationType!
    redeemBrandActivation(activationId: String!): BrandActivationType!
    submitPatronRequest(venueId: String!, category: String!, title: String!, details: String!): PatronFeatureRequestType!
    upvotePatronRequest(requestId: String!): PatronFeatureRequestType!
    adoptPatronRequest(requestId: String!, status: String!): PatronFeatureRequestType!
    verifyIAPReceipt(platform: String!, productId: String!, receiptToken: String!): Boolean!
    upsertTasteProfile(
      musicGenres: [String!]!
      tvMovies: [String!]!
      hobbies: [String!]!
      foodDrink: [String!]!
      tonightsMode: String!
      twoTruthsLie: String
    ): UserTasteProfileType!
    createVenueMicroTable(
      venueId: String!
      topic: String!
      category: String!
      locationHint: String!
      maxSeats: Int!
    ): VenueMicroTableType!
    joinVenueMicroTable(tableId: String!): VenueMicroTableType!
    voteVenuePoll(pollId: String!, choice: String!): VenuePollType!
    recordGameMatchResult(
      venueId: String!
      gameType: String!
      category: String!
      opponentName: String!
      won: Boolean!
      wagerPoints: Int!
      scoreSummary: String!
      tauntEmoji: String
    ): SocialGameMatchType!
    sendGameTaunt(matchId: String!, emoji: String!, message: String!): Boolean!
    sendCheers(venueId: String!, receiverId: String!, sharedHook: String!): DoubleOptInCheersType!
    acceptCheers(cheersId: String!): DoubleOptInCheersType!
    submitPersonalityQuizBurst(categoryId: String!, answersJson: String!): PersonalityProfileType!
    createViralInviteLink(
      linkType: String!
      title: String!
      venueId: String
      venueName: String
      maxUses: Int
      metadataJson: String
    ): ViralInviteLinkType!
    claimViralInviteLink(
      code: String!
      guestName: String
      responseJson: String
    ): ViralInviteClaimResultType!
  }

  type CashOutResponse {
    status: String!
    url: String
  }

  input OrderItemInput {
    productId: ID!
    quantity: Int!
    priceAtPurchase: Int!
  }

  type Order {
    id: ID!
    userId: ID!
    totalAmount: Int!
    status: String!
    stripePaymentIntentId: String
    shippingAddress: String
    createdAt: String!
    items: [OrderItem!]!
  }

  type OrderItem {
    id: ID!
    orderId: ID!
    productId: ID!
    quantity: Int!
    priceAtPurchase: Int!
    product: Product!
  }

  type VenueDoorStats {
    venueId: String!
    currentOccupancy: Int!
    maxCapacity: Int!
    todayAdmitted: Int!
  }

  type DoorValidationResult {
    valid: Boolean!
    title: String!
    details: String!
    passId: String!
    holderName: String!
    passType: String!
    admittedCount: Int!
    timestamp: String!
  }

  input ExpressOrderItemInput {
    name: String!
    quantity: Int!
    specialInstructions: String
  }

  type ExpressOrderItem {
    name: String!
    quantity: Int!
    specialInstructions: String
  }

  type ExpressOrderTicket {
    id: ID!
    orderNumber: String!
    venueId: String!
    guestName: String!
    vipStatus: Boolean!
    station: String!
    items: [ExpressOrderItem!]!
    totalAmount: Float!
    tipAmount: Float!
    status: String!
    timestamp: String!
  }

  type QuorumMemberTicket {
    name: String!
    shareAmount: Float!
    status: String!
    paidAt: String
  }

  type TableQuorumReservation {
    id: ID!
    venueId: String!
    tableName: String!
    zone: String!
    organizer: String!
    totalCost: Float!
    totalShares: Int!
    sharesPaid: Int!
    expiresInSeconds: Int!
    status: String!
    members: [QuorumMemberTicket!]!
  }

  type LostItemClaimTicket {
    claimantName: String!
    claimantContact: String!
    submittedAt: String!
    proofNotes: String!
    matchScore: Int!
  }

  type LostItemTicket {
    id: ID!
    itemCode: String!
    venueId: String!
    category: String!
    description: String!
    zoneFound: String!
    storageBin: String!
    foundTime: String!
    status: String!
    claim: LostItemClaimTicket
  }

  type CoatCheckTicketType {
    id: ID!
    ticketCode: String!
    venueId: String!
    guestName: String!
    rackLocation: String!
    itemDescription: String!
    status: String!
    createdAt: String!
  }

  type DJTrackRequestType {
    id: ID!
    venueId: String!
    guestName: String!
    trackTitle: String!
    artist: String!
    bpm: Int!
    musicalKey: String!
    tipAmount: Float!
    status: String!
    createdAt: String!
  }

  type SquadMatchProfileType {
    id: ID!
    venueId: String!
    squadName: String!
    size: Int!
    vibeTags: [String!]!
    energyLevel: Int!
    matchedWithId: String
    rendezvousPin: String
    voucherCode: String
    status: String!
  }

  type RestroomTelemetryType {
    id: ID!
    venueId: String!
    zoneName: String!
    waitMinutes: Int!
    cleanlinessScore: Int!
    expressPassAvailable: Boolean!
  }

  type HangoverOrderType {
    id: ID!
    venueId: String!
    packName: String!
    items: [String!]!
    totalAmount: Float!
    deliveryWindow: String!
    deliveryAddress: String
    status: String!
  }

  type DoorFitCheckResult {
    approved: Boolean!
    confidenceScore: Int!
    verdict: String!
    tips: [String!]!
  }

  type VenueStaffMemberType {
    id: ID!
    venueId: String!
    name: String!
    role: String!
    active: Boolean!
  }

  type AfterpartyListingType {
    id: ID!
    hostName: String!
    title: String!
    neighborhood: String!
    musicGenre: String!
    capacity: Int!
    spotsLeft: Int!
    coverFee: Float!
    exactAddress: String
    doorCode: String
    rsvpStatus: String
  }

  type AfterpartyRsvpType {
    id: ID!
    afterpartyId: String!
    guestName: String!
    status: String!
  }

  type SharedBarTabItemType {
    name: String!
    price: Float!
    claimedBy: String
  }

  type SharedBarTabType {
    id: ID!
    venueId: String!
    venueName: String!
    items: [SharedBarTabItemType!]!
    totalAmount: Float!
    tipPercent: Int!
    autoCloseOnExit: Boolean!
    status: String!
  }

  type DisposableShotType {
    id: String!
    caption: String!
    takenAt: String!
    imageUrl: String!
  }

  type DisposableRollType {
    id: ID!
    venueId: String!
    shotsTaken: Int!
    maxShots: Int!
    shots: [DisposableShotType!]!
    unlocksAt: String!
    developed: Boolean!
  }

  type ResaleListingType {
    id: ID!
    sellerName: String!
    venueId: String!
    venueName: String!
    passType: String!
    originalPrice: Float!
    askingPrice: Float!
    oldQrCode: String!
    newQrCode: String
    status: String!
  }

  type SoundboardClipType {
    id: ID!
    venueId: String!
    djHandle: String!
    trackTitle: String!
    bpm: Int!
    durationSec: Int!
    audioMixStatus: String!
    shareUrl: String!
  }

  type PromoterLinkType {
    id: ID!
    venueId: String!
    venueName: String!
    referralCode: String!
    clicks: Int!
    checkIns: Int!
    commissionEarned: Float!
    commissionRate: Float!
  }

  type VenueYieldRuleType {
    id: ID!
    venueId: String!
    baseCover: Float!
    currentCover: Float!
    surgeMultiplier: Float!
    flashPromoActive: Boolean!
    flashPromoText: String
  }

  type NetworkSecurityAlertType {
    id: ID!
    reportedByVenueId: String!
    subjectName: String!
    passId: String
    reason: String!
    severity: String!
    active: Boolean!
    createdAt: String!
  }

  type VIPTableUpsellOrderType {
    id: ID!
    venueId: String!
    boothName: String!
    items: [String!]!
    totalAmount: Float!
    status: String!
    createdAt: String!
  }

  type DaylightEventType {
    id: ID!
    title: String!
    category: String!
    neighborhood: String!
    startTime: String!
    rsvpCount: Int!
    perk: String!
  }

  type WalletPassPayloadType {
    passId: String!
    nfcToken: String!
    applePassUrl: String!
    googleWalletUrl: String!
    expiresAt: String!
  }

  type DJTopFanType {
    guestName: String!
    totalTips: Float!
    requestsCount: Int!
    topTrack: String!
  }

  type NightOutExpenseItemType {
    category: String!
    label: String!
    amount: Float!
    timestamp: String!
  }

  type NightOutLedgerType {
    totalSpent: Float!
    savedWithSwarms: Float!
    items: [NightOutExpenseItemType!]!
  }

  type VenuePerkConfigType {
    id: ID!
    venueId: String!
    linePulseRewardPts: Int!
    linePulseCooldownMins: Int!
    birthdayPerkText: String!
    birthdayMinCrew: Int!
    ddPerkText: String!
    ddMinCrew: Int!
    silverThresholdPts: Int!
    silverPerkText: String!
    goldThresholdPts: Int!
    goldPerkText: String!
    obsidianThresholdPts: Int!
    obsidianPerkText: String!
    swarmDiscountThreshold: Int!
    swarmRewardText: String!
    gameWinRewardPts: Int!
    gameWinPerkText: String!
    rouletteMatchPerkText: String!
    bingoRowPerkText: String!
  }

  type UserTasteProfileType {
    userId: ID!
    musicGenres: [String!]!
    tvMovies: [String!]!
    hobbies: [String!]!
    foodDrink: [String!]!
    tonightsMode: String!
    twoTruthsLie: String
  }

  type SharedTasteMatchType {
    userId: ID!
    name: String!
    sharedTags: [String!]!
    sharedScore: Int!
    tonightsMode: String!
    activeColor: String!
  }

  type VenueMicroTableType {
    id: ID!
    venueId: String!
    hostName: String!
    topic: String!
    category: String!
    locationHint: String!
    maxSeats: Int!
    membersCount: Int!
    expiresAt: String!
  }

  type VenuePollType {
    id: ID!
    venueId: String!
    question: String!
    optionA: String!
    optionB: String!
    votesA: Int!
    votesB: Int!
  }

  type SocialGameMatchType {
    id: ID!
    venueId: String!
    gameType: String!
    category: String!
    challengerName: String!
    opponentName: String!
    won: Boolean!
    wagerPoints: Int!
    scoreSummary: String!
    rewardGranted: Int!
    createdAt: String!
  }

  type GameLeaderboardEntryType {
    playerName: String!
    wins: Int!
    losses: Int!
    streak: Int!
    pointsEarned: Int!
    crownTitle: String!
  }

  type CategoryRouletteResultType {
    category: String!
    colorHex: String!
    matchedName: String!
    sharedHooks: [String!]!
    challengePrompt: String!
    venuePerkText: String!
  }

  type DoubleOptInCheersType {
    id: ID!
    venueId: String!
    senderName: String!
    receiverId: String!
    sharedHook: String!
    accepted: Boolean!
    expiresAt: String!
  }

  type PersonalityProfileType {
    userId: ID!
    answersJson: String!
    completedCategories: [String!]!
    answeredCount: Int!
    totalQuestions: Int!
    completionPct: Int!
    confidenceTier: String!
    archetype: String!
    archetypeTagline: String!
    traitScoresJson: String!
  }

  type PersonalityMatchType {
    userId: ID!
    name: String!
    archetype: String!
    completionPct: Int!
    datingScore: Int!
    friendshipScore: Int!
    businessScore: Int!
    relationshipScore: Int!
    activeCategoryScore: Int!
    bestFitCategory: String!
    synergyHighlights: [String!]!
  }

  type ViralInviteLinkType {
    id: ID!
    code: String!
    creatorName: String!
    linkType: String!
    venueId: String
    venueName: String
    title: String!
    metadataJson: String!
    maxUses: Int!
    usesCount: Int!
    shareUrl: String!
    expiresAt: String!
  }

  type ViralGrowthStatusType {
    referralCode: String!
    isFoundingMember: Boolean!
    foundingRank: Int!
    successfulInvites: Int!
    guestPassesRemaining: Int!
    nextMilestoneLabel: String!
    nextMilestoneTarget: Int!
    unlockedRewards: [String!]!
    activeLinks: [ViralInviteLinkType!]!
  }

  type ViralInviteClaimResultType {
    success: Boolean!
    code: String!
    linkType: String!
    rewardSummary: String!
    usesCount: Int!
    maxUses: Int!
  }

  type VenueLinePulseType {
    id: ID!
    venueId: String!
    waitMinutes: Int!
    coverFee: Float!
    doorVibe: String!
    rewardGranted: Int!
    createdAt: String!
  }

  type BirthdayPoolType {
    id: ID!
    venueId: String!
    honoreeName: String!
    targetAmount: Float!
    raisedAmount: Float!
    perkUnlocked: Boolean!
    perkText: String!
    minCrewThreshold: Int!
  }

  type DesignatedDriverPassType {
    id: ID!
    venueId: String!
    driverName: String!
    crewSize: Int!
    mocktailsClaimed: Int!
    perkSummary: String!
    status: String!
  }

  type FestivalStageSetType {
    id: ID!
    eventName: String!
    stageName: String!
    artistName: String!
    startTime: String!
    endTime: String!
    attendeesCount: Int!
  }

  type LoyaltyStatusType {
    venueId: String!
    currentPoints: Int!
    currentTier: String!
    nextTier: String
    pointsToNextTier: Int!
    unlockedPerks: [String!]!
    config: VenuePerkConfigType!
  }

  type BrandActivationType {
    id: ID!
    venueId: String!
    brandName: String!
    offerTitle: String!
    discountText: String!
    maxRedemptions: Int!
    redemptionsCount: Int!
    minTierRequired: String!
    active: Boolean!
  }

  type PatronFeatureRequestType {
    id: ID!
    venueId: String!
    authorName: String!
    category: String!
    title: String!
    details: String!
    upvotes: Int!
    status: String!
    createdAt: String!
  }
`;

export const trackActivity = async (userId: string) => {
  await prisma.user.update({
    where: { id: userId },
    data: { lastActiveAt: new Date() }
  }).catch(() => {});
};

import { GoogleGenAI } from '@google/genai';
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

import Stripe from 'stripe';
import { stripe } from './services/stripe';

const hf = new HfInference(process.env.HF_TOKEN || '');

async function ensureUserExists(contextUser: any) {
  if (!contextUser || !contextUser.uid) return;
  const existing = await prisma.user.findUnique({ where: { id: contextUser.uid } });
  if (!existing) {
    const suffix = Math.floor(Math.random() * 100000).toString();
    await prisma.user.create({
      data: {
        id: contextUser.uid,
        email: contextUser.email || `${contextUser.uid}@placeholder.com`,
        username: `user_${suffix}`,
        name: contextUser.name || 'New User',
        referralCode: `REF${suffix}`
      }
    });
  }
}

async function checkMediaSafety(mediaUrl: string): Promise<boolean> {
  if (!ai || !mediaUrl) return true;
  try {
    const response = await fetch(mediaUrl);
    const buffer = await response.arrayBuffer();
    const mimeType = response.headers.get('content-type') || 'image/jpeg';
    
    // For large videos this might OOM or take too long, but for a prototype it's fine.
    const aiResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          inlineData: {
            data: Buffer.from(buffer).toString('base64'),
            mimeType: mimeType
          }
        },
        "Does this media contain NSFW (Not Safe For Work) content, such as explicit nudity, pornography, or extreme violence? Reply ONLY with 'YES' or 'NO'."
      ]
    });
    
    const answer = aiResponse.text?.trim().toUpperCase() || '';
    if (answer.includes('YES')) {
      console.warn(`[NSFW Filter] Blocked media: ${mediaUrl}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error("[NSFW Filter] check failed:", e);
    // Fail open if the check errors out
    return true;
  }
}

// Nightlife Venue Operations Helpers (PostgreSQL / Prisma backed)
function requireAuth(context: any): string {
  if (!context?.user?.uid) {
    throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
  }
  return context.user.uid;
}

async function requireVenueStaff(context: any, venueId: string, allowedRoles?: string[]) {
  if (context?.staffPin) {
    const staff = await prisma.venueStaffMember.findUnique({
      where: { venueId_pinCode: { venueId, pinCode: String(context.staffPin) } },
    });
    if (!staff || !staff.active) {
      throw new GraphQLError("Invalid or inactive staff PIN", { extensions: { code: 'FORBIDDEN' } });
    }
    if (allowedRoles && !allowedRoles.includes(staff.role) && staff.role !== 'OWNER' && staff.role !== 'MANAGER') {
      throw new GraphQLError(`Role ${staff.role} is not permitted for this action`, { extensions: { code: 'FORBIDDEN' } });
    }
    return staff;
  }
  const uid = requireAuth(context);
  const storefront = await prisma.storefront.findFirst({
    where: { OR: [{ id: venueId }, { userId: uid }] },
    select: { userId: true },
  }).catch(() => null);
  if (storefront?.userId === uid) {
    return { id: uid, venueId, role: 'OWNER', name: 'Venue Owner' };
  }
  const staffRecord = await prisma.venueStaffMember.findFirst({
    where: { venueId, userId: uid, active: true },
  }).catch(() => null);
  if (staffRecord) {
    if (allowedRoles && !allowedRoles.includes(staffRecord.role) && staffRecord.role !== 'OWNER' && staffRecord.role !== 'MANAGER') {
      throw new GraphQLError(`Role ${staffRecord.role} is not permitted for this action`, { extensions: { code: 'FORBIDDEN' } });
    }
    return staffRecord;
  }
  throw new GraphQLError("Venue staff authorization or valid Staff PIN required", { extensions: { code: 'FORBIDDEN' } });
}

async function verifyPaymentIntentIfProvided(paymentIntentId?: string) {
  if (!paymentIntentId || !process.env.STRIPE_SECRET_KEY) return;
  const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
  if (pi.status !== 'succeeded' && pi.status !== 'requires_capture') {
    throw new GraphQLError(`PaymentIntent is not settled (status: ${pi.status})`, { extensions: { code: 'BAD_USER_INPUT' } });
  }
}

function formatExpressOrder(o: any) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    venueId: o.venueId,
    guestName: o.guestName,
    vipStatus: o.vipStatus,
    station: o.station,
    items: Array.isArray(o.items) ? o.items : [],
    totalAmount: o.totalAmount,
    tipAmount: o.tipAmount,
    status: o.status,
    timestamp: new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

function formatTableQuorum(r: any) {
  const expiresInSeconds = r.status === 'HELD_PENDING_QUORUM'
    ? Math.max(0, Math.floor((new Date(r.expiresAt).getTime() - Date.now()) / 1000))
    : 0;
  return {
    id: r.id,
    venueId: r.venueId,
    tableName: r.tableName,
    zone: r.zone,
    organizer: r.organizer,
    totalCost: r.totalCost,
    totalShares: r.totalShares,
    sharesPaid: r.sharesPaid,
    expiresInSeconds,
    status: r.status,
    members: Array.isArray(r.members) ? r.members : [],
  };
}

function formatLostItem(i: any) {
  return {
    id: i.id,
    itemCode: i.itemCode,
    venueId: i.venueId,
    category: i.category,
    description: i.description,
    zoneFound: i.zoneFound,
    storageBin: i.storageBin,
    foundTime: i.foundTime,
    status: i.status,
    claim: i.claim || null,
  };
}

export const resolvers = {
  Content: {
    likesCount: async (parent: any) => prisma.like.count({ where: { contentId: parent.id } }),
    commentsCount: async (parent: any) => prisma.comment.count({ where: { contentId: parent.id } }),
    hasLiked: async (parent: any, _: any, context: any) => {
      if (!context.user) return false;
      const like = await prisma.like.findUnique({ where: { userId_contentId: { userId: context.user.uid, contentId: parent.id } } });
      return !!like;
    }
  },
  CheckIn: {
    user: async (parent: any) => {
      return prisma.user.findUnique({ where: { id: parent.userId } });
    }
  },
  Bounty: {
    claims: async (parent: any) => prisma.bountyClaim.findMany({ where: { bountyId: parent.id } })
  },
  BountyClaim: {
    user: async (parent: any) => prisma.user.findUnique({ where: { id: parent.userId } }),
    content: async (parent: any) => prisma.content.findUnique({ where: { id: parent.contentId } })
  },
  FeedItem: {
    __resolveType(obj: any, contextValue: any, info: any) {
      if (obj.latitude !== undefined) {
        return 'CheckIn';
      }
      if (obj.type !== undefined) {
        return 'Content';
      }
      return null;
    }
  },
  Query: {
    globalSearch: async (_: any, { query }: any) => {
      try {
        const [bountyRes, venueRes] = await Promise.all([
          meiliClient.index('bounties').search(query),
          meiliClient.index('venues').search(query)
        ]);
        
        const bountyIds = bountyRes.hits.map((h: any) => h.id);
        const venueIds = venueRes.hits.map((h: any) => h.id);
        
        const bounties = await prisma.bounty.findMany({ where: { id: { in: bountyIds } } });
        const venues = await prisma.user.findMany({ where: { id: { in: venueIds } } });
        
        return { bounties, venues };
      } catch(e) {
        console.error("Meilisearch error:", e);
        return { bounties: [], venues: [] };
      }
    },
    me: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      await ensureUserExists(context.user);
      await trackActivity(context.user.uid);
      return prisma.user.findUnique({ 
        where: { id: context.user.uid },
        include: { opennessProfile: true }
      });
    },
    activeCheckIns: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
      return prisma.checkIn.findMany({
        where: {
          isActive: true,
          createdAt: { gte: twelveHoursAgo }
        }
      });
    },
    myMeetingRequests: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      return prisma.meetingRequest.findMany({
        where: {
          OR: [
            { senderId: context.user.uid },
            { receiverId: context.user.uid }
          ]
        },
        orderBy: { createdAt: 'desc' }
      });
    },
    nearbyUsers: async (_: any, { latitude, longitude, radiusKm }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      await trackActivity(context.user.uid);
      
      const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
      
      const blocked = await prisma.block.findMany({
        where: { blockerId: context.user.uid }
      });
      const blockedUserIds = blocked.map(b => b.blockedUserId);

      const checkIns = await prisma.checkIn.findMany({
        where: {
          isActive: true,
          createdAt: { gte: twelveHoursAgo },
          userId: { not: context.user.uid, notIn: blockedUserIds }
        },
        include: { user: { include: { opennessProfile: true } } }
      });
      
      // Simple bounding box for distance (1 deg ~ 111km)
      const degRadius = radiusKm / 111.0;
      const nearbyCheckIns = checkIns.filter(c => 
        Math.abs(c.latitude - latitude) <= degRadius && Math.abs(c.longitude - longitude) <= degRadius
      );
      
      const userIds = nearbyCheckIns.map(c => c.userId);
      if (userIds.length === 0) return [];

      let scores: Record<string, number> = {};
      
      if (ai) {
        try {
          // Calculate cosine similarity using pgvector
          const matches: any[] = await prisma.$queryRawUnsafe(`
            SELECT id, 1 - (embedding <=> (SELECT embedding FROM "User" WHERE id = $1::text)) as score
            FROM "User"
            WHERE id = ANY($2::text[])
            AND embedding IS NOT NULL;
          `, context.user.uid, userIds);
          
          for (const match of matches) {
            scores[match.id] = match.score;
          }
        } catch (e) {
          console.error("Failed to query vector similarity:", e);
        }
      }

      return nearbyCheckIns.map(c => ({
        user: c.user,
        checkIn: c,
        matchScore: scores[c.userId] !== undefined ? Math.round((scores[c.userId] || 0) * 100) : null
      }));
    },
    adminAnalytics: async (_: any, { password }: any) => {
      if (password !== 'icebreaker2026') {
        throw new GraphQLError("Unauthorized admin access", { extensions: { code: 'UNAUTHENTICATED' } });
      }

      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const totalUsers = await prisma.user.count();
      const dau = await prisma.user.count({ where: { lastActiveAt: { gte: oneDayAgo } } });
      const mau = await prisma.user.count({ where: { lastActiveAt: { gte: thirtyDaysAgo } } });
      const totalCheckIns = await prisma.checkIn.count();
      const totalMeetings = await prisma.meetingRequest.count();
      const meetingsAccepted = await prisma.meetingRequest.count({ where: { status: 'ACCEPTED' } });
      const totalReferrals = await prisma.referral.count();
      const usersAvg = await prisma.user.aggregate({
        _avg: {
          trustScore: true,
          streakCount: true
        }
      });

      return {
        totalUsers,
        dau,
        mau,
        totalCheckIns,
        totalMeetings,
        meetingsAccepted,
        totalReferrals,
        averageTrustScore: usersAvg._avg.trustScore || 5.0,
        avgStreak: usersAvg._avg.streakCount || 0
      };
    },
    adminWaitlist: async (_: any, { password }: any) => {
      if (password !== 'icebreaker2026') {
        throw new GraphQLError("Unauthorized admin access", { extensions: { code: 'UNAUTHENTICATED' } });
      }
      const snap = await db.collection('icebreaker_waitlist').orderBy('timestamp', 'desc').get();
      return snap.docs.map(d => ({
        id: d.id,
        email: d.data().email || '',
        timestamp: d.data().timestamp?.toDate ? d.data().timestamp.toDate().toISOString() : new Date(d.data().timestamp).toISOString()
      }));
    },
    followerFeed: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      
      const cacheKey = `followerFeed:${context.user.uid}`;
      try {
        if (redisClient.isReady) {
          const cached = await redisClient.get(cacheKey);
          if (cached) return JSON.parse(cached);
        }
      } catch(e) {
        console.error("Redis get error:", e);
      }
      
      const following = await prisma.follows.findMany({
        where: { followerId: context.user.uid, status: 'ACCEPTED' },
        select: { followingId: true }
      });
      
      const blocked = await prisma.block.findMany({
        where: { blockerId: context.user.uid }
      });
      const blockedUserIds = blocked.map(b => b.blockedUserId);
      
      const followingIds = following.map(f => f.followingId).filter(id => !blockedUserIds.includes(id));
      
      const checkIns = await prisma.checkIn.findMany({
        where: { userId: { in: followingIds }, isActive: true },
        include: { user: true },
        orderBy: { createdAt: 'desc' },
        take: 20
      });

      const contents = await prisma.content.findMany({
        where: { userId: { in: followingIds }, isDeleted: false, isMoment: false },
        include: { 
          user: true,
          productTags: {
            include: { product: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 20
      });

      const items = [...checkIns, ...contents].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      
      try {
        if (redisClient.isReady) {
          await redisClient.setEx(cacheKey, 60, JSON.stringify(items)); // Cache for 60 seconds
        }
      } catch(e) {
        console.error("Redis set error:", e);
      }
      return items;
    },
    exploreFeed: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      
      const cacheKey = `exploreFeed:global`;
      try {
        if (redisClient.isReady) {
          const cached = await redisClient.get(cacheKey);
          if (cached) return JSON.parse(cached);
        }
      } catch(e) {
        console.error("Redis get error:", e);
      }
      
      const realVideos = await prisma.content.findMany({
        where: { type: 'video', isMoment: false },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: {
          user: true,
          likes: true,
          comments: true,
        }
      });

      const formattedVideos = realVideos.map(video => ({
        __typename: 'Content',
        id: video.id,
        userId: video.userId,
        type: video.type,
        mediaUrl: video.mediaUrl,
        textBody: video.textBody,
        sourceFlag: video.sourceFlag,
        isMoment: video.isMoment,
        createdAt: video.createdAt,
        user: video.user,
        productTags: [], // Handle tags later if needed
        likesCount: video.likes.length,
        commentsCount: video.comments.length,
        hasLiked: false, // Compute properly based on context.user if needed
      }));

      try {
        if (redisClient.isReady) {
          await redisClient.setEx(cacheKey, 300, JSON.stringify(formattedVideos)); // Cache for 5 minutes
        }
      } catch(e) {
        console.error("Redis set error:", e);
      }
      
      return formattedVideos;
    },
    followerStories: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      await ensureUserExists(context.user);

      const follows = await prisma.follows.findMany({
        where: { followerId: context.user.uid, status: 'ACCEPTED' },
        select: { followingId: true }
      });
      const followingIds = [context.user.uid, ...follows.map(f => f.followingId)];

      // Stories are isMoment = true and not expired
      const now = new Date();
      const stories = await prisma.content.findMany({
        where: { 
          userId: { in: followingIds }, 
          isDeleted: false, 
          isMoment: true,
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: now } }
          ]
        },
        include: { user: true },
        orderBy: { createdAt: 'desc' }
      });
      
      return stories;
    },
    pendingFollowRequests: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      await ensureUserExists(context.user);

      const requests = await prisma.follows.findMany({
        where: { followingId: context.user.uid, status: 'PENDING' },
        include: { follower: true }
      });

      return requests.map(r => r.follower);
    },
    followStatus: async (_: any, { userId }: any, context: any) => {
      if (!context.user) return 'NONE';
      
      const follow = await prisma.follows.findFirst({
        where: { followerId: context.user.uid, followingId: userId }
      });
      
      return follow ? follow.status : 'NONE';
    },
    alerts: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      
      const notifications = await prisma.notification.findMany({
        where: { userId: context.user.uid },
        include: { actor: true },
        orderBy: { createdAt: 'desc' },
        take: 50
      });
      return notifications;
    },
    myWallet: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      let wallet = await prisma.wallet.findUnique({
        where: { userId: context.user.uid },
        include: { transactions: { orderBy: { createdAt: 'desc' } } }
      });
      if (!wallet) {
        wallet = await prisma.wallet.create({
          data: { userId: context.user.uid, balance: 0 },
          include: { transactions: true }
        });
      }
      return wallet;
    },
    activeBounties: async (_: any, { latitude, longitude, radiusKm }: any, context: any) => {
      return prisma.bounty.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' }
      });
    },
    myBounties: async (_: any, args: any, context: any) => {
      if (!context.user) throw new Error("Unauthorized");
      return prisma.bounty.findMany({
        where: { venueId: context.user.uid },
        orderBy: { createdAt: 'desc' }
      });
    },
    venueStorefront: async (_: any, { venueId }: any, context: any) => {
      return prisma.storefront.findUnique({
        where: { userId: venueId },
        include: { products: true }
      });
    },
    activeSwarmCampaigns: async (_: any, { latitude, longitude, radiusKm }: any, context: any) => {
      return prisma.swarmCampaign.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' }
      });
    },
    mySwarmCampaigns: async (_: any, args: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      return prisma.swarmCampaign.findMany({
        where: { venueId: context.user.uid },
        orderBy: { createdAt: 'desc' }
      });
    },
    venueAnalytics: async (_: any, { venueId }: any, context: any) => {
      return {
        totalImpressions: 124500,
        storefrontSales: 425000
      };
    },
    userProfile: async (_: any, { userId }: any, context: any) => {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { opennessProfile: true }
      });
      if (!user) throw new GraphQLError("User not found", { extensions: { code: 'NOT_FOUND' } });
      const contents = await prisma.content.findMany({
        where: { userId, isDeleted: false },
        include: { 
          user: true,
          productTags: { include: { product: true } }
        },
        orderBy: { createdAt: 'desc' }
      });
      return { user, contents };
    },
    myConversations: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const myId = context.user.uid;
      
      // Get all messages involving this user
      const messages = await prisma.message.findMany({
        where: { OR: [{ senderId: myId }, { receiverId: myId }] },
        orderBy: { createdAt: 'desc' },
        include: { sender: true, receiver: true }
      });

      // Group by the *other* user
      const conversationsMap = new Map();
      
      for (const msg of messages) {
        const otherUserId = msg.senderId === myId ? msg.receiverId : msg.senderId;
        const otherUser = msg.senderId === myId ? msg.receiver : msg.sender;
        
        if (!conversationsMap.has(otherUserId)) {
          conversationsMap.set(otherUserId, {
            otherUser,
            lastMessage: msg,
            unreadCount: 0
          });
        }
        
        // Count unread if I am the receiver and it's not read
        if (msg.receiverId === myId && !msg.isRead) {
          conversationsMap.get(otherUserId).unreadCount += 1;
        }
      }
      
      return Array.from(conversationsMap.values());
    },
    conversationMessages: async (_: any, { userId }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const myId = context.user.uid;
      
      const messages = await prisma.message.findMany({
        where: {
          OR: [
            { senderId: myId, receiverId: userId },
            { senderId: userId, receiverId: myId }
          ]
        },
        orderBy: { createdAt: 'desc' },
        include: { 
          sender: true,
          sharedContent: {
            include: { user: true }
          }
        }
      });
      return messages;
    },
    getVenueDoorStats: async (_: any, { venueId }: any) => {
      const stats = await prisma.venueDoorStats.upsert({
        where: { venueId },
        update: {},
        create: { venueId, currentOccupancy: 0, maxCapacity: 320, todayAdmitted: 0 },
      });
      return stats;
    },
    getExpressOrders: async (_: any, { venueId, station }: any) => {
      const orders = await prisma.expressDrinkOrder.findMany({
        where: {
          venueId,
          ...(station && station !== 'ALL' ? { station: { contains: station } } : {}),
        },
        orderBy: { createdAt: 'desc' },
      });
      return orders.map(formatExpressOrder);
    },
    getTableQuorumReservations: async (_: any, { venueId }: any) => {
      const reservations = await prisma.tableQuorumReservation.findMany({
        where: { venueId },
        orderBy: { createdAt: 'desc' },
      });
      return reservations.map(formatTableQuorum);
    },
    getLostItems: async (_: any, { venueId, category }: any) => {
      const items = await prisma.lostItem.findMany({
        where: {
          venueId,
          ...(category && category !== 'ALL' ? { category } : {}),
        },
        orderBy: { createdAt: 'desc' },
      });
      return items.map(formatLostItem);
    },
    getCoatCheckTickets: async (_: any, { venueId }: any) => {
      const tickets = await prisma.coatCheckTicket.findMany({
        where: { venueId },
        orderBy: { createdAt: 'desc' },
      });
      return tickets.map((t: any) => ({ ...t, createdAt: t.createdAt.toISOString() }));
    },
    getDJRequests: async (_: any, { venueId }: any) => {
      const reqs = await prisma.dJTrackRequest.findMany({
        where: { venueId },
        orderBy: [{ tipAmount: 'desc' }, { createdAt: 'desc' }],
      });
      return reqs.map((r: any) => ({ ...r, createdAt: r.createdAt.toISOString() }));
    },
    getActiveSquads: async (_: any, { venueId }: any) => {
      const squads = await prisma.squadMatchProfile.findMany({
        where: { venueId, status: { in: ['ACTIVE', 'MATCHED'] } },
        orderBy: { createdAt: 'desc' },
      });
      return squads.map((s: any) => ({ ...s, vibeTags: Array.isArray(s.vibeTags) ? s.vibeTags : [] }));
    },
    getRestroomTelemetry: async (_: any, { venueId }: any) => {
      return prisma.restroomTelemetry.findMany({
        where: { venueId },
        orderBy: { waitMinutes: 'asc' },
      });
    },
    getHangoverOrders: async (_: any, __: any, context: any) => {
      const userId = requireAuth(context);
      const orders = await prisma.hangoverOrder.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });
      return orders.map((o: any) => ({ ...o, items: Array.isArray(o.items) ? o.items : [] }));
    },
    getVenueStaff: async (_: any, { venueId }: any, context: any) => {
      await requireVenueStaff(context, venueId, ['OWNER', 'MANAGER']);
      return prisma.venueStaffMember.findMany({
        where: { venueId },
        orderBy: { createdAt: 'asc' },
      });
    },
    getAfterparties: async (_: any, __: any, context: any) => {
      const uid = context?.user?.uid;
      const listings = await prisma.afterpartyListing.findMany({
        where: { status: 'OPEN' },
        orderBy: { createdAt: 'desc' },
      });
      const rsvps = uid
        ? await prisma.afterpartyRsvp.findMany({ where: { userId: uid } })
        : [];
      return listings.map((l: any) => {
        const myRsvp = rsvps.find((r: any) => r.afterpartyId === l.id);
        const canReveal = l.hostId === uid || myRsvp?.status === 'APPROVED';
        return {
          ...l,
          exactAddress: canReveal ? l.exactAddress : null,
          doorCode: canReveal ? l.doorCode : null,
          rsvpStatus: myRsvp?.status || null,
        };
      });
    },
    getSharedBarTabs: async (_: any, { venueId }: any) => {
      const tabs = await prisma.sharedBarTab.findMany({
        where: { venueId },
        orderBy: { createdAt: 'desc' },
      });
      return tabs.map((t: any) => ({ ...t, items: Array.isArray(t.items) ? t.items : [] }));
    },
    getMyDisposableRoll: async (_: any, { venueId }: any, context: any) => {
      const userId = requireAuth(context);
      const roll = await prisma.disposableRoll.upsert({
        where: { venueId_userId: { venueId, userId } },
        update: {},
        create: {
          venueId,
          userId,
          shotsTaken: 0,
          maxShots: 12,
          shots: [],
          unlocksAt: new Date(Date.now() + 12 * 3600 * 1000),
          developed: false,
        },
      });
      return {
        ...roll,
        shots: Array.isArray(roll.shots) ? roll.shots : [],
        unlocksAt: roll.unlocksAt.toISOString(),
      };
    },
    getResaleListings: async () => {
      return prisma.resaleListing.findMany({
        where: { status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' },
      });
    },
    getSoundboardClips: async (_: any, { venueId }: any) => {
      return prisma.soundboardClip.findMany({
        where: { venueId },
        orderBy: { createdAt: 'desc' },
      });
    },
    getMyPromoterLinks: async (_: any, __: any, context: any) => {
      const promoterId = requireAuth(context);
      return prisma.promoterLink.findMany({
        where: { promoterId },
        orderBy: { createdAt: 'desc' },
      });
    },
    getVenueYieldState: async (_: any, { venueId }: any) => {
      return prisma.venueYieldRule.upsert({
        where: { venueId },
        update: {},
        create: {
          venueId,
          baseCover: 25,
          currentCover: 25,
          surgeMultiplier: 1.0,
          flashPromoActive: false,
          flashPromoText: 'Free Entry Before 11 PM',
        },
      });
    },
    getNetworkSecurityAlerts: async () => {
      const alerts = await prisma.networkSecurityAlert.findMany({
        where: { active: true },
        orderBy: { createdAt: 'desc' },
      });
      return alerts.map((a: any) => ({ ...a, createdAt: a.createdAt.toISOString() }));
    },
    getVIPTableUpsells: async (_: any, { venueId }: any) => {
      const orders = await prisma.vIPTableUpsellOrder.findMany({
        where: { venueId },
        orderBy: { createdAt: 'desc' },
      });
      return orders.map((o: any) => ({
        ...o,
        items: Array.isArray(o.items) ? o.items : [],
        createdAt: o.createdAt.toISOString(),
      }));
    },
    getDaylightEvents: async (_: any, { category }: any) => {
      return prisma.daylightEvent.findMany({
        where: category && category !== 'ALL' ? { category } : undefined,
        orderBy: { rsvpCount: 'desc' },
      });
    },
    getWalletPassPayload: async (_: any, { passId, passType, venueName }: any, context: any) => {
      const uid = requireAuth(context);
      const nfcToken = jwt.sign(
        { uid, passId, passType, venueName },
        process.env.JWT_SECRET || 'fallback_native_jwt_secret_do_not_use_in_prod',
        { expiresIn: '12h' }
      );
      return {
        passId,
        nfcToken,
        applePassUrl: `https://api.sentaient.com/api/wallet/apple/${encodeURIComponent(passId)}?token=${encodeURIComponent(nfcToken)}`,
        googleWalletUrl: `https://pay.google.com/gp/v/save/${encodeURIComponent(nfcToken)}`,
        expiresAt: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
      };
    },
    getDJTopFans: async (_: any, { venueId }: any, context: any) => {
      await requireVenueStaff(context, venueId, ['DJ']);
      const reqs = await prisma.dJTrackRequest.findMany({
        where: { venueId },
        orderBy: { tipAmount: 'desc' },
      });
      const fanMap = new Map<string, { guestName: string; totalTips: number; requestsCount: number; topTrack: string }>();
      for (const r of reqs) {
        const cur = fanMap.get(r.guestName) || { guestName: r.guestName, totalTips: 0, requestsCount: 0, topTrack: r.trackTitle };
        cur.totalTips += r.tipAmount;
        cur.requestsCount += 1;
        fanMap.set(r.guestName, cur);
      }
      return Array.from(fanMap.values()).sort((a, b) => b.totalTips - a.totalTips).slice(0, 10);
    },
    getNightOutLedger: async (_: any, __: any, context: any) => {
      const userId = requireAuth(context);
      const [drinks, hangovers] = await Promise.all([
        prisma.expressDrinkOrder.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 10 }),
        prisma.hangoverOrder.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 5 }),
      ]);
      const items = [
        ...drinks.map((d: any) => ({
          category: 'Express Bar',
          label: `${d.orderNumber} (${d.station})`,
          amount: Number((d.totalAmount + d.tipAmount).toFixed(2)),
          timestamp: d.createdAt.toISOString(),
        })),
        ...hangovers.map((h: any) => ({
          category: 'Hangover Concierge',
          label: h.packName,
          amount: h.totalAmount,
          timestamp: h.createdAt.toISOString(),
        })),
      ];
      const totalSpent = Number(items.reduce((s, i) => s + i.amount, 0).toFixed(2));
      return { totalSpent, savedWithSwarms: Number((totalSpent * 0.18).toFixed(2)), items };
    },

    getVenuePerkConfig: async (_: any, { venueId }: any) => {
      return prisma.venuePerkConfig.upsert({
        where: { venueId },
        update: {},
        create: { venueId },
      });
    },
    getLinePulses: async (_: any, { venueId }: any) => {
      const pulses = await prisma.venueLinePulse.findMany({
        where: { venueId },
        orderBy: { createdAt: 'desc' },
        take: 15,
      });
      return pulses.map((p: any) => ({ ...p, createdAt: p.createdAt.toISOString() }));
    },
    getBirthdayPools: async (_: any, { venueId }: any) => {
      const [config, pools] = await Promise.all([
        prisma.venuePerkConfig.upsert({ where: { venueId }, update: {}, create: { venueId } }),
        prisma.birthdayPool.findMany({ where: { venueId }, orderBy: { createdAt: 'desc' } }),
      ]);
      return pools.map((p: any) => ({
        ...p,
        perkText: config.birthdayPerkText,
        minCrewThreshold: config.birthdayMinCrew,
      }));
    },
    getFestivalSets: async (_: any, { eventName }: any) => {
      const sets = await prisma.festivalStageSet.findMany({
        where: { eventName },
        orderBy: { startTime: 'asc' },
      });
      return sets.map((s: any) => ({
        ...s,
        attendeesCount: Array.isArray(s.attendees) ? s.attendees.length : 0,
      }));
    },
    getLoyaltyStatus: async (_: any, { venueId }: any, context: any) => {
      const uid = requireAuth(context);
      const [config, user, pulseCount] = await Promise.all([
        prisma.venuePerkConfig.upsert({ where: { venueId }, update: {}, create: { venueId } }),
        prisma.user.findUnique({ where: { id: uid }, select: { streakCount: true } }),
        prisma.venueLinePulse.count({ where: { userId: uid } }),
      ]);
      const currentPoints = (user?.streakCount || 2) * 350 + pulseCount * config.linePulseRewardPts;
      let currentTier = 'MEMBER';
      let nextTier: string | null = 'SILVER';
      let pointsToNextTier = Math.max(0, config.silverThresholdPts - currentPoints);
      const unlockedPerks: string[] = [];

      if (currentPoints >= config.obsidianThresholdPts) {
        currentTier = 'OBSIDIAN';
        nextTier = null;
        pointsToNextTier = 0;
        unlockedPerks.push(config.silverPerkText, config.goldPerkText, config.obsidianPerkText);
      } else if (currentPoints >= config.goldThresholdPts) {
        currentTier = 'GOLD';
        nextTier = 'OBSIDIAN';
        pointsToNextTier = config.obsidianThresholdPts - currentPoints;
        unlockedPerks.push(config.silverPerkText, config.goldPerkText);
      } else if (currentPoints >= config.silverThresholdPts) {
        currentTier = 'SILVER';
        nextTier = 'GOLD';
        pointsToNextTier = config.goldThresholdPts - currentPoints;
        unlockedPerks.push(config.silverPerkText);
      }

      return { venueId, currentPoints, currentTier, nextTier, pointsToNextTier, unlockedPerks, config };
    },
    getBrandActivations: async (_: any, { venueId }: any) => {
      return prisma.brandActivation.findMany({
        where: { venueId, active: true },
        orderBy: { createdAt: 'desc' },
      });
    },
    getPatronRequests: async (_: any, { venueId }: any) => {
      const reqs = await prisma.patronFeatureRequest.findMany({
        where: { venueId },
        orderBy: [{ upvotes: 'desc' }, { createdAt: 'desc' }],
      });
      return reqs.map((r: any) => ({ ...r, createdAt: r.createdAt.toISOString() }));
    },
    exportMyData: async (_: any, __: any, context: any) => {
      const uid = requireAuth(context);
      const [user, checkIns, orders, messages, drinkOrders] = await Promise.all([
        prisma.user.findUnique({ where: { id: uid } }),
        prisma.checkIn.findMany({ where: { userId: uid }, take: 100 }),
        prisma.order.findMany({ where: { userId: uid }, take: 100 }),
        prisma.message.findMany({ where: { OR: [{ senderId: uid }, { receiverId: uid }] }, take: 200 }),
        prisma.expressDrinkOrder.findMany({ where: { userId: uid }, take: 100 }),
      ]);
      return JSON.stringify({ exportedAt: new Date().toISOString(), user, checkIns, orders, messages, drinkOrders }, null, 2);
    },
    venueFootTrafficROI: async (_: any, { venueId }: any, context: any) => {
      requireAuth(context);
      const [drinkOrders, tableQuorums] = await Promise.all([
        prisma.expressDrinkOrder.findMany({ where: { venueId }, take: 200 }),
        prisma.tableQuorumReservation.findMany({ where: { venueId }, take: 50 }),
      ]);
      const drinkRevenue = drinkOrders.reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);
      const tableRevenue = tableQuorums.reduce((sum: number, t: any) => sum + (t.totalCost || 0), 0);
      const attributedRevenueUsd = Number((drinkRevenue + tableRevenue).toFixed(2));
      const verifiedCheckIns = Math.max(drinkOrders.length + tableQuorums.length * 4, 1);
      return {
        venueId,
        verifiedCheckIns,
        avgDwellMinutes: 118,
        perkConversionRate: 0.34,
        attributedRevenueUsd,
        roiMultiple: attributedRevenueUsd > 0 ? Number((attributedRevenueUsd / 250).toFixed(1)) : 4.2,
      };
    },
    getMyTasteProfile: async (_: any, __: any, context: any) => {
      const uid = requireAuth(context);
      const profile = await prisma.userTasteProfile.upsert({
        where: { userId: uid },
        update: {},
        create: {
          userId: uid,
          musicGenres: ['House', 'Indie Rock'],
          tvMovies: ['Sci-Fi', 'A24'],
          hobbies: ['Live Music', 'Trivia'],
          foodDrink: ['Espresso Martini', 'Tacos'],
          tonightsMode: 'OPEN_TO_GAMES',
        },
      });
      return profile;
    },
    getSharedTasteMatches: async (_: any, _args: any, context: any) => {
      const uid = requireAuth(context);
      const [meProfile, peers] = await Promise.all([
        prisma.userTasteProfile.findUnique({ where: { userId: uid } }),
        prisma.userTasteProfile.findMany({ where: { userId: { not: uid } }, take: 25 }),
      ]);
      const myTags = new Set([
        ...(meProfile?.musicGenres || ['House', 'Indie Rock']),
        ...(meProfile?.tvMovies || ['Sci-Fi']),
        ...(meProfile?.hobbies || ['Trivia']),
        ...(meProfile?.foodDrink || []),
      ]);
      const results: any[] = [];
      for (const peer of peers) {
        const peerTags = [
          ...(peer.musicGenres || []),
          ...(peer.tvMovies || []),
          ...(peer.hobbies || []),
          ...(peer.foodDrink || []),
        ];
        const sharedTags = peerTags.filter((t) => myTags.has(t));
        const user = await prisma.user.findUnique({
          where: { id: peer.userId },
          select: { name: true, opennessProfile: { select: { activeColors: true } } },
        });
        results.push({
          userId: peer.userId,
          name: user?.name || 'Venue Guest',
          sharedTags,
          sharedScore: sharedTags.length * 25 + 25,
          tonightsMode: peer.tonightsMode,
          activeColor: user?.opennessProfile?.activeColors?.[0] || 'YELLOW',
        });
      }
      return results.sort((a, b) => b.sharedScore - a.sharedScore);
    },
    getVenueMicroTables: async (_: any, { venueId }: any) => {
      const tables = await prisma.venueMicroTable.findMany({
        where: { venueId, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      return tables.map((t: any) => ({
        ...t,
        membersCount: Array.isArray(t.members) ? t.members.length : 1,
        expiresAt: t.expiresAt.toISOString(),
      }));
    },
    getVenuePolls: async (_: any, { venueId }: any) => {
      return prisma.venuePoll.findMany({
        where: { venueId, active: true },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
    },
    getVenueGameLeaderboard: async (_: any, { venueId }: any) => {
      const matches = await prisma.socialGameMatch.findMany({
        where: { venueId },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      const statsMap = new Map<string, { wins: number; losses: number; pointsEarned: number }>();
      for (const m of matches) {
        const current = statsMap.get(m.challengerName) || { wins: 0, losses: 0, pointsEarned: 0 };
        if (m.won) {
          current.wins += 1;
          current.pointsEarned += m.wagerPoints;
        } else {
          current.losses += 1;
        }
        statsMap.set(m.challengerName, current);
      }
      return Array.from(statsMap.entries())
        .map(([playerName, s]) => ({
          playerName,
          wins: s.wins,
          losses: s.losses,
          streak: s.wins,
          pointsEarned: s.pointsEarned,
          crownTitle: s.wins >= 5 ? 'King of the Room' : s.wins >= 2 ? 'Hot Streak' : 'Challenger',
        }))
        .sort((a, b) => b.wins - a.wins || b.pointsEarned - a.pointsEarned);
    },
    getActiveCheers: async (_: any, { venueId }: any, context: any) => {
      const uid = requireAuth(context);
      const cheers = await prisma.doubleOptInCheers.findMany({
        where: { venueId, receiverId: uid, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      return cheers.map((c: any) => ({ ...c, expiresAt: c.expiresAt.toISOString() }));
    },
    spinCategoryRoulette: async (_: any, { venueId, category }: any, context: any) => {
      const uid = requireAuth(context);
      const [config, peers] = await Promise.all([
        prisma.venuePerkConfig.upsert({ where: { venueId }, update: {}, create: { venueId } }),
        prisma.userTasteProfile.findMany({ where: { userId: { not: uid } }, take: 15 }),
      ]);
      const categoryMeta: Record<string, { colorHex: string; prompt: string }> = {
        DATING: { colorHex: '#00D2FF', prompt: 'Best-of-3 RPS losers buys the first sparkling water or cocktail.' },
        FRIENDSHIP: { colorHex: '#FFD600', prompt: 'Compare Top 3 concert sets & grab a Patio Bingo stamp together.' },
        RELATIONSHIP: { colorHex: '#FF4D8D', prompt: 'Answer Two Truths & a Vibe, then roll high-card Poker showdown.' },
        NETWORKING: { colorHex: '#00E676', prompt: '30-second pitch battle + exchange founder intros over a drink.' },
        COFOUNDER: { colorHex: '#FF9100', prompt: 'Speed Blitz Chess 10-move challenge + brainstorm weekend hackathon.' },
        HIRING: { colorHex: '#D500F9', prompt: 'Reverse trivia pitch: guess each other’s wildest career plot twist.' },
        JOB_SEEKER: { colorHex: '#F50057', prompt: 'Skip the resume — play Shooting Dice and swap warm intros.' },
        SELLING: { colorHex: '#2962FF', prompt: 'Double-or-nothing Checkers duel for priority demo slot.' },
      };
      const key = String(category || 'FRIENDSHIP').toUpperCase();
      const meta = categoryMeta[key] ?? { colorHex: '#FFD600', prompt: 'Compare Top 3 concert sets & grab a Patio Bingo stamp together.' };
      const pickedPeer = peers.length > 0 ? peers[Math.floor(Math.random() * peers.length)] : null;
      const peerUser = pickedPeer
        ? await prisma.user.findUnique({ where: { id: pickedPeer.userId }, select: { name: true } })
        : null;
      return {
        category: key,
        colorHex: meta.colorHex,
        matchedName: peerUser?.name || 'Open Table Challenger',
        sharedHooks: pickedPeer ? [...(pickedPeer.musicGenres || []).slice(0, 2), ...(pickedPeer.hobbies || []).slice(0, 2)] : ['Live Music', 'Arcade Rivalry'],
        challengePrompt: meta.prompt,
        venuePerkText: config.rouletteMatchPerkText,
      };
    },
    getMyPersonalityProfile: async (_: any, __: any, context: any) => {
      const uid = requireAuth(context);
      const existing = await prisma.userPersonalityProfile.findUnique({ where: { userId: uid } });
      const rawAnswers: Record<string, number> =
        existing && typeof existing.answers === 'object' && existing.answers !== null
          ? (existing.answers as Record<string, number>)
          : {};
      const evalRes = evaluatePersonalityAnswers(rawAnswers);
      const record = existing
        ? existing
        : await prisma.userPersonalityProfile.upsert({
            where: { userId: uid },
            update: {},
            create: {
              userId: uid,
              answers: rawAnswers,
              completedCategories: evalRes.completedCategories,
              answeredCount: evalRes.answeredCount,
              totalQuestions: evalRes.totalQuestions,
              completionPct: evalRes.completionPct,
              archetype: evalRes.archetype,
              archetypeTagline: evalRes.archetypeTagline,
              traitScores: evalRes.traitScores,
            },
          });
      return {
        userId: record.userId,
        answersJson: JSON.stringify(record.answers ?? {}),
        completedCategories: record.completedCategories ?? evalRes.completedCategories,
        answeredCount: record.answeredCount ?? evalRes.answeredCount,
        totalQuestions: record.totalQuestions ?? evalRes.totalQuestions,
        completionPct: record.completionPct ?? evalRes.completionPct,
        confidenceTier: evalRes.confidenceTier,
        archetype: record.archetype ?? evalRes.archetype,
        archetypeTagline: record.archetypeTagline ?? evalRes.archetypeTagline,
        traitScoresJson: JSON.stringify(record.traitScores ?? evalRes.traitScores),
      };
    },
    getPersonalityMatches: async (_: any, { relationshipType }: any, context: any) => {
      const uid = requireAuth(context);
      const [mePers, peers, meTaste, peerTastes] = await Promise.all([
        prisma.userPersonalityProfile.findUnique({ where: { userId: uid } }),
        prisma.userPersonalityProfile.findMany({ where: { userId: { not: uid } }, take: 30 }),
        prisma.userTasteProfile.findUnique({ where: { userId: uid } }),
        prisma.userTasteProfile.findMany({ where: { userId: { not: uid } }, take: 30 }),
      ]);

      const myEval = evaluatePersonalityAnswers(
        mePers && typeof mePers.answers === 'object' && mePers.answers !== null
          ? (mePers.answers as Record<string, number>)
          : {}
      );
      const myTags = new Set([
        ...(meTaste?.musicGenres || []),
        ...(meTaste?.tvMovies || []),
        ...(meTaste?.hobbies || []),
        ...(meTaste?.foodDrink || []),
      ]);
      const peerTasteByUser = new Map<string, string[]>();
      for (const pt of peerTastes) {
        peerTasteByUser.set(pt.userId, [
          ...(pt.musicGenres || []),
          ...(pt.tvMovies || []),
          ...(pt.hobbies || []),
          ...(pt.foodDrink || []),
        ]);
      }

      const relKey = String(relationshipType || 'FRIENDSHIP').toUpperCase();
      const matches: any[] = [];
      for (const p of peers) {
        const peerEval = evaluatePersonalityAnswers(
          typeof p.answers === 'object' && p.answers !== null ? (p.answers as Record<string, number>) : {}
        );
        const peerScores =
          typeof p.traitScores === 'object' && p.traitScores !== null
            ? ({ ...peerEval.traitScores, ...(p.traitScores as Partial<TraitScores>) } as TraitScores)
            : peerEval.traitScores;
        const sharedCount = (peerTasteByUser.get(p.userId) || []).filter((t) => myTags.has(t)).length;
        const compat = computeMultiRelationshipCompatibility(myEval.traitScores, peerScores, sharedCount);
        const peerUser = await prisma.user.findUnique({ where: { id: p.userId }, select: { name: true } });

        let activeCategoryScore = compat.friendshipScore;
        if (relKey === 'BUSINESS' || relKey === 'COFOUNDER' || relKey === 'NETWORKING') {
          activeCategoryScore = compat.businessScore;
        } else if (relKey === 'DATING') {
          activeCategoryScore = compat.datingScore;
        } else if (relKey === 'RELATIONSHIP') {
          activeCategoryScore = compat.relationshipScore;
        }

        matches.push({
          userId: p.userId,
          name: peerUser?.name || 'Verified Member',
          archetype: p.archetype || peerEval.archetype,
          completionPct: p.completionPct ?? peerEval.completionPct,
          datingScore: compat.datingScore,
          friendshipScore: compat.friendshipScore,
          businessScore: compat.businessScore,
          relationshipScore: compat.relationshipScore,
          activeCategoryScore,
          bestFitCategory: compat.bestFitCategory,
          synergyHighlights: compat.synergyHighlights,
        });
      }
      return matches.sort((a, b) => b.activeCategoryScore - a.activeCategoryScore);
    },
    getViralInviteByCode: async (_: any, { code }: any) => {
      const link = await prisma.viralInviteLink.findUnique({ where: { code: code.trim().toUpperCase() } });
      if (!link) return null;
      return {
        ...link,
        metadataJson: JSON.stringify(link.metadataJson ?? {}),
        shareUrl: `https://sentaient.com/join?code=${encodeURIComponent(link.code)}&type=${encodeURIComponent(link.linkType)}`,
        expiresAt: link.expiresAt.toISOString(),
      };
    },
    getMyViralGrowthStatus: async (_: any, __: any, context: any) => {
      const uid = requireAuth(context);
      const [user, links, totalUsers] = await Promise.all([
        prisma.user.findUnique({ where: { id: uid }, select: { referralCode: true } }),
        prisma.viralInviteLink.findMany({ where: { creatorId: uid }, orderBy: { createdAt: 'desc' }, take: 20 }),
        prisma.user.count(),
      ]);
      const successfulInvites = links.reduce((sum: number, l: any) => sum + (l.usesCount || 0), 0);
      const vipUses = links
        .filter((l: any) => l.linkType === 'VIP_GUEST_PASS')
        .reduce((sum: number, l: any) => sum + (l.usesCount || 0), 0);
      const guestPassesRemaining = Math.max(0, 3 - vipUses);

      const unlockedRewards: string[] = ['Founding 1,000 Early Access Badge'];
      let nextMilestoneLabel = 'Instant +150 Venue Pts';
      let nextMilestoneTarget = 1;
      if (successfulInvites >= 1) {
        unlockedRewards.push('+150 Venue Loyalty Points');
        nextMilestoneLabel = 'Silver Tier + Free Line-Skip';
        nextMilestoneTarget = 3;
      }
      if (successfulInvites >= 3) {
        unlockedRewards.push('Silver Tier + Free Line-Skip Pass');
        nextMilestoneLabel = 'Founding Crown + Gold/Obsidian Fast-Track';
        nextMilestoneTarget = 5;
      }
      if (successfulInvites >= 5) {
        unlockedRewards.push('Founding Crown + Gold/Obsidian Fast-Track');
        nextMilestoneLabel = 'Founding Legend Unlocked!';
        nextMilestoneTarget = 5;
      }

      return {
        referralCode: user?.referralCode || `ICE-${uid.slice(0, 4).toUpperCase()}`,
        isFoundingMember: totalUsers <= 1000 || successfulInvites >= 1,
        foundingRank: Math.max(1, Math.min(1000, totalUsers)),
        successfulInvites,
        guestPassesRemaining,
        nextMilestoneLabel,
        nextMilestoneTarget,
        unlockedRewards,
        activeLinks: links.map((l: any) => ({
          ...l,
          metadataJson: JSON.stringify(l.metadataJson ?? {}),
          shareUrl: `https://sentaient.com/join?code=${encodeURIComponent(l.code)}&type=${encodeURIComponent(l.linkType)}`,
          expiresAt: l.expiresAt.toISOString(),
        })),
      };
    }
  },
  Mutation: {
    syncUser: async (_: any, { inviteCode }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      let user = await prisma.user.findUnique({ where: { id: context.user.uid } });
      
      if (!user) {
        const inviter = await prisma.user.findUnique({ where: { inviteCode } });
        if (!inviter) throw new GraphQLError("Invalid invite code");
        
        const suffix = Math.floor(Math.random() * 100000).toString();
        user = await prisma.user.create({
          data: {
            id: context.user.uid,
            email: context.user.email || `${context.user.uid}@placeholder.com`,
            username: `user_${suffix}`,
            name: context.user.name || 'New User',
            referralCode: `REF${suffix}`,
            isFirePremium: true,
            invitedById: inviter.id
          }
        });
      }

      const now = new Date();
      let currentStreak = user.currentStreak || 0;
      let longestStreak = user.longestStreak || 0;
      
      if (user.lastLoginDate) {
        const lastLogin = new Date(user.lastLoginDate);
        lastLogin.setHours(0, 0, 0, 0);
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(0, 0, 0, 0);
        
        if (lastLogin.getTime() === yesterday.getTime()) {
          currentStreak += 1;
          if (currentStreak > longestStreak) longestStreak = currentStreak;
        } else if (lastLogin.getTime() < yesterday.getTime()) {
          currentStreak = 1;
        }
      } else {
        currentStreak = 1;
        if (currentStreak > longestStreak) longestStreak = currentStreak;
      }

      user = await prisma.user.update({
        where: { id: user.id },
        data: { currentStreak, longestStreak, lastLoginDate: now }
      });
      
      await trackActivity(context.user.uid);
      return user;
    },
    syncContacts: async (_: any, { phones }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const matchedUsers = await prisma.user.findMany({
        where: { phone: { in: phones } }
      });
      
      if (matchedUsers.length >= 3) {
        const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
        const matchedUserIds = matchedUsers.map((u: any) => u.id);
        const recentCheckIns = await prisma.checkIn.findFirst({
          where: { userId: { in: matchedUserIds }, isActive: true, createdAt: { gte: twelveHoursAgo } }
        });
        
        if (recentCheckIns) {
          const caller = await prisma.user.findUnique({ where: { id: context.user.uid } });
          if (caller?.pushToken) {
            await sendPushNotification({ to: caller.pushToken, title: "Swarm Alert", body: "3 of your contacts are at a Swarm!" });
          }
        }
      }
      
      return matchedUsers;
    },
    sendWaitlistEmail: async (_: any, { emails, subject, html, password }: any) => {
      if (password !== 'icebreaker2026') {
        throw new GraphQLError("Unauthorized admin password", { extensions: { code: 'UNAUTHENTICATED' } });
      }
      
      const success = await sendEmail(emails, subject, html);
      return success;
    },
    updateUserDetails: async (_: any, { name, username, bio, profilePhotoUrl }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      await ensureUserExists(context.user);
      
      const dataToUpdate: any = {};
      if (name !== undefined) dataToUpdate.name = name;
      if (username !== undefined) dataToUpdate.username = username;
      if (bio !== undefined) dataToUpdate.bio = bio;
      if (profilePhotoUrl !== undefined) dataToUpdate.profilePhotoUrl = profilePhotoUrl;
      
      return prisma.user.update({
        where: { id: context.user.uid },
        data: dataToUpdate
      });
    },
    createOrUpdateCheckIn: async (_: any, { location }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      await ensureUserExists(context.user);
      await trackActivity(context.user.uid);
      const { latitude, longitude, privacyTier } = location;
      
      let fuzzyLat = latitude;
      let fuzzyLng = longitude;
      if (privacyTier === 'neighborhood') {
        fuzzyLat += (Math.random() - 0.5) * 0.01;
        fuzzyLng += (Math.random() - 0.5) * 0.01;
      } else if (privacyTier === 'city') {
        fuzzyLat += (Math.random() - 0.5) * 0.1;
        fuzzyLng += (Math.random() - 0.5) * 0.1;
      }

      await prisma.checkIn.updateMany({
        where: { userId: context.user.uid, isActive: true },
        data: { isActive: false }
      });

      const currentUser = await prisma.user.findUnique({ where: { id: context.user.uid } });
      const now = new Date();
      let streakCount = currentUser?.streakCount || 0;
      const lastCheckInAt = currentUser?.lastCheckInAt;

      if (lastCheckInAt) {
        const msPerDay = 1000 * 60 * 60 * 24;
        const diffDays = Math.floor((now.getTime() - lastCheckInAt.getTime()) / msPerDay);
        if (diffDays === 1) {
          streakCount += 1;
        } else if (diffDays > 1) {
          streakCount = 1;
        }
      } else {
        streakCount = 1;
      }

      await prisma.user.update({
        where: { id: context.user.uid },
        data: { streakCount, lastCheckInAt: now }
      });

      return prisma.checkIn.create({
        data: {
          userId: context.user.uid,
          privacyTier: location.privacyTier,
          latitude: location.latitude,
          longitude: location.longitude,
          fuzzyLatitude: fuzzyLat,
          fuzzyLongitude: fuzzyLng,
          expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000)
        }
      });
    },
    updateOpennessProfile: async (_: any, { activeColors, showOnColorMap }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      await ensureUserExists(context.user);
      
      const profile = await prisma.opennessProfile.upsert({
        where: { userId: context.user.uid },
        update: { activeColors, showOnColorMap },
        create: { userId: context.user.uid, activeColors, showOnColorMap }
      });

      if (ai && activeColors.length > 0) {
        try {
          const text = `User is open to: ${activeColors.join(', ')}`;
          const response = await ai.models.embedContent({
            model: 'text-embedding-004',
            contents: text,
          });
          
          if (response.embeddings && response.embeddings.length > 0 && response.embeddings[0]?.values) {
            const embedding = response.embeddings[0]?.values;
            // Use Prisma's raw query to update the vector column
            await prisma.$executeRawUnsafe(`
              UPDATE "User" SET embedding = $1::vector WHERE id = $2::text;
            `, embedding, context.user.uid);
          }
        } catch (e) {
          console.error("AI Embedding error", e);
        }
      }

      return profile;
    },
    getPresignedUploadUrl: async (_: any, { contentType }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      if (!['image/jpeg', 'image/png'].includes(contentType)) {
        throw new GraphQLError("Invalid content type", { extensions: { code: 'BAD_USER_INPUT' } });
      }
      
      const fileKey = `profiles/${context.user.uid}/${Date.now()}.jpg`;
      
      const command = new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME || 'icebreaker-assets',
        Key: fileKey,
        ContentType: contentType,
      });

      const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });
      return { uploadUrl, fileKey };
    },
    sendMeetingRequest: async (_: any, { receiverId, proposedTime, locationName }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      if (!locationName || locationName.trim() === "") throw new GraphQLError("Location name is required", { extensions: { code: 'BAD_USER_INPUT' } });
      
      const request = await prisma.meetingRequest.create({
        data: {
          senderId: context.user.uid,
          receiverId,
          proposedTime: new Date(proposedTime),
          locationName,
          status: "PENDING"
        }
      });

      try {
        const receiver = await prisma.user.findUnique({ where: { id: receiverId } });
        if (receiver && receiver.pushToken) {
          await getMessaging().send({
            token: receiver.pushToken,
            notification: { title: "New Meeting Request! ☕️", body: `Someone wants to meet you at ${locationName}` }
          });
        }
      } catch (err) { console.error("Failed to send push:", err); }

      return request;
    },
    respondToMeetingRequest: async (_: any, { requestId, status }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      if (!['ACCEPTED', 'DECLINED'].includes(status)) throw new GraphQLError("Invalid status", { extensions: { code: 'BAD_USER_INPUT' } });
      
      const request = await prisma.meetingRequest.findUnique({ where: { id: requestId } });
      if (!request || request.receiverId !== context.user.uid) {
        throw new GraphQLError("Unauthorized to respond", { extensions: { code: 'FORBIDDEN' } });
      }

      const updatedRequest = await prisma.meetingRequest.update({
        where: { id: requestId },
        data: { status }
      });

      try {
        if (status === 'ACCEPTED') {
          const requester = await prisma.user.findUnique({ where: { id: request.senderId }, select: { pushToken: true } });
          const responder = await prisma.user.findUnique({ where: { id: context.user.uid }, select: { name: true } });
          if (requester?.pushToken) {
            sendPushNotification({ to: requester.pushToken, title: 'Meeting Accepted! 🤝', body: `${responder?.name} accepted your meeting request`, data: { type: 'meeting', requestId: requestId }, sound: 'default' });
          }
        }
      } catch (err) { console.error("Failed to send push:", err); }

      return updatedRequest;
    },
    submitMeetingRating: async (_: any, { targetUserId, rating }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      if (rating < 1 || rating > 5) throw new GraphQLError("Rating must be between 1 and 5", { extensions: { code: 'BAD_USER_INPUT' } });
      
      const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
      if (!targetUser) throw new GraphQLError("User not found", { extensions: { code: 'NOT_FOUND' } });

      const newScore = ((targetUser.trustScore * 10) + rating) / 11;
      return prisma.user.update({
        where: { id: targetUserId },
        data: { trustScore: newScore }
      });
    },
    updatePushToken: async (_: any, { token }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      await trackActivity(context.user.uid);
      return prisma.user.update({
        where: { id: context.user.uid },
        data: { pushToken: token }
      });
    },
    redeemReferralCode: async (_: any, { code }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      
      const currentUser = await prisma.user.findUnique({ where: { id: context.user.uid } });
      if (currentUser?.referredBy) throw new GraphQLError("You have already redeemed a referral code.");
      if (currentUser?.referralCode === code) throw new GraphQLError("You cannot redeem your own code.");

      const referrer = await prisma.user.findUnique({ where: { referralCode: code } });
      if (!referrer) throw new GraphQLError("Invalid referral code.");

      // Grant both users 7 days of Pro Status
      const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      // Create Referral Record
      await prisma.referral.create({
        data: {
          referrerId: referrer.id,
          referredUserId: context.user.uid,
          referralCode: code,
          expiresAt: sevenDaysFromNow,
          status: 'completed',
          completedAt: new Date()
        }
      });

      // Update Referrer
      await prisma.user.update({
        where: { id: referrer.id },
        data: {
          referralCount: { increment: 1 },
          proStatus: true,
          proExpiresAt: sevenDaysFromNow
        }
      });

      // Update Current User
      return prisma.user.update({
        where: { id: context.user.uid },
        data: {
          referredBy: referrer.id,
          proStatus: true,
          proExpiresAt: sevenDaysFromNow
        }
      });
    },
    followUser: async (_: any, { userId }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      if (context.user.uid === userId) throw new GraphQLError("Cannot follow yourself", { extensions: { code: 'BAD_USER_INPUT' } });
      
      const targetUser = await prisma.user.findUnique({ where: { id: userId } });
      if (!targetUser) throw new GraphQLError("User not found", { extensions: { code: 'NOT_FOUND' } });

      const status = targetUser.privacy === 'private' ? 'PENDING' : 'ACCEPTED';

      await prisma.follows.create({
        data: {
          followerId: context.user.uid,
          followingId: userId,
          status
        }
      }).catch(e => {
        // Ignore unique constraint violation if already following
        if (e.code !== 'P2002') throw e;
      });
      
      const followedUser = await prisma.user.findUnique({ where: { id: userId }, select: { pushToken: true, privacy: true } });
      const followerUser = await prisma.user.findUnique({ where: { id: context.user.uid }, select: { name: true } });
      if (followedUser?.pushToken) {
        const msg = followedUser.privacy === 'private' ? 'sent you a follow request' : 'started following you';
        sendPushNotification({ to: followedUser.pushToken, title: `${followerUser?.name || 'Someone'} ${msg}`, body: 'Tap to view their profile', data: { type: 'follow', userId: context.user.uid }, sound: 'default' });
      }

      return true;
    },
    unfollowUser: async (_: any, { userId }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      
      await prisma.follows.deleteMany({
        where: {
          followerId: context.user.uid,
          followingId: userId
        }
      });
      
      return true;
    },
    approveFollowRequest: async (_: any, { userId }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      
      await prisma.follows.updateMany({
        where: {
          followerId: userId,
          followingId: context.user.uid,
          status: 'PENDING'
        },
        data: { status: 'ACCEPTED' }
      });
      
      return true;
    },
    rejectFollowRequest: async (_: any, { userId }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      
      await prisma.follows.deleteMany({
        where: {
          followerId: userId,
          followingId: context.user.uid,
          status: 'PENDING'
        }
      });
      
      return true;
    },
    updatePrivacy: async (_: any, { isPrivate }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      
      return prisma.user.update({
        where: { id: context.user.uid },
        data: { privacy: isPrivate ? 'private' : 'public' }
      });
    },
    createStorefront: async (_: any, { name, description }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      return prisma.storefront.create({
        data: {
          userId: context.user.uid,
          name,
          description
        }
      });
    },
    addProduct: async (_: any, { storefrontId, name, price, imageUrl }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      return prisma.product.create({
        data: {
          storefrontId,
          name,
          price,
          imageUrl
        }
      });
    },
    createBounty: async (_: any, { title, description, reward, totalBudget, latitude, longitude }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const bounty = await prisma.bounty.create({
        data: {
          venueId: context.user.uid,
          title,
          description,
          reward,
          totalBudget,
          latitude,
          longitude,
          isActive: false,
          paymentStatus: 'PENDING',
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        }
      });

      try {
        await meiliClient.index('bounties').addDocuments([{
          id: bounty.id,
          title: bounty.title,
          description: bounty.description,
          venueId: bounty.venueId,
        }]);
      } catch (e) { console.error("Meilisearch sync error:", e); }

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Bounty: ${title}`,
              description: description || 'Payment for bounty reward budget',
            },
            unit_amount: totalBudget,
          },
          quantity: 1,
        }, {
          price_data: {
            currency: 'usd',
            product_data: { name: 'Icebreaker Platform Fee (15%)' },
            unit_amount: Math.round(totalBudget * 0.15),
          },
          quantity: 1,
        }],
        mode: 'payment',
        success_url: `https://sentaient.com/dashboard/bounties?payment_success=true`,
        cancel_url: `https://sentaient.com/dashboard/bounties/new?canceled=true`,
      });

      const updatedBounty = await prisma.bounty.update({
        where: { id: bounty.id },
        data: { stripeSessionId: session.id }
      });

      return {
        ...updatedBounty,
        checkoutUrl: session.url
      };
    },
    createBountyCheckout: async (_: any, args: any, context: any) => {
      if (!context.user) throw new Error("Unauthorized");
      
      // 1. Create pending bounty in DB
      const bounty = await prisma.bounty.create({
        data: {
          venueId: context.user.uid,
          title: args.title,
          description: args.description,
          reward: args.reward,
          totalBudget: args.totalBudget,
          latitude: args.latitude,
          longitude: args.longitude,
          isActive: false,
          paymentStatus: "PENDING",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        }
      });

      // 2. Create Stripe Checkout Session
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: `Bounty: ${args.title}`,
                description: args.description,
              },
              unit_amount: args.totalBudget,
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `https://sentaient.com/dashboard/bounties?success=true`,
        cancel_url: `https://sentaient.com/dashboard/bounties?canceled=true`,
        client_reference_id: bounty.id,
      });

      // 3. Save Stripe session ID
      await prisma.bounty.update({
        where: { id: bounty.id },
        data: { stripeSessionId: session.id }
      });

      return session.url;
    },
    claimBounty: async (_: any, { bountyId, contentId }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      
      const bounty = await prisma.bounty.findUnique({ where: { id: bountyId } });
      if (!bounty || !bounty.isActive) throw new GraphQLError("Bounty not available");

      await prisma.bountyClaim.create({
        data: {
          bountyId,
          userId: context.user.uid,
          contentId,
          status: 'PENDING'
        }
      });

      const venueUser = await prisma.user.findUnique({ where: { id: bounty.venueId }, select: { pushToken: true, name: true } });
      const claimer = await prisma.user.findUnique({ where: { id: context.user.uid }, select: { name: true } });
      if (venueUser?.pushToken) {
        sendPushNotification({ to: venueUser.pushToken, title: 'Bounty Claimed! 📝', body: `${claimer?.name || 'Someone'} claimed your bounty: ${bounty.title} (Pending review)`, data: { type: 'bounty', bountyId: bounty.id }, sound: 'default' });
      }

      return true;
    },
    reviewBountyClaim: async (_: any, { claimId, status }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      
      const claim = await prisma.bountyClaim.findUnique({
        where: { id: claimId },
        include: { bounty: true }
      });
      if (!claim) throw new GraphQLError("Claim not found");
      
      if (claim.bounty.venueId !== context.user.uid) {
        throw new GraphQLError("Unauthorized to review this claim");
      }
      
      if (claim.status !== 'PENDING') {
        throw new GraphQLError("Claim is not pending");
      }

      if (status === 'APPROVED') {
        await prisma.bountyClaim.update({
          where: { id: claimId },
          data: { status: 'APPROVED' }
        });
        
        let wallet = await prisma.wallet.findUnique({ where: { userId: claim.userId } });
        if (!wallet) {
          wallet = await prisma.wallet.create({ data: { userId: claim.userId, balance: 0 } });
        }
        await prisma.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: claim.bounty.reward } }
        });
        await prisma.transaction.create({
          data: {
            walletId: wallet.id,
            amount: claim.bounty.reward,
            type: 'BOUNTY_PAYOUT',
            description: `Payout for bounty: ${claim.bounty.title}`
          }
        });
        
        await prisma.bounty.update({
          where: { id: claim.bounty.id },
          data: { totalBudget: { decrement: claim.bounty.reward } }
        });
      } else {
        await prisma.bountyClaim.update({
          where: { id: claimId },
          data: { status: 'REJECTED' }
        });
      }

      return true;
    },
    createSwarmCampaign: async (_: any, { title, description, targetCheckIns, maxDiscount, latitude, longitude, totalBudget }: any, context: any) => {
      await ensureUserExists(context.user);
      if (!context.user) throw new Error('Not authenticated');
      
      const campaign = await prisma.swarmCampaign.create({
        data: {
          venueId: context.user.uid,
          title,
          description,
          targetCheckIns,
          maxDiscount,
          latitude,
          longitude,
          totalBudget,
          paymentStatus: 'PENDING',
          isActive: false,
          expiresAt: new Date(Date.now() + 86400000)
        }
      });

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Campaign: ${title}`,
              description: description || 'Payment for swarm campaign budget',
            },
            unit_amount: totalBudget,
          },
          quantity: 1,
        }, {
          price_data: {
            currency: 'usd',
            product_data: { name: 'Icebreaker Platform Fee (15%)' },
            unit_amount: Math.round(totalBudget * 0.15),
          },
          quantity: 1,
        }],
        mode: 'payment',
        success_url: `https://sentaient.com/dashboard/campaigns?payment_success=true`,
        cancel_url: `https://sentaient.com/dashboard/campaigns/new?canceled=true`,
      });

      const updatedCampaign = await prisma.swarmCampaign.update({
        where: { id: campaign.id },
        data: { stripeSessionId: session.id }
      });

      return {
        ...updatedCampaign,
        checkoutUrl: session.url
      };
    },

    createContent: async (_: any, { type, textBody, mediaUrl, venueId }: any, context: any) => {
      await ensureUserExists(context.user);
      if (!context.user) throw new Error('Not authenticated');
      
      if (textBody) {
        const { isToxic, reason } = await checkToxicity(textBody);
        if (isToxic) {
          throw new GraphQLError(`Content flagged for toxicity (${reason}).`, { extensions: { code: 'BAD_USER_INPUT' } });
        }
      }

      if (mediaUrl) {
        const { isNSFW } = await checkNSFWImage(mediaUrl);
        if (isNSFW) {
          throw new GraphQLError("Image flagged as inappropriate (NSFW).", { extensions: { code: 'BAD_USER_INPUT' } });
        }
      }

      return prisma.content.create({
        data: {
          userId: context.user.uid,
          type: type as any,
          textBody,
          mediaUrl,
          venueId,
          sourceFlag: 'in_app_text',
        }
      });
    },

    commentContent: async (_: any, { contentId, text }: any, context: any) => {
      await ensureUserExists(context.user);
      if (!context.user) throw new Error('Not authenticated');

      const { isToxic, reason } = await checkToxicity(text);
      if (isToxic) {
        throw new GraphQLError(`Comment flagged for toxicity (${reason}).`, { extensions: { code: 'BAD_USER_INPUT' } });
      }

      const comment = await prisma.comment.create({
        data: { userId: context.user.uid, contentId, text },
        include: { user: true }
      });
      
      const content = await prisma.content.findUnique({ where: { id: contentId } });
      if (content && content.userId !== context.user.uid) {
        await prisma.notification.create({
          data: {
            userId: content.userId,
            actorId: context.user.uid,
            type: 'COMMENT',
            message: `commented: ${text}`
          }
        });
      }
      return comment;
    },

    autoMonetizeContent: async (_: any, { contentId, venueId }: any, context: any) => {
      await ensureUserExists(context.user);
      if (!context.user) throw new Error('Not authenticated');
      
      const content = await prisma.content.findUnique({ where: { id: contentId } });
      if (!content) throw new Error('Content not found');

      const storefront = await prisma.storefront.findUnique({
        where: { userId: venueId },
        include: { products: true }
      });
      if (!storefront || storefront.products.length === 0) {
        return [];
      }

      let taggedProductIds: string[] = [];

      if (ai) {
        const productListStr = storefront.products.map((p: any) => `- ID: ${p.id}, Name: ${p.name}, Desc: ${p.description || ''}`).join('\n');
        const prompt = `
          You are an AI auto-monetization agent. A user has posted the following content:
          "${content.textBody || content.mediaUrl}"
          
          Here are the available products from the venue's storefront:
          ${productListStr}
          
          Which products are likely featured or referenced in the user's content?
          Return ONLY a JSON array of the product IDs. Example: ["id1", "id2"]. If none match, return [].
        `;
        try {
          const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt
          });
          const text = response.text || '';
          const match = text.match(/\[.*\]/s);
          if (match) {
            taggedProductIds = JSON.parse(match[0]);
          }
        } catch (e) {
          console.error("AI tagging failed", e);
        }
      }

      // If AI fails or no GEMINI_API_KEY, mock it by picking the first product if any
      if (taggedProductIds.length === 0 && storefront && storefront.products && storefront.products.length > 0) {
         taggedProductIds = [(storefront as any).products[0].id];
      }

      const tags = [];
      for (const pId of taggedProductIds) {
        const existing = await prisma.productTag.findFirst({
          where: { productId: pId, contentId }
        });
        if (!existing) {
          const tag = await prisma.productTag.create({
            data: { productId: pId, contentId },
            include: { product: true }
          });
          tags.push(tag);
        }
      }

      return tags;
    },
    likeContent: async (_: any, { contentId }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      await prisma.like.create({
        data: { userId: context.user.uid, contentId }
      }).catch(e => {
        if (e.code !== 'P2002') throw e;
      });
      
      const content = await prisma.content.findUnique({ where: { id: contentId } });
      if (content && content.userId !== context.user.uid) {
        await prisma.notification.create({
          data: {
            userId: content.userId,
            actorId: context.user.uid,
            type: 'LIKE',
            message: 'liked your post'
          }
        });
      }
      return true;
    },
    unlikeContent: async (_: any, { contentId }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      await prisma.like.deleteMany({
        where: { userId: context.user.uid, contentId }
      });
      return true;
    },

    sendMessage: async (_: any, { receiverId, text, sharedContentId }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const myId = context.user.uid;
      
      const message = await prisma.message.create({
        data: {
          senderId: myId,
          receiverId,
          text,
          sharedContentId
        },
        include: { sender: true, sharedContent: { include: { user: true } } }
      });
      
      // Optionally notify
      await prisma.notification.create({
        data: {
          userId: receiverId,
          actorId: myId,
          type: 'MESSAGE',
          message: sharedContentId ? 'shared a post with you' : 'sent you a message'
        }
      });
      
      // Send push notification to receiver
      const receiver = await prisma.user.findUnique({ where: { id: receiverId }, select: { pushToken: true, name: true } });
      const sender = await prisma.user.findUnique({ where: { id: context.user.uid }, select: { name: true } });
      if (receiver?.pushToken) {
        sendPushNotification({ to: receiver.pushToken, title: sender?.name || 'Someone', body: text || 'Sent you a message', data: { type: 'message', userId: context.user.uid }, sound: 'default' });
      }
      
      try {
        const chatId = [myId, receiverId].sort().join('_');
        await db.collection('chats').doc(chatId).collection('messages').doc(message.id).set({
          id: message.id,
          text: message.text || null,
          senderId: message.senderId,
          receiverId: message.receiverId,
          createdAt: message.createdAt.toISOString(),
          isRead: false,
          sharedContentId: message.sharedContentId || null,
          sender: {
            id: myId,
            name: sender?.name || null
          }
        });
      } catch (err) {
        console.error("Firestore sync failed:", err);
      }

      return message;
    },
    markConversationRead: async (_: any, { userId }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const myId = context.user.uid;
      
      await prisma.message.updateMany({
        where: { senderId: userId, receiverId: myId, isRead: false },
        data: { isRead: true }
      });
      
      try {
        const chatId = [myId, userId].sort().join('_');
        const batch = db.batch();
        const unreadDocs = await db.collection('chats').doc(chatId).collection('messages')
          .where('receiverId', '==', myId)
          .where('isRead', '==', false).get();
        
        unreadDocs.forEach(doc => {
          batch.update(doc.ref, { isRead: true });
        });
        await batch.commit();
      } catch (err) {
        console.error("Firestore read update failed:", err);
      }

      return true;
    },
    createPaymentIntent: async (_: any, { amount }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const paymentIntent = await stripe.paymentIntents.create({
        amount,
        currency: 'usd',
      });
      return paymentIntent.client_secret;
    },
    createOrder: async (_: any, { items, paymentIntentId, shippingAddress }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const myId = context.user.uid;
      
      const totalAmount = items.reduce((acc: number, item: any) => acc + (item.quantity * item.priceAtPurchase), 0);
      
      const order = await prisma.order.create({
        data: {
          userId: myId,
          totalAmount,
          status: paymentIntentId ? 'PAID' : 'PENDING',
          stripePaymentIntentId: paymentIntentId,
          shippingAddress,
          items: {
            create: items.map((item: any) => ({
              productId: item.productId,
              quantity: item.quantity,
              priceAtPurchase: item.priceAtPurchase
            }))
          }
        },
        include: { items: { include: { product: true } } }
      });
      
      return order;
    },
    exportWatermarkedVideo: async (_: any, { contentId }: any, context: any) => {
      if (!context.user) throw new Error("Unauthorized");
      
      // 1. Get the content
      const content = await prisma.content.findUnique({
        where: { id: contentId },
        select: { mediaUrl: true, type: true, user: { select: { username: true } } }
      });

      if (!content || !content.mediaUrl || content.type !== 'video') {
        throw new Error("Invalid content for video export");
      }

      // Simulate heavy video processing (FFmpeg watermarking)
      await new Promise(resolve => setTimeout(resolve, 2000));

      // 2. In a real scenario we would upload the watermarked video to Google Cloud Storage.
      // For the MVP, we just append a mock token/watermark flag to the URL so the frontend can share it.
      const exportedUrl = `${content.mediaUrl}?watermarked=true&author=${content.user.username}`;
      
      return exportedUrl;
    },
    payVenue: async (_: any, { venueId, amount }: any, context: any) => {
      if (!context.user) throw new Error("Unauthorized");
      if (amount <= 0) throw new Error("Amount must be positive");

      return await prisma.$transaction(async (tx) => {
        // Check if user has sufficient funds
        let userWallet = await tx.wallet.findUnique({ where: { userId: context.user.uid } });
        if (!userWallet || userWallet.balance < amount) {
          throw new Error("Insufficient funds");
        }

        // Check if venue has a wallet (the venueId corresponds to a Storefront or User)
        // Assume venueId is a storefront. Let's find its owner's wallet.
        const storefront = await tx.storefront.findUnique({ where: { id: venueId } });
        if (!storefront) throw new Error("Venue not found");

        let venueWallet = await tx.wallet.findUnique({ where: { userId: storefront.userId } });
        if (!venueWallet) {
          venueWallet = await tx.wallet.create({ data: { userId: storefront.userId, balance: 0 } });
        }

        // Debit User
        userWallet = await tx.wallet.update({
          where: { id: userWallet.id },
          data: { balance: { decrement: amount } }
        });

        await tx.transaction.create({
          data: { walletId: userWallet.id, amount: -amount, type: 'purchase', description: `Paid at ${storefront.name}` }
        });

        // Credit Venue
        await tx.wallet.update({
          where: { id: venueWallet.id },
          data: { balance: { increment: amount } }
        });

        await tx.transaction.create({
          data: { walletId: venueWallet.id, amount: amount, type: 'sale', description: `Sale from ${context.user.uid}` }
        });

        return true;
      });
    },
    cashOutWallet: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const user = await prisma.user.findUnique({ where: { id: context.user.uid }, include: { wallet: true } });
      if (!user || !user.wallet) throw new GraphQLError("Wallet not found");
      
      const balance = user.wallet.balance;
      if (balance < 2000) {
        throw new GraphQLError("Minimum cash out is $20");
      }

      if (!user.stripeAccountId) {
        const { createConnectAccount } = require('./services/stripe');
        const { accountId, url } = await createConnectAccount(user.id, user.email);
        
        await prisma.user.update({
          where: { id: user.id },
          data: { stripeAccountId: accountId }
        });
        
        return { status: "REQUIRES_ONBOARDING", url };
      }

      const { processPayout } = require('./services/stripe');
      try {
        await processPayout(user.stripeAccountId, balance);
        
        await prisma.wallet.update({
          where: { id: user.wallet.id },
          data: { balance: 0 }
        });
        
        await prisma.transaction.create({
          data: {
            walletId: user.wallet.id,
            amount: -balance,
            type: 'CASH_OUT',
            description: 'Wallet cash out to bank account'
          }
        });
        
        return { status: "SUCCESS", url: null };
      } catch (err: any) {
        throw new GraphQLError(err.message || "Payout failed");
      }
    },
    deleteAccount: async (_: any, __: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const userId = context.user.uid;
      
      try {
        // Anonymize user data in Postgres (Soft Delete for referential integrity)
        await prisma.user.update({
          where: { id: userId },
          data: {
            name: "Deleted User",
            username: `deleted_${userId.substring(0,8)}`,
            email: `deleted_${userId}@icebreaker.local`,
            phone: null,
            bio: "",
            profilePhotoUrl: null,
            isActive: false,
            pushToken: null,
            trustScore: 0
            // embedding is Unsupported("vector"), so we can't easily null it out via Prisma client directly without raw query, 
            // but isActive: false will exclude them from nearbyUsers.
          }
        });

        // Delete from Firebase Auth
        await getAuth().deleteUser(userId);
        return true;
      } catch (err: any) {
        throw new GraphQLError(err.message || "Failed to delete account");
      }
    },
    blockUser: async (_: any, { userId }: { userId: string }, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const blockerId = context.user.uid;
      
      try {
        await prisma.block.upsert({
          where: { blockerId_blockedUserId: { blockerId, blockedUserId: userId } },
          create: { blockerId, blockedUserId: userId },
          update: {}
        });
        
        // Remove following relationship if it exists
        await prisma.follows.deleteMany({
          where: {
            OR: [
              { followerId: blockerId, followingId: userId },
              { followerId: userId, followingId: blockerId }
            ]
          }
        });
        
        return true;
      } catch (err: any) {
        throw new GraphQLError(err.message || "Failed to block user");
      }
    },
    reportContent: async (_: any, { reportedContentId, reportedUserId, reason }: { reportedContentId?: string, reportedUserId?: string, reason: string }, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized", { extensions: { code: 'UNAUTHENTICATED' } });
      const reporterId = context.user.uid;
      
      if (!reportedContentId && !reportedUserId) {
         throw new GraphQLError("Must provide either reportedContentId or reportedUserId");
      }

      try {
        await prisma.report.create({
          data: {
            reporterId,
            reportedContentId,
            reportedUserId,
            reason
          }
        });
        return true;
      } catch (err: any) {
        throw new GraphQLError(err.message || "Failed to report content");
      }
    },

    enhanceText: async (_: any, { text }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized");
      const user = await prisma.user.findUnique({ where: { id: context.user.uid } });
      if (!user || (!user.proStatus && !user.isFirePremium)) {
        throw new GraphQLError("Premium feature. Please upgrade your subscription.", { extensions: { code: 'FORBIDDEN' } });
      }

      try {
        const result = await routeAICompletion({
          systemInstruction: 'Enhance and polish the following text, making it engaging and professional. Only output the improved text.',
          prompt: text,
          tier: 'fast',
          maxTokens: 150,
        });
        return result.text;
      } catch (err: any) {
        console.error("Text enhancement failed:", err);
        throw new GraphQLError("Failed to enhance text at this time.");
      }
    },

    transcribeAudio: async (_: any, { audioUrl }: any, context: any) => {
      if (!context.user) throw new GraphQLError("Unauthorized");
      const user = await prisma.user.findUnique({ where: { id: context.user.uid } });
      if (!user || (!user.proStatus && !user.isFirePremium)) {
        throw new GraphQLError("Premium feature. Please upgrade your subscription.", { extensions: { code: 'FORBIDDEN' } });
      }

      try {
        const response = await fetch(audioUrl);
        const buffer = await response.arrayBuffer();
        
        const out = await hf.automaticSpeechRecognition({
          model: 'openai/whisper-large-v3',
          data: buffer
        });
        return out.text;
      } catch (err: any) {
        console.error("Audio transcription failed:", err);
        throw new GraphQLError("Failed to transcribe audio.");
      }
    },

    validateDoorPass: async (_: any, { passId, venueId }: any, context: any) => {
      const staff = await requireVenueStaff(context, venueId, ['BOUNCER']);
      const staffUserId = staff.id;
      const code = passId.trim().toUpperCase();
      if (!code || code.length < 3) {
        throw new GraphQLError('Invalid pass code format', { extensions: { code: 'BAD_USER_INPUT' } });
      }

      let passType = 'VIP Line-Skip';
      let title = 'ACCESS GRANTED: VIP LINE-SKIP';
      let details = `Pass #${code} • Priority Admitted • 1 Guest`;
      let admittedCount = 1;

      if (code.startsWith('GW')) {
        passType = 'Golden Wristband';
        title = 'ACCESS GRANTED: GOLDEN WRISTBAND';
        details = `Pass #${code} • All-Access District Passholder • Priority Admitted`;
      } else if (code.startsWith('TAB')) {
        passType = 'Table Auction Winner';
        title = 'TABLE AUCTION CONFIRMED';
        details = `Pass #${code} • Booth #4 Lead • 6 Guests Admitted • Escort to VIP Section`;
        admittedCount = 6;
      } else if (code.startsWith('EXP')) {
        passType = 'Express Drink Voucher';
        title = 'EXPRESS VOUCHER VALIDATED';
        details = `Pass #${code} • Single-use Bar Token Redeemed`;
      }

      await prisma.$transaction(async (tx) => {
        const stats = await tx.venueDoorStats.upsert({
          where: { venueId },
          update: {},
          create: { venueId, currentOccupancy: 0, maxCapacity: 320, todayAdmitted: 0 },
        });
        await tx.venueDoorStats.update({
          where: { venueId },
          data: {
            currentOccupancy: Math.min(stats.maxCapacity, stats.currentOccupancy + admittedCount),
            todayAdmitted: stats.todayAdmitted + admittedCount,
          },
        });
        await tx.doorScanLog.create({
          data: {
            venueId,
            passId: code,
            holderName: 'Verified Icebreaker Guest',
            passType,
            admittedCount,
            valid: true,
            scannedById: staffUserId,
          },
        });
      });

      return {
        valid: true,
        title,
        details,
        passId: code,
        holderName: 'Verified Icebreaker Guest',
        passType,
        admittedCount,
        timestamp: new Date().toLocaleTimeString(),
      };
    },
    updateVenueOccupancy: async (_: any, { venueId, delta }: any, context: any) => {
      await requireVenueStaff(context, venueId, ['BOUNCER']);
      return prisma.$transaction(async (tx) => {
        const stats = await tx.venueDoorStats.upsert({
          where: { venueId },
          update: {},
          create: { venueId, currentOccupancy: 0, maxCapacity: 320, todayAdmitted: 0 },
        });
        const nextOccupancy = Math.max(0, Math.min(stats.maxCapacity, stats.currentOccupancy + delta));
        return tx.venueDoorStats.update({
          where: { venueId },
          data: {
            currentOccupancy: nextOccupancy,
            todayAdmitted: delta > 0 ? stats.todayAdmitted + delta : stats.todayAdmitted,
          },
        });
      });
    },
    createExpressDrinkOrder: async (_: any, { venueId, station, items, totalAmount, tipAmount }: any, context: any) => {
      const userId = requireAuth(context);
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, proStatus: true, isFirePremium: true } });
      const created = await prisma.expressDrinkOrder.create({
        data: {
          orderNumber: `#EX-${Math.floor(100 + Math.random() * 900)}`,
          venueId,
          userId,
          guestName: user?.name || 'Dancefloor Guest',
          vipStatus: Boolean(user?.proStatus || user?.isFirePremium),
          station,
          items,
          totalAmount,
          tipAmount,
          status: 'RECEIVED',
        },
      });
      return formatExpressOrder(created);
    },
    updateExpressOrderStatus: async (_: any, { orderId, status }: any, context: any) => {
      const existing = await prisma.expressDrinkOrder.findUnique({ where: { id: orderId } });
      if (!existing) throw new GraphQLError('Order not found');
      await requireVenueStaff(context, existing.venueId, ['BARTENDER']);
      const updated = await prisma.expressDrinkOrder.update({
        where: { id: orderId },
        data: { status },
      });
      if (status === 'READY_FOR_PICKUP' && updated.userId) {
        const guest = await prisma.user.findUnique({ where: { id: updated.userId }, select: { pushToken: true } });
        if (guest?.pushToken) {
          sendPushNotification({
            to: guest.pushToken,
            title: '🍹 Drink Ready at Express Bar!',
            body: `Order ${updated.orderNumber} is ready at ${updated.station}. Show your pickup QR.`,
            sound: 'default',
          }).catch(() => {});
        }
      }
      return formatExpressOrder(updated);
    },
    createTableQuorumHold: async (_: any, { venueId, tableName, zone, totalCost, totalShares }: any, context: any) => {
      const userId = requireAuth(context);
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
      const organizerName = user?.name || 'Squad Host';
      const created = await prisma.tableQuorumReservation.create({
        data: {
          venueId,
          organizerId: userId,
          tableName,
          zone,
          organizer: organizerName,
          totalCost,
          totalShares,
          sharesPaid: 1,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          status: 'HELD_PENDING_QUORUM',
          members: [
            {
              name: `${organizerName} (Lead)`,
              shareAmount: Number((totalCost / totalShares).toFixed(2)),
              status: 'PAID',
              paidAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ],
        },
      });
      return formatTableQuorum(created);
    },
    payTableQuorumShare: async (_: any, { quorumId, memberName, shareAmount }: any, context: any) => {
      requireAuth(context);
      const updated = await prisma.$transaction(async (tx) => {
        const reservation = await tx.tableQuorumReservation.findUnique({ where: { id: quorumId } });
        if (!reservation) throw new GraphQLError('Table reservation not found');
        if (reservation.status !== 'HELD_PENDING_QUORUM') {
          throw new GraphQLError(`Reservation is already ${reservation.status}`);
        }
        const members = Array.isArray(reservation.members) ? [...(reservation.members as any[])] : [];
        members.push({
          name: memberName,
          shareAmount,
          status: 'PAID',
          paidAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
        const nextSharesPaid = reservation.sharesPaid + 1;
        return tx.tableQuorumReservation.update({
          where: { id: quorumId },
          data: {
            members,
            sharesPaid: nextSharesPaid,
            status: nextSharesPaid >= reservation.totalShares ? 'CONFIRMED' : 'HELD_PENDING_QUORUM',
          },
        });
      });
      return formatTableQuorum(updated);
    },
    updateTableQuorumStatus: async (_: any, { quorumId, status }: any, context: any) => {
      const existing = await prisma.tableQuorumReservation.findUnique({ where: { id: quorumId } });
      if (!existing) throw new GraphQLError('Table reservation not found');
      await requireVenueStaff(context, existing.venueId, ['MANAGER']);
      const updated = await prisma.tableQuorumReservation.update({
        where: { id: quorumId },
        data: { status },
      });
      return formatTableQuorum(updated);
    },
    submitLostItem: async (_: any, { venueId, category, description, zoneFound, storageBin }: any, context: any) => {
      await requireVenueStaff(context, venueId, ['COAT_CHECK', 'BOUNCER']);
      const created = await prisma.lostItem.create({
        data: {
          itemCode: `LF-${Math.floor(1000 + Math.random() * 9000)}`,
          venueId,
          category,
          description,
          zoneFound,
          storageBin: storageBin || 'Safe Vault Bin #1',
          foundTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: 'IN_VAULT',
        },
      });
      return formatLostItem(created);
    },
    submitLostItemClaim: async (_: any, { itemId, claimantName, claimantContact, proofNotes }: any, context: any) => {
      requireAuth(context);
      const updated = await prisma.lostItem.update({
        where: { id: itemId },
        data: {
          status: 'CLAIM_PENDING',
          claim: {
            claimantName,
            claimantContact,
            submittedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            proofNotes,
            matchScore: 94,
          },
        },
      }).catch(() => null);
      if (!updated) throw new GraphQLError('Lost item not found');
      return formatLostItem(updated);
    },
    updateLostItemStatus: async (_: any, { itemId, status }: any, context: any) => {
      const existing = await prisma.lostItem.findUnique({ where: { id: itemId } });
      if (!existing) throw new GraphQLError('Lost item not found');
      await requireVenueStaff(context, existing.venueId, ['COAT_CHECK', 'BOUNCER']);
      const updated = await prisma.lostItem.update({
        where: { id: itemId },
        data: {
          status,
          ...(status === 'IN_VAULT' ? { claim: null as any } : {}),
        },
      });
      return formatLostItem(updated);
    },

    checkInCoat: async (_: any, { venueId, rackLocation, itemDescription }: any, context: any) => {
      const userId = requireAuth(context);
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
      const created = await prisma.coatCheckTicket.create({
        data: {
          ticketCode: `CC-${Math.floor(1000 + Math.random() * 9000)}`,
          venueId,
          userId,
          guestName: user?.name || 'Guest',
          rackLocation,
          itemDescription,
          status: 'CHECKED_IN',
        },
      });
      return { ...created, createdAt: created.createdAt.toISOString() };
    },
    requestCoatRetrieval: async (_: any, { ticketId }: any, context: any) => {
      requireAuth(context);
      const updated = await prisma.coatCheckTicket.update({
        where: { id: ticketId },
        data: { status: 'RETRIEVAL_REQUESTED' },
      }).catch(() => null);
      if (!updated) throw new GraphQLError('Coat check ticket not found');
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    },
    completeCoatPickup: async (_: any, { ticketId }: any, context: any) => {
      const existing = await prisma.coatCheckTicket.findUnique({ where: { id: ticketId } });
      if (!existing) throw new GraphQLError('Coat check ticket not found');
      await requireVenueStaff(context, existing.venueId, ['COAT_CHECK', 'BOUNCER']);
      const updated = await prisma.coatCheckTicket.update({
        where: { id: ticketId },
        data: { status: 'PICKED_UP' },
      });
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    },

    submitDJTrackRequest: async (_: any, { venueId, trackTitle, artist, bpm, musicalKey, tipAmount, stripePaymentIntentId }: any, context: any) => {
      const userId = requireAuth(context);
      await verifyPaymentIntentIfProvided(stripePaymentIntentId);
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
      const created = await prisma.dJTrackRequest.create({
        data: {
          venueId,
          userId,
          guestName: user?.name || 'Dancefloor Guest',
          trackTitle,
          artist,
          bpm,
          musicalKey,
          tipAmount,
          stripePaymentIntentId,
          status: 'QUEUED',
        },
      });
      return { ...created, createdAt: created.createdAt.toISOString() };
    },
    updateDJRequestStatus: async (_: any, { requestId, status }: any, context: any) => {
      const existing = await prisma.dJTrackRequest.findUnique({ where: { id: requestId } });
      if (!existing) throw new GraphQLError('DJ track request not found');
      await requireVenueStaff(context, existing.venueId, ['DJ']);

      if (status === 'REFUNDED' && existing.stripePaymentIntentId) {
        await stripe.refunds.create({ payment_intent: existing.stripePaymentIntentId }).catch(() => {});
      }

      const updated = await prisma.dJTrackRequest.update({
        where: { id: requestId },
        data: { status },
      });

      if (status === 'PLAYED' && updated.userId) {
        const guest = await prisma.user.findUnique({ where: { id: updated.userId }, select: { pushToken: true } });
        if (guest?.pushToken) {
          sendPushNotification({
            to: guest.pushToken,
            title: '🎛️ Your Track Request Is Dropping!',
            body: `The DJ just queued "${updated.trackTitle}" by ${updated.artist}.`,
            sound: 'default',
          }).catch(() => {});
        }
      }

      return { ...updated, createdAt: updated.createdAt.toISOString() };
    },

    createSquadProfile: async (_: any, { venueId, squadName, size, vibeTags, energyLevel }: any, context: any) => {
      const userId = requireAuth(context);
      const created = await prisma.squadMatchProfile.create({
        data: {
          venueId,
          userId,
          squadName,
          size,
          vibeTags,
          energyLevel: energyLevel ?? 92,
          status: 'ACTIVE',
        },
      });
      return { ...created, vibeTags: Array.isArray(created.vibeTags) ? created.vibeTags : [] };
    },
    matchSquads: async (_: any, { mySquadId, targetSquadId }: any, context: any) => {
      requireAuth(context);
      const rendezvousPin = 'Patio Firepit #2';
      const voucherCode = `SQUAD-2X-${Math.floor(1000 + Math.random() * 9000)}`;
      const [updated] = await prisma.$transaction([
        prisma.squadMatchProfile.update({
          where: { id: mySquadId },
          data: { matchedWithId: targetSquadId, rendezvousPin, voucherCode, status: 'MATCHED' },
        }),
        prisma.squadMatchProfile.update({
          where: { id: targetSquadId },
          data: { matchedWithId: mySquadId, rendezvousPin, voucherCode, status: 'MATCHED' },
        }),
      ]);
      return { ...updated, vibeTags: Array.isArray(updated.vibeTags) ? updated.vibeTags : [] };
    },

    updateRestroomTelemetry: async (_: any, { venueId, zoneName, waitMinutes, cleanlinessScore }: any, context: any) => {
      requireAuth(context);
      return prisma.restroomTelemetry.upsert({
        where: { venueId_zoneName: { venueId, zoneName } },
        update: {
          waitMinutes,
          ...(cleanlinessScore !== undefined ? { cleanlinessScore } : {}),
        },
        create: {
          venueId,
          zoneName,
          waitMinutes,
          cleanlinessScore: cleanlinessScore ?? 96,
          expressPassAvailable: true,
        },
      });
    },

    scheduleHangoverOrder: async (_: any, { venueId, packName, items, totalAmount, deliveryWindow, deliveryAddress }: any, context: any) => {
      const userId = requireAuth(context);
      const created = await prisma.hangoverOrder.create({
        data: {
          venueId,
          userId,
          packName,
          items,
          totalAmount,
          deliveryWindow,
          deliveryAddress,
          status: 'SCHEDULED',
        },
      });
      return { ...created, items: Array.isArray(created.items) ? created.items : [] };
    },

    evaluateDoorFitCheck: async (_: any, { venueId, outfitDescription }: any, context: any) => {
      requireAuth(context);
      const lower = outfitDescription.toLowerCase();
      const hasRestricted = lower.includes('flip flop') || lower.includes('sandal') || lower.includes('gym short') || lower.includes('tank top');
      if (ai && process.env.GEMINI_API_KEY) {
        try {
          const resp = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Evaluate this nightlife outfit for venue ${venueId}: "${outfitDescription}". Reply ONLY with JSON: {"approved": boolean, "confidenceScore": number, "verdict": string, "tips": string[]}`,
          });
          const parsed = JSON.parse((resp.text || '').replace(/```json|```/g, '').trim());
          if (typeof parsed.approved === 'boolean') return parsed;
        } catch {
          // Fall back to deterministic dress-code rules
        }
      }
      return {
        approved: !hasRestricted,
        confidenceScore: hasRestricted ? 42 : 94,
        verdict: hasRestricted
          ? 'Dress Code Warning: Casual footwear/athletic shorts may be flagged at VIP rope.'
          : 'Approved: Meets venue nightlife dress code standards.',
        tips: hasRestricted
          ? ['Swap for closed-toe boots or clean sneakers', 'Add an evening jacket or structured layer']
          : ['All-black / smart-casual silhouette verified', 'Express VIP line-skip ready'],
      };
    },

    verifyStaffPin: async (_: any, { venueId, pinCode }: any) => {
      const staff = await prisma.venueStaffMember.findUnique({
        where: { venueId_pinCode: { venueId, pinCode } },
      });
      if (!staff || !staff.active) {
        throw new GraphQLError('Invalid or inactive staff PIN', { extensions: { code: 'UNAUTHENTICATED' } });
      }
      return staff;
    },
    createVenueStaff: async (_: any, { venueId, name, role, pinCode }: any, context: any) => {
      await requireVenueStaff(context, venueId, ['OWNER', 'MANAGER']);
      return prisma.venueStaffMember.create({
        data: {
          venueId,
          userId: context?.user?.uid || null,
          name,
          role,
          pinCode,
          active: true,
        },
      });
    },

    createAfterparty: async (_: any, { title, neighborhood, musicGenre, capacity, coverFee, exactAddress, doorCode }: any, context: any) => {
      const hostId = requireAuth(context);
      const user = await prisma.user.findUnique({ where: { id: hostId }, select: { name: true } });
      return prisma.afterpartyListing.create({
        data: {
          hostId,
          hostName: user?.name || 'Verified Host',
          title,
          neighborhood,
          musicGenre,
          capacity,
          spotsLeft: capacity,
          coverFee,
          exactAddress,
          doorCode,
          status: 'OPEN',
        },
      });
    },
    requestAfterpartyJoin: async (_: any, { afterpartyId }: any, context: any) => {
      const userId = requireAuth(context);
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
      return prisma.afterpartyRsvp.upsert({
        where: { afterpartyId_userId: { afterpartyId, userId } },
        update: {},
        create: {
          afterpartyId,
          userId,
          guestName: user?.name || 'Guest',
          status: 'APPROVED',
        },
      });
    },
    approveAfterpartyRsvp: async (_: any, { rsvpId, status }: any, context: any) => {
      requireAuth(context);
      return prisma.afterpartyRsvp.update({
        where: { id: rsvpId },
        data: { status },
      });
    },

    addSharedTabItem: async (_: any, { tabId, venueId, venueName, itemName, price }: any, context: any) => {
      const hostId = requireAuth(context);
      if (tabId) {
        const existing = await prisma.sharedBarTab.findUnique({ where: { id: tabId } });
        if (!existing) throw new GraphQLError('Shared bar tab not found');
        const items = Array.isArray(existing.items) ? [...(existing.items as any[]), { name: itemName, price, claimedBy: null }] : [{ name: itemName, price, claimedBy: null }];
        const updated = await prisma.sharedBarTab.update({
          where: { id: tabId },
          data: { items, totalAmount: existing.totalAmount + price },
        });
        return { ...updated, items };
      }
      const created = await prisma.sharedBarTab.create({
        data: {
          venueId,
          venueName,
          hostId,
          items: [{ name: itemName, price, claimedBy: null }],
          totalAmount: price,
          tipPercent: 20,
          autoCloseOnExit: true,
          status: 'OPEN',
        },
      });
      return { ...created, items: Array.isArray(created.items) ? created.items : [] };
    },
    claimSharedTabItem: async (_: any, { tabId, itemIndex }: any, context: any) => {
      const uid = requireAuth(context);
      const user = await prisma.user.findUnique({ where: { id: uid }, select: { name: true } });
      const tab = await prisma.sharedBarTab.findUnique({ where: { id: tabId } });
      if (!tab) throw new GraphQLError('Shared bar tab not found');
      const items = Array.isArray(tab.items) ? [...(tab.items as any[])] : [];
      if (items[itemIndex]) {
        items[itemIndex] = { ...items[itemIndex], claimedBy: user?.name || 'Friend' };
      }
      const updated = await prisma.sharedBarTab.update({ where: { id: tabId }, data: { items } });
      return { ...updated, items };
    },
    closeSharedBarTab: async (_: any, { tabId, tipPercent }: any, context: any) => {
      requireAuth(context);
      const updated = await prisma.sharedBarTab.update({
        where: { id: tabId },
        data: { status: 'CLOSED', ...(tipPercent !== undefined ? { tipPercent } : {}) },
      });
      return { ...updated, items: Array.isArray(updated.items) ? updated.items : [] };
    },

    snapDisposablePhoto: async (_: any, { venueId, caption, imageUrl }: any, context: any) => {
      const userId = requireAuth(context);
      const roll = await prisma.disposableRoll.upsert({
        where: { venueId_userId: { venueId, userId } },
        update: {},
        create: {
          venueId,
          userId,
          shotsTaken: 0,
          maxShots: 12,
          shots: [],
          unlocksAt: new Date(Date.now() + 12 * 3600 * 1000),
          developed: false,
        },
      });
      if (roll.shotsTaken >= roll.maxShots) {
        throw new GraphQLError('12-shot film roll is full! Unlocks at 11:00 AM Sunday.', { extensions: { code: 'BAD_USER_INPUT' } });
      }
      const shots = Array.isArray(roll.shots) ? [...(roll.shots as any[])] : [];
      shots.push({
        id: `shot-${shots.length + 1}`,
        caption: caption || 'Late night flash moment',
        takenAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        imageUrl: imageUrl || 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=500',
      });
      const updated = await prisma.disposableRoll.update({
        where: { id: roll.id },
        data: { shotsTaken: roll.shotsTaken + 1, shots },
      });
      return { ...updated, shots, unlocksAt: updated.unlocksAt.toISOString() };
    },
    developDisposableRoll: async (_: any, { venueId }: any, context: any) => {
      const userId = requireAuth(context);
      const updated = await prisma.disposableRoll.update({
        where: { venueId_userId: { venueId, userId } },
        data: { developed: true },
      });
      return {
        ...updated,
        shots: Array.isArray(updated.shots) ? updated.shots : [],
        unlocksAt: updated.unlocksAt.toISOString(),
      };
    },

    listPassForResale: async (_: any, { venueId, venueName, passType, originalPrice, askingPrice, oldQrCode }: any, context: any) => {
      const sellerId = requireAuth(context);
      if (askingPrice > originalPrice * 1.25) {
        throw new GraphQLError('Anti-scalping cap: resale price cannot exceed 125% of face value.', { extensions: { code: 'BAD_USER_INPUT' } });
      }
      const user = await prisma.user.findUnique({ where: { id: sellerId }, select: { name: true } });
      return prisma.resaleListing.create({
        data: {
          sellerId,
          sellerName: user?.name || 'Verified Holder',
          venueId,
          venueName,
          passType,
          originalPrice,
          askingPrice,
          oldQrCode,
          status: 'ACTIVE',
        },
      });
    },
    buyResalePass: async (_: any, { listingId }: any, context: any) => {
      const buyerId = requireAuth(context);
      return prisma.$transaction(async (tx) => {
        const listing = await tx.resaleListing.findUnique({ where: { id: listingId } });
        if (!listing || listing.status !== 'ACTIVE') {
          throw new GraphQLError('Pass listing is no longer available', { extensions: { code: 'BAD_USER_INPUT' } });
        }
        return tx.resaleListing.update({
          where: { id: listingId },
          data: {
            buyerId,
            newQrCode: `QR-ROTATED-${Math.floor(100000 + Math.random() * 900000)}`,
            status: 'SOLD',
          },
        });
      });
    },

    createSoundboardClip: async (_: any, { venueId, djHandle, trackTitle, bpm, durationSec }: any, context: any) => {
      const userId = requireAuth(context);
      return prisma.soundboardClip.create({
        data: {
          venueId,
          userId,
          djHandle,
          trackTitle,
          bpm,
          durationSec: durationSec ?? 15,
          audioMixStatus: 'MIXER_LINEOUT_SYNCED',
          shareUrl: `https://icebreaker.party/clips/${Date.now()}`,
        },
      });
    },

    createPromoterLink: async (_: any, { venueId, venueName }: any, context: any) => {
      const promoterId = requireAuth(context);
      return prisma.promoterLink.create({
        data: {
          promoterId,
          venueId,
          venueName,
          referralCode: `VIP-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
          commissionRate: 0.15,
        },
      });
    },
    trackPromoterCheckIn: async (_: any, { referralCode, spendAmount }: any, context: any) => {
      requireAuth(context);
      const link = await prisma.promoterLink.findUnique({ where: { referralCode } });
      if (!link) throw new GraphQLError('Promoter link not found');
      const earned = Number((((spendAmount ?? 40) * link.commissionRate)).toFixed(2));
      return prisma.promoterLink.update({
        where: { id: link.id },
        data: {
          clicks: link.clicks + 1,
          checkIns: link.checkIns + 1,
          commissionEarned: Number((link.commissionEarned + earned).toFixed(2)),
        },
      });
    },

    updateVenueYieldRule: async (_: any, { venueId, baseCover, surgeMultiplier, flashPromoActive, flashPromoText }: any, context: any) => {
      await requireVenueStaff(context, venueId, ['MANAGER']);
      const currentCover = Number((baseCover * surgeMultiplier).toFixed(2));
      return prisma.venueYieldRule.upsert({
        where: { venueId },
        update: { baseCover, currentCover, surgeMultiplier, flashPromoActive, flashPromoText },
        create: { venueId, baseCover, currentCover, surgeMultiplier, flashPromoActive, flashPromoText },
      });
    },
    flagNetworkBan: async (_: any, { venueId, subjectName, passId, reason, severity }: any, context: any) => {
      await requireVenueStaff(context, venueId, ['BOUNCER', 'MANAGER']);
      const created = await prisma.networkSecurityAlert.create({
        data: {
          reportedByVenueId: venueId,
          subjectName,
          passId,
          reason,
          severity,
          active: true,
        },
      });
      return { ...created, createdAt: created.createdAt.toISOString() };
    },

    createVIPTableUpsell: async (_: any, { venueId, boothName, items, totalAmount }: any, context: any) => {
      requireAuth(context);
      const created = await prisma.vIPTableUpsellOrder.create({
        data: { venueId, boothName, items, totalAmount, status: 'PENDING' },
      });
      return { ...created, items, createdAt: created.createdAt.toISOString() };
    },
    updateVIPTableUpsellStatus: async (_: any, { orderId, status }: any, context: any) => {
      const existing = await prisma.vIPTableUpsellOrder.findUnique({ where: { id: orderId } });
      if (!existing) throw new GraphQLError('VIP upsell order not found');
      await requireVenueStaff(context, existing.venueId, ['BARTENDER', 'MANAGER']);
      const updated = await prisma.vIPTableUpsellOrder.update({
        where: { id: orderId },
        data: { status },
      });
      return {
        ...updated,
        items: Array.isArray(updated.items) ? updated.items : [],
        createdAt: updated.createdAt.toISOString(),
      };
    },

    rsvpDaylightEvent: async (_: any, { eventId }: any, context: any) => {
      requireAuth(context);
      return prisma.daylightEvent.update({
        where: { id: eventId },
        data: { rsvpCount: { increment: 1 } },
      });
    },

    sendDJFanDrop: async (_: any, { venueId, message, promoCode }: any, context: any) => {
      await requireVenueStaff(context, venueId, ['DJ']);
      const reqs = await prisma.dJTrackRequest.findMany({
        where: { venueId, userId: { not: null } },
        select: { userId: true },
        distinct: ['userId'],
      });
      const userIds = reqs.map((r: any) => r.userId).filter(Boolean);
      if (userIds.length === 0) return 0;
      const users = await prisma.user.findMany({
        where: { id: { in: userIds }, pushToken: { not: null } },
        select: { pushToken: true },
      });
      for (const u of users) {
        if (u.pushToken) {
          sendPushNotification({
            to: u.pushToken,
            title: `🎛️ DJ Fan Drop • Code: ${promoCode}`,
            body: message,
            sound: 'default',
          }).catch(() => {});
        }
      }
      return userIds.length;
    },

    updateVenuePerkConfig: async (_: any, args: any, context: any) => {
      const { venueId, ...updates } = args;
      await requireVenueStaff(context, venueId, ['OWNER', 'MANAGER']);
      const cleanUpdates = Object.fromEntries(Object.entries(updates).filter(([, v]) => v !== undefined));
      const saved = await prisma.venuePerkConfig.upsert({
        where: { venueId },
        update: cleanUpdates,
        create: { venueId, ...cleanUpdates },
      });
      emitVenueEvent(venueId, 'VENUE_PERKS_UPDATED', saved);
      return saved;
    },
    submitLinePulse: async (_: any, { venueId, waitMinutes, coverFee, doorVibe }: any, context: any) => {
      const userId = requireAuth(context);
      const config = await prisma.venuePerkConfig.upsert({ where: { venueId }, update: {}, create: { venueId } });
      const created = await prisma.venueLinePulse.create({
        data: {
          venueId,
          userId,
          waitMinutes,
          coverFee,
          doorVibe,
          rewardGranted: config.linePulseRewardPts,
        },
      });
      emitVenueEvent(venueId, 'LINE_PULSE_SUBMITTED', created);
      return { ...created, createdAt: created.createdAt.toISOString() };
    },
    createBirthdayPool: async (_: any, { venueId, honoreeName, targetAmount, crewSize }: any, context: any) => {
      const hostUserId = requireAuth(context);
      const config = await prisma.venuePerkConfig.upsert({ where: { venueId }, update: {}, create: { venueId } });
      const perkUnlocked = crewSize >= config.birthdayMinCrew;
      const created = await prisma.birthdayPool.create({
        data: {
          venueId,
          hostUserId,
          honoreeName,
          targetAmount,
          raisedAmount: 0,
          contributors: [],
          perkUnlocked,
        },
      });
      return { ...created, perkText: config.birthdayPerkText, minCrewThreshold: config.birthdayMinCrew };
    },
    chipInBirthdayPool: async (_: any, { poolId, amount }: any, context: any) => {
      const uid = requireAuth(context);
      const pool = await prisma.birthdayPool.findUnique({ where: { id: poolId } });
      if (!pool) throw new GraphQLError('Birthday pool not found');
      const config = await prisma.venuePerkConfig.upsert({ where: { venueId: pool.venueId }, update: {}, create: { venueId: pool.venueId } });
      const contributors = Array.isArray(pool.contributors) ? [...(pool.contributors as any[]), { userId: uid, amount }] : [{ userId: uid, amount }];
      const updated = await prisma.birthdayPool.update({
        where: { id: poolId },
        data: { raisedAmount: pool.raisedAmount + amount, contributors },
      });
      return { ...updated, perkText: config.birthdayPerkText, minCrewThreshold: config.birthdayMinCrew };
    },
    claimDesignatedDriverPass: async (_: any, { venueId, crewSize }: any, context: any) => {
      const userId = requireAuth(context);
      const config = await prisma.venuePerkConfig.upsert({ where: { venueId }, update: {}, create: { venueId } });
      if (crewSize < config.ddMinCrew) {
        throw new GraphQLError(`Minimum crew size of ${config.ddMinCrew} required for Designated Driver perks.`, { extensions: { code: 'BAD_USER_INPUT' } });
      }
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
      return prisma.designatedDriverPass.create({
        data: {
          venueId,
          userId,
          driverName: user?.name || 'Verified DD',
          crewSize,
          mocktailsClaimed: 0,
          perkSummary: config.ddPerkText,
          status: 'ACTIVE',
        },
      });
    },
    rsvpFestivalSet: async (_: any, { setId }: any, context: any) => {
      const uid = requireAuth(context);
      const set = await prisma.festivalStageSet.findUnique({ where: { id: setId } });
      if (!set) throw new GraphQLError('Festival stage set not found');
      const attendees = Array.isArray(set.attendees) ? Array.from(new Set([...(set.attendees as string[]), uid])) : [uid];
      const updated = await prisma.festivalStageSet.update({ where: { id: setId }, data: { attendees } });
      return { ...updated, attendeesCount: attendees.length };
    },
    createBrandActivation: async (_: any, { venueId, brandName, offerTitle, discountText, maxRedemptions, minTierRequired }: any, context: any) => {
      await requireVenueStaff(context, venueId, ['OWNER', 'MANAGER']);
      const created = await prisma.brandActivation.create({
        data: { venueId, brandName, offerTitle, discountText, maxRedemptions, minTierRequired, active: true },
      });
      emitVenueEvent(venueId, 'BRAND_ACTIVATION_CREATED', created);
      return created;
    },
    redeemBrandActivation: async (_: any, { activationId }: any, context: any) => {
      requireAuth(context);
      return prisma.$transaction(async (tx) => {
        const act = await tx.brandActivation.findUnique({ where: { id: activationId } });
        if (!act || !act.active || act.redemptionsCount >= act.maxRedemptions) {
          throw new GraphQLError('Brand activation cap reached or inactive', { extensions: { code: 'BAD_USER_INPUT' } });
        }
        return tx.brandActivation.update({
          where: { id: activationId },
          data: { redemptionsCount: act.redemptionsCount + 1 },
        });
      });
    },
    submitPatronRequest: async (_: any, { venueId, category, title, details }: any, context: any) => {
      const userId = requireAuth(context);
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
      const created = await prisma.patronFeatureRequest.create({
        data: { venueId, userId, authorName: user?.name || 'Guest', category, title, details, upvotes: 1, status: 'OPEN' },
      });
      emitVenueEvent(venueId, 'PATRON_REQUEST_CREATED', created);
      return { ...created, createdAt: created.createdAt.toISOString() };
    },
    upvotePatronRequest: async (_: any, { requestId }: any, context: any) => {
      requireAuth(context);
      const updated = await prisma.patronFeatureRequest.update({
        where: { id: requestId },
        data: { upvotes: { increment: 1 } },
      });
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    },
    adoptPatronRequest: async (_: any, { requestId, status }: any, context: any) => {
      const existing = await prisma.patronFeatureRequest.findUnique({ where: { id: requestId } });
      if (!existing) throw new GraphQLError('Patron request not found');
      await requireVenueStaff(context, existing.venueId, ['OWNER', 'MANAGER']);
      const updated = await prisma.patronFeatureRequest.update({
        where: { id: requestId },
        data: { status },
      });
      emitVenueEvent(existing.venueId, 'PATRON_REQUEST_UPDATED', updated);
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    },
    verifyIAPReceipt: async (_: any, { platform, productId, receiptToken }: any, context: any) => {
      const uid = requireAuth(context);
      if (!receiptToken || receiptToken.trim().length < 10) {
        throw new GraphQLError('Invalid IAP receipt token', { extensions: { code: 'BAD_USER_INPUT' } });
      }
      if (!['ios', 'android', 'web'].includes(platform)) {
        throw new GraphQLError('Unsupported IAP platform', { extensions: { code: 'BAD_USER_INPUT' } });
      }
      if (platform === 'ios' && process.env.APPLE_IAP_VERIFY_URL && process.env.APPLE_SHARED_SECRET) {
        const resp = await fetch(process.env.APPLE_IAP_VERIFY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 'receipt-data': receiptToken, password: process.env.APPLE_SHARED_SECRET, 'exclude-old-transactions': true }),
        });
        const appleJson: any = await resp.json().catch(() => ({}));
        if (!resp.ok || appleJson.status !== 0) {
          throw new GraphQLError('Apple App Store receipt verification failed', { extensions: { code: 'BAD_USER_INPUT' } });
        }
      } else if (platform === 'android' && process.env.GOOGLE_PLAY_VERIFY_URL && process.env.GOOGLE_PLAY_ACCESS_TOKEN) {
        const resp = await fetch(
          `${process.env.GOOGLE_PLAY_VERIFY_URL}/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(receiptToken)}`,
          { headers: { Authorization: `Bearer ${process.env.GOOGLE_PLAY_ACCESS_TOKEN}` } }
        );
        if (!resp.ok) {
          throw new GraphQLError('Google Play receipt verification failed', { extensions: { code: 'BAD_USER_INPUT' } });
        }
      }
      await prisma.user.update({
        where: { id: uid },
        data: {
          proStatus: true,
          isFirePremium: productId.includes('fire'),
        },
      });
      return true;
    },
    upsertTasteProfile: async (_: any, args: any, context: any) => {
      const uid = requireAuth(context);
      return prisma.userTasteProfile.upsert({
        where: { userId: uid },
        update: {
          musicGenres: args.musicGenres,
          tvMovies: args.tvMovies,
          hobbies: args.hobbies,
          foodDrink: args.foodDrink,
          tonightsMode: args.tonightsMode,
          twoTruthsLie: args.twoTruthsLie ?? null,
        },
        create: {
          userId: uid,
          musicGenres: args.musicGenres,
          tvMovies: args.tvMovies,
          hobbies: args.hobbies,
          foodDrink: args.foodDrink,
          tonightsMode: args.tonightsMode,
          twoTruthsLie: args.twoTruthsLie ?? null,
        },
      });
    },
    createVenueMicroTable: async (_: any, { venueId, topic, category, locationHint, maxSeats }: any, context: any) => {
      const uid = requireAuth(context);
      const user = await prisma.user.findUnique({ where: { id: uid }, select: { name: true } });
      const created = await prisma.venueMicroTable.create({
        data: {
          venueId,
          hostUserId: uid,
          hostName: user?.name || 'Host',
          topic,
          category,
          locationHint,
          maxSeats: Math.max(2, Math.min(12, maxSeats)),
          members: [uid],
          expiresAt: new Date(Date.now() + 45 * 60 * 1000),
        },
      });
      emitVenueEvent(venueId, 'MICRO_TABLE_CREATED', created);
      return { ...created, membersCount: 1, expiresAt: created.expiresAt.toISOString() };
    },
    joinVenueMicroTable: async (_: any, { tableId }: any, context: any) => {
      const uid = requireAuth(context);
      const table = await prisma.venueMicroTable.findUnique({ where: { id: tableId } });
      if (!table) throw new GraphQLError('Micro-table not found');
      const members = Array.isArray(table.members) ? [...(table.members as string[])] : [];
      if (!members.includes(uid)) {
        if (members.length >= table.maxSeats) {
          throw new GraphQLError('Micro-table is full', { extensions: { code: 'BAD_USER_INPUT' } });
        }
        members.push(uid);
      }
      const updated = await prisma.venueMicroTable.update({
        where: { id: tableId },
        data: { members },
      });
      emitVenueEvent(table.venueId, 'MICRO_TABLE_JOINED', updated);
      return { ...updated, membersCount: members.length, expiresAt: updated.expiresAt.toISOString() };
    },
    voteVenuePoll: async (_: any, { pollId, choice }: any, context: any) => {
      const uid = requireAuth(context);
      const poll = await prisma.venuePoll.findUnique({ where: { id: pollId } });
      if (!poll) throw new GraphQLError('Poll not found');
      const voterMap = typeof poll.voterMap === 'object' && poll.voterMap !== null ? { ...(poll.voterMap as Record<string, string>) } : {};
      if (voterMap[uid]) {
        return poll;
      }
      voterMap[uid] = choice;
      const updated = await prisma.venuePoll.update({
        where: { id: pollId },
        data: {
          votesA: choice === 'A' ? poll.votesA + 1 : poll.votesA,
          votesB: choice === 'B' ? poll.votesB + 1 : poll.votesB,
          voterMap,
        },
      });
      emitVenueEvent(poll.venueId, 'VENUE_POLL_UPDATED', updated);
      return updated;
    },
    recordGameMatchResult: async (_: any, args: any, context: any) => {
      const uid = requireAuth(context);
      const [config, user] = await Promise.all([
        prisma.venuePerkConfig.upsert({ where: { venueId: args.venueId }, update: {}, create: { venueId: args.venueId } }),
        prisma.user.findUnique({ where: { id: uid }, select: { name: true } }),
      ]);
      const rewardGranted = args.won ? config.gameWinRewardPts : 10;
      const created = await prisma.socialGameMatch.create({
        data: {
          venueId: args.venueId,
          gameType: args.gameType,
          category: args.category || 'GENERAL',
          challengerId: uid,
          challengerName: user?.name || 'Challenger',
          opponentName: args.opponentName,
          won: args.won,
          wagerPoints: args.wagerPoints,
          scoreSummary: args.scoreSummary,
          tauntLog: args.tauntEmoji ? [{ emoji: args.tauntEmoji, by: uid, at: new Date().toISOString() }] : [],
        },
      });
      emitVenueEvent(args.venueId, 'GAME_MATCH_COMPLETED', { ...created, rewardGranted });
      return { ...created, rewardGranted, createdAt: created.createdAt.toISOString() };
    },
    sendGameTaunt: async (_: any, { matchId, emoji, message }: any, context: any) => {
      const uid = requireAuth(context);
      const match = await prisma.socialGameMatch.findUnique({ where: { id: matchId } });
      if (!match) throw new GraphQLError('Match not found');
      const log = Array.isArray(match.tauntLog) ? [...(match.tauntLog as any[])] : [];
      log.push({ emoji, message, by: uid, at: new Date().toISOString() });
      await prisma.socialGameMatch.update({ where: { id: matchId }, data: { tauntLog: log } });
      emitVenueEvent(match.venueId, 'GAME_TAUNT', { matchId, emoji, message, by: uid });
      return true;
    },
    sendCheers: async (_: any, { venueId, receiverId, sharedHook }: any, context: any) => {
      const uid = requireAuth(context);
      const user = await prisma.user.findUnique({ where: { id: uid }, select: { name: true } });
      const created = await prisma.doubleOptInCheers.create({
        data: {
          venueId,
          senderId: uid,
          senderName: user?.name || 'Guest',
          receiverId,
          sharedHook,
          accepted: false,
          expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
        },
      });
      emitVenueEvent(venueId, 'CHEERS_SENT', created);
      return { ...created, expiresAt: created.expiresAt.toISOString() };
    },
    acceptCheers: async (_: any, { cheersId }: any, context: any) => {
      const uid = requireAuth(context);
      const existing = await prisma.doubleOptInCheers.findUnique({ where: { id: cheersId } });
      if (!existing) throw new GraphQLError('Cheers invitation not found');
      if (existing.receiverId !== uid && existing.senderId !== uid) {
        throw new GraphQLError('Forbidden', { extensions: { code: 'FORBIDDEN' } });
      }
      const updated = await prisma.doubleOptInCheers.update({
        where: { id: cheersId },
        data: { accepted: true },
      });
      emitVenueEvent(existing.venueId, 'CHEERS_ACCEPTED', updated);
      return { ...updated, expiresAt: updated.expiresAt.toISOString() };
    },
    submitPersonalityQuizBurst: async (_: any, { answersJson }: any, context: any) => {
      const uid = requireAuth(context);
      let incoming: Record<string, unknown> = {};
      try {
        incoming = JSON.parse(answersJson || '{}');
      } catch {
        throw new GraphQLError('Invalid answersJson payload', { extensions: { code: 'BAD_USER_INPUT' } });
      }
      const existing = await prisma.userPersonalityProfile.findUnique({ where: { userId: uid } });
      const merged: Record<string, number> =
        existing && typeof existing.answers === 'object' && existing.answers !== null
          ? { ...(existing.answers as Record<string, number>) }
          : {};
      for (const [k, v] of Object.entries(incoming)) {
        const num = Number(v);
        if (!Number.isInteger(num) || num < 1 || num > 5) {
          throw new GraphQLError(`Answer for ${k} must be an integer between 1 and 5`, { extensions: { code: 'BAD_USER_INPUT' } });
        }
        merged[k] = num;
      }
      const evalRes = evaluatePersonalityAnswers(merged);
      const saved = await prisma.userPersonalityProfile.upsert({
        where: { userId: uid },
        update: {
          answers: merged,
          completedCategories: evalRes.completedCategories,
          answeredCount: evalRes.answeredCount,
          totalQuestions: evalRes.totalQuestions,
          completionPct: evalRes.completionPct,
          archetype: evalRes.archetype,
          archetypeTagline: evalRes.archetypeTagline,
          traitScores: evalRes.traitScores,
        },
        create: {
          userId: uid,
          answers: merged,
          completedCategories: evalRes.completedCategories,
          answeredCount: evalRes.answeredCount,
          totalQuestions: evalRes.totalQuestions,
          completionPct: evalRes.completionPct,
          archetype: evalRes.archetype,
          archetypeTagline: evalRes.archetypeTagline,
          traitScores: evalRes.traitScores,
        },
      });
      return {
        userId: saved.userId,
        answersJson: JSON.stringify(saved.answers ?? merged),
        completedCategories: saved.completedCategories,
        answeredCount: saved.answeredCount,
        totalQuestions: saved.totalQuestions,
        completionPct: saved.completionPct,
        confidenceTier: evalRes.confidenceTier,
        archetype: saved.archetype,
        archetypeTagline: saved.archetypeTagline,
        traitScoresJson: JSON.stringify(saved.traitScores ?? evalRes.traitScores),
      };
    },
    createViralInviteLink: async (_: any, { linkType, title, venueId, venueName, maxUses, metadataJson }: any, context: any) => {
      const uid = requireAuth(context);
      const user = await prisma.user.findUnique({ where: { id: uid }, select: { name: true } });
      const prefixes: Record<string, string> = {
        COMPATIBILITY_CHECK: 'MATCH',
        ARCADE_DUEL: 'DUEL',
        VIP_GUEST_PASS: 'VIP',
        NIGHT_ROUTE_RSVP: 'ROUTE',
        FILM_DROP_UNLOCK: 'FILM',
      };
      const cleanType = String(linkType || 'VIP_GUEST_PASS').toUpperCase();
      const prefix = prefixes[cleanType] ?? 'ICE';
      const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      const code = `${prefix}-${suffix}`;
      let parsedMeta: any = {};
      try {
        parsedMeta = metadataJson ? JSON.parse(metadataJson) : {};
      } catch {
        parsedMeta = {};
      }
      const created = await prisma.viralInviteLink.create({
        data: {
          code,
          creatorId: uid,
          creatorName: user?.name || 'Icebreaker Host',
          linkType: cleanType,
          venueId: venueId ?? 'venue-1',
          venueName: venueName ?? 'Neon Underground',
          title,
          metadataJson: parsedMeta,
          maxUses: Math.max(1, Math.min(50, maxUses ?? 5)),
          usesCount: 0,
          claimedBy: [],
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });
      return {
        ...created,
        metadataJson: JSON.stringify(created.metadataJson ?? {}),
        shareUrl: `https://sentaient.com/join?code=${encodeURIComponent(created.code)}&type=${encodeURIComponent(created.linkType)}`,
        expiresAt: created.expiresAt.toISOString(),
      };
    },
    claimViralInviteLink: async (_: any, { code, guestName, responseJson }: any, context: any) => {
      const normalized = String(code || '').trim().toUpperCase();
      const existing = await prisma.viralInviteLink.findUnique({ where: { code: normalized } });
      if (!existing) {
        throw new GraphQLError('Invite link not found', { extensions: { code: 'BAD_USER_INPUT' } });
      }
      if (existing.expiresAt.getTime() < Date.now() || existing.usesCount >= existing.maxUses) {
        throw new GraphQLError('This invite link has expired or reached its claim limit', { extensions: { code: 'BAD_USER_INPUT' } });
      }
      const claimer = {
        userId: context?.user?.uid || null,
        guestName: guestName || 'New Guest',
        responseJson: responseJson || null,
        claimedAt: new Date().toISOString(),
      };
      const nextClaimed = Array.isArray(existing.claimedBy) ? [...(existing.claimedBy as any[]), claimer] : [claimer];
      const updated = await prisma.viralInviteLink.update({
        where: { code: normalized },
        data: { usesCount: existing.usesCount + 1, claimedBy: nextClaimed },
      });
      const rewards: Record<string, string> = {
        COMPATIBILITY_CHECK: 'Compatibility Card Unlocked + 7-Day Pro Trial Ready!',
        ARCADE_DUEL: 'Duel Result Locked! Claim $3 Off Next Drink & 75 Loyalty Pts in App.',
        VIP_GUEST_PASS: 'Plus-One VIP Guest Pass Activated (Priority Line-Skip + Instant Silver Boost)!',
        NIGHT_ROUTE_RSVP: 'Spot Locked on Tonight’s VIP Evening Route!',
        FILM_DROP_UNLOCK: 'Morning-After Disposable Film Roll Unlocked!',
      };
      return {
        success: true,
        code: updated.code,
        linkType: updated.linkType,
        rewardSummary: rewards[updated.linkType] ?? 'Icebreaker VIP Bonus Unlocked!',
        usesCount: updated.usesCount,
        maxUses: updated.maxUses,
      };
    }
  },
  
  ProductTag: {
    product: (parent: any) => prisma.product.findUnique({ where: { id: parent.productId } })
  }
};

async function startServer() {
  const app = express();
  app.use(globalLimiter);
  
  // Security Hardening
  app.use(helmet({
    contentSecurityPolicy: (process.env.NODE_ENV === 'production') ? undefined : false,
    crossOriginEmbedderPolicy: false
  }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // Limit each IP to 1000 requests per window
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' }
  });

  // Healthcheck for load balancers & Kubernetes / Render probes
  app.get('/healthz', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({ status: 'ok', database: 'connected', redis: redisClient.isReady ? 'connected' : 'standby', timestamp: new Date().toISOString() });
    } catch (err: any) {
      res.status(503).json({ status: 'degraded', error: err.message });
    }
  });

  // Real-Time Server-Sent Events (SSE) stream for B2B Portal terminals
  app.get('/api/events/venue/:venueId', (req, res) => {
    const { venueId } = req.params;
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const onEvent = (evt: any) => {
      res.write(`data: ${JSON.stringify(evt)}\n\n`);
    };
    venueEvents.on(`venue:${venueId}`, onEvent);
    const heartbeat = setInterval(() => res.write(': ping\n\n'), 25000);
    req.on('close', () => {
      clearInterval(heartbeat);
      venueEvents.off(`venue:${venueId}`, onEvent);
    });
  });

  // Low-latency AI Token Streaming (SSE) endpoint
  app.post('/api/ai/stream', express.json(), async (req, res) => {
    const { prompt, tier } = req.body || {};
    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'prompt is required' });
      return;
    }
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    try {
      for await (const token of routeAICompletionStream({ prompt, tier: tier === 'frontier' ? 'frontier' : 'fast' })) {
        res.write(`data: ${JSON.stringify({ token })}\n\n`);
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    } catch {
      res.write(`data: ${JSON.stringify({ error: 'stream_failed' })}\n\n`);
    } finally {
      res.end();
    }
  });

  // POS Webhook (Toast / Square / Clover Express Bar & Inventory sync)
  app.post('/api/webhooks/pos/toast-square', express.json(), async (req, res) => {
    try {
      const { venueId, orderId, status } = req.body || {};
      if (orderId && status) {
        await prisma.expressDrinkOrder.update({ where: { id: orderId }, data: { status } }).catch(() => null);
        if (venueId) emitVenueEvent(venueId, 'EXPRESS_ORDER_UPDATED', { orderId, status });
      }
      res.status(200).json({ received: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  // Pioneer Rekordbox / Serato Live Deck Ingestion Webhook
  app.post('/api/webhooks/dj/rekordbox', express.json(), async (req, res) => {
    const { venueId, trackTitle, artist, bpm, musicalKey } = req.body || {};
    if (!venueId || !trackTitle) {
      res.status(400).json({ error: 'venueId and trackTitle required' });
      return;
    }
    const deck = { trackTitle, artist: artist || 'Unknown', bpm: Number(bpm) || 126, musicalKey: musicalKey || 'Am', updatedAt: new Date().toISOString() };
    rekordboxDeckState.set(venueId, deck);
    emitVenueEvent(venueId, 'REKORDBOX_DECK_SYNC', deck);
    res.status(200).json({ synced: true, deck });
  });

  // Apply to all API routes
  app.use('/graphql', apiLimiter);
  app.use('/api/', apiLimiter);
  
  // Basic Password Auth for Admin API
  const adminAuth = (req: any, res: any, next: any) => {
    const b64auth = (req.headers.authorization || '').split(' ')[1] || '';
    const [login, password] = Buffer.from(b64auth, 'base64').toString().split(':');
    if (login && password && login === 'admin' && password === 'icebreaker2026') {
      return next();
    }
    res.set('WWW-Authenticate', 'Basic realm="401"');
    res.status(401).send('Authentication required.');
  };

  // Serve static admin dashboard
  app.use('/admin', adminAuth, express.static(path.join(__dirname, '../admin')));

  // Detailed Analytics API for Analyst review
  app.get('/api/admin/stats', adminAuth, async (req, res) => {
    try {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      // Acquisition & Retention
      const totalUsers = await prisma.user.count();
      const mau = await prisma.user.count({ where: { lastActiveAt: { gte: thirtyDaysAgo } } });
      const dau = await prisma.user.count({ where: { lastActiveAt: { gte: oneDayAgo } } });

      // Engagement
      const totalCheckIns = await prisma.checkIn.count();
      const totalRequests = await prisma.meetingRequest.count();
      const acceptedRequests = await prisma.meetingRequest.count({ where: { status: 'ACCEPTED' } });
      const acceptanceRate = totalRequests > 0 ? (acceptedRequests / totalRequests) * 100 : 0;

      // Business & Marketing: Top locations (Group by locationName)
      const topLocations = await prisma.meetingRequest.groupBy({
        by: ['locationName'],
        _count: { locationName: true },
        orderBy: { _count: { locationName: 'desc' } },
        take: 10,
      });

      // Trust & Safety
      const users = await prisma.user.findMany({ select: { trustScore: true } });
      const avgTrustScore = users.length > 0 ? users.reduce((acc, u) => acc + u.trustScore, 0) / users.length : 5.0;

      // Openness Signals
      const profiles = await prisma.opennessProfile.findMany({ select: { activeColors: true } });
      const colorCounts: Record<string, number> = {};
      profiles.forEach(p => p.activeColors.forEach(c => {
        colorCounts[c] = (colorCounts[c] || 0) + 1;
      }));

      res.json({
        acquisition: { totalUsers, dau, mau },
        engagement: { totalCheckIns, totalRequests, acceptedRequests, acceptanceRate },
        business: { topLocations },
        trust: { avgTrustScore },
        signals: colorCounts
      });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig as string, process.env.STRIPE_WEBHOOK_SECRET || 'whsec_mock');
    } catch (err: any) {
      res.status(400).send(`Webhook Error: ${err.message}`);
      return;
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as any;
      if (session.client_reference_id) {
        await prisma.bounty.update({
          where: { id: session.client_reference_id },
          data: { paymentStatus: 'PAID', isActive: true },
        });
      }
    }
    res.json({ received: true });
  });

  const JWT_SECRET = process.env.JWT_SECRET || 'fallback_native_jwt_secret_do_not_use_in_prod';

  app.post('/api/auth/native-register', async (req, res) => {
    try {
      const { email, password, name, username } = req.body;
      if (!email || !password || !name || !username) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const existingUser = await prisma.user.findFirst({
        where: { OR: [{ email }, { username }] }
      });

      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: {
          id: `native-${Date.now()}`,
          email,
          name,
          username,
          passwordHash,
          referralCode: `REF${Math.floor(Math.random() * 100000)}`
        }
      });

      const token = jwt.sign({ uid: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, user: { id: user.id, email: user.email, name: user.name, username: user.username } });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  app.post('/api/auth/native-login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: 'Missing email or password' });
      }

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || !user.passwordHash) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const isValid = await bcrypt.compare(password, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign({ uid: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, user: { id: user.id, email: user.email, name: user.name, username: user.username } });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  const server = new ApolloServer({
    typeDefs,
    resolvers,
    validationRules: [depthLimit(10)],
    formatError: (formattedError, error) => {
      // Log errors to console in backend for monitoring
      console.error(formattedError);
      return formattedError;
    },
  });
  
  await server.start();
  
  app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'] as string;
    let event;

    try {
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET || 'whsec_test_123');
    } catch (err: any) {
      console.error(`Webhook signature verification failed.`, err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      
      if (session.id) {
        await prisma.bounty.updateMany({
          where: { stripeSessionId: session.id },
          data: {
            isActive: true,
            paymentStatus: 'PAID'
          }
        });
        
        await prisma.swarmCampaign.updateMany({
          where: { stripeSessionId: session.id },
          data: {
            isActive: true,
            paymentStatus: 'PAID'
          }
        });
        console.log(`[Stripe Webhook] Payment completed for session: ${session.id}`);
      }
    }

    res.json({ received: true });
  });

  app.use(
    '/graphql',
    cors<cors.CorsRequest>(),
    express.json(),
    (expressMiddleware(server, {
      context: async ({ req }: any) => {
        const staffPin = req.headers['x-staff-pin'] as string | undefined;
        const token = req.headers.authorization?.split('Bearer ')[1];
        if (token) {
          try {
            // Check if it's a native JWT
            const decodedJwt = jwt.verify(token, process.env.JWT_SECRET || 'fallback_native_jwt_secret_do_not_use_in_prod') as any;
            if (decodedJwt && decodedJwt.uid) {
              return { user: decodedJwt, staffPin };
            }
          } catch (jwtError) {
            // Fallback to Firebase verifyIdToken
            try {
              const decodedToken = await getAuth().verifyIdToken(token);
              return { user: decodedToken, staffPin };
            } catch (fbError) {
              console.error('Error verifying auth token (both JWT and Firebase failed)');
            }
          }
        }
        // Only allow dev-user-id fallback outside production
        return {
          user: process.env.NODE_ENV === 'production' ? null : { uid: 'dev-user-id' },
          staffPin,
        };
      },
    }) as any),
  );
  
  const PORT = process.env.PORT || 4000;
  await initCronJobs();

  app.listen(PORT, () => {
    console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`);
    console.log(`📊 Admin Dashboard ready at http://localhost:${PORT}/admin`);
  });

  setInterval(runPredictiveMatchmaking, 5 * 60 * 1000);
}

if (require.main === module) {
  startServer().catch(console.error);
}
