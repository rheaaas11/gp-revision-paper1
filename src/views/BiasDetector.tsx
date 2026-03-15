import { useState } from "react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Textarea } from "@/src/components/ui/textarea";
import Markdown from "react-markdown";
import { Loader2, Scale, Zap, BookOpen, Search, AlertTriangle, GitBranch } from "lucide-react";
import { Banner } from "../components/Banner";
import { db, auth, collection, addDoc, serverTimestamp } from "@/src/firebase";
import { generateAIContent } from "../lib/ai";

export function BiasDetector() {
  const [content, setContent] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!content.trim()) return;
    setLoading(true);
    setAnalysis("");
    try {
      const prompt = `Analyze the following text for potential biases.
        Provide a structured analysis covering:
        1. Political bias (if any, and why)
        2. Emotional framing (identify loaded language or emotional appeals)
        3. Propaganda techniques (e.g., bandwagon, fear-mongering, oversimplification)
        4. Alternative perspectives (what is missing or ignored)
        
        Text to analyze:
        ${content}`;

      const resultText = await generateAIContent({
        prompt,
        systemInstruction: "You are a critical thinking expert and media analyst. Provide a detailed bias report."
      });

      setAnalysis(resultText);

      // Save to history
      if (auth.currentUser && !auth.currentUser.isAnonymous) {
        await addDoc(collection(db, "history"), {
          userId: auth.currentUser.uid,
          tool: "Bias Detector",
          query: content.substring(0, 100) + "...",
          result: resultText.substring(0, 200) + "...",
          timestamp: serverTimestamp()
        });
      }

    } catch (error: any) {
      console.error(error);
      setAnalysis(`### ⚠️ Error\n${error.message || "Error generating analysis. Please try again."}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Banner 
        title="Bias Detector"
        description="Uncover hidden narratives, framing, and propaganda techniques in any article or link."
        icon={<Scale className="w-5 h-5 text-white" />}
        gradientClass="from-amber-600 to-orange-600"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="h-[450px] bg-white border-slate-100 shadow-sm rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">Input Content</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-3">
            <Textarea
              placeholder="Paste article text or URL here..."
              className="flex-1 resize-none bg-slate-50 rounded-xl border-slate-100 p-3 text-sm"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            <Button 
              onClick={handleAnalyze} 
              disabled={loading || !content.trim()} 
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2 text-sm font-medium transition-all duration-300"
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Zap className="mr-2 h-4 w-4" />
              )}
              {loading ? "Analyzing..." : "Analyze Narrative"}
            </Button>
          </CardContent>
        </Card>

        <Card className="h-[600px] flex flex-col bg-white border-slate-100 shadow-sm rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-slate-100 pb-2 shrink-0">
            <CardTitle className="font-display text-lg flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              AI Analysis Report
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-6 custom-scrollbar">
            {analysis ? (
              <div className="prose prose-sm prose-slate max-w-none">
                <Markdown>{analysis}</Markdown>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center gap-3">
                <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center">
                  <Scale className="w-8 h-8 opacity-40 text-indigo-600" />
                </div>
                <p className="max-w-xs font-medium text-xs">Analysis will appear here once you submit content.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
