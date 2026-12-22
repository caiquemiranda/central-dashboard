import { validLayout } from "./public/layout.js";
import { validPortfolio } from "./portfolio.js";
const links = (entries) =>
  entries.map(([name, host, icon]) => ({ name, url: "https://" + host, icon }));
export const initial = {
  name: "Visitante",
  quick: links([
    ["Gmail", "mail.google.com", "gmail"],
    ["Drive", "drive.google.com", "drive"],
    ["GitHub", "github.com", "github"],
    ["YouTube", "youtube.com", "youtube"],
    ["WhatsApp", "web.whatsapp.com", "whatsapp"],
    ["Agenda", "calendar.google.com", "calendar"],
    ["Notion", "notion.so", "notion"],
    ["X", "x.com", "x"],
  ]),
  ai: links([
    ["ChatGPT", "chatgpt.com", "openai"],
    ["Claude", "claude.ai", "claude-color"],
    ["DeepSeek", "chat.deepseek.com", "deepseek-color"],
    ["Gemini", "gemini.google.com", "gemini-color"],
    ["Perplexity", "perplexity.ai", "perplexity-color"],
    ["Grok", "grok.com", "grok"],
  ]),
  study: links([
    ["UNIFACS", "www.unifacs.br"],
    ["Formação.dev", "formacao.dev"],
    ["Data Science Academy", "www.datascienceacademy.com.br"],
    ["Branas", "branas.io"],
    ["Curso.dev", "curso.dev"],
    ["Escola DNC", "www.escoladnc.com.br"],
    ["Udemy", "www.udemy.com"],
  ]),
  stocks: ["PETR4.SA", "VALE3.SA", "ITUB4.SA", "BTC-USD"],
  channels: ["@CursoemVideo", "@FilipeDeschamps", "@rocketseat"],
  profiles: ["OpenAI", "AnthropicAI", "GoogleDeepMind"],
  keywords: "",
  lists: ["Pessoal", "Estudos", "Trabalho"],
  tasks: [],
};
const short = (s) => typeof s === "string" && s.trim() && s.length <= 300;
const array = (a, fn, max = 100) =>
  Array.isArray(a) && a.length <= max && a.every(fn);
export function valid(s) {
  return !!(
    s &&
    short(s.name) &&
    (!s.layout || validLayout(s.layout)) &&
    (!s.portfolio ||
      (validPortfolio(s.portfolio) &&
        JSON.stringify(s.stocks) ===
          JSON.stringify(s.portfolio.positions.map((r) => r.symbol)))) &&
    ["quick", "ai", "study"].every((k) =>
      array(
        s[k],
        (l) =>
          l &&
          short(l.name) &&
          typeof l.url === "string" &&
          /^https?:\/\//i.test(l.url) &&
          URL.canParse(l.url) &&
          (!l.icon || /^[a-z0-9-]+$/.test(l.icon)),
      ),
    ) &&
    array(s.stocks, (v) => short(v) && /^[A-Z0-9.^=-]{1,24}$/.test(v), 30) &&
    array(
      s.channels,
      (v) => short(v) && /^(@[\p{L}\d_.-]+|UC[\w-]{22})$/u.test(v),
      20,
    ) &&
    array(s.profiles, (v) => short(v) && /^\w{1,15}$/.test(v), 20) &&
    typeof s.keywords === "string" &&
    s.lists?.length &&
    array(s.lists, short) &&
    array(
      s.tasks,
      (t) =>
        t &&
        short(t.title) &&
        s.lists.includes(t.list) &&
        typeof t.done === "boolean" &&
        typeof t.date === "string" &&
        /^(\d{4}-\d\d-\d\d)?$/.test(t.date),
      5000,
    )
  );
}
