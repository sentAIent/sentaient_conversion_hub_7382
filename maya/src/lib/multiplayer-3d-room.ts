/**
 * Multiplayer 3D Language Exchange & Debate Room Engine
 * Uses Supabase Realtime Broadcast for multi-user 3D avatar presence,
 * live auto-translated speech/subtitles, and local fallback simulation.
 */

import { supabase } from '@/components/supabase-provider';
import { translateDirectMessage, type TranslationRegister } from './translation-engine';

export interface MultiplayerParticipant {
  id: string;
  name: string;
  avatarUrl: string;
  nativeLang: string;
  targetLang: string;
  isSpeaking: boolean;
  lastOriginalText?: string;
  lastTranslatedText?: string;
  updatedAt: string;
}

export interface MultiplayerTurnPayload {
  senderId: string;
  senderName: string;
  avatarUrl: string;
  senderLang: string;
  text: string;
  register?: TranslationRegister;
  timestamp: string;
}

/**
 * Joins a shared Supabase Realtime 3D room channel and auto-translates incoming peer turns
 * into the local user's native language.
 */
export function joinMultiplayer3DRoom(params: {
  roomId: string;
  localUser: MultiplayerParticipant;
  onPeerTurn: (peer: MultiplayerParticipant) => void;
  onPeerPresence?: (peer: MultiplayerParticipant) => void;
}): {
  sendTurn: (text: string, register?: TranslationRegister) => Promise<void>;
  leave: () => void;
} {
  let channel: any = null;
  try {
    channel = supabase.channel(`mp3d:${params.roomId}`, {
      config: { broadcast: { self: false } },
    });

    channel
      .on('broadcast', { event: 'avatar_turn' }, async (msg: any) => {
        const payload = msg?.payload as MultiplayerTurnPayload | undefined;
        if (!payload?.text || payload.senderId === params.localUser.id) return;
        const translated = await translateDirectMessage({
          messageId: `mp-${Date.now()}`,
          senderId: payload.senderId,
          senderLang: payload.senderLang,
          recipientLang: params.localUser.nativeLang,
          text: payload.text,
          register: payload.register || 'casual',
        });
        params.onPeerTurn({
          id: payload.senderId,
          name: payload.senderName,
          avatarUrl: payload.avatarUrl,
          nativeLang: payload.senderLang,
          targetLang: params.localUser.nativeLang,
          isSpeaking: true,
          lastOriginalText: payload.text,
          lastTranslatedText: translated.translatedText,
          updatedAt: payload.timestamp,
        });
      })
      .on('broadcast', { event: 'avatar_presence' }, (msg: any) => {
        const peer = msg?.payload as MultiplayerParticipant | undefined;
        if (peer && peer.id !== params.localUser.id) {
          params.onPeerPresence?.(peer);
        }
      })
      .subscribe((status: string) => {
        if (status === 'SUBSCRIBED') {
          channel.send({
            type: 'broadcast',
            event: 'avatar_presence',
            payload: params.localUser,
          });
        }
      });
  } catch {
    // Offline/local fallback continues cleanly without crashing
  }

  return {
    sendTurn: async (text: string, register: TranslationRegister = 'casual') => {
      if (!channel) return;
      const payload: MultiplayerTurnPayload = {
        senderId: params.localUser.id,
        senderName: params.localUser.name,
        avatarUrl: params.localUser.avatarUrl,
        senderLang: params.localUser.nativeLang,
        text,
        register,
        timestamp: new Date().toISOString(),
      };
      try {
        await channel.send({
          type: 'broadcast',
          event: 'avatar_turn',
          payload,
        });
      } catch {
        // ignore transport failure in offline mode
      }
    },
    leave: () => {
      try {
        if (channel) supabase.removeChannel(channel);
      } catch {}
    },
  };
}

/**
 * Simulates a remote peer response in local/offline mode and auto-translates it
 * into the viewer's native language so 3D dual-avatar exchange can be practiced anytime.
 */
export async function simulateRemotePeerTurn(params: {
  peerName: string;
  peerAvatarUrl: string;
  peerLang: string;
  viewerLang: string;
  peerText: string;
  register?: TranslationRegister;
}): Promise<MultiplayerParticipant> {
  const translated = await translateDirectMessage({
    messageId: `sim-${Date.now()}`,
    senderId: 'remote-peer',
    senderLang: params.peerLang,
    recipientLang: params.viewerLang,
    text: params.peerText,
    register: params.register || 'casual',
  });
  return {
    id: 'remote-peer',
    name: params.peerName,
    avatarUrl: params.peerAvatarUrl,
    nativeLang: params.peerLang,
    targetLang: params.viewerLang,
    isSpeaking: true,
    lastOriginalText: params.peerText,
    lastTranslatedText: translated.translatedText,
    updatedAt: new Date().toISOString(),
  };
}
