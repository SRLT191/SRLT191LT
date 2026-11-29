// =============================================================
//  LAUTPAARE — Hörübung „Laute unterscheiden“ (29.11.2026)
//
//  Je Paar zwei Wörter, die sich nur in einem Laut unterscheiden; beide stehen im Wortschatz
//  (Übersetzung kommt von der Karte). laut = was unterschieden wird.
//  Nur bestätigte Paare eintragen.
//  Als Funktion statt const: das Skript stellt beim Start schon die letzte Ansicht wieder her,
//  bevor dieser Teil ausgeführt ist.
// =============================================================
function lautpaareDaten() {
  return [
    { laut: 'ы / и', a: 'быть', b: 'бить' },
    { laut: 'hart / weich', a: 'угол', b: 'уголь' },
    { laut: 'hart / weich', a: 'вес', b: 'весь' },
    { laut: 'hart / weich', a: 'брат', b: 'брать' },
    { laut: 'ж / ш', a: 'жить', b: 'шить' },
    { laut: 'с / ш', a: 'сесть', b: 'шесть' },
    { laut: 'ж / ц', a: 'жена', b: 'цена' },
    { laut: 'stimmhaft / stimmlos', a: 'зуб', b: 'суп' },
    { laut: 'stimmhaft / stimmlos', a: 'роза', b: 'роса' },
    { laut: 'stimmhaft / stimmlos', a: 'гость', b: 'кость' }
  ];
}
