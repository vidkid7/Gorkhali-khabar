type Translation = { ne: string; en: string };

type SampleStory = {
  slug: string;
  category: string;
  date: string;
  title: Translation;
  excerpt: Translation;
  alt: Translation;
  body: { ne: string[]; en: string[] };
};

export const sampleTopics: Record<string, Translation> = {
  samaj: { ne: "समाज", en: "Community" },
  arthatantra: { ne: "अर्थतन्त्र", en: "Economy" },
  prabidhi: { ne: "प्रविधि", en: "Technology" },
  shiksha: { ne: "शिक्षा", en: "Education" },
  khelkud: { ne: "खेलकुद", en: "Sports" },
  feature: { ne: "फिचर", en: "Features" },
};

export const sampleStories: SampleStory[] = [
  {
    slug: "a-bus-stop-that-works-for-everyone",
    category: "samaj",
    date: "2026-06-08",
    title: { ne: "सबैलाई सहज हुने बस बिसौनी कस्तो हुन्छ?", en: "What makes a bus stop work for everyone?" },
    excerpt: { ne: "छायाँ, बस्ने ठाउँ र बुझिने सूचनाले दैनिक यात्रामा कस्तो फरक पार्छ?", en: "Shade, somewhere to sit, and a legible sign can change an ordinary commute." },
    alt: { ne: "सहरको साँघुरो सडकमा नीलो बस", en: "A blue bus on a narrow city street" },
    body: {
      en: ["Imagine waiting for a bus on a street where the pavement disappears just before the stop. A passenger carrying groceries, an older person, and a parent with a stroller all have to wait near moving traffic. Moving the stop a few steps to a wider stretch of pavement can make the same route easier to use.", "A route map should show which direction the bus goes and where a transfer is possible. A low seat, room to turn a wheelchair, and a path that stays clear when it rains are equally practical. A useful first inspection is to visit the stop at the busiest hour and ask waiting passengers what they have to work around."],
      ne: ["बिसौनी नजिक पुग्दा फुटपाथ सकिने सडकको कल्पना गर्नुहोस्। किनमेलको झोला बोकेका, वृद्धवृद्धा र बच्चाको गाडीसहित आएका यात्रु सवारी गुड्ने ठाउँमै बस कुर्न बाध्य हुन्छन्। बिसौनीलाई केही पाइला फराकिलो ठाउँतर्फ सार्दा उही यात्रा सहज हुन सक्छ।", "मार्ग नक्सामा बस जाने दिशा र सवारी फेर्न मिल्ने ठाउँ देखिनुपर्छ। बस्ने होचो बेन्च, ह्विलचेयर घुमाउने ठाउँ र वर्षामा पनि खुला रहने बाटो उत्तिकै उपयोगी छन्। सुधार सुरु गर्नुअघि व्यस्त समयमा बिसौनीमा पुगेर यात्रुका समस्या सुन्न सकिन्छ।"],
    },
  },
  {
    slug: "reading-a-market-price-board",
    category: "arthatantra",
    date: "2026-06-07",
    title: { ne: "तरकारी बजारमा मूल्य कसरी तुलना गर्ने?", en: "How to read a market price board" },
    excerpt: { ne: "थोक र खुद्रा मूल्यको भिन्नता बुझ्दा घरको किनमेल योजना बनाउन सजिलो हुन्छ।", en: "A guide to comparing wholesale and retail prices and planning a household shop." },
    alt: { ne: "बजारमा राखिएका गेडागुडी र तरकारी", en: "Bowls of grain and vegetables at a market" },
    body: {
      en: ["The first number on a price board is often a wholesale price. It describes a different transaction from buying a kilo for dinner. Retail prices can include transport, sorting, spoilage, and the cost of running a stall.", "Compare the same weight and grade across sellers and note the day before drawing conclusions. If a favourite vegetable is expensive this week, another seasonal ingredient may do the same job in a recipe. A short record of what you actually paid is more useful for budgeting than a single headline price."],
      ne: ["मूल्यसूचीमा देखिने पहिलो अंक प्रायः थोक मूल्य हुन्छ। यो घरका लागि एक किलो किन्दाको मूल्यसँग उस्तै हुँदैन। ढुवानी, छाँट्ने खर्च, खेर जाने परिमाण र पसल चलाउने खर्च खुद्रा मूल्यमा पर्न सक्छन्।", "मूल्य तुलना गर्दा एउटै तौल र गुणस्तर हेर्नुहोस्, अनि दिन पनि टिप्नुहोस्। मन पर्ने तरकारी महँगिएको हप्ता त्यही परिकारमा मिल्ने अर्को मौसमी सामग्री रोज्न सकिन्छ। घरको बजेटका लागि आफूले तिरेको रकमको सानो अभिलेख बढी उपयोगी हुन्छ।"],
    },
  },
  {
    slug: "inside-a-neighbourhood-repair-table",
    category: "prabidhi",
    date: "2026-06-06",
    title: { ne: "टोलको मर्मत टेबलमा सिकिने सीप", en: "Inside a neighbourhood repair table" },
    excerpt: { ne: "सामान फाल्नुअघि मर्मतको विकल्प खोज्ने सामुदायिक अभ्यास।", en: "A community repair session starts with a simple question: what stopped working?" },
    alt: { ne: "बत्ती र मर्मतका औजार राखिएको काठको टेबल", en: "Hands and repair tools around a lamp on a wooden table" },
    body: {
      en: ["At a neighbourhood repair table, a visitor brings in a lamp and explains that it stopped working after being moved. A volunteer listens, labels the item, and records the symptoms before deciding whether it belongs with a qualified repairer. The conversation is part of the service.", "A small event can run on a borrowed room, clearly marked queues, and volunteers who know when to refer a job elsewhere. A notice listing what the team can inspect helps people come prepared. Recording repairs also shows which spare parts are worth keeping for the next session."],
      ne: ["टोलको मर्मत टेबलमा एक जनाले ठाउँ सारेपछि नबलेको बत्ती ल्याउँछन्। स्वयंसेवकले कुरा सुन्छन्, सामानमा चिनो लगाउँछन् र समस्या टिप्छन्। त्यसपछि योग्य मर्मतकर्ताकहाँ पठाउने कि भनेर निर्णय गर्छन्। कुरा सुन्नु पनि सेवाकै भाग हो।", "सापटीको कोठा, स्पष्ट पालो र कहिले विशेषज्ञकहाँ पठाउने भन्ने थाहा भएका स्वयंसेवकले सानो कार्यक्रम चलाउन सक्छन्। के जाँचिन्छ भन्ने सूचना पहिले राख्दा मानिसहरू तयार भएर आउँछन्। मर्मतको विवरणले अर्को पटक कुन पुर्जा चाहिन्छ भन्ने पनि देखाउँछ।"],
    },
  },
  {
    slug: "a-bookshelf-beyond-the-classroom",
    category: "shiksha",
    date: "2026-06-05",
    title: { ne: "कक्षाकोठाबाहिरको साझा पुस्तक दराज", en: "A bookshelf beyond the classroom" },
    excerpt: { ne: "साना विद्यालयमा पुस्तक साटासाटलाई टिकाउने उपाय।", en: "Small ways to make a school book exchange last beyond its opening week." },
    alt: { ne: "खुला पुस्तक दराजमा पुस्तक छान्दै विद्यार्थीहरू", en: "Students choosing books from an outdoor shelf" },
    body: {
      en: ["A school book exchange can begin with one shelf near a place students already pass. Short stories, picture books, and material in the languages pupils speak at home give younger readers several ways in. A card or simple sign-out sheet makes borrowing clear.", "The difficult part comes after the first week. A rotating group to sort returns and a regular time to swap books can help. Asking pupils what they finished and what they put back can guide the next donation drive better than counting books alone."],
      ne: ["विद्यार्थी हिँड्ने बाटो छेउ एउटा दराज राखेर पुस्तक साटासाट सुरु गर्न सकिन्छ। छोटा कथा, चित्रपुस्तक र घरमा बोलिने भाषाका पुस्तकले साना पाठकलाई छनोट दिन्छन्। सापटी लैजाने विवरणका लागि सरल कापी पर्याप्त हुन्छ।", "पहिलो हप्तापछि कामलाई निरन्तरता दिनु चुनौती हो। पुस्तक मिलाउने पालो र साट्ने नियमित समयले सहयोग गर्छ। विद्यार्थीले के पढिसके र कुन पुस्तक फिर्ता राखे भन्ने सुन्दा अर्को सङ्कलन अभियानलाई दिशा मिल्छ।"],
    },
  },
  {
    slug: "behind-the-community-cricket-nets",
    category: "khelkud",
    date: "2026-06-04",
    title: { ne: "टोलको क्रिकेट अभ्यास कसरी चल्छ?", en: "Behind the community cricket nets" },
    excerpt: { ne: "साझा मैदानमा नयाँ खेलाडी र नियमित टोलीलाई समय बाँड्ने तरिका।", en: "How a shared practice ground can make room for beginners and regular teams." },
    alt: { ne: "क्रिकेट अभ्यास मैदानमा ब्याट र रातो बल", en: "A cricket bat and red ball by practice nets" },
    body: {
      en: ["A shared practice ground gets busy after school and before dark. If teams book the same hour, newcomers spend most of the evening watching. Short, visible turns at the nets give more people a chance to play.", "An introductory session can cover how to stand, throw, and call for a run before moving to a match. A small pool of shared gear and a separate time for first-time players can make returning next week easier. The first measure of success is who comes back."],
      ne: ["विद्यालय छुटेपछि र साँझ पर्नुअघि साझा मैदान व्यस्त हुन्छ। टोलीहरूले एउटै समय रोज्दा नयाँ खेलाडी हेरेरै फर्किन सक्छन्। जालीभित्र छोटो र स्पष्ट पालो मिलाउँदा धेरैले अभ्यास गर्न पाउँछन्।", "पहिलो सत्रमा खेल सुरु गर्नुअघि उभिने, बल फाल्ने र रनका लागि साथीलाई बोलाउने तरिका सिकाउन सकिन्छ। साझा सामग्री र पहिलो पटक खेल्नेका लागि छुट्टै समय हुँदा अर्को हप्ता फर्किन सजिलो हुन्छ। को फेरि फर्किन्छ भन्ने सफलताको पहिलो सङ्केत हो।"],
    },
  },
  {
    slug: "walking-the-terraces-after-rain",
    category: "feature",
    date: "2026-06-03",
    title: { ne: "पानी परेपछि गह्राबीचको बाटो", en: "Walking the terraces after rain" },
    excerpt: { ne: "गाउँको पैदल बाटोमा नक्साभन्दा स्थानीय जानकारी कहिले उपयोगी हुन्छ?", en: "On a village footpath, recent local knowledge can matter more than the line on a map." },
    alt: { ne: "हरिया गह्राबीचको पैदल बाटो", en: "A footpath winding through green terraces" },
    body: {
      en: ["A narrow footpath can look clear on a map even when rain has changed the ground. At a junction between terraces, the path to a house may be better worn than the route onward. Check with someone nearby before following a track through a field.", "On a short walk, leave time to turn back if a stretch has become difficult. Carry your waste out, close any gate you open, and ask before photographing homes or people. A considerate visitor learns how the path is used before treating it as a trail."],
      ne: ["पानीले जमिन बदलिसकेको भए पनि नक्सामा साँघुरो बाटो खुला देखिन सक्छ। गह्राबीचको दोबाटोमा अगाडि जानेभन्दा घरतर्फको गोरेटो बढी चलेको हुन सक्छ। खेतको बाटो समात्नुअघि नजिकैका मानिसलाई सोध्नुहोस्।", "छोटो यात्रामा पनि बाटो कठिन भए फर्कने समय छुट्याउनुहोस्। फोहोर आफूसँगै लैजानुहोस्, खोलेको ढोका बन्द गर्नुहोस् र घर वा मानिसको तस्बिर लिनुअघि अनुमति माग्नुहोस्। गोरेटो हिँड्नुअघि स्थानीयले त्यसलाई कसरी प्रयोग गर्छन् भन्ने बुझ्नु राम्रो हुन्छ।"],
    },
  },
];

export function filterSampleStories(category: string, query: string) {
  const term = query.trim().toLowerCase();
  return sampleStories.filter((story) => (
    (!category || story.category === category) &&
    (!term || [
      story.title.en, story.title.ne, story.excerpt.en, story.excerpt.ne,
      sampleTopics[story.category].en, sampleTopics[story.category].ne,
    ].some((text) => text.toLowerCase().includes(term)))
  ));
}
