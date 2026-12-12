/* The Website content page: is the website up to date, previews of chosen photos, unsaved changes. */
(function () {
    "use strict";

    var LINES = {
        live: "The website shows everything saved here.",
        building: "Publishing. The website is being built, this takes a few minutes.",
        waiting: "Some saved changes are not on the website yet.",
        unknown: "The website could not be checked just now."
    };
    var state = document.querySelector("[data-wc-state]");
    if (state) {
        var line = state.querySelector("[data-wc-line]");
        var check = function () {
            fetch(state.getAttribute("data-wc-state"), { headers: { Accept: "application/json" } })
                .then(function (response) { return response.json(); })
                .then(function (data) {
                    line.textContent = LINES[data.state] || LINES.unknown;
                    state.setAttribute("data-state", data.state);
                    if (data.state === "building") { window.setTimeout(check, 15000); }
                })
                .catch(function () { line.textContent = LINES.unknown; });
        };
        check();
    }

    document.querySelectorAll("[data-wc-picture]").forEach(function (box) {
        var img = box.querySelector("[data-wc-img]");
        var file = box.querySelector("input[type=file]");
        var focus = box.querySelector("select");
        var original = img.getAttribute("src");
        var url = "";
        file.addEventListener("change", function () {
            if (url) { URL.revokeObjectURL(url); }
            url = file.files[0] ? URL.createObjectURL(file.files[0]) : "";
            img.src = url || original;
        });
        if (focus) {
            focus.addEventListener("change", function () {
                img.style.objectPosition = focus.value.split(",").join("% ") + "%";
            });
        }
    });

    var form = document.querySelector("[data-wc-form]");
    if (form) {
        var dirty = false;
        form.addEventListener("input", function () { dirty = true; });
        form.addEventListener("change", function () { dirty = true; });
        document.addEventListener("submit", function () { dirty = false; });
        window.addEventListener("beforeunload", function (event) {
            if (dirty) { event.preventDefault(); }
        });
    }
})();
