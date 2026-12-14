"use strict";
const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendButton = document.getElementById("send-btn");
const apiKeyInput = document.getElementById("api-key-input");

const getChatKey = () => {
    const apiKey = apiKeyInput ? apiKeyInput.value.trim() : "";
    if (apiKey) {
        localStorage.setItem("ncb_api_key", apiKey);
        return apiKey;
    }
    let guestKey = localStorage.getItem("ncb_guest_key");
    if (!guestKey) {
        guestKey = `guest:${crypto.randomUUID()}`;
        localStorage.setItem("ncb_guest_key", guestKey);
    }
    return guestKey;
};

function addMessage(text, sender) {
    const messageElement = document.createElement("div");
    messageElement.classList.add("message");
    messageElement.classList.add(sender === "user" ? "user-msg" : "bot-msg");
    messageElement.innerText = text;
    chatBox.appendChild(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight;
}

async function sendMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    addMessage(text, "user");
    userInput.value = "";
    userInput.disabled = true;
    if (sendButton) sendButton.disabled = true;

    try {
        const response = await fetch("/api/response", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sentence: text, key: getChatKey() })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Problem z odpowiedzią serwera");
        if (data.response) {
            addMessage(data.response, "bot");
        } else {
            addMessage("Błąd: Serwer nie zwrócił poprawnej odpowiedzi.", "bot");
        }
    } catch (error) {
        console.error("Błąd czatu:", error);
        addMessage(error.message || "Błąd połączenia z serwerem! Upewnij się, że bot działa.", "bot");
    } finally {
        userInput.disabled = false;
        if (sendButton) sendButton.disabled = false;
        userInput.focus();
    }
}

if (chatBox && userInput) {
    if (apiKeyInput) apiKeyInput.value = localStorage.getItem("ncb_api_key") || "";
    if (sendButton) sendButton.addEventListener("click", sendMessage);
    userInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") sendMessage();
    });
}
