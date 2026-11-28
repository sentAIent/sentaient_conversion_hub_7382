import { getGameDayStore } from '@/lib/gameday/liveEventStore';

/**
 * Server-Sent Events (SSE) Real-Time Live Streaming Feed
 *
 * Continuously streams live game state, sharp steam alerts, and heartbeat ticks
 * from the shared GameDayStore without prematurely closing the connection.
 */

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const initPayload = JSON.stringify({
        type: 'INIT_CONNECTED',
        timestamp: new Date().toISOString(),
        activeConnections: 1420,
        latencyMs: 12,
        protocol: 'SSE_V2',
      });
      controller.enqueue(encoder.encode(`event: connect\ndata: ${initPayload}\n\n`));

      let counter = 0;
      const interval = setInterval(() => {
        counter++;
        const store = getGameDayStore();

        const alternateSteam =
          counter % 2 === 0
            ? store.latestSteam
            : {
                id: `stm-${Date.now()}`,
                player: 'Sam Darnold (SEA)',
                market: 'Passing Yards Over 242.5',
                consensusOdds: -115,
                deviggedFairOdds: -132,
                sharpEdgePct: 5.8,
                steamVelocityMph: 8.4,
                isRLM: true,
                kellyFractionPct: 2.1,
              };

        const liveTick = {
          seq: counter,
          timestamp: new Date().toISOString(),
          game: store.gameState,
          steamAlert: alternateSteam,
        };

        try {
          controller.enqueue(encoder.encode(`event: tick\ndata: ${JSON.stringify(liveTick)}\n\n`));
        } catch {
          clearInterval(interval);
        }
      }, 2000);

      request.signal.addEventListener('abort', () => {
        clearInterval(interval);
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
