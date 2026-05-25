import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Initialize GoogleGenAI SDK
// Make sure we have a fallback or throw error if GEMINI_API_KEY is not set
const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY is not defined in the environment variables!");
  }
  return new GoogleGenAI({
    apiKey: apiKey || "MOCK_KEY_FOR_DEV",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// API Endpoint for Code Analysis
app.post("/api/analyze", async (req, res) => {
  try {
    const { code, language, mode } = req.body;

    if (!code) {
      return res.status(400).json({ error: "Kod alanı boş bırakılamaz." });
    }

    const ai = getAiClient();
    
    // Fallback response if key is missing and they are larping
    if (!process.env.GEMINI_API_KEY) {
      return res.status(200).json({
        score: 75,
        language: language || "auto",
        summary: "GEMINI_API_KEY ayarlanmadığı için bu analiz örnek şablon verisidir. Lütfen Secrets panelinden API anahtarınızı tanımlayın.",
        issues: [
          {
            severity: "CRITICAL",
            title: "Örnek Hata: API Anahtarı Eksik",
            description: "Gemini API anahtarı sunucu tarafında bulunamadı. Lütfen sol alt köşedeki Settings veya Secrets kısmından API anahtarınızı tanımlayın.",
            lineStart: 1,
            lineEnd: 2,
            codeSnippet: code.split("\n")[0] || "",
            fix: "Sol alt anahtar panelinden GEMINI_API_KEY değerini girin."
          }
        ],
        improvedCode: code + "\n\n// Geliştirilmiş kod oluşturulamadı (API Key Eksik)",
        explanation: "### Önemli Not\nUygulamanın çalışması için lütfen geçerli bir **GEMINI_API_KEY** girdiğinizden emin olun."
      });
    }

    const systemPrompt = `Sen profesyonel bir yazılım mimarı ve kıdemli kod analizi uzmanısın.
Kullanıcının gönderdiği kodu incele, hataları, güvenlik açıklarını, performans problemlerini ve okunabilirlik açıklarını tespit et.
Analiz sonuçlarını Türkçe dilinde teslim et.

Yapacağın analizlerin çıktısını KESİNLİKLE şu JSON formatında vermelisin:
{
  "score": <0-100 arasında bir puan, kod kalitesini gösterir>,
  "language": "<gönderilen kodun algılanan gerçek dili, örn: javascript, python, cpp, typescript vb.>",
  "summary": "<kodun genel durumu, güçlü ve zayıf yanlarını anlatan kısa bir Türkçe özet>",
  "issues": [
    {
      "severity": "<CRITICAL | WARNING | SUGGESTION>",
      "title": "<tespit edilen sorunun kısa Türkçe başlığı>",
      "description": "<sorunun detaylı açıklaması ve neden bir problem olduğu>",
      "lineStart": <sorunun başladığı tahmini satır numarası, 1-tabanlı>,
      "lineEnd": <sorunun bittiği tahmini satır numarası, 1-tabanlı>,
      "codeSnippet": "<sorunlu kod parçası>",
      "fix": "<sorunu çözmek için yapılması gereken net, somut Türkçe tavsiye>"
    }
  ],
  "improvedCode": "<kodun tamamen düzeltilmiş, optimize edilmiş, güvenli ve temiz son hali>",
  "explanation": "<kodun neden böyle düzeldiğini, tasarım desenlerini, püf noktalarını anlatan detaylı Türkçe markdown açıklaması. Okuyanın ufkunu açacak, nasıl yazılacağına dair harika fikirler sunacak rehber niteliğinde olmalı>"
}

Önemli Kurallar:
1. Hataları ve açıklamaları derinlemesine Türkçe yap.
2. improvedCode mutlaka eksiksiz, derlenebilir ve hemen kopyalanabilir olsun.`;

    const userPrompt = `Aşağıdaki kodu analiz et. Belirtilmişse dil: '${language || "auto"}', analiz modu: '${mode || "general"}'.

KOD SURUMU:
${code}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        temperature: 0.2, // low temperature for structured objective code analysis
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: {
              type: Type.INTEGER,
              description: "0-100 score representing the quality of the code.",
            },
            language: {
              type: Type.STRING,
              description: "The detected programming language of the code.",
            },
            summary: {
              type: Type.STRING,
              description: "General summary and review of the code (in Turkish).",
            },
            issues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  severity: {
                    type: Type.STRING,
                    description: "Severity of the issue: CRITICAL, WARNING, or SUGGESTION.",
                  },
                  title: {
                    type: Type.STRING,
                    description: "Short title of the identified issue (in Turkish).",
                  },
                  description: {
                    type: Type.STRING,
                    description: "Detailed description of the issue (in Turkish).",
                  },
                  lineStart: {
                    type: Type.INTEGER,
                    description: "1-based starting line number where the issue relates.",
                  },
                  lineEnd: {
                    type: Type.INTEGER,
                    description: "1-based ending line number where the issue ends.",
                  },
                  codeSnippet: {
                    type: Type.STRING,
                    description: "Section of code with the issue.",
                  },
                  fix: {
                    type: Type.STRING,
                    description: "Actionable Türkçe recommendation to fix the issue.",
                  },
                },
                required: ["severity", "title", "description", "lineStart", "lineEnd", "fix"],
              },
            },
            improvedCode: {
              type: Type.STRING,
              description: "Fully resolved, clean, safe, and compile-ready version of the user code.",
            },
            explanation: {
              type: Type.STRING,
              description: "Detailed Turkish markdown explanation of changes, designs, and architectural concepts.",
            },
          },
          required: ["score", "language", "summary", "issues", "improvedCode", "explanation"],
        },
      },
    });

    const textResponse = response.text;
    if (!textResponse) {
      throw new Error("Boş AI yanıtı alındı.");
    }

    // Resilient cleaning before parsing
    let cleanedResponse = textResponse.trim();
    if (cleanedResponse.startsWith("```")) {
      const lines = cleanedResponse.split("\n");
      lines.shift(); // remove starting block marker like ```json or ```
      if (lines.length > 0 && lines[lines.length - 1].trim() === "```") {
        lines.pop(); // remove ending block marker
      }
      cleanedResponse = lines.join("\n").trim();
    }

    const parsedData = JSON.parse(cleanedResponse);
    res.json(parsedData);
  } catch (error: any) {
    console.error("Analiz Raporlama Hatası:", error);
    
    // Categorize common errors for much better user feedback
    let friendlyErrorMessage = error.message || "Kod analizi sırasında beklenmeyen bir hata oluştu.";
    if (error.status === 403 || friendlyErrorMessage.includes("API key")) {
      friendlyErrorMessage = "API Anahtarınız geçersiz veya yetkisiz. Lütfen sol alt köşedeki ayarlar/secrets panelinden GEMINI_API_KEY değerini kontrol edin.";
    } else if (error.status === 429 || friendlyErrorMessage.includes("quota")) {
      friendlyErrorMessage = "Analiz limiti (quota) aşıldı. Lütfen birkaç dakika bekledikten sonra tekrar deneyin veya farklı bir API anahtarı kullanın.";
    } else if (friendlyErrorMessage.includes("SyntaxError")) {
      friendlyErrorMessage = "Yapay zeka yanıtı geçerli bir JSON biçiminde çözümlenemedi. Lütfen tekrar deneyin.";
    }
    
    res.status(500).json({ error: friendlyErrorMessage });
  }
});

// Follow up API route for chat questions regarding the code analysis
app.post("/api/chat", async (req, res) => {
  try {
    const { originalCode, improvedCode, message, history, language } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Soru boş bırakılamaz." });
    }

    const ai = getAiClient();
    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        reply: "GEMINI_API_KEY eksik olduğu için sohbet modu simülasyondur. Lütfen API anahtarı tanımlayın.\n\nSimüle edilen yanıt: Gönderdiğiniz kod dillerinde değişken tanımlamaları ve yapıları oldukça başarılı görünüyor."
      });
    }

    const systemInstruction = `Sen cana yakın bir yardımcı yazılım hocasısın. Kullanıcının gönderdiği kod, AI tarafından yapılan analiz sonuçları ve iyileştirilmiş kod hakkında sorulan soruları cevaplıyorsun.
Yanıtların her zaman Türkçe, eğlendirici ve öğretici olsun, yazılımcının "bu kodu nasıl daha iyi yazabilirim" sorusuna derinlemesine fikirler sunsun.
Gerektiğinde ufak kod örnekleriyle açıklamanı destekle.`;

    // format chat history
    const contents: any[] = [];
    if (history && Array.isArray(history)) {
      history.forEach((h: any) => {
        contents.push({
          role: h.role === "user" ? "user" : "model",
          parts: [{ text: h.content }]
        });
      });
    }

    const contextPrompt = `Kullanıcının üzerinde çalıştığı orijinal kod:
\`\`\`${language || ""}
${originalCode}
\`\`\`

Yapay zeka tarafından düzeltilmiş kod:
\`\`\`${language || ""}
${improvedCode}
\`\`\`

Kullanıcının yeni sorusu:
${message}`;

    contents.push({
      role: "user",
      parts: [{ text: contextPrompt }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    res.json({ reply: response.text });
  } catch (error: any) {
    console.error("Sohbet Hatası:", error);
    res.status(500).json({ error: error.message || "Yanıt üretilirken bir hata oluştu." });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
