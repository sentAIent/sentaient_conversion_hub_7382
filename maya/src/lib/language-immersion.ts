/**
 * Real-Time Dual-Language Immersion, CEFR Curriculum, SM-2 Spaced Repetition,
 * and Pronunciation Trainer Engine.
 */

export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface ImmersionLanguage {
  code: string;
  bcp47: string;
  name: string;
  nativeName: string;
  flag: string;
  samplePhrase: string;
  samplePhonetic: string;
  sampleTranslation: string;
  recommendedVoice: string;
}

export const IMMERSION_LANGUAGES: ImmersionLanguage[] = [
  {
    code: 'es',
    bcp47: 'es-ES',
    name: 'Spanish',
    nativeName: 'Español',
    flag: '🇪🇸',
    samplePhrase: 'Es un gran placer colaborar contigo en este proyecto.',
    samplePhonetic: 'es oon grahn plah-SEHR koh-lah-boh-RAHR kohn-TEE-goh',
    sampleTranslation: "It's a great pleasure to collaborate with you on this project.",
    recommendedVoice: 'Algenib',
  },
  {
    code: 'fr',
    bcp47: 'fr-FR',
    name: 'French',
    nativeName: 'Français',
    flag: '🇫🇷',
    samplePhrase: 'La clarté de vision mène à des résultats extraordinaires.',
    samplePhonetic: 'lah klahr-tay duh vee-zyohn mehn ah day zray-zool-tah',
    sampleTranslation: 'Clarity of vision leads to extraordinary results.',
    recommendedVoice: 'Algenib',
  },
  {
    code: 'ja',
    bcp47: 'ja-JP',
    name: 'Japanese',
    nativeName: '日本語',
    flag: '🇯🇵',
    samplePhrase: '日々の集中が大きな成果を生み出します。',
    samplePhonetic: 'Hibi no shūchū ga ōkina seika o umidashimasu.',
    sampleTranslation: 'Daily focus produces momentous outcomes.',
    recommendedVoice: 'Algenib',
  },
  {
    code: 'de',
    bcp47: 'de-DE',
    name: 'German',
    nativeName: 'Deutsch',
    flag: '🇩🇪',
    samplePhrase: 'Präzision und Ausdauer führen zum dauerhaften Erfolg.',
    samplePhonetic: 'pre-tsee-zee-OHN oont OWS-dow-er FOO-ren tsoom er-FOLK',
    sampleTranslation: 'Precision and endurance lead to lasting success.',
    recommendedVoice: 'Puck',
  },
  {
    code: 'zh',
    bcp47: 'zh-CN',
    name: 'Mandarin Chinese',
    nativeName: '中文',
    flag: '🇨🇳',
    samplePhrase: '不积跬步，无以至千里。',
    samplePhonetic: 'Bù jī kuǐ bù, wú yǐ zhì qiān lǐ.',
    sampleTranslation: 'Without small steady steps, one cannot reach a thousand miles.',
    recommendedVoice: 'Algenib',
  },
  {
    code: 'it',
    bcp47: 'it-IT',
    name: 'Italian',
    nativeName: 'Italiano',
    flag: '🇮🇹',
    samplePhrase: 'La semplicità è la suprema sofisticazione.',
    samplePhonetic: 'lah sehm-plee-chee-TAH eh lah soo-PREH-mah',
    sampleTranslation: 'Simplicity is the ultimate sophistication.',
    recommendedVoice: 'Algenib',
  },
  {
    code: 'pt',
    bcp47: 'pt-BR',
    name: 'Portuguese',
    nativeName: 'Português',
    flag: '🇧🇷',
    samplePhrase: 'Grandes conquistas exigem foco diário inabalável.',
    samplePhonetic: 'GRAHN-jees kohn-KEE-stahs eh-ZEE-zhem FAW-koo',
    sampleTranslation: 'Great achievements demand daily unshakeable focus.',
    recommendedVoice: 'Puck',
  },
  {
    code: 'ar',
    bcp47: 'ar-AE',
    name: 'Arabic',
    nativeName: 'العربية',
    flag: '🇦🇪',
    samplePhrase: 'النجاح هو ثمرة الالتزام المستمر والعمل الجاد.',
    samplePhonetic: 'An-najah huwa thamaratu al-iltizam al-mustamirr.',
    sampleTranslation: 'Success is the fruit of continuous commitment and diligence.',
    recommendedVoice: 'Fenrir',
  },
  {
    code: 'ko',
    bcp47: 'ko-KR',
    name: 'Korean',
    nativeName: '한국어',
    flag: '🇰🇷',
    samplePhrase: '꾸준한 연습이 유창한 대화로 이어집니다.',
    samplePhonetic: 'Kku-jun-han yeon-seu-bi yu-chang-han dae-hwa-ro i-eo-jim-ni-da.',
    sampleTranslation: 'Consistent practice leads to fluent conversation.',
    recommendedVoice: 'Algenib',
  },
  {
    code: 'hi',
    bcp47: 'hi-IN',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    flag: '🇮🇳',
    samplePhrase: 'निरंतर अभ्यास से हर भाषा सरल हो जाती है।',
    samplePhonetic: 'Nirantar abhyas se har bhasha saral ho jati hai.',
    sampleTranslation: 'With continuous practice, every language becomes effortless.',
    recommendedVoice: 'Algenib',
  },
  {
    code: 'vi',
    bcp47: 'vi-VN',
    name: 'Vietnamese',
    nativeName: 'Tiếng Việt',
    flag: '🇻🇳',
    samplePhrase: 'Luyện tập mỗi ngày giúp bạn nói tiếng Việt tự nhiên hơn.',
    samplePhonetic: 'luyên-tập mõi ngài zoop bahn noi tyeng vyet tư-nyen hơn',
    sampleTranslation: 'Practicing every day helps you speak Vietnamese more naturally.',
    recommendedVoice: 'Algenib',
  },
  {
    code: 'ru',
    bcp47: 'ru-RU',
    name: 'Russian',
    nativeName: 'Русский',
    flag: '🇷🇺',
    samplePhrase: 'Ежедневная практика ведёт к свободному владению языком.',
    samplePhonetic: 'ye-zhe-DNEV-na-ya PRAK-ti-ka ve-DYOT k sva-BOD-na-mu vla-DE-ni-yu',
    sampleTranslation: 'Daily practice leads to fluent mastery of the language.',
    recommendedVoice: 'Fenrir',
  },
  {
    code: 'en',
    bcp47: 'en-US',
    name: 'English',
    nativeName: 'English',
    flag: '🇺🇸',
    samplePhrase: 'Consistent daily speaking builds natural confidence in English.',
    samplePhonetic: 'kuhn-SIS-tuhnt DAY-lee SPEE-king bildz NACH-er-uhl KON-fi-duhns',
    sampleTranslation: 'Consistent daily speaking builds natural confidence in English.',
    recommendedVoice: 'Algenib',
  },
];

