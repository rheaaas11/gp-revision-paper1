import React, { useState } from "react";
import { FileText, Loader2, Sparkles, Download, AlertCircle } from "lucide-react";
import { Banner } from "../components/Banner";
import { Button } from "../components/ui/button";
import { downloadPDF } from "../lib/pdf";
import { db, auth, collection, addDoc, serverTimestamp } from "@/src/firebase";
import { generateAIContent } from "../lib/ai";
import Markdown from "react-markdown";

export function EssayAnalyzer() {
  const [essay, setEssay] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [error, setError] = useState("");

  const handleAnalyze = async () => {
    if (!essay.trim()) return;
    setIsAnalyzing(true);
    setAnalysis("");
    setError("");

    try {
      const prompt = `You are a highly experienced General Paper (GP) teacher in a top Junior College. 
        Your task is to provide examiner-level, detailed, and constructive feedback on the following student essay.
        
        Please provide a comprehensive report in Markdown format covering:
        
        1. **Overall Evaluation & Estimated Band**: Provide a realistic A-Level GP band (e.g., A1, B3, etc.) and a summary of the essay's quality.
        2. **Thesis Statement & Focus**: Evaluate the clarity and relevance of the thesis. Does it address the prompt's nuances?
        3. **Argumentation & Logical Flow**: Analyze the depth of arguments. Are they logical? Is there a clear progression of ideas?
        4. **Evaluation of Examples (CRITICAL)**: Analyze the specific examples used. Are they contemporary, relevant, and well-elaborated? How could they be strengthened?
        5. **Counter-Arguments & Rebuttals**: Assess the quality of the balance. Is the counter-argument sophisticated or a "straw man"?
        6. **Language & Style**: Comment on vocabulary, sentence structure, and academic tone.
        7. **Actionable Improvement Tips**: Give 3-5 specific, high-impact steps the student can take to reach the next band.
        
        Student Essay:
        ${essay}`;

      const resultText = await generateAIContent({
        prompt,
        systemInstruction: "You are a highly experienced General Paper (GP) teacher. Provide examiner-level feedback."
      });
      
      setAnalysis(resultText);

      // Save to history
      if (auth.currentUser && !auth.currentUser.isAnonymous) {
        await addDoc(collection(db, "history"), {
          userId: auth.currentUser.uid,
          tool: "Essay Analyzer",
          query: essay.substring(0, 100) + "...",
          result: resultText.substring(0, 200) + "...",
          timestamp: serverTimestamp()
        });
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to analyze essay. Please check your connection or API key.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <Banner 
        title="Essay Analyzer"
        description="Examiner-level feedback from a professional GP teacher. Detailed evaluation of thesis, arguments, and examples."
        icon={<FileText className="w-5 h-5 text-white" />}
        gradientClass="from-violet-600 to-indigo-600"
      />

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <textarea
          value={essay}
          onChange={(e) => setEssay(e.target.value)}
          placeholder="Paste your full GP essay here for professional evaluation..."
          className="w-full h-64 p-4 bg-slate-50 rounded-xl border border-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans text-slate-700 resize-none"
        />
        <div className="flex justify-end mt-4">
          <Button 
            onClick={handleAnalyze}
            disabled={isAnalyzing || !essay.trim()}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-indigo-200 transition-all active:scale-95"
          >
            {isAnalyzing ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Sparkles className="w-5 h-5 mr-2" />}
            {isAnalyzing ? "Teacher is marking..." : "Get Professional Feedback"}
          </Button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {analysis && (
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <h2 className="text-2xl font-display font-bold text-slate-900">Teacher's Evaluation</h2>
            <Button 
              onClick={() => downloadPDF("GP_Essay_Feedback", analysis)} 
              variant="outline"
              className="rounded-xl px-4 py-2 border-slate-200 hover:bg-slate-50"
            >
              <Download className="w-4 h-4 mr-2" /> Export to PDF
            </Button>
          </div>
          
          <div className="prose prose-indigo max-w-none prose-headings:font-display prose-headings:text-slate-900 prose-p:text-slate-600 prose-li:text-slate-600">
            <Markdown>{analysis}</Markdown>
          </div>
        </div>
      )}
    </div>
  );
}
