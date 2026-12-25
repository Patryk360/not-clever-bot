const axios = require("axios");
const { evaluate } = require("mathjs");
const { normalizeCityName } = require("./utils");

module.exports = {
    handleTime: (text) => {
        const now = new Date();
        if (text.includes("która godzina") || text.includes("jaki czas")) {
            return `Teraz jest ${now.getHours()}:${now.getMinutes().toString().padStart(2, "0")}.`;
        }
        if (text.includes("jaka data") || text.includes("jaki dziś dzień") || text.includes("jaki jest dzisiaj dzień") || text.includes("który dziś")) {
            const formatted = now.toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
            return `Dziś jest ${formatted}.`;
        }
        if (text.includes("jaki dzień tygodnia")) {
            const dayName = now.toLocaleDateString("pl-PL", { weekday: "long" });
            return `Dziś jest ${dayName}.`;
        }
        return null;
    },

    handleWeather: async (rawText) => {
        const weatherMatch = rawText.match(/pogoda w ([\wąćęłńóśźż\-]+(?: [\wąćęłńóśźż\-]+)?)/);
        if (!weatherMatch) return null;
        const cityWords = weatherMatch[1].split(" ").filter((word) => !["jutro", "dziś", "dzisiaj", "teraz", "rano", "wieczorem"].includes(word));
        if (cityWords.length === 0) return null;
        if (!process.env.OPENWEATHER_API_KEY) {
            return "Pogoda jest chwilowo niedostępna, bo nie skonfigurowano klucza API.";
        }
        try {
            const normalizedCity = cityWords.map((word) => normalizeCityName(word)).join(" ");
            const weatherResponse = await axios.get("https://api.openweathermap.org/data/2.5/weather", {
                params: {
                    q: normalizedCity,
                    units: "metric",
                    lang: "pl",
                    appid: process.env.OPENWEATHER_API_KEY
                },
                timeout: 5000
            });
            return `W mieście ${normalizedCity.charAt(0).toUpperCase() + normalizedCity.slice(1)} jest teraz ${Math.round(weatherResponse.data.main.temp)}°C i ${weatherResponse.data.weather[0].description}.`;
        } catch (error) {
            return "Nie mogłem znaleźć takiego miasta na mapie radarowej.";
        }
    },

    handleMath: (rawText) => {
        const text = rawText.trim();
        if (text.length > 100) return null;
        if (!/^(ile to|oblicz|policz)?\s*[-+0-9(]/.test(text)) return null;
        if (!/[0-9]/.test(text) || !/[+\-*/^()]|sqrt|sin|cos|log/.test(text)) return null;
        if (text.includes("!")) return null;

        const exponentMatches = text.matchAll(/\^\s*\(?\s*(-?\d+(?:\.\d+)?)/g);
        for (const exponentMatch of exponentMatches) {
            if (Math.abs(Number(exponentMatch[1])) > 100) return "To działanie jest dla mnie za duże.";
        }

        try {
            const cleanText = text.replace(/[a-ząćęłńóśźż]+/gi, (word) => ["sin", "cos", "tan", "sqrt", "log", "pi", "e"].includes(word) ? word : "");
            const expressionParts = cleanText.match(/([0-9+\-*/^()., ]|sin|cos|tan|sqrt|log|pi|e)+/gi);
            if (!expressionParts) return null;
            const expression = expressionParts.join("").trim();
            if (!expression || expression.length > 100) return null;
            const result = evaluate(expression);
            if (typeof result !== "number" || !Number.isFinite(result)) return null;
            if (Math.abs(result) > 1e15) return "To działanie jest dla mnie za duże.";
            return `Z moich obliczeń wynika, że to: ${result}`;
        } catch (error) {
            return null;
        }
    },

    handleWikipedia: async (originalText, session) => {
        try {
            const wikiTriggers = /(co to (jest|są)|kto to (jest|są)|wyjaśnij|czym (jest|są)|opowiedz o|definicja)/gi;
            let query = "";

            if (wikiTriggers.test(originalText)) {
                query = originalText.replace(wikiTriggers, "").replace(/\?/g, "").trim();
            } else if (/\b(on|ona|ono|jego|jej)\b/i.test(originalText) && session.last_topic && originalText.includes("?")) {
                query = session.last_topic;
            }

            if (query.length > 2) {
                const axiosConfig = {
                    headers: { "User-Agent": "NotCleverBot/0.2.1 (web chatbot)" },
                    timeout: 5000
                };
                const searchUrl = `https://pl.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&utf8=&format=json`;
                const searchResponse = await axios.get(searchUrl, axiosConfig);

                if (searchResponse.data && searchResponse.data.query && searchResponse.data.query.search.length > 0) {
                    const bestTitle = searchResponse.data.query.search[0].title;
                    const summaryUrl = `https://pl.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(bestTitle.replace(/ /g, "_"))}`;
                    const response = await axios.get(summaryUrl, axiosConfig);

                    if (response.data && response.data.extract) {
                        session.last_topic = bestTitle;
                        return `Z Wikipedii: ${response.data.extract}`;
                    }
                }
            }
        } catch (error) {
            console.error("Błąd Wikipedii:", error.message);
        }
        return null;
    },

    handleWikipediaQuestion: async (originalText, session) => {
        const cleaned = originalText.replace(/\?/g, "").trim();
        const isQuestion = originalText.includes("?") || /^(kto|co|gdzie|kiedy|dlaczego|jak|ile|czym|który|która|które)\b/i.test(cleaned);
        if (!isQuestion || cleaned.length < 4) return null;
        const query = cleaned
            .replace(/^(powiedz mi|powiedz|wyjaśnij mi|wyjaśnij|opowiedz o|opowiedz mi o)\s+/i, "")
            .replace(/^(co to jest|co to są|kto to jest|kto to są|czym jest|czym są|co to|kto to)\s+/i, "")
            .trim();
        if (query.length < 3) return null;
        try {
            const axiosConfig = {
                headers: { "User-Agent": "NotCleverBot/0.2.1 (web chatbot)" },
                timeout: 5000
            };
            const searchUrl = `https://pl.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&utf8=&format=json`;
            const searchResponse = await axios.get(searchUrl, axiosConfig);
            if (searchResponse.data && searchResponse.data.query && searchResponse.data.query.search.length > 0) {
                const bestTitle = searchResponse.data.query.search[0].title;
                const summaryUrl = `https://pl.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(bestTitle.replace(/ /g, "_"))}`;
                const response = await axios.get(summaryUrl, axiosConfig);
                if (response.data && response.data.extract) {
                    session.last_topic = bestTitle;
                    return `Z Wikipedii: ${response.data.extract}`;
                }
            }
        } catch (error) {
            console.error("Błąd Wikipedii:", error.message);
        }
        return null;
    },

    handleMinigames: (text, session) => {
        if (text.includes("rzut monetą") || text.includes("rzuć monetą")) {
            const result = Math.random() > 0.5 ? "orzeł" : "reszka";
            if (session.emotion <= -4) {
                return `Rzucam... Wypadł ${result}, ale wiesz co? Zabieram tę monetę. Radź sobie sam.`;
            }
            return `Rzuciłem wirtualną monetą! Wypada: **${result.toUpperCase()}**!`;
        }
        if (text.includes("rzuć kostką") || text.includes("rzut kostką")) {
            const result = Math.floor(Math.random() * 6) + 1;
            return `Rzuciłem kostką! Wypadło: **${result}**.`;
        }
        const randomMatch = text.match(/losowa liczba(?: od (\d+))?(?: do (\d+))?/);
        if (randomMatch) {
            const min = randomMatch[1] ? parseInt(randomMatch[1], 10) : 1;
            const max = randomMatch[2] ? parseInt(randomMatch[2], 10) : 100;
            if (Number.isFinite(min) && Number.isFinite(max) && max > min && max - min <= 1000000) {
                const result = Math.floor(Math.random() * (max - min + 1)) + min;
                return `Losuję liczbę od ${min} do ${max}: **${result}**.`;
            }
            return "Podaj poprawny zakres, np. losowa liczba od 1 do 10.";
        }
        if (text.includes("wylosuj liczbę") || text.includes("losuj liczbę")) {
            const result = Math.floor(Math.random() * 100) + 1;
            return `Losuję liczbę od 1 do 100: **${result}**.`;
        }
        return null;
    }
};
