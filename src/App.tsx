import React, { useState, useEffect, useRef } from "react";
import {
  Code,
  Sparkles,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  BookOpen,
  MessageSquare,
  RefreshCw,
  Send,
  Code2,
  Trophy,
  ChevronRight,
  ShieldCheck,
  Cpu,
  Zap,
  HelpCircle,
} from "lucide-react";
import { CODE_TEMPLATES, AnalysisResult, ChatMessage, Issue } from "./types";
import { CodeViewer } from "./components/CodeViewer";
import { MarkdownView } from "./components/MarkdownView";

export default function App() {
  // Input states
  const [code, setCode] = useState<string>(CODE_TEMPLATES[0].code);
  const [language, setLanguage] = useState<string>(CODE_TEMPLATES[0].language);
  const [mode, setMode] = useState<"general" | "security" | "performance">("general");

  // Output states
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"issues" | "improved" | "explanation">("issues");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Chat states
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>("");
  const [isReplying, setIsReplying] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Load template helper
  const handleSelectTemplate = (templateId: string) => {
    const tmpl = CODE_TEMPLATES.find((t) => t.id === templateId);
    if (tmpl) {
      setCode(tmpl.code);
      setLanguage(tmpl.language);
      // Reset past results to prompt fresh run
      setResult(null);
      setErrorMsg(null);
      setChatMessages([]);
    }
  };

  // Run AI analysis
  const runAnalysis = async () => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    setSelectedLine(null);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language, mode }),
      });

      if (!response.ok) {
        let errDesc = "Sunucudan hata yanıtı alındı.";
        try {
          const errData = await response.json();
          if (errData && errData.error) {
            errDesc = errData.error;
          }
        } catch (_) {}
        throw new Error(errDesc);
      }

      const data: AnalysisResult = await response.json();
      setResult(data);
      // Auto switch tab based on errors detected
      if (data.issues && data.issues.length > 0) {
        setActiveTab("issues");
      } else {
        setActiveTab("improved");
      }

      // Bootstrap welcome chat message from the AI Coach
      setChatMessages([
        {
          id: "welcome",
          role: "assistant",
          content: `Selam! Kodunu başarıyla analiz ettim. Genel kalite skoru **%${data.score}** olarak hesaplandı. \n\nTespit ettiğim **${data.issues.length} farklı husus** hakkında bilgi almak veya bu kodun nasıl daha iyi yazılabileceğine dair alternatif mimari fikirleri sormak istiyorsan, buradayım! Sorularını bekliyorum. 😊`,
          timestamp: new Date(),
        },
      ]);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Kod analizi sırasında bağlantı veya sunucu hatası oluştu.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Submit follow-up question in chat
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isReplying || !result) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      role: "user",
      content: chatInput,
      timestamp: new Date(),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    const currentInput = chatInput;
    setChatInput("");
    setIsReplying(true);

    try {
      const chatHistory = chatMessages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalCode: code,
          improvedCode: result.improvedCode,
          message: currentInput,
          history: chatHistory,
          language,
        }),
      });

      if (!res.ok) {
        throw new Error("Asistan cevap üretemedi.");
      }

      const data = await res.json();
      const botMsg: ChatMessage = {
        id: Math.random().toString(),
        role: "assistant",
        content: data.reply,
        timestamp: new Date(),
      };

      setChatMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      setChatMessages((prevChat) => [
        ...prevChat,
        {
          id: Math.random().toString(),
          role: "assistant",
          content: "Üzgünüm, şu anda yanıt üretemiyorum. Lütfen internet bağlantınızı ve Gemini API anahtarınızı kontrol edin.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsReplying(false);
    }
  };

  // Scroll chat window to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isReplying]);

  // Score badge/color generator
  const getScoreColor = (score: number) => {
    if (score >= 85) return "text-emerald-400 border-emerald-500/30 bg-emerald-500/10";
    if (score >= 60) return "text-amber-400 border-amber-500/30 bg-amber-500/10";
    return "text-rose-400 border-rose-500/30 bg-rose-500/10";
  };

  const getScoreGradient = (score: number) => {
    if (score >= 85) return "from-emerald-500 to-teal-500";
    if (score >= 60) return "from-amber-500 to-orange-500";
    return "from-rose-500 to-red-500";
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-indigo-500/30 selection:text-white">
      {/* Premium Header */}
      <header className="border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-40 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Code2 className="h-5.5 w-5.5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                  Yapay Zeka Destekli
                </span>
              </div>
              <h1 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
                Refactor AI
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-400 hidden lg:inline">Örnek Hata Şablonları:</span>
            <div className="flex flex-wrap gap-1.5">
              {CODE_TEMPLATES.map((tmpl) => (
                <button
                  key={tmpl.id}
                  onClick={() => handleSelectTemplate(tmpl.id)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-md border border-neutral-800 bg-neutral-900/60 transition-all hover:bg-neutral-800 hover:border-neutral-700 cursor-pointer"
                >
                  {tmpl.title.split(":")[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Editor & Options */}
        <section className="lg:col-span-6 space-y-5">
          <div className="rounded-xl border border-zinc-900 bg-zinc-900/40 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-indigo-500/10 p-1.5 rounded-lg">
                  <Code className="h-4.5 w-4.5 text-indigo-400" />
                </div>
                <h3 className="font-bold text-sm text-zinc-100 uppercase tracking-wider">
                  Analiz Edilecek Kod
                </h3>
              </div>
              <div className="flex items-center gap-3">
                {/* Language Select */}
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 rounded-md py-1 px-2.5 text-xs text-zinc-300 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                >
                  <option value="javascript">JavaScript</option>
                  <option value="typescript">TypeScript</option>
                  <option value="python">Python</option>
                  <option value="cpp">C++</option>
                  <option value="csharp">C#</option>
                  <option value="java">Java</option>
                  <option value="auto">Otomatik Algıla</option>
                </select>
              </div>
            </div>

            {/* Code Input Area */}
            <div className="relative rounded-xl border border-zinc-850 bg-zinc-950 overflow-hidden font-mono shadow-inner group">
              <div className="absolute right-3 top-3 z-10 opacity-40 group-hover:opacity-100 transition-opacity">
                <span className="text-[10px] bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-zinc-500 select-none">
                  Metin Düzenleme Modu
                </span>
              </div>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Analiz edilmesini istediğiniz kodu buraya yapıştırın veya yukarıdan bir şablon seçin..."
                className="w-full h-84 p-4 font-mono text-[13px] leading-relaxed bg-zinc-950/90 text-zinc-200 placeholder-zinc-700 focus:outline-none resize-y min-h-[250px]"
                spellCheck="false"
              />
            </div>

            {/* Analysis Options */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMode("general")}
                className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                  mode === "general"
                    ? "border-indigo-500/45 bg-indigo-500/10 text-indigo-400"
                    : "border-zinc-800 bg-zinc-900/20 text-zinc-400 hover:bg-zinc-900/50"
                }`}
              >
                <Zap className="h-4 w-4 shrink-0" />
                <span>Genel Analiz</span>
              </button>

              <button
                type="button"
                onClick={() => setMode("security")}
                className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                  mode === "security"
                    ? "border-red-500/45 bg-red-500/10 text-red-400"
                    : "border-zinc-800 bg-zinc-900/20 text-zinc-400 hover:bg-zinc-900/50"
                }`}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Güvenlik Açığı</span>
              </button>

              <button
                type="button"
                onClick={() => setMode("performance")}
                className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                  mode === "performance"
                    ? "border-amber-500/45 bg-amber-500/10 text-amber-400"
                    : "border-zinc-800 bg-zinc-900/20 text-zinc-400 hover:bg-zinc-900/50"
                }`}
              >
                <Cpu className="h-4 w-4 shrink-0" />
                <span>Performans</span>
              </button>
            </div>

            {/* Action Trigger */}
            <div className="pt-2">
              <button
                onClick={runAnalysis}
                disabled={isAnalyzing || !code.trim()}
                className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 disabled:from-zinc-800 disabled:to-zinc-800 disabled:text-zinc-650 font-bold py-3 px-4 rounded-xl shadow-lg shadow-indigo-500/10 flex items-center justify-center gap-2.5 transition-all text-sm active:scale-98 select-none border-t border-white/10 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Kodlar Satır Satır Analiz Ediliyor...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-amber-300 fill-amber-300" />
                    <span>Yapay Zekaya Analiz Ettir & Fikir Al</span>
                  </>
                )}
              </button>
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/15 p-3 flex items-start gap-2.5 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{errorMsg}</p>
              </div>
            )}
          </div>

          {/* Quick Informational Tip Card */}
          <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-4 text-xs text-zinc-400 leading-relaxed flex gap-3">
            <HelpCircle className="h-5 w-5 text-indigo-400 shrink-0" />
            <div className="space-y-1">
              <span className="font-bold text-zinc-300 block">Bu araç nasıl fikir verir?</span>
              <p>
                Kodunuz yapay zeka tarafından taranarak zafiyet oluşturabilecek hatalar tespit edilir. Kodların nerede hata yaptığını görmek için sağdaki raporun üzerinde tıklayabilir veya <strong className="text-zinc-200">"Nasıl Yazılmalı?"</strong> sekmesine geçerek mimari tasarımı derinlemesine Türkçe rehberle öğrenebilirsiniz.
              </p>
            </div>
          </div>
        </section>

        {/* Right Column: AI Insights & Report */}
        <section className="lg:col-span-6 space-y-5">
          {isAnalyzing ? (
            <div className="rounded-xl border border-zinc-900 bg-zinc-900/20 p-12 flex flex-col items-center justify-center text-center space-y-4">
              <div className="relative">
                <div className="h-12 w-12 rounded-full border-t-2 border-indigo-500 border-r-2 border-transparent animate-spin" />
                <Sparkles className="h-5 w-5 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
              </div>
              <div className="space-y-1.5">
                <p className="font-bold text-zinc-200 text-sm">Derin Kod Analizi Başlatıldı</p>
                <p className="text-zinc-500 text-xs max-w-sm">
                  Gemini kodunuzdaki potansiyel bellek sızıntılarını, güvenlik zafiyetlerini ve hız darboğazlarını hesaplıyor.
                </p>
              </div>
            </div>
          ) : result ? (
            <div className="space-y-5">
              {/* Premium Dashboard Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Score Circle Card */}
                <div className="rounded-xl border border-zinc-900 bg-zinc-900/30 p-4.5 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">
                      Kalite Skoru
                    </span>
                    <h4 className="text-2xl font-black text-white">
                      {result.score} / 100
                    </h4>
                    <span className="text-xs text-zinc-400 block leading-tight">
                      {result.score >= 85 ? "Mükemmele Yakın Kod!" : result.score >= 60 ? "İyileştirme Gerekli." : "Kritik Riskler Mevcut."}
                    </span>
                  </div>
                  {/* Visual Radial Ring */}
                  <div className="relative h-15 w-15 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="30"
                        cy="30"
                        r="25"
                        className="stroke-zinc-800"
                        strokeWidth="5"
                        fill="transparent"
                      />
                      <circle
                        cx="30"
                        cy="30"
                        r="25"
                        className={`transition-all duration-1000 ${
                          result.score >= 85 ? "stroke-emerald-500" : result.score >= 60 ? "stroke-amber-500" : "stroke-rose-500"
                        }`}
                        strokeWidth="5"
                        fill="transparent"
                        strokeDasharray={2 * Math.PI * 25}
                        strokeDashoffset={2 * Math.PI * 25 * (1 - result.score / 100)}
                      />
                    </svg>
                    <span className="absolute text-[11px] font-extrabold text-zinc-300">
                      %{result.score}
                    </span>
                  </div>
                </div>

                {/* Detected Issues Stats Card */}
                <div className="rounded-xl border border-zinc-900 bg-zinc-900/30 p-4.5 flex items-center justify-between">
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">
                      Hata Detayları
                    </span>
                    <div className="flex gap-2.5">
                      <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-red-500" />
                        <span className="text-xs text-zinc-300 font-bold">
                          {result.issues.filter((i) => i.severity === "CRITICAL").length} Kritik
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                        <span className="text-xs text-zinc-300 font-bold">
                          {result.issues.filter((i) => i.severity === "WARNING").length} Uyarı
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] text-zinc-400 block">
                      Dil: <strong className="uppercase font-mono text-zinc-300">{result.language}</strong>
                    </span>
                  </div>
                  <div className="h-11 w-11 rounded-lg bg-zinc-800/40 flex items-center justify-center border border-zinc-800 text-indigo-400 shrink-0">
                    <Trophy className="h-5 w-5" />
                  </div>
                </div>
              </div>

              {/* General Summary Alert Box */}
              <div className="p-4 rounded-xl border border-zinc-900 bg-neutral-900/30 space-y-1 select-text">
                <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-400 block select-none">
                  Özet Değerlendirme
                </span>
                <p className="text-zinc-300 text-xs leading-relaxed font-sans">{result.summary}</p>
              </div>

              {/* Premium Result Navigation Tabs */}
              <div className="border-b border-zinc-900 flex gap-2">
                <button
                  onClick={() => setActiveTab("issues")}
                  className={`pb-2.5 px-3 text-xs font-bold transition-all relative cursor-pointer flex items-center gap-2 ${
                    activeTab === "issues" ? "text-indigo-400" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span>Satır Hataları ({result.issues.length})</span>
                  {activeTab === "issues" && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />
                  )}
                </button>

                <button
                  onClick={() => {
                    setActiveTab("improved");
                    setSelectedLine(null);
                  }}
                  className={`pb-2.5 px-3 text-xs font-bold transition-all relative cursor-pointer flex items-center gap-2 ${
                    activeTab === "improved" ? "text-indigo-400" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                  <span>İyileştirilmiş Kod</span>
                  {activeTab === "improved" && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />
                  )}
                </button>

                <button
                  onClick={() => {
                    setActiveTab("explanation");
                    setSelectedLine(null);
                  }}
                  className={`pb-2.5 px-3 text-xs font-bold transition-all relative cursor-pointer flex items-center gap-2 ${
                    activeTab === "explanation" ? "text-indigo-400" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 text-purple-400" />
                  <span>Nasıl Yazılmalı?</span>
                  {activeTab === "explanation" && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />
                  )}
                </button>
              </div>

              {/* Tab Outputs */}
              <div className="space-y-4">
                {activeTab === "issues" && (
                  <div className="space-y-4">
                    {/* Integrated Line Interactivity Helper */}
                    <div className="bg-zinc-900/30 border border-zinc-900 rounded-lg p-2 text-[11px] text-zinc-500 text-center select-none">
                      💡 Aşağıdaki kod satırlarının veya hata listesinin üzerine dokunarak çözüm detayını açabilirsiniz.
                    </div>

                    {/* Original Code with Issue Overlays */}
                    <div className="space-y-2">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 block">
                        Orijinal Kod & Satır Görünümü
                      </span>
                      <CodeViewer
                        code={code}
                        language={result.language}
                        issues={result.issues}
                        selectedLine={selectedLine}
                        onSelectLine={(line) => setSelectedLine(selectedLine === line ? null : line)}
                      />
                    </div>

                    {/* Compact List of Issues */}
                    <div className="space-y-2.5">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 block">
                        Sorun Kartları
                      </span>

                      {result.issues.length === 0 ? (
                        <div className="p-6 rounded-lg border border-emerald-500/20 bg-emerald-500/5 text-center text-xs text-zinc-400 space-y-2">
                          <CheckCircle className="h-8 w-8 text-emerald-400 mx-auto" />
                          <p className="font-bold text-zinc-200">Harika! Hiçbir Sorun Tespit Edilmedi.</p>
                          <p className="max-w-md mx-auto text-[11px] text-zinc-500">
                            Yapay zeka bu kod parçacığında kritik bir performans, güvenlik veya mantık hatası bulamadı. Temiz kod!
                          </p>
                        </div>
                      ) : (
                        result.issues.map((issue, idx) => (
                          <div
                            key={idx}
                            onClick={() => {
                              setSelectedLine(issue.lineStart);
                              // Scroll into view if selected
                            }}
                            className={`p-4 rounded-xl border transition-all cursor-pointer ${
                              selectedLine === issue.lineStart
                                ? "border-indigo-500/80 bg-zinc-900"
                                : "border-zinc-900 bg-zinc-900/20 hover:bg-zinc-900/40"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wider ${
                                    issue.severity === "CRITICAL"
                                      ? "bg-red-500/15 text-red-400 border border-red-500/30"
                                      : issue.severity === "WARNING"
                                      ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                                      : "bg-blue-500/15 text-blue-400 border border-blue-500/30"
                                  }`}
                                >
                                  {issue.severity === "CRITICAL"
                                    ? "KRİTİK"
                                    : issue.severity === "WARNING"
                                    ? "UYARI"
                                    : "ÖNERİ"}
                                </span>
                                <span className="text-xs font-bold text-zinc-500">
                                  Satır {issue.lineStart}-{issue.lineEnd}
                                </span>
                              </div>
                              <ChevronRight
                                className={`h-4 w-4 text-zinc-500 transition-transform ${
                                  selectedLine === issue.lineStart ? "rotate-90 text-indigo-400" : ""
                                }`}
                              />
                            </div>

                            <h5 className="font-bold text-sm text-zinc-100 mt-2">
                              {issue.title}
                            </h5>
                            <p className="text-zinc-400 text-xs leading-relaxed mt-1 select-text">
                              {issue.description}
                            </p>

                            {selectedLine === issue.lineStart && (
                              <div className="mt-3.5 pt-3.5 border-t border-zinc-800 space-y-2.5">
                                <div className="bg-zinc-950 p-2 text-xs rounded border border-zinc-850">
                                  <span className="text-zinc-500 text-[10px] block select-none uppercase font-bold tracking-wider mb-1">
                                    Hatalı Bölüm:
                                  </span>
                                  <code className="text-red-300 font-mono text-[11px] whitespace-pre-wrap block">
                                    {issue.codeSnippet || "Satır kodu kırıntısı yok"}
                                  </code>
                                </div>

                                <div className="bg-zinc-950/40 p-3 rounded border border-indigo-500/20 text-xs">
                                  <span className="text-indigo-400 text-[11px] block select-none font-bold uppercase tracking-wider mb-1">
                                    Nasıl Düzeltilir?
                                  </span>
                                  <p className="text-zinc-350 leading-relaxed font-sans whitespace-pre-line">
                                    {issue.fix}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {activeTab === "improved" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-[10px] text-zinc-500 block">
                        Düzeltilmiş ve Optimize Edilmiş Versiyon
                      </span>
                    </div>
                    <CodeViewer
                      code={result.improvedCode}
                      language={result.language}
                      readonly={true}
                    />
                    <div className="p-4 rounded-xl border border-emerald-500/10 bg-emerald-500/5 text-xs text-zinc-400 leading-relaxed flex items-center gap-3">
                      <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0" />
                      <p>
                        Yapay zeka tüm güvenlik açıklarını gidererek bellek leak sızıntılarını durdurdu ve temiz kod prensibine uyarladı.
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === "explanation" && (
                  <div className="rounded-xl border border-zinc-900 bg-zinc-900/25 p-5 select-text">
                    <MarkdownView content={result.explanation} />
                  </div>
                )}
              </div>

              {/* Integrated AI Coach Chat Helper Drawer */}
              <div className="rounded-xl border border-zinc-900 bg-zinc-900/40 overflow-hidden shadow-xl">
                {/* Chat Header */}
                <div className="bg-zinc-900/60 border-b border-zinc-900/90 px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full bg-indigo-500 animate-pulse" />
                    <span className="font-bold text-xs uppercase tracking-wider text-zinc-200">
                      Yazılım Hocası (Asistan Soruları)
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-500 select-none">
                    Koda özel sohbet
                  </span>
                </div>

                {/* Chat Message Buffer */}
                <div className="max-h-64 overflow-y-auto p-4 space-y-4">
                  {chatMessages.length === 0 ? (
                    <div className="text-center py-6 text-zinc-500 text-xs italic">
                      Analiz raporu oluştuktan sonra koda dair sorularınızı buraya yöneltebilirsiniz.
                    </div>
                  ) : (
                    chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col max-w-[85%] select-text ${
                          msg.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                        }`}
                      >
                        <span className="text-[9px] text-zinc-500 mb-1">
                          {msg.role === "user" ? "Siz" : "Yapay Zeka"}
                        </span>
                        <div
                          className={`p-3 rounded-xl text-xs leading-relaxed ${
                            msg.role === "user"
                              ? "bg-indigo-600 text-white rounded-tr-none"
                              : "bg-zinc-950 border border-zinc-850 text-zinc-300 rounded-tl-none"
                          }`}
                        >
                          <MarkdownView content={msg.content} />
                        </div>
                      </div>
                    ))
                  )}

                  {isReplying && (
                    <div className="flex flex-col items-start max-w-[80%] pr-6">
                      <span className="text-[9px] text-zinc-500 mb-1">Yapay Zeka</span>
                      <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-850 text-xs text-zinc-500 flex items-center gap-1.5 rounded-tl-none">
                        <span className="h-1.5 w-1.5 bg-zinc-650 rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <span className="h-1.5 w-1.5 bg-zinc-650 rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <span className="h-1.5 w-1.5 bg-zinc-650 rounded-full animate-bounce" />
                        <span>Hoca düşünüyor...</span>
                      </div>
                    </div>
                  )}
                  <div ref={chatBottomRef} />
                </div>

                {/* Chat Form */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-3 border-t border-zinc-900 bg-zinc-950/60 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Bellek sızıntısı başka nasıl önlenebilirdi? Sor..."
                    disabled={isReplying}
                    className="flex-1 bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-550 placeholder-zinc-600 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={isReplying || !chatInput.trim()}
                    className="p-2 mr-1 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white transition-colors disabled:opacity-45 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-12 text-center space-y-4">
              <div className="mx-auto w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="font-bold text-zinc-300 text-sm">Rapor Henüz Hazırlanmadı</p>
                <p className="text-zinc-500 text-xs max-w-sm mx-auto">
                  Sol tarafta bulunan düzenleyiciye kodunuzu girip <strong className="text-zinc-400">"Yapay Zekaya Analiz Ettir & Fikir Al"</strong> butonuna tıklayarak ilk raporunuzu üretebilirsiniz.
                </p>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Humble Footer */}
      <footer className="border-t border-zinc-900 bg-zinc-950 py-5 text-center text-xs text-zinc-600 select-none">
        <p>© 2026 Refactor AI - Yapay Zeka Destekli Kod Analiz ve Eğitim Platformu</p>
      </footer>
    </div>
  );
}