export interface LanguageScenario {
  id: string;
  title: string;
  cefrLevel: CEFRLevel;
  context: string;
  phrases: Record<
    string,
    { phrase: string; phonetic: string; translation: string }
  >;
}

export const LANGUAGE_SCENARIOS: LanguageScenario[] = [
  {
    id: 'cafe_ordering',
    title: 'Café & Daily Essentials',
    cefrLevel: 'A1',
    context: 'Ordering politely, asking prices, and small talk at a local café.',
    phrases: {
      en: {
        phrase: 'Good morning, could I have a hot latte with oat milk, please?',
        phonetic: 'good MOR-ning, kood eye hav uh hot LAH-tay with oht milk, pleez',
        translation: 'Good morning, could I have a hot latte with oat milk, please?',
      },
      es: {
        phrase: 'Buenos días, ¿me podría dar un café con leche, por favor?',
        phonetic: 'BWEH-nohs DEE-ahs, meh poh-DREE-ah dahr oon kah-FEH kohn LEH-cheh, pohr fah-VOHR',
        translation: 'Good morning, could I have a coffee with milk, please?',
      },
      fr: {
        phrase: 'Bonjour, je voudrais un café crème et un croissant, s’il vous plaît.',
        phonetic: 'bohn-ZHOOR, zhuh voo-DREH uhn kah-fay krehm ay uhn krwah-SAHN, seel voo PLEH',
        translation: 'Hello, I would like a coffee with cream and a croissant, please.',
      },
      ja: {
        phrase: 'すみません、ホットコーヒーを一つお願いします。',
        phonetic: 'Sumimasen, hotto kōhī o hitotsu onegaishimasu.',
        translation: 'Excuse me, one hot coffee, please.',
      },
      de: {
        phrase: 'Guten Morgen, ich hätte gern einen Kaffee zum Mitnehmen.',
        phonetic: 'GOO-ten MOR-gen, ikh HET-uh gern EYE-nen KAF-ay tsoom MIT-nay-men',
        translation: 'Good morning, I would like a coffee to go.',
      },
      zh: {
        phrase: '你好，请给我一杯热拿铁，谢谢。',
        phonetic: 'Nǐ hǎo, qǐng gěi wǒ yì bēi rè nátiě, xièxie.',
        translation: 'Hello, please give me a hot latte, thank you.',
      },
      it: {
        phrase: 'Buongiorno, vorrei un cappuccino e un cornetto, per favore.',
        phonetic: 'bwon-JOHR-noh, vor-RAY oon kap-poo-CHEE-noh',
        translation: 'Good morning, I would like a cappuccino and a croissant, please.',
      },
      pt: {
        phrase: 'Bom dia, você pode me ver um café com leite, por favor?',
        phonetic: 'bohm JEE-ah, voh-SEH POH-jee mee vehr oom kah-FEH kohm LAY-chee',
        translation: 'Good morning, could I get a coffee with milk, please?',
      },
      ar: {
        phrase: 'صباح الخير، ممكن قهوة ساخنة مع الحليب من فضلك؟',
        phonetic: 'Sabah al-khayr, mumkin qahwa sakhina ma’a al-halib min fadlik?',
        translation: 'Good morning, may I have a hot coffee with milk, please?',
      },
      ko: {
        phrase: '안녕하세요, 따뜻한 아메리카노 한 잔 주세요.',
        phonetic: 'An-nyeong-ha-se-yo, tta-tteut-han a-me-ri-ka-no han jan ju-se-yo.',
        translation: 'Hello, one hot Americano, please.',
      },
      hi: {
        phrase: 'नमस्ते, कृपया मुझे एक कप गरम कॉफ़ी दीजिए।',
        phonetic: 'Namaste, kripya mujhe ek kap garam coffee dijiye.',
        translation: 'Hello, please give me a cup of hot coffee.',
      },
      vi: {
        phrase: 'Chào anh, cho em một ly cà phê sữa đá ít đường nhé.',
        phonetic: 'chow anh, chaw em moht lee kah-feh sua dah eet duong nyeh',
        translation: 'Hello, please give me an iced milk coffee with less sugar.',
      },
      ru: {
        phrase: 'Доброе утро, можно мне один капучино с собой, пожалуйста?',
        phonetic: 'DOB-ro-ye OO-tro, MOZH-no mne a-DEEN ka-pu-CHEE-no s sa-BOY',
        translation: 'Good morning, could I have one cappuccino to go, please?',
      },
    },
  },
  {
    id: 'travel_navigation',
    title: 'Travel & City Navigation',
    cefrLevel: 'A2',
    context: 'Asking for directions, transit times, and hotel check-in.',
    phrases: {
      en: {
        phrase: 'Excuse me, which train line goes directly to the city center?',
        phonetic: 'ek-SKYOOZ mee, wich trayn lyn gohz di-REKT-lee too thuh SI-tee SEN-ter',
        translation: 'Excuse me, which train line goes directly to the city center?',
      },
      es: {
        phrase: 'Disculpe, ¿cuál es la forma más rápida de llegar a la estación central?',
        phonetic: 'dees-KOOL-peh, kwahl ehs lah FOHR-mah mahs RAH-pee-dah deh yeh-GAHR',
        translation: 'Excuse me, what is the fastest way to reach the central station?',
      },
      fr: {
        phrase: 'Excusez-moi, quelle ligne de métro dois-je prendre pour le centre-ville ?',
        phonetic: 'ek-skyoo-zay-MWAH, kel leen-yuh duh may-TROH dwahzh PRAHN-druh',
        translation: 'Excuse me, which metro line should I take for downtown?',
      },
      ja: {
        phrase: '東京駅へ行くにはどの電車に乗ればいいですか？',
        phonetic: 'Tōkyō-eki e iku ni wa dono densha ni noreba ii desu ka?',
        translation: 'Which train should I take to go to Tokyo Station?',
      },
      de: {
        phrase: 'Entschuldigung, welche U-Bahn fährt direkt zum Hauptbahnhof?',
        phonetic: 'ent-SHOOL-dee-gung, VEL-kheh OO-bahn fayrt dee-REKT',
        translation: 'Excuse me, which subway goes directly to the central station?',
      },
      zh: {
        phrase: '请问，去市中心应该坐哪一条地铁线？',
        phonetic: 'Qǐngwèn, qù shì zhōngxīn yīnggāi zuò nǎ yì tiáo dìtiě xiàn?',
        translation: 'Excuse me, which subway line should I take to go downtown?',
      },
      it: {
        phrase: 'Mi scusi, qual è la fermata più vicina al centro storico?',
        phonetic: 'mee SKOO-zee, kwahl eh lah fer-MAH-tah pyoo vee-CHEE-nah',
        translation: 'Excuse me, which stop is closest to the historic center?',
      },
      pt: {
        phrase: 'Com licença, qual ônibus vai direto para o aeroporto?',
        phonetic: 'kohm lee-SEN-sah, kwahl OH-nee-boos vai jee-REH-too',
        translation: 'Excuse me, which bus goes straight to the airport?',
      },
      ar: {
        phrase: 'عفواً، كيف يمكنني الوصول إلى محطة القطار الرئيسية؟',
        phonetic: 'Afwan, kayfa yumkinuni al-wusul ila mahattat al-qitar al-ra’isiyya?',
        translation: 'Excuse me, how can I get to the main train station?',
      },
      ko: {
        phrase: '실례지만, 서울역으로 가려면 몇 호선을 타야 하나요?',
        phonetic: 'Sil-lye-ji-man, Seo-ul-lyeo-geu-ro ga-ryeo-myeon myeot ho-seo-neul ta-ya ha-na-yo?',
        translation: 'Excuse me, which subway line should I take to Seoul Station?',
      },
      hi: {
        phrase: 'माफ़ कीजिए, मुख्य रेलवे स्टेशन जाने के लिए कौन-सी मेट्रो लेनी होगी?',
        phonetic: 'Maaf kijiye, mukhya railway station jaane ke liye kaun-si metro leni hogi?',
        translation: 'Excuse me, which metro should I take to get to the main railway station?',
      },
      vi: {
        phrase: 'Xin lỗi, cho hỏi đi đến trung tâm thành phố bằng tuyến nào nhanh nhất?',
        phonetic: 'seen loy, chaw hoy dee den trung tam than pho bang tuyen nao nyan nyat',
        translation: 'Excuse me, which route is fastest to reach the city center?',
      },
      ru: {
        phrase: 'Извините, какая ветка метро идёт прямо до центрального вокзала?',
        phonetic: 'iz-vi-NEE-te, ka-KA-ya VET-ka met-RO i-DYOT PRYA-mo do vok-ZA-la',
        translation: 'Excuse me, which metro line goes straight to the central station?',
      },
    },
  },
  {
    id: 'work_standup',
    title: 'Workplace Standup & Collaboration',
    cefrLevel: 'B1',
    context: 'Explaining progress, blockers, and next steps with international teammates.',
    phrases: {
      en: {
        phrase: 'Today I finished the API integration and tomorrow I will review the tests with the team.',
        phonetic: 'tuh-DAY eye FIN-isht thee AY-pee-eye in-tuh-GRAY-shuhn',
        translation: 'Today I finished the API integration and tomorrow I will review the tests with the team.',
      },
      es: {
        phrase: 'Hoy completé la integración principal y mañana revisaré las pruebas con el equipo.',
        phonetic: 'oy kohm-pleh-TEH lah een-teh-grah-SYOHN preen-see-PAHL',
        translation: 'Today I completed the main integration and tomorrow I will review the tests with the team.',
      },
      fr: {
        phrase: 'Nous avons résolu le problème technique et sommes prêts pour le déploiement.',
        phonetic: 'noo zah-vohn ray-zoh-LOO luh proh-BLEM tek-NEEK',
        translation: 'We resolved the technical issue and are ready for deployment.',
      },
      ja: {
        phrase: '本日のタスクは完了しました。明日は最終テストを進めます。',
        phonetic: 'Honjitsu no tasuku wa kanryō shimashita. Ashita wa saishū tesuto o susumemasu.',
        translation: "Today's task is complete. Tomorrow I will proceed with final testing.",
      },
      de: {
        phrase: 'Ich habe die Schnittstelle heute fertiggestellt und prüfe morgen die Testergebnisse.',
        phonetic: 'ikh HAH-buh dee SHNIT-shtel-uh HOY-tuh FER-tikh-geh-shtelt',
        translation: 'I finished the interface today and will check the test results tomorrow.',
      },
      zh: {
        phrase: '我今天完成了核心接口开发，明天会和团队一起做最终测试。',
        phonetic: 'Wǒ jīntiān wánchéng le héxīn jiēkǒu kāifā, míngtiān huì hé tuánduì yìqǐ zuò zuìzhōng cèshì.',
        translation: 'I completed the core API development today and will run final tests with the team tomorrow.',
      },
      it: {
        phrase: 'Oggi ho completato l’integrazione e domani verificherò i test con il team.',
        phonetic: 'OH-jee oh kom-pleh-TAH-toh leen-teh-grat-SYOH-neh',
        translation: 'Today I completed the integration and tomorrow I will verify the tests with the team.',
      },
      pt: {
        phrase: 'Hoje concluí a integração principal e amanhã vou revisar os testes com a equipe.',
        phonetic: 'OH-zhee kohn-kloo-EE ah een-teh-grah-SOWM',
        translation: 'Today I finished the main integration and tomorrow I will review the tests with the team.',
      },
      ar: {
        phrase: 'أنهيتُ اليوم دمج النظام، وغداً سأراجع الاختبارات مع الفريق.',
        phonetic: 'Anhaytu al-yawm damj al-nizam, wa ghadan sa-uraji’u al-ikhtibarat ma’a al-fariq.',
        translation: 'Today I finished the system integration, and tomorrow I will review the tests with the team.',
      },
      ko: {
        phrase: '오늘 핵심 기능 구현을 마쳤고, 내일 팀과 함께 최종 테스트를 진행하겠습니다.',
        phonetic: 'O-neul haek-sim gi-neung gu-hyeo-neul ma-chyeot-go, nae-il chwe-jong te-seu-teu-reul jin-haeng-ha-get-seum-ni-da.',
        translation: 'Today I finished implementing the core feature, and tomorrow I will run final tests with the team.',
      },
      hi: {
        phrase: 'आज मैंने मुख्य एकीकरण पूरा कर लिया है और कल टीम के साथ परीक्षण की समीक्षा करूँगा।',
        phonetic: 'Aaj maine mukhya ekikaran poora kar liya hai aur kal team ke saath parikshan ki samiksha karoonga.',
        translation: 'Today I completed the main integration and tomorrow I will review the tests with the team.',
      },
      vi: {
        phrase: 'Hôm nay tôi đã hoàn thành tích hợp chính và ngày mai sẽ rà soát kiểm thử cùng nhóm.',
        phonetic: 'hom nay toy dah hoan thanh tich hop chinh va ngay mai seh ra soat kiem thu cung nyom',
        translation: 'Today I completed the main integration and tomorrow I will review the tests with the team.',
      },
      ru: {
        phrase: 'Сегодня я завершил основную интеграцию, а завтра мы с командой проверим тесты.',
        phonetic: 'se-VOD-nya ya za-ver-SHEEL os-nov-NU-yu in-teg-RA-tsi-yu',
        translation: 'Today I finished the core integration, and tomorrow the team and I will verify the tests.',
      },
    },
  },
  {
    id: 'executive_negotiation',
    title: 'Client & Executive Negotiation',
    cefrLevel: 'B2',
    context: 'Presenting value, addressing objections, and agreeing on milestones.',
    phrases: {
      en: {
        phrase: 'If we finalize the agreement this week, we can guarantee priority onboarding.',
        phonetic: 'if wee FY-nuh-lyz thee uh-GREE-muhnt this week, wee kan gar-uhn-TEE pry-OR-i-tee ON-bor-ding',
        translation: 'If we finalize the agreement this week, we can guarantee priority onboarding.',
      },
      es: {
        phrase: 'Si cerramos el acuerdo esta semana, podemos garantizar la implementación prioritaria.',
        phonetic: 'see seh-RAH-mohs el ah-KWEHR-doh ehs-tah seh-MAH-nah',
        translation: 'If we close the agreement this week, we can guarantee priority onboarding.',
      },
      fr: {
        phrase: 'Si nous finalisons l’accord cette semaine, nous garantissons un déploiement prioritaire.',
        phonetic: 'see noo fee-nah-lee-ZOHN lah-KOR set suh-MEN',
        translation: 'If we finalize the agreement this week, we guarantee priority deployment.',
      },
      ja: {
        phrase: '今週中にご契約いただければ、優先的な導入サポートをお約束できます。',
        phonetic: 'Konshū-chū ni go-keiyaku itadakereba, yūsen-teki na dōnyū sapōto o o-yakusoku dekimasu.',
        translation: 'If you sign the agreement this week, we can guarantee priority onboarding support.',
      },
      de: {
        phrase: 'Unter diesen Bedingungen können wir Ihnen eine maßgeschneiderte Lösung anbieten.',
        phonetic: 'OON-ter DEE-zen beh-DING-ung-en KUH-nen veer EE-nen',
        translation: 'Under these conditions we can offer you a tailored solution.',
      },
      zh: {
        phrase: '如果我们本周敲定协议，我们可以保证为您安排优先上线支持。',
        phonetic: 'Rúguǒ wǒmen běnzhōu qiāodìng xiéyì, wǒmen kěyǐ bǎozhèng yōuxiān shàngxiàn zhīchí.',
        translation: 'If we finalize the agreement this week, we can guarantee priority launch support.',
      },
      it: {
        phrase: 'Se finalizziamo l’accordo questa settimana, possiamo garantire l’attivazione prioritaria.',
        phonetic: 'seh fee-nah-leed-ZYAH-moh lahk-KOR-doh KWES-tah set-tee-MAH-nah',
        translation: 'If we finalize the agreement this week, we can guarantee priority activation.',
      },
      pt: {
        phrase: 'Se fecharmos o acordo esta semana, garantimos a implantação prioritária.',
        phonetic: 'see feh-SHAR-moos oo ah-KOR-doo ES-tah seh-MAH-nah',
        translation: 'If we close the deal this week, we guarantee priority implementation.',
      },
      ar: {
        phrase: 'إذا أتممنا الاتفاق هذا الأسبوع، يمكننا ضمان أولوية الإطلاق والدعم.',
        phonetic: 'Idha atmamna al-ittifaq hadha al-usbu’, yumkinuna daman awlawiyyat al-itlaq.',
        translation: 'If we finalize the agreement this week, we can guarantee priority launch and support.',
      },
      ko: {
        phrase: '이번 주 내에 계약을 확정하시면 우선 온보딩 지원을 보장해 드립니다.',
        phonetic: 'I-beon ju nae-e gye-ya-geul hwak-jeong-ha-si-myeon u-seon on-bo-ding ji-wo-neul bo-jang-hae deu-rim-ni-da.',
        translation: 'If we confirm the contract this week, we guarantee priority onboarding support.',
      },
      hi: {
        phrase: 'यदि हम इस सप्ताह समझौते को अंतिम रूप देते हैं, तो हम प्राथमिकता के साथ ऑनबोर्डिंग की गारंटी दे सकते हैं।',
        phonetic: 'Yadi hum is saptah samjhaute ko antim roop dete hain, to hum prathmikta ke saath onboarding ki guarantee de sakte hain.',
        translation: 'If we finalize the agreement this week, we can guarantee priority onboarding.',
      },
      vi: {
        phrase: 'Nếu chúng ta chốt thỏa thuận trong tuần này, bên em có thể đảm bảo triển khai ưu tiên.',
        phonetic: 'neu chung ta chot thoa thuan trong tuan nay, ben em co the dam bao trien khai uu tien',
        translation: 'If we finalize the agreement this week, we can guarantee priority deployment.',
      },
      ru: {
        phrase: 'Если мы подпишем соглашение на этой неделе, мы гарантируем приоритетный запуск.',
        phonetic: 'YES-li my pod-PEE-shem sog-la-SHE-ni-ye na E-toy ne-DE-le',
        translation: 'If we sign the agreement this week, we guarantee priority launch.',
      },
    },
  },
];

