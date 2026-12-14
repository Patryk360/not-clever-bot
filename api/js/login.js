"use strict";
$(document).ready(() => {
    $("#login").click(() => {
        const data = {
            username: $("#username").val(),
            password: $("#password").val()
        };
        $.post("/dashboard/login", data)
            .done(() => {
                window.location.href = "/dashboard";
            })
            .fail((request) => {
                alert(request.responseJSON?.error || "Nie udało się zalogować.");
            });
    });
});
