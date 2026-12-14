"use strict";
$(document).ready(() => {
    $("#generate-api-key").click(() => {
        $.post("/dashboard/api-key")
            .done((response) => {
                $("#api-key-result").text(response.apiKey);
                $("#api-key-box").removeClass("d-none");
            })
            .fail((request) => {
                alert(request.responseJSON?.error || "Nie udało się wygenerować klucza API.");
            });
    });

    $("#logout").click(() => {
        $.post("/dashboard/login/logout")
            .always(() => {
                window.location.href = "/";
            });
    });
});
