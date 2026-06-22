/**
 * Тот же inline-скрипт, что у @mantine/core ColorSchemeScript, но без "use client",
 * чтобы не триггерить предупреждение React 19 о теге script в клиентском дереве.
 */
const SCRIPT = `try {
  var _colorScheme = window.localStorage.getItem("mantine-color-scheme-value");
  var colorScheme = _colorScheme === "light" || _colorScheme === "dark" || _colorScheme === "auto" ? _colorScheme : "dark";
  var computedColorScheme = colorScheme !== "auto" ? colorScheme : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.setAttribute("data-mantine-color-scheme", computedColorScheme);
} catch (e) {}`

export function MantineColorSchemeScript() {
  return (
    <script
      // eslint-disable-next-line react/no-danger -- Mantine color scheme bootstrap
      dangerouslySetInnerHTML={{ __html: SCRIPT }}
    />
  )
}
