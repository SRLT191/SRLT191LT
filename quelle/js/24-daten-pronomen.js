// ── Pronomen-Deklination ────────────────────────────────────────
// Personalpronomen: unregelmäßig, aber hochfrequent. Bei der 3. Person steht
// in Klammern die н-Variante, die nach Präpositionen gilt (у него, к ней).
const pronounDeclensionData = {
  "я":   { de: "ich", forms: { "Nom.":"я", "Gen.":"меня", "Dat.":"мне", "Akk.":"меня", "Instr.":"мной", "Präp.":"мне" },
    note: "Nach о heißt es обо мне; nach с oft со мной." },
  "ты":  { de: "du", forms: { "Nom.":"ты", "Gen.":"тебя", "Dat.":"тебе", "Akk.":"тебя", "Instr.":"тобой", "Präp.":"тебе" } },
  "он":  { de: "er", forms: { "Nom.":"он", "Gen.":"его (него)", "Dat.":"ему (нему)", "Akk.":"его (него)", "Instr.":"им (ним)", "Präp.":"нём" },
    note: "его wird [ево] gesprochen. Der Präpositiv kommt nur mit Präposition vor, daher immer нём." },
  "она": { de: "sie", forms: { "Nom.":"она", "Gen.":"её (неё)", "Dat.":"ей (ней)", "Akk.":"её (неё)", "Instr.":"ей (ней)", "Präp.":"ней" } },
  "оно": { de: "es", forms: { "Nom.":"оно", "Gen.":"его (него)", "Dat.":"ему (нему)", "Akk.":"его (него)", "Instr.":"им (ним)", "Präp.":"нём" },
    note: "оно dekliniert wie он." },
  "мы":  { de: "wir", forms: { "Nom.":"мы", "Gen.":"нас", "Dat.":"нам", "Akk.":"нас", "Instr.":"нами", "Präp.":"нас" } },
  "вы":  { de: "ihr / Sie", forms: { "Nom.":"вы", "Gen.":"вас", "Dat.":"вам", "Akk.":"вас", "Instr.":"вами", "Präp.":"вас" } },
  "они": { de: "sie (Plural)", forms: { "Nom.":"они", "Gen.":"их (них)", "Dat.":"им (ним)", "Akk.":"их (них)", "Instr.":"ими (ними)", "Präp.":"них" } },
};

