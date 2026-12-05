import {
  translateDirectMessage,
  translateDmThread,
  type TranslationRegister,
  type TranslationResult,
} from './translation-engine';

export interface DmMessage {
  messageId: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderLang: string;
  text: string;
  register: TranslationRegister;
  createdAt: string;
}

export interface LocalizedDmMessage extends DmMessage {
  translation: TranslationResult;
}

const DM_STORAGE_PREFIX = 'maya_dm_room_v1_';
const dmFallbackStore = new Map<string, DmMessage[]>();

function getRoomKey(roomId: string): string {
  return `${DM_STORAGE_PREFIX}${roomId || 'global-bilingual-room'}`;
}

export function loadDmRoomMessages(roomId = 'global-bilingual-room'): DmMessage[] {
  const key = getRoomKey(roomId);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [...(dmFallbackStore.get(key) || [])];
}

function saveDmRoomMessages(roomId: string, messages: DmMessage[]): void {
  const key = getRoomKey(roomId);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, JSON.stringify(messages));
      return;
    } catch {}
  }
  dmFallbackStore.set(key, messages);
}

export function clearDmRoom(roomId = 'global-bilingual-room'): void {
  saveDmRoomMessages(roomId, []);
}

export async function postDmMessage(params: {
  roomId?: string;
  senderId: string;
  senderName: string;
  senderLang?: string;
  recipientLang: string;
  text: string;
  register?: TranslationRegister;
}): Promise<LocalizedDmMessage> {
  const roomId = params.roomId || 'global-bilingual-room';
  const register: TranslationRegister = params.register || 'casual';
  const msg: DmMessage = {
    messageId: `dm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    roomId,
    senderId: params.senderId,
    senderName: params.senderName,
    senderLang: params.senderLang || 'auto',
    text: params.text.trim(),
    register,
    createdAt: new Date().toISOString(),
  };

  const existing = loadDmRoomMessages(roomId);
  saveDmRoomMessages(roomId, [...existing, msg].slice(-100));

  const translation = await translateDirectMessage({
    messageId: msg.messageId,
    senderId: msg.senderId,
    senderLang: msg.senderLang,
    recipientLang: params.recipientLang,
    text: msg.text,
    register,
  });

  return { ...msg, translation };
}

export async function getLocalizedDmRoom(
  roomId = 'global-bilingual-room',
  viewerLang = 'en',
  register: TranslationRegister = 'casual'
): Promise<LocalizedDmMessage[]> {
  const raw = loadDmRoomMessages(roomId);
  const translated = await translateDmThread(raw, viewerLang, register);
  return translated.map((item, idx) => ({
    ...raw[idx],
    translation: item.translation,
  }));
}
