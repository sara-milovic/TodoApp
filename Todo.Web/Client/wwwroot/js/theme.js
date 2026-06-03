(() => {
    const storageKey = "todo-theme";
    const root = document.documentElement;

    const updateToggleText = () => {
        const button = document.getElementById("theme-toggle");
        if (!button) {
            return;
        }

        const isDark = root.getAttribute("data-theme") === "dark";
        button.textContent = isDark ? "Light mode" : "Dark mode";
        button.setAttribute("aria-pressed", isDark ? "true" : "false");
    };

    const systemTheme = () => window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

    const activeTheme = () => root.getAttribute("data-theme") === "dark" ? "dark" : "light";

    const applyTheme = (theme) => {
        root.setAttribute("data-theme", theme === "dark" ? "dark" : "light");
        updateToggleText();
    };

    const readSavedTheme = () => {
        try {
            return localStorage.getItem(storageKey);
        } catch {
            return null;
        }
    };

    const writeSavedTheme = (theme) => {
        try {
            localStorage.setItem(storageKey, theme);
        } catch {
            // Non-fatal: theme still applies for the current session.
        }
    };

    const resolveInitialTheme = () => {
        const savedTheme = readSavedTheme();
        return savedTheme === "dark" || savedTheme === "light" ? savedTheme : systemTheme();
    };

    const initialize = () => {
        const initialTheme = resolveInitialTheme();
        applyTheme(initialTheme);
        return initialTheme;
    };

    const setTheme = (theme) => {
        const normalizedTheme = theme === "dark" ? "dark" : "light";
        writeSavedTheme(normalizedTheme);
        applyTheme(normalizedTheme);
    };

    const toggleTheme = () => {
        setTheme(activeTheme() === "dark" ? "light" : "dark");
        return activeTheme();
    };

    window.todoTheme = {
        initialize,
        setTheme,
        toggleTheme,
        activeTheme
    };

    initialize();

    document.addEventListener("DOMContentLoaded", () => {
        const button = document.getElementById("theme-toggle");
        if (button) {
            button.addEventListener("click", () => toggleTheme());
        }
    });
})();