// Possessivpronomen — deklinieren nach Genus/Numerus/Kasus des Bezugsworts
// (wie Adjektive). его/её/их sind unveränderlich und daher nicht dabei.
const possessiveData = {
  "мой": { de: "mein",
    masc:  { "Nom.":"мой","Gen.":"моего","Dat.":"моему","Akk.":"мой","Instr.":"моим","Präp.":"моём" },
    fem:   { "Nom.":"моя","Gen.":"моей","Dat.":"моей","Akk.":"мою","Instr.":"моей","Präp.":"моей" },
    neut:  { "Nom.":"моё","Gen.":"моего","Dat.":"моему","Akk.":"моё","Instr.":"моим","Präp.":"моём" },
    plural:{ "Nom.":"мои","Gen.":"моих","Dat.":"моим","Akk.":"мои","Instr.":"моими","Präp.":"моих" },
    note: "Akkusativ maskulin/Plural: bei Lebewesen wie der Genitiv (моего брата, моих братьев)." },
  "твой": { de: "dein",
    masc:  { "Nom.":"твой","Gen.":"твоего","Dat.":"твоему","Akk.":"твой","Instr.":"твоим","Präp.":"твоём" },
    fem:   { "Nom.":"твоя","Gen.":"твоей","Dat.":"твоей","Akk.":"твою","Instr.":"твоей","Präp.":"твоей" },
    neut:  { "Nom.":"твоё","Gen.":"твоего","Dat.":"твоему","Akk.":"твоё","Instr.":"твоим","Präp.":"твоём" },
    plural:{ "Nom.":"твои","Gen.":"твоих","Dat.":"твоим","Akk.":"твои","Instr.":"твоими","Präp.":"твоих" } },
  "свой": { de: "sein/ihr eigener (rückbezüglich)",
    masc:  { "Nom.":"свой","Gen.":"своего","Dat.":"своему","Akk.":"свой","Instr.":"своим","Präp.":"своём" },
    fem:   { "Nom.":"своя","Gen.":"своей","Dat.":"своей","Akk.":"свою","Instr.":"своей","Präp.":"своей" },
    neut:  { "Nom.":"своё","Gen.":"своего","Dat.":"своему","Akk.":"своё","Instr.":"своим","Präp.":"своём" },
    plural:{ "Nom.":"свои","Gen.":"своих","Dat.":"своим","Akk.":"свои","Instr.":"своими","Präp.":"своих" },
    note: "свой bezieht sich immer auf das Subjekt des Satzes: Я люблю свою работу." },
  "наш": { de: "unser",
    masc:  { "Nom.":"наш","Gen.":"нашего","Dat.":"нашему","Akk.":"наш","Instr.":"нашим","Präp.":"нашем" },
    fem:   { "Nom.":"наша","Gen.":"нашей","Dat.":"нашей","Akk.":"нашу","Instr.":"нашей","Präp.":"нашей" },
    neut:  { "Nom.":"наше","Gen.":"нашего","Dat.":"нашему","Akk.":"наше","Instr.":"нашим","Präp.":"нашем" },
    plural:{ "Nom.":"наши","Gen.":"наших","Dat.":"нашим","Akk.":"наши","Instr.":"нашими","Präp.":"наших" } },
  "ваш": { de: "euer / Ihr",
    masc:  { "Nom.":"ваш","Gen.":"вашего","Dat.":"вашему","Akk.":"ваш","Instr.":"вашим","Präp.":"вашем" },
    fem:   { "Nom.":"ваша","Gen.":"вашей","Dat.":"вашей","Akk.":"вашу","Instr.":"вашей","Präp.":"вашей" },
    neut:  { "Nom.":"ваше","Gen.":"вашего","Dat.":"вашему","Akk.":"ваше","Instr.":"вашим","Präp.":"вашем" },
    plural:{ "Nom.":"ваши","Gen.":"ваших","Dat.":"вашим","Akk.":"ваши","Instr.":"вашими","Präp.":"ваших" } },
  // чей (3.12., bestätigt): Frage-Possessiv „wessen“, eigenes Muster mit ь (чьего, чью, чьи)
  "чей": { de: "wessen",
    masc:  { "Nom.":"чей","Gen.":"чьего","Dat.":"чьему","Akk.":"чей","Instr.":"чьим","Präp.":"чьём" },
    fem:   { "Nom.":"чья","Gen.":"чьей","Dat.":"чьей","Akk.":"чью","Instr.":"чьей","Präp.":"чьей" },
    neut:  { "Nom.":"чьё","Gen.":"чьего","Dat.":"чьему","Akk.":"чьё","Instr.":"чьим","Präp.":"чьём" },
    plural:{ "Nom.":"чьи","Gen.":"чьих","Dat.":"чьим","Akk.":"чьи","Instr.":"чьими","Präp.":"чьих" },
    note: "Frage nach dem Besitzer: Чей это дом? Чья это книга? Wie мой, aber mit ь: чьего, чью, чьи. Akkusativ bei Lebewesen wie der Genitiv: чьего брата, чьих детей." },
};

