"use strict";
const blockedNames = new Set([
    "zmęczony", "zmęczona", "głodny", "głodna", "smutny", "smutna", "szczęśliwy", "szczęśliwa",
    "chory", "chora", "zajęty", "zajęta", "gotowy", "gotowa", "pewien", "pewna", "ciekaw", "ciekawa",
    "zły", "zła", "dobry", "dobra", "nowy", "nowa", "sam", "sama", "tutaj", "stąd", "zadowolony", "zadowolona"
]);

const capitalize = (value) => value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

module.exports = {
    handleMemory: (rawText, session, originalText) => {
        const text = originalText || rawText;
        const explicitMatch = text.match(/(?:na imię mam|nazywam się)\s+([a-ząćęłńóśźż]+)/i);
        const implicitMatch = text.match(/(?:^|\s)[Jj]estem\s+([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+)/);
        const nameMatch = explicitMatch || implicitMatch;

        if (nameMatch && !blockedNames.has(nameMatch[1].toLowerCase()) && !rawText.includes("kim")) {
            const name = capitalize(nameMatch[1]);
            session.memory.name = name;
            return `Zapamiętam to! Miło mi Cię poznać, ${name}.`;
        }
        if ((rawText.includes("jak mam na imię") || rawText.includes("kim jestem")) && session.memory.name) {
            return `Pamiętam — masz na imię ${session.memory.name}!`;
        }
        return null;
    },

    updateEmotion: (text, session, textEmotionScore) => {
        let emotionMod = textEmotionScore;

        if (session.personality === "mruk") {
            if (emotionMod > 0) emotionMod = Math.floor(emotionMod / 2);
            if (emotionMod < 0) emotionMod *= 2;
        } else if (session.personality === "optymista") {
            if (emotionMod > 0) emotionMod *= 2;
            if (emotionMod < 0) emotionMod = Math.floor(emotionMod / 2);
        }

        session.emotion += emotionMod;
        if (session.emotion < -5) session.emotion = -5;
        if (session.emotion > 5) session.emotion = 5;
    },

    applyModifiers: (text, rawAnswer, session) => {
        if (text.startsWith("!") || rawAnswer.includes("Nie wiem jak")) return rawAnswer;
        if (session.emotion <= -3) return `Ech... ${rawAnswer}`;
        if (session.emotion >= 3) return `${rawAnswer} 😊`;
        return rawAnswer;
    }
};