export interface PronunciationScoreResult {
  accuracyScore: number; // 0 - 100
  matchedWordCount: number;
  totalTargetWords: number;
  matchedWords: string[];
  missedWords: string[];
  phoneticTip: string;
}

const NON_LETTER_RE =
  /[^a-z0-9\u00C0-\u024F\u0400-\u04FF\u0600-\u06FF\u0900-\u097F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF\s]/g;
const CJK_OR_KANA_RE = /[\u3040-\u30FF\u4E00-\u9FFF]/;

/**
 * Tokenizes multilingual utterances accurately, splitting CJK/Japanese character runs
 * into individual characters when whitespace is absent.
 */
export function tokenizeForPronunciation(text: string): string[] {
  const cleaned = (text || '')
    .toLowerCase()
    .replace(NON_LETTER_RE, ' ')
    .trim();
  if (!cleaned) return [];

  const rawParts = cleaned.split(/\s+/).filter(Boolean);
  const tokens: string[] = [];

  for (const part of rawParts) {
    if (CJK_OR_KANA_RE.test(part) && part.length > 2) {
      for (const ch of part) {
        if (ch.trim()) tokens.push(ch);
      }
    } else {
      tokens.push(part);
    }
  }
  return tokens;
}

/**
 * Compares transcribed speech against target language phrase to grade pronunciation.
 */
