"use strict";
$(document).ready(() => {
    $("#login").click(() => {
        const data = {
            username: $("#username").val(),
            password: $("#password").val()
        };
        $.post("/dashboard/login", data)
            .done(() => {
                alert("Zalogowano.");
            })
            .fail((request) => {
                alert(request.responseJSON?.error || "Logowanie nie jest jeszcze dostępne.");
            });
    });
});
