import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import en from "../locales/en.json";
import uk from "../locales/uk.json";

type Locale = "en" | "uk";
type TranslationKeys = typeof en;

const translations: Record<Locale, TranslationKeys> = { en, uk };

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("locale") as Locale;
      if (saved && translations[saved]) return saved;
      const browserLang = navigator.language.split("-")[0] as Locale;
      if (translations[browserLang]) return browserLang;
    }
    return "en";
  });

  useEffect(() => {
    localStorage.setItem("locale", locale);
    document.documentElement.lang = locale;
  }, [locale]);

  const t = (key: string, params?: Record<string, string | number>): string => {
    const keys = key.split(".");
    let result: unknown = translations[locale];

    for (const k of keys) {
      if (result && typeof result === "object" && k in result) {
        result = (result as Record<string, unknown>)[k];
      } else {
        // Fallback to English
        result = translations.en;
        for (const fallbackKey of keys) {
          if (result && typeof result === "object" && fallbackKey in result) {
            result = (result as Record<string, unknown>)[fallbackKey];
          } else {
            return key;
          }
        }
        break;
      }
    }

    if (typeof result !== "string") return key;

    // Replace parameters
    if (params) {
      const regex = new RegExp("\\{\\{(\\w+)\\}\\}", "g");
      return result.replace(regex, (match, key) => {
        return String(params[key] ?? match);
      });
    }

    return result;
  };

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return context;
}

export function useTranslation() {
  const { t } = useI18n();
  return { t };
}