export function evaluatePronunciationAccuracy(
  targetPhrase: string,
  userSpokenTranscript: string
): PronunciationScoreResult {
  const targetWords = tokenizeForPronunciation(targetPhrase);
  const userWords = new Set(tokenizeForPronunciation(userSpokenTranscript));

  const matchedWords: string[] = [];
  const missedWords: string[] = [];

  for (const word of targetWords) {
    if (userWords.has(word)) {
      matchedWords.push(word);
    } else {
      missedWords.push(word);
    }
  }

  const accuracyScore =
    targetWords.length > 0
      ? Math.round((matchedWords.length / targetWords.length) * 100)
      : 0;

  let phoneticTip = 'Flawless pronunciation and natural prosodic cadence!';
  if (accuracyScore < 50) {
    phoneticTip = `Try slowing your tempo and distinctly articulating "${missedWords.slice(0, 3).join(' ')}".`;
  } else if (accuracyScore < 85) {
    phoneticTip = `Good cadence. Refine stress and clarity on "${missedWords.slice(0, 2).join(', ') || 'the core phrase'}".`;
  }

  return {
    accuracyScore,
    matchedWordCount: matchedWords.length,
    totalTargetWords: targetWords.length,
    matchedWords,
    missedWords,
    phoneticTip,
  };
}

