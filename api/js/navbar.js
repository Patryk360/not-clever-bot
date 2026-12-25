"use strict";
document.addEventListener("DOMContentLoaded", async () => {
    const loginLink = document.getElementById("nav-login");
    const registerLink = document.getElementById("nav-register");
    const userLabel = document.getElementById("nav-user");
    const logoutLink = document.getElementById("nav-logout");
    if (!loginLink || !userLabel || !logoutLink) return;

    logoutLink.addEventListener("click", async (event) => {
        event.preventDefault();
        try {
            await fetch("/dashboard/login/logout", { method: "POST" });
        } catch (error) {
        }
        window.location.href = "/";
    });

    try {
        const response = await fetch("/dashboard/session");
        if (!response.ok) return;
        const data = await response.json();
        if (!data.loggedIn) return;
        loginLink.classList.add("d-none");
        if (registerLink) registerLink.classList.add("d-none");
        userLabel.textContent = `Zalogowany jako ${data.username}`;
        userLabel.classList.remove("d-none");
        logoutLink.classList.remove("d-none");
    } catch (error) {
    }
});
