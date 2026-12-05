import type { CEFRLevel } from './language-immersion';

export interface StoryLine {
  speaker: string;
  text: string;
  translation: string;
}

export interface InteractiveStory {
  id: string;
  trackId: string;
  title: string;
  cefrLevel: CEFRLevel;
  lines: StoryLine[];
  question: string;
  options: string[];
  correctIndex: number;
  xpReward: number;
}

export const INTERACTIVE_STORIES: InteractiveStory[] = [
  {
    id: 'story-vi-en-1',
    trackId: 'vi->en',
    title: 'Buổi họp khách hàng đầu tiên (First Client Sync)',
    cefrLevel: 'B1',
    lines: [
      {
        speaker: 'Sarah',
        text: 'Thanks for joining! Did you send the updated proposal yesterday?',
        translation: 'Cảm ơn đã tham gia! Hôm qua bạn đã gửi bản đề xuất cập nhật chưa?',
      },
      {
        speaker: 'Minh',
        text: 'Yes, I worked on it last night and emailed two revised options this morning.',
        translation: 'Rồi ạ, tối qua tôi đã hoàn thiện và sáng nay gửi email hai phương án chỉnh sửa.',
      },
    ],
    question: 'When did Minh email the two revised options?',
    options: ['Last week', 'This morning', 'Tomorrow afternoon'],
    correctIndex: 1,
    xpReward: 30,
  },
  {
    id: 'story-en-vi-1',
    trackId: 'en->vi',
    title: 'Cà phê sáng ở Quận 1 (Morning Coffee in District 1)',
    cefrLevel: 'A1',
    lines: [
      {
        speaker: 'Barista',
        text: 'Chào anh! Hôm nay anh muốn uống gì ạ?',
        translation: 'Hello! What would you like to drink today?',
      },
      {
        speaker: 'Alex',
        text: 'Cho anh một ly cà phê sữa đá ít đường nhé.',
        translation: 'Please give me one iced milk coffee with less sugar.',
      },
    ],
    question: 'What did Alex customize in his drink order?',
    options: ['Extra hot', 'Less sugar (ít đường)', 'No ice'],
    correctIndex: 1,
    xpReward: 25,
  },
  {
    id: 'story-en-es-1',
    trackId: 'en->es',
    title: 'La reunión en Madrid (The Meeting in Madrid)',
    cefrLevel: 'A2',
    lines: [
      {
        speaker: 'Elena',
        text: 'Hola, ¿estás en la oficina hoy o trabajas desde casa?',
        translation: 'Hi, are you at the office today or working from home?',
      },
      {
        speaker: 'Carlos',
        text: 'Estoy en la oficina; la presentación empieza a las diez.',
        translation: 'I am at the office; the presentation starts at ten.',
      },
    ],
    question: 'Why is Carlos at the office today?',
    options: ['His presentation starts at ten', 'His internet is down', 'He has lunch with a friend'],
    correctIndex: 0,
    xpReward: 25,
  },
  {
    id: 'story-en-fr-1',
    trackId: 'en->fr',
    title: 'Un café à Paris (Coffee in Paris)',
    cefrLevel: 'A1',
    lines: [
      {
        speaker: 'Serveur',
        text: 'Bonjour ! Vous désirez prendre quelque chose ?',
        translation: 'Hello! Would you like to order something?',
      },
      {
        speaker: 'Claire',
        text: 'Oui, je voudrais un café crème et un croissant, s’il vous plaît.',
        translation: 'Yes, I would like a coffee with cream and a croissant, please.',
      },
    ],
    question: 'What did Claire order with her coffee?',
    options: ['A baguette', 'A croissant', 'Orange juice'],
    correctIndex: 1,
    xpReward: 25,
  },
  {
    id: 'story-fr-en-1',
    trackId: 'fr->en',
    title: 'Daily Standup in English (Réunion d’équipe)',
    cefrLevel: 'B1',
    lines: [
      {
        speaker: 'Alex',
        text: 'Are you working from the office today?',
        translation: 'Travaillez-vous depuis le bureau aujourd’hui ?',
      },
      {
        speaker: 'Camille',
        text: 'Yes, I agree with the timeline and I am finishing the slides now.',
        translation: 'Oui, je suis d’accord avec le calendrier et je termine les diapositives maintenant.',
      },
    ],
    question: 'What is Camille doing right now?',
    options: ['Finishing the slides', 'Taking a train', 'Starting lunch'],
    correctIndex: 0,
    xpReward: 30,
  },
  {
    id: 'story-en-ja-1',
    trackId: 'en->ja',
    title: '東京駅への道 (Way to Tokyo Station)',
    cefrLevel: 'A1',
    lines: [
      {
        speaker: 'Traveler',
        text: 'すみません、東京駅に行きたいですが、どの電車に乗ればいいですか？',
        translation: 'Excuse me, I want to go to Tokyo Station; which train should I take?',
      },
      {
        speaker: 'Station Staff',
        text: '三番線の山手線に乗ってください。',
        translation: 'Please take the Yamanote Line on Platform 3.',
      },
    ],
    question: 'Which platform should the traveler go to?',
    options: ['Platform 1', 'Platform 3', 'Platform 5'],
    correctIndex: 1,
    xpReward: 25,
  },
  {
    id: 'story-ja-en-1',
    trackId: 'ja->en',
    title: 'Client Check-in (クライアントとの打ち合わせ)',
    cefrLevel: 'B1',
    lines: [
      {
        speaker: 'Emma',
        text: 'Did you bring a new laptop for the demo?',
        translation: 'デモ用に新しいノートパソコンを持ってきましたか？',
      },
      {
        speaker: 'Kenji',
        text: 'Yes, I have a new laptop and I will show the prototype after lunch.',
        translation: 'はい、新しいノートパソコンを持っており、昼食後に試作品をお見せします。',
      },
    ],
    question: 'When will Kenji show the prototype?',
    options: ['Before breakfast', 'After lunch', 'Next Friday'],
    correctIndex: 1,
    xpReward: 30,
  },
  {
    id: 'story-en-ko-1',
    trackId: 'en->ko',
    title: '서울 카페 주문 (Ordering at a Seoul Café)',
    cefrLevel: 'A1',
    lines: [
      {
        speaker: 'Barista',
        text: '어서 오세요! 무엇을 드릴까요?',
        translation: 'Welcome! What can I get for you?',
      },
      {
        speaker: 'Jina',
        text: '따뜻한 아메리카노 한 잔 주세요.',
        translation: 'One hot Americano, please.',
      },
    ],
    question: 'What temperature did Jina ask for?',
    options: ['Iced', 'Hot (따뜻한)', 'Room temperature'],
    correctIndex: 1,
    xpReward: 25,
  },
  {
    id: 'story-ko-en-1',
    trackId: 'ko->en',
    title: 'Morning Briefing (아침 브리핑)',
    cefrLevel: 'B1',
    lines: [
      {
        speaker: 'David',
        text: 'It is raining outside, so let us meet indoors.',
        translation: '밖에 비가 오고 있으니 실내에서 만납시다.',
      },
      {
        speaker: 'Minji',
        text: 'Sounds good! I brought two books and the project notes.',
        translation: '좋아요! 책 두 권과 프로젝트 노트를 가져왔어요.',
      },
    ],
    question: 'Why are David and Minji meeting indoors?',
    options: ['It is raining outside', 'The park is closed', 'They have no umbrellas'],
    correctIndex: 0,
    xpReward: 30,
  },
  {
    id: 'story-en-pt-1',
    trackId: 'en->pt',
    title: 'Café da Manhã em São Paulo',
    cefrLevel: 'A1',
    lines: [
      {
        speaker: 'Lucas',
        text: 'Bom dia! Estou no escritório hoje para a reunião.',
        translation: 'Good morning! I am at the office today for the meeting.',
      },
    ],
    question: 'Where is Lucas today?',
    options: ['At the office', 'At the airport', 'At the beach'],
    correctIndex: 0,
    xpReward: 25,
  },
  {
    id: 'story-pt-en-1',
    trackId: 'pt->en',
    title: 'Team Sync in English (Reunião de Equipe)',
    cefrLevel: 'B1',
    lines: [
      {
        speaker: 'Mariana',
        text: 'There is a meeting at ten, and I am ready to present.',
        translation: 'Há uma reunião às dez e estou pronta para apresentar.',
      },
    ],
    question: 'What time is the meeting?',
    options: ['At nine', 'At ten', 'At noon'],
    correctIndex: 1,
    xpReward: 25,
  },
  {
    id: 'story-en-ar-1',
    trackId: 'en->ar',
    title: 'في المكتب (At the Office)',
    cefrLevel: 'A1',
    lines: [
      {
        speaker: 'Tariq',
        text: 'صباح الخير، أنا في المكتب اليوم ومستعد للاجتماع.',
        translation: 'Good morning, I am at the office today and ready for the meeting.',
      },
    ],
    question: 'Where is Tariq today?',
    options: ['At the office', 'At home', 'In a taxi'],
    correctIndex: 0,
    xpReward: 25,
  },
  {
    id: 'story-ar-en-1',
    trackId: 'ar->en',
    title: 'English Workplace Update',
    cefrLevel: 'B1',
    lines: [
      {
        speaker: 'Layla',
        text: 'I am at the office today and I will review the proposal.',
        translation: 'أنا في المكتب اليوم وسأراجع المقترح.',
      },
    ],
    question: 'What will Layla review?',
    options: ['The proposal', 'The invoice', 'The menu'],
    correctIndex: 0,
    xpReward: 25,
  },
  {
    id: 'story-en-hi-1',
    trackId: 'en->hi',
    title: 'दफ़्तर में सुबह (Morning at the Office)',
    cefrLevel: 'A1',
    lines: [
      {
        speaker: 'Aarav',
        text: 'नमस्ते, मैं आज दफ़्तर में हूँ और मीटिंग के लिए तैयार हूँ।',
        translation: 'Hello, I am at the office today and ready for the meeting.',
      },
    ],
    question: 'Is Aarav ready for the meeting?',
    options: ['Yes', 'No', 'He is late'],
    correctIndex: 0,
    xpReward: 25,
  },
  {
    id: 'story-hi-en-1',
    trackId: 'hi->en',
    title: 'Project Alignment in English',
    cefrLevel: 'B1',
    lines: [
      {
        speaker: 'Priya',
        text: 'I understand this plan, and we can finalize the schedule today.',
        translation: 'मैं इस योजना को समझती हूँ, और हम आज समय-सारणी को अंतिम रूप दे सकते हैं।',
      },
    ],
    question: 'What can the team finalize today?',
    options: ['The schedule', 'The vacation', 'The lunch order'],
    correctIndex: 0,
    xpReward: 25,
  },
];

export function getStoriesForTrack(trackId: string): InteractiveStory[] {
  const exact = INTERACTIVE_STORIES.filter((s) => s.trackId === trackId);
  return exact.length > 0 ? exact : INTERACTIVE_STORIES;
}

export function scoreStoryChoice(
  storyId: string,
  selectedIndex: number
): { correct: boolean; xpEarned: number } {
  const story = INTERACTIVE_STORIES.find((s) => s.id === storyId);
  if (!story) return { correct: false, xpEarned: 0 };
  const correct = selectedIndex === story.correctIndex;
  return { correct, xpEarned: correct ? story.xpReward : 5 };
}