// ============================================================================
// SM-2 SPACED REPETITION SYSTEM (SRS) & LEARNER PROGRESS
// ============================================================================

export interface SrsCard {
  id: string;
  languageCode: string;
  term: string;
  phonetic?: string;
  translation?: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string;
  lastAccuracy?: number;
}

const SRS_STORAGE_PREFIX = 'maya_language_srs_v1_';
const srsFallbackStore = new Map<string, SrsCard[]>();

function getSrsKey(languageCode: string): string {
  return `${SRS_STORAGE_PREFIX}${languageCode}`;
}

export function loadSrsDeck(languageCode: string): SrsCard[] {
  const key = getSrsKey(languageCode);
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
  return [...(srsFallbackStore.get(key) || [])];
}

function saveSrsDeck(languageCode: string, cards: SrsCard[]): void {
  const key = getSrsKey(languageCode);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, JSON.stringify(cards));
      return;
    } catch {}
  }
  srsFallbackStore.set(key, cards);
}

export function clearSrsDeck(languageCode: string): void {
  saveSrsDeck(languageCode, []);
}

export function upsertSrsCard(input: {
  languageCode: string;
  term: string;
  phonetic?: string;
  translation?: string;
  lastAccuracy?: number;
}): SrsCard {
  const deck = loadSrsDeck(input.languageCode);
  const normalized = input.term.trim().toLowerCase();
  const existingIdx = deck.findIndex((c) => c.term.trim().toLowerCase() === normalized);
  const nowIso = new Date().toISOString();

  if (existingIdx >= 0) {
    const updated: SrsCard = {
      ...deck[existingIdx],
      phonetic: input.phonetic ?? deck[existingIdx].phonetic,
      translation: input.translation ?? deck[existingIdx].translation,
      lastAccuracy: input.lastAccuracy ?? deck[existingIdx].lastAccuracy,
    };
    saveSrsDeck(
      input.languageCode,
      deck.map((c, idx) => (idx === existingIdx ? updated : c))
    );
    return updated;
  }

  const created: SrsCard = {
    id: `srs_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    languageCode: input.languageCode,
    term: input.term.trim(),
    phonetic: input.phonetic,
    translation: input.translation,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    nextReviewAt: nowIso,
    lastAccuracy: input.lastAccuracy,
  };
  saveSrsDeck(input.languageCode, [created, ...deck].slice(0, 300));
  return created;
}

/**
 * Applies the SM-2 spaced repetition algorithm (quality 0..5) and updates nextReviewAt.
 */
export function reviewSrsCard(
  cardId: string,
  languageCode: string,
  quality: number
): SrsCard | null {
  const deck = loadSrsDeck(languageCode);
  const idx = deck.findIndex((c) => c.id === cardId);
  if (idx < 0) return null;

  const q = Math.max(0, Math.min(5, Math.round(quality)));
  const card = deck[idx];

  let repetitions = card.repetitions;
  let intervalDays = card.intervalDays;
  let easeFactor =
    card.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  easeFactor = Math.max(1.3, Number(easeFactor.toFixed(2)));

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);
    repetitions += 1;
  }

  const nextReviewAt = new Date(
    Date.now() + intervalDays * 86_400_000
  ).toISOString();

  const updated: SrsCard = {
    ...card,
    easeFactor,
    intervalDays,
    repetitions,
    nextReviewAt,
  };
  saveSrsDeck(
    languageCode,
    deck.map((c, i) => (i === idx ? updated : c))
  );
  return updated;
}

export function getDueSrsCards(
  languageCode: string,
  nowMs = Date.now()
): SrsCard[] {
  return loadSrsDeck(languageCode).filter(
    (c) => new Date(c.nextReviewAt).getTime() <= nowMs
  );
}

/**
 * Records missed words from pronunciation practice directly into the SRS deck.
 */
export function recordPracticeResult(
  languageCode: string,
  result: PronunciationScoreResult
): SrsCard[] {
  const scheduled: SrsCard[] = [];
  for (const word of result.missedWords.slice(0, 5)) {
    scheduled.push(
      upsertSrsCard({
        languageCode,
        term: word,
        lastAccuracy: result.accuracyScore,
      })
    );
  }
  return scheduled;
}

// ============================================================================
// CONVERSATIONAL LANGUAGE TUTOR SYSTEM PROMPT BUILDER
// ============================================================================

export function buildLanguageTutorSystemPrompt(params: {
  languageCode: string;
  nativeLanguageCode?: string;
  cefrLevel?: CEFRLevel;
  scenarioTitle?: string;
  dueTerms?: string[];
}): string {
  const findLang = (code?: string) =>
    IMMERSION_LANGUAGES.find(
      (l) => l.code === code || l.bcp47 === code || l.bcp47.toLowerCase().startsWith(`${(code || '').toLowerCase()}-`)
    );

  const targetLang = findLang(params.languageCode) || IMMERSION_LANGUAGES[0];
  const nativeLang =
    findLang(params.nativeLanguageCode) ||
    IMMERSION_LANGUAGES.find((l) => l.code === 'en') ||
    IMMERSION_LANGUAGES[0];
  const level = params.cefrLevel || 'B1';
  const dueList = (params.dueTerms || []).slice(0, 4).join(', ');
  const isTeachingEnglishToNonNative =
    targetLang.code === 'en' && nativeLang.code !== 'en';

  return [
    `[BIDIRECTIONAL LANGUAGE IMMERSION TUTOR: ${nativeLang.name} (${nativeLang.nativeName}) → ${targetLang.name} (${targetLang.nativeName}) | CEFR ${level}]`,
    `1. Respond naturally in ${targetLang.name}, strictly calibrated to CEFR ${level} vocabulary and grammar complexity.`,
    params.scenarioTitle ? `2. Active Roleplay Scenario: "${params.scenarioTitle}". Stay in character.` : '',
    isTeachingEnglishToNonNative
      ? `3. Coach this ${nativeLang.name} speaker learning English: watch for L1→English transfer errors (articles, verb tenses, prepositions, word order, final consonants) and explain fixes concisely in ${nativeLang.name} (${nativeLang.nativeName}).`
      : `3. If the learner makes a grammar, tone, gender, conjugation, or unnatural phrasing error, gently include a brief [Correction]: "You said: ... -> Native way: ... (1-sentence reason in ${nativeLang.name})".`,
    level === 'A1' || level === 'A2' || level === 'B1'
      ? `4. Include a concise [Phonetics] guide (IPA/Romaji/Pinyin/syllable stress) and [Meaning] in ${nativeLang.name} (${nativeLang.nativeName}) for key new phrases.`
      : `4. Keep explanations in ${targetLang.name} with idiomatic nuance, register tips, and brief ${nativeLang.name} glosses only for subtle idioms.`,
    dueList ? `5. Naturally weave these due SRS review words into your reply if appropriate: ${dueList}.` : '',
    `6. End with ONE short engaging question in ${targetLang.name} to keep the learner speaking.`,
  ]
    .filter(Boolean)
    .join('\n');
}
