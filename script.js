const themeSwitch = document.getElementById("themeSwitch");

// henter lagret preferanse
const savedTheme = localStorage.getItem("theme");
if (savedTheme === "dark") {
    document.body.dataset.theme = "dark";
    themeSwitch.checked = true;
} else {
    document.body.dataset.theme = "light";
    themeSwitch.checked = false;
}

themeSwitch.addEventListener("change", () => {
    const theme = themeSwitch.checked ? "dark" : "light";
    document.body.dataset.theme = theme;
    localStorage.setItem("theme", theme);
});