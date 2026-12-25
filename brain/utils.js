const diacriticsMap = {
    "ą": "a", "ć": "c", "ę": "e", "ł": "l", "ń": "n", "ó": "o", "ś": "s", "ź": "z", "ż": "z"
};

const foldDiacritics = (text) => text.split("").map((char) => diacriticsMap[char] || char).join("");

const tokenize = (text) => foldDiacritics(text).split(" ").map((word) => word.trim()).filter((word) => word.length > 0);

const diceCoefficient = (first, second) => {
    const a = foldDiacritics(first);
    const b = foldDiacritics(second);
    if (a === b) return 1;
    if (a.length < 2 || b.length < 2) return 0;
    const bigrams = new Map();
    for (let i = 0; i < a.length - 1; i++) {
        const bigram = a.slice(i, i + 2);
        bigrams.set(bigram, (bigrams.get(bigram) || 0) + 1);
    }
    let matches = 0;
    for (let i = 0; i < b.length - 1; i++) {
        const bigram = b.slice(i, i + 2);
        const count = bigrams.get(bigram) || 0;
        if (count > 0) {
            bigrams.set(bigram, count - 1);
            matches++;
        }
    }
    return (2 * matches) / (a.length - 1 + b.length - 1);
};

const tokenOverlap = (first, second) => {
    const a = new Set(tokenize(first));
    const b = new Set(tokenize(second));
    if (a.size === 0 || b.size === 0) return 0;
    let common = 0;
    for (const word of a) if (b.has(word)) common++;
    return common / Math.max(a.size, b.size);
};

const matchScore = (text, question) => Math.max(diceCoefficient(text, question), tokenOverlap(text, question));

module.exports = {
    foldDiacritics,
    tokenize,
    diceCoefficient,
    tokenOverlap,
    matchScore,

    normalizeChatText: (text) => {
        let cleanText = text.toLowerCase().replace(/[.,?!]/g, "").trim();
        const synonyms = {
            "siema": "cześć", "siemka": "cześć", "hej": "cześć", "hejka": "cześć", "witaj": "cześć", "elo": "cześć",
            "nara": "pa", "dobranoc": "pa", "żegnaj": "pa",
            "spoko": "dobrze", "okej": "dobrze", "ok": "dobrze",
            "dzięki": "dziękuję"
        };
        return cleanText.split(" ").map(word => synonyms[word] || word).join(" ").trim();
    },

    normalizeCityName: (city) => {
        const c = city.toLowerCase().trim();
        const exceptions = {
            "warszawie": "warszawa", "krakowie": "kraków", "wrocławiu": "wrocław",
            "łodzi": "łódź", "poznaniu": "poznań", "gdańsku": "gdańsk",
            "szczecinie": "szczecin", "bydgoszczy": "bydgoszcz", "lublinie": "lublin"
        };
        if (exceptions[c]) return exceptions[c];
        if (c.endsWith("dzie")) return c.slice(0, -4) + "d";
        if (c.endsWith("cach")) return c.slice(0, -4) + "ce";
        if (c.endsWith("owie")) return c.slice(0, -4) + "ów";
        if (c.endsWith("wiu")) return c.slice(0, -3) + "w";
        if (c.endsWith("niu")) return c.slice(0, -3) + "ń";
        if (c.endsWith("ku") || c.endsWith("gu") || c.endsWith("u")) return c.slice(0, -1);
        if (c.endsWith("ie")) return c.slice(0, -2);
        return c;
    }
}