// Fragewörter und Reflexivpronomen: eine Form je Fall (себя hat keinen Nominativ)
const pronounExtraData = {
  "кто":  { de: "wer", forms: { "Nom.":"кто", "Gen.":"кого", "Dat.":"кому", "Akk.":"кого", "Instr.":"кем", "Präp.":"ком" },
    note: "Der Präpositiv steht nur mit Präposition: о ком? (über wen?)." },
  "что":  { de: "was", forms: { "Nom.":"что", "Gen.":"чего", "Dat.":"чему", "Akk.":"что", "Instr.":"чем", "Präp.":"чём" },
    note: "Akkusativ = Nominativ (Что ты видишь?). Präpositiv nur mit Präposition: о чём?" },
  "себя": { de: "sich (selbst)", forms: { "Nom.":"—", "Gen.":"себя", "Dat.":"себе", "Akk.":"себя", "Instr.":"собой", "Präp.":"себе" },
    note: "себя hat keinen Nominativ und gilt für alle Personen: я купил себе, ты купил себе, они купили себе." },
  // 20.12. (Abgleich mit dem Wortschatz): nur das zweite Wort wird gebeugt, eine Präposition steht dazwischen
  "друг друга": { de: "einander", forms: { "Nom.":"—", "Gen.":"друг друга", "Dat.":"друг другу", "Akk.":"друг друга", "Instr.":"друг другом", "Präp.":"друг о друге" },
    note: "Kein Nominativ; nur das zweite друг wird gebeugt, eine Präposition steht zwischen den Wörtern: друг о друге, друг с другом." },
};
// весь, этот, тот: nach Geschlecht und Zahl wie die Possessivpronomen
const demonstrativeData = {
  "весь": { de: "ganz, alle",
    masc:  { "Nom.":"весь","Gen.":"всего","Dat.":"всему","Akk.":"весь","Instr.":"всем","Präp.":"всём" },
    fem:   { "Nom.":"вся","Gen.":"всей","Dat.":"всей","Akk.":"всю","Instr.":"всей","Präp.":"всей" },
    neut:  { "Nom.":"всё","Gen.":"всего","Dat.":"всему","Akk.":"всё","Instr.":"всем","Präp.":"всём" },
    plural:{ "Nom.":"все","Gen.":"всех","Dat.":"всем","Akk.":"все","Instr.":"всеми","Präp.":"всех" },
    note: "Akkusativ maskulin/Plural: bei Lebewesen wie der Genitiv (всех друзей)." },
  "этот": { de: "dieser",
    masc:  { "Nom.":"этот","Gen.":"этого","Dat.":"этому","Akk.":"этот","Instr.":"этим","Präp.":"этом" },
    fem:   { "Nom.":"эта","Gen.":"этой","Dat.":"этой","Akk.":"эту","Instr.":"этой","Präp.":"этой" },
    neut:  { "Nom.":"это","Gen.":"этого","Dat.":"этому","Akk.":"это","Instr.":"этим","Präp.":"этом" },
    plural:{ "Nom.":"эти","Gen.":"этих","Dat.":"этим","Akk.":"эти","Instr.":"этими","Präp.":"этих" },
    note: "Akkusativ maskulin/Plural: bei Lebewesen wie der Genitiv (этого человека)." },
  "тот":  { de: "jener",
    masc:  { "Nom.":"тот","Gen.":"того","Dat.":"тому","Akk.":"тот","Instr.":"тем","Präp.":"том" },
    fem:   { "Nom.":"та","Gen.":"той","Dat.":"той","Akk.":"ту","Instr.":"той","Präp.":"той" },
    neut:  { "Nom.":"то","Gen.":"того","Dat.":"тому","Akk.":"то","Instr.":"тем","Präp.":"том" },
    plural:{ "Nom.":"те","Gen.":"тех","Dat.":"тем","Akk.":"те","Instr.":"теми","Präp.":"тех" },
    note: "Akkusativ maskulin/Plural: bei Lebewesen wie der Genitiv (того мальчика)." },
};
// который (B1, 15.11.): Relativpronomen, dekliniert wie ein Adjektiv
const relativeData = {
  "который": { de: "der, die, das (Relativpronomen)",
    masc:  { "Nom.":"который","Gen.":"которого","Dat.":"которому","Akk.":"который","Instr.":"которым","Präp.":"котором" },
    fem:   { "Nom.":"которая","Gen.":"которой","Dat.":"которой","Akk.":"которую","Instr.":"которой","Präp.":"которой" },
    neut:  { "Nom.":"которое","Gen.":"которого","Dat.":"которому","Akk.":"которое","Instr.":"которым","Präp.":"котором" },
    plural:{ "Nom.":"которые","Gen.":"которых","Dat.":"которым","Akk.":"которые","Instr.":"которыми","Präp.":"которых" },
    note: "Geschlecht und Zahl wie das Bezugswort, der Fall nach der Rolle im Nebensatz: друг, которого я знаю. Akkusativ maskulin/Plural: bei Lebewesen wie der Genitiv." },
};
// Gruppen der Pronomen-Auswahlliste
const PRONOUN_GROUPS = [
  ['Personalpronomen', () => Object.keys(pronounDeclensionData)],
  ['Possessivpronomen', () => Object.keys(possessiveData)],
  ['Fragewörter · себя · друг друга', () => Object.keys(pronounExtraData)],
  ['весь · этот · тот', () => Object.keys(demonstrativeData)],
  ['который (B1)', () => Object.keys(relativeData)],
];

