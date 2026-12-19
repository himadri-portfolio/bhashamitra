/**
 * Office Theme Synchronizer
 * Updates CSS variables representing the Office theme.
 */

export function syncOfficeTheme() {
    if (typeof Office !== 'undefined' && Office.context && Office.context.officeTheme) {
        const theme = Office.context.officeTheme;
        const root = document.documentElement;

        if (theme.bodyBackgroundColor) {
            root.style.setProperty('--bg-app', theme.bodyBackgroundColor);
        }
        if (theme.bodyForegroundColor) {
            root.style.setProperty('--fg-main', theme.bodyForegroundColor);
        }
        const t = theme as any;
        if (t.controlBackgroundColor) {
            root.style.setProperty('--bg-content', t.controlBackgroundColor);
        }
    }
}
