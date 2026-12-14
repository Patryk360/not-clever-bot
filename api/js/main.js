"use strict";
const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendButton = document.getElementById("send-btn");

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
        const response = await fetch(`/api/response?sentence=${encodeURIComponent(text)}&key=TEST`);
        if (!response.ok) throw new Error("Problem z odpowiedzią serwera");
        const data = await response.json();
        if (data.response) {
            addMessage(data.response, "bot");
        } else {
            addMessage("Błąd: Serwer nie zwrócił poprawnej odpowiedzi.", "bot");
        }
    } catch (error) {
        console.error("Błąd czatu:", error);
        addMessage("Błąd połączenia z serwerem! Upewnij się, że bot działa.", "bot");
    } finally {
        userInput.disabled = false;
        if (sendButton) sendButton.disabled = false;
        userInput.focus();
    }
}

if (chatBox && userInput) {
    if (sendButton) sendButton.addEventListener("click", sendMessage);
    userInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") sendMessage();
    });
}
