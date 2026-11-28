import cron from 'node-cron';
import { PrismaClient } from '@prisma/client';
import { runBountyScraper } from './scraper';
import { stripe } from './stripe';

const prisma = new PrismaClient();

export async function processExpiredTableQuorums(): Promise<number> {
  const expired = await prisma.tableQuorumReservation.findMany({
    where: {
      status: 'HELD_PENDING_QUORUM',
      expiresAt: { lt: new Date() },
    },
  });

  for (const reservation of expired) {
    const members = Array.isArray(reservation.members) ? (reservation.members as any[]) : [];
    for (const member of members) {
      if (member?.stripePaymentIntentId) {
        await stripe.refunds.create({ payment_intent: member.stripePaymentIntentId }).catch(() => {});
      }
    }
    await prisma.tableQuorumReservation.update({
      where: { id: reservation.id },
      data: { status: 'RELEASED_REFUNDED' },
    });
  }
  return expired.length;
}

export const initCronJobs = async () => {
  console.log('[Cron] Initializing background jobs...');

  // Ensure System User exists for Bounties
  let systemUser = await prisma.user.findUnique({
    where: { email: 'system@sentaient.com' }
  });

  if (!systemUser) {
    console.log('[Cron] Creating System Venue account...');
    systemUser = await prisma.user.create({
      data: {
        id: '00000000-0000-0000-0000-000000000000', // Static system ID
        name: 'Sentaient System Agent',
        username: 'sentaient_system',
        email: 'system@sentaient.com',
        emailVerified: true,
        isActive: true,
        referralCode: 'SYSTEM_BOT',
      }
    });
  }

  const systemVenueId = systemUser.id;

  // Schedule the crawler to run every day at midnight
  // For testing, you could change this to '* * * * *' (every minute)
  cron.schedule('0 0 * * *', async () => {
    console.log('[Cron] Running daily Crawlee Bounty extraction...');
    try {
      await runBountyScraper(systemVenueId);
      console.log('[Cron] Extraction complete.');
    } catch (error) {
      console.error('[Cron] Crawler failed:', error);
    }
  });

  // Schedule Table Quorum auto-refund sweep every minute
  cron.schedule('* * * * *', async () => {
    try {
      const released = await processExpiredTableQuorums();
      if (released > 0) {
        console.log(`[Cron] Auto-released ${released} expired Table Quorum hold(s) and refunded escrow.`);
      }
    } catch (error) {
      console.error('[Cron] Table Quorum refund sweep failed:', error);
    }
  });

  console.log('[Cron] Background jobs successfully scheduled.');
};
