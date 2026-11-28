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
};

// Fragewörter und Reflexivpronomen: eine Form je Fall (себя hat keinen Nominativ)
const pronounExtraData = {
  "кто":  { de: "wer", forms: { "Nom.":"кто", "Gen.":"кого", "Dat.":"кому", "Akk.":"кого", "Instr.":"кем", "Präp.":"ком" },
    note: "Der Präpositiv steht nur mit Präposition: о ком? (über wen?)." },
  "что":  { de: "was", forms: { "Nom.":"что", "Gen.":"чего", "Dat.":"чему", "Akk.":"что", "Instr.":"чем", "Präp.":"чём" },
    note: "Akkusativ = Nominativ (Что ты видишь?). Präpositiv nur mit Präposition: о чём?" },
  "себя": { de: "sich (selbst)", forms: { "Nom.":"—", "Gen.":"себя", "Dat.":"себе", "Akk.":"себя", "Instr.":"собой", "Präp.":"себе" },
    note: "себя hat keinen Nominativ und gilt für alle Personen: я купил себе, ты купил себе, они купили себе." },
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
  ['Fragewörter · себя', () => Object.keys(pronounExtraData)],
  ['весь · этот · тот', () => Object.keys(demonstrativeData)],
  ['который (B1)', () => Object.keys(relativeData)],
];