// ── Verneinung · ни-Wörter (29.11.2026, Inhalt bestätigt) ──
// Verneint antworten: Frage → verneinte Antwort. w = geübtes ни-Wort (Karte im Wortschatz),
// de = deutsche Antwort (Hilfe), ohneNe = Antwort ohne не (kein Verb), alt = weitere richtige Antworten.
// Bei „Я … не <Verb>-л“ gilt die weibliche Form (-ла) von selbst mit (niAntworten, 3.12.2026).
const NI_ANTWORTEN = [
  { f: 'Кто пришёл?', a: 'Никто не пришёл.', w: 'никто', de: 'Niemand ist gekommen.' },
  { f: 'Кого ты видел?', a: 'Я никого не видел.', w: 'никто', de: 'Ich habe niemanden gesehen.' },
  { f: 'Кому ты звонил?', a: 'Я никому не звонил.', w: 'никто', de: 'Ich habe niemanden angerufen.' },
  { f: 'С кем ты говорил?', a: 'Я ни с кем не говорил.', w: 'никто', de: 'Ich habe mit niemandem gesprochen.' },
  { f: 'О ком ты думаешь?', a: 'Я ни о ком не думаю.', w: 'никто', de: 'Ich denke an niemanden.' },
  { f: 'Что ты купил?', a: 'Я ничего не купил.', w: 'ничего', de: 'Ich habe nichts gekauft.' },
  { f: 'Чем ты занимаешься?', a: 'Я ничем не занимаюсь.', w: 'ничто', de: 'Ich beschäftige mich mit nichts.' },
  { f: 'О чём вы говорите?', a: 'Мы ни о чём не говорим.', w: 'ничто', de: 'Wir sprechen über nichts.' },
  { f: 'Где ты был?', a: 'Я нигде не был.', w: 'нигде', de: 'Ich war nirgends.' },
  { f: 'Куда вы идёте?', a: 'Мы никуда не идём.', w: 'никуда', de: 'Wir gehen nirgendwohin.' },
  { f: 'Когда ты был в Москве?', a: 'Я никогда не был в Москве.', w: 'никогда', de: 'Ich war niemals in Moskau.' },
  { f: 'Какие у тебя вопросы?', a: 'У меня нет никаких вопросов.', w: 'никакой', de: 'Ich habe keinerlei Fragen.' },
  { f: 'Как я могу тебе помочь?', a: 'Ты никак не можешь мне помочь.', w: 'никак', de: 'Du kannst mir auf keine Weise helfen.' },
  { f: 'Ты устал?', a: 'Я нисколько не устал.', w: 'нисколько / ничуть', de: 'Ich bin kein bisschen müde.' },
  { f: 'Кто пришёл – брат или сестра?', a: 'Не пришёл ни брат, ни сестра.', alt: ['Ни брат, ни сестра не пришли.'], w: 'ни', de: 'Weder der Bruder noch die Schwester ist gekommen.' },
  { f: 'Чья это сумка?', a: 'Это ничья сумка.', w: 'ничей', de: 'Das ist niemandes Tasche.', ohneNe: true },
];
// Form bilden: Vorgabe (mit Präposition „к + никто“) → Form. p = Präposition (dann steht sie zwischen ни und dem Pronomen)
const NI_FORMEN = [
  { von: 'никто', k: 'Gen.', a: 'никого' }, { von: 'никто', k: 'Dat.', a: 'никому' },
  { von: 'никто', k: 'Akk.', a: 'никого' }, { von: 'никто', k: 'Instr.', a: 'никем' },
  { von: 'ничто', k: 'Gen.', a: 'ничего' }, { von: 'ничто', k: 'Dat.', a: 'ничему' }, { von: 'ничто', k: 'Instr.', a: 'ничем' },
  { von: 'никто', p: 'у', k: 'Gen.', a: 'ни у кого' }, { von: 'никто', p: 'к', k: 'Dat.', a: 'ни к кому' },
  { von: 'никто', p: 'с', k: 'Instr.', a: 'ни с кем' }, { von: 'никто', p: 'о', k: 'Präp.', a: 'ни о ком' },
  { von: 'никто', p: 'для', k: 'Gen.', a: 'ни для кого' },
  { von: 'ничто', p: 'о', k: 'Präp.', a: 'ни о чём' }, { von: 'ничто', p: 'с', k: 'Instr.', a: 'ни с чем' },
  { von: 'ничто', p: 'на', k: 'Akk.', a: 'ни на что' },
];
// Liste: alle ни-Karten in dieser Reihenfolge; Satz aus „Verneint antworten“, sonst der Beispielsatz der Karte
const NI_LISTE = ['никто', 'ничто', 'ничего', 'никогда', 'нигде', 'никуда', 'ниоткуда', 'никакой', 'ничей', 'никак', 'нисколько / ничуть', 'ни'];
