"use strict";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[a-zA-Z0-9_.-]+$/;

const isText = (value, minLength, maxLength) => {
    return typeof value === "string" && value.trim().length >= minLength && value.trim().length <= maxLength;
};

module.exports = {
    validateChatInput: (sentence, key) => {
        if (!isText(sentence, 1, 500)) return { error: "Wiadomość musi mieć od 1 do 500 znaków." };
        if (key !== undefined && key !== null && (typeof key !== "string" || key.length > 128)) return { error: "Nieprawidłowy klucz API." };
        return { value: { sentence: sentence.trim(), key: key || "" } };
    },

    validateLoginInput: (body) => {
        if (!body || typeof body !== "object") return { error: "Nieprawidłowe dane logowania." };
        if (!isText(body.username, 1, 64)) return { error: "Podaj nazwę użytkownika." };
        if (typeof body.password !== "string" || body.password.length < 1 || body.password.length > 128) {
            return { error: "Podaj hasło." };
        }
        return { value: { username: body.username.trim() } };
    },

    validateRegisterInput: (body) => {
        if (!body || typeof body !== "object") return { error: "Nieprawidłowe dane rejestracji." };
        if (!isText(body.username, 3, 32) || !usernamePattern.test(body.username.trim())) {
            return { error: "Nazwa użytkownika musi mieć od 3 do 32 znaków: litery, cyfry, kropkę, myślnik lub podkreślenie." };
        }
        if (!isText(body.email, 3, 254) || !emailPattern.test(body.email.trim())) {
            return { error: "Podaj poprawny adres email." };
        }
        if (typeof body.password !== "string" || body.password.length < 8 || body.password.length > 128) {
            return { error: "Hasło musi mieć od 8 do 128 znaków." };
        }
        if (body.retypePassword !== body.password) return { error: "Hasła nie są takie same." };
        return { value: { username: body.username.trim(), email: body.email.trim().toLowerCase() } };
    }
};
