import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import i18n, { availableLanguageCodes, supportedLanguages } from "./config";
import { readFileSync } from "node:fs";
import { UiText, translateUi, useUiLanguage } from "./ui";

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage("en");
});

describe("Individual interface languages", () => {
  for (const code of availableLanguageCodes) {
    it(`ships a complete static dictionary with preserved variables for ${code}`, () => {
      const source: { ui: Record<string, string>; translation: Record<string, string> } = JSON.parse(readFileSync("public/i18n/en.json", "utf8"));
      const dictionary: typeof source = JSON.parse(readFileSync(`public/i18n/${code}.json`, "utf8"));
      expect(Object.keys(dictionary.ui).sort()).toEqual(Object.keys(source.ui).sort());
      expect(Object.keys(dictionary.translation).sort()).toEqual(Object.keys(source.translation).sort());
      for (const [key, value] of Object.entries(dictionary.ui)) {
        expect(value.trim().length).toBeGreaterThan(0);
        expect(value.match(/\{\{.*?\}\}/g) ?? []).toEqual(key.match(/\{\{.*?\}\}/g) ?? []);
      }
      if (code !== "en") expect(dictionary.ui["Good work starts"]).not.toBe("Good work starts");
    });
  }

  it("keeps all 28 requested languages available individually", () => {
    expect(supportedLanguages.map((language) => language.code)).toEqual([
      "en", "bg", "hr", "cs", "da", "nl", "et", "fi", "fr", "de", "el", "hu", "ga", "it", "lv", "lt", "mt", "pl", "pt", "ro", "sk", "sl", "es", "sv", "gsw", "nb", "ru", "uk",
    ]);
  });

  it("switches interface labels without remounting or translating customer input", async () => {
    i18n.addResourceBundle("lt", "ui", { "Save": "Išsaugoti", "Project title": "Projekto pavadinimas" }, true, true);
    function ExampleForm() {
      useUiLanguage();
      const [value, setValue] = useState("");
      return <><input aria-label={translateUi("Project title")} value={value} onChange={(event) => setValue(event.target.value)} /><button><UiText source="Save" /></button></>;
    }
    render(<ExampleForm />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Save" } });
    await act(() => i18n.changeLanguage("lt"));
    expect(screen.getByRole("button").textContent).toBe("Išsaugoti");
    expect(screen.getByRole("textbox").getAttribute("aria-label")).toBe("Projekto pavadinimas");
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("Save");
  });

  it("treats punctuation in interface text as literal text and falls back safely", async () => {
    i18n.addResourceBundle("fr", "ui", { "Save. Continue: next": "Enregistrer. Continuer : suivant" }, true, true);
    await i18n.changeLanguage("fr");
    expect(translateUi("Save. Continue: next")).toBe("Enregistrer. Continuer : suivant");
    expect(translateUi("New untranslated label")).toBe("New untranslated label");
    expect(translateUi("Terms &amp; Privacy")).toBe("Terms & Privacy");
  });
});