import { useState } from "react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Loader2, Save, Lightbulb, Database, RefreshCw, Bookmark, Check } from "lucide-react";
import { Banner } from "../components/Banner";
import { db, auth, collection, addDoc, serverTimestamp } from "@/src/firebase";
import { generateAIContent } from "../lib/ai";

export function EvidenceTrove() {
  const [claim, setClaim] = useState("");
  const [evidenceList, setEvidenceList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());

  const handleGenerate = async () => {
    if (!claim.trim()) return;
    setLoading(true);
    setSavedIds(new Set());
    try {
      const prompt = `Generate strong, fresh supporting evidence from 2024 to the present day for the following claim or argument: "${claim}".
        STRICT INSTRUCTIONS:
        1. Use ONLY recent evidence from 2024-present.
        2. Include statistics, real-world examples, government policies, case studies, and expert opinions.
        3. Ensure the evidence is diverse and not repetitive.
        4. Categorize each piece of evidence into one of the following: Technology, Politics, Economics, Environment, Society.
        5. Return ONLY a JSON array of objects with these properties: title, category, type, content, source.`;
      
      const resultText = await generateAIContent({
        prompt,
        systemInstruction: "You are a research assistant. Always respond with valid JSON arrays."
      });

      let jsonStr = resultText || "[]";

      const match = jsonStr.match(/\[[\s\S]*\]/);
      if (match) {
        jsonStr = match[0];
      }
      const data = JSON.parse(jsonStr);
      setEvidenceList(data);

      // Save to history
      if (auth.currentUser && !auth.currentUser.isAnonymous) {
        await addDoc(collection(db, "history"), {
          userId: auth.currentUser.uid,
          tool: "Evidence Trove",
          query: claim,
          result: `Generated ${data.length} pieces of evidence.`,
          timestamp: serverTimestamp()
        });
      }

    } catch (error: any) {
      console.error(error);
      alert(`Error generating evidence: ${error.message || "Please try again."}`);
      setEvidenceList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEvidence = async (evidence: any, idx: number) => {
    if (!auth.currentUser || auth.currentUser.isAnonymous) {
      alert("Saving evidence is not available in Guest Mode. Please sign in with Google.");
      return;
    }
    try {
      await addDoc(collection(db, "evidence_bank"), {
        ...evidence,
        userId: auth.currentUser.uid,
        savedAt: serverTimestamp()
      });
      setSavedIds(prev => new Set(prev).add(idx));
    } catch (error) {
      console.error("Error saving evidence:", error);
    }
  };

  return (
    <div className="space-y-6">
      <Banner 
        title="Evidence Trove"
        description="Find powerful GP evidence across all 6 domains — including Arts & Culture."
        icon={<Lightbulb className="w-5 h-5 text-white" />}
        gradientClass="from-blue-600 to-indigo-600"
      />

      <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex gap-3">
        <Input
          placeholder='e.g., "AI is widening economic inequality"'
          value={claim}
          onChange={(e) => setClaim(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
          className="flex-1 p-3 bg-slate-50 rounded-xl border border-slate-100 focus:ring-2 focus:ring-indigo-500"
        />
        <Button onClick={handleGenerate} disabled={loading || !claim.trim()} className="bg-indigo-300 hover:bg-indigo-400 text-indigo-900 px-6 py-3 rounded-xl">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Find Evidence
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {evidenceList.map((evidence, idx) => (
          <Card key={idx} className="flex flex-col hover:shadow-md transition-shadow border-slate-100 rounded-2xl">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-700/20">
                  {evidence.category}
                </span>
                <span className="text-[10px] text-slate-500">{evidence.type}</span>
              </div>
              <CardTitle className="text-sm mt-2 text-slate-900 font-display">{evidence.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 text-xs text-slate-600">
              <p className="mb-3 leading-relaxed">{evidence.content}</p>
              <div className="text-[10px] font-medium text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                <span className="block mb-1 text-slate-400 uppercase tracking-wider text-[9px]">Source</span>
                {evidence.source.startsWith('http') ? (
                  <a href={evidence.source} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline flex items-center gap-1 break-all">
                    {evidence.source}
                  </a>
                ) : (
                  <span className="text-slate-700">{evidence.source}</span>
                )}
              </div>
            </CardContent>
            <div className="p-3 pt-0 mt-auto">
              <Button 
                variant={savedIds.has(idx) ? "secondary" : "outline"} 
                size="sm" 
                disabled={savedIds.has(idx)}
                className="w-full border-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 rounded-lg text-xs" 
                onClick={() => handleSaveEvidence(evidence, idx)}
              >
                {savedIds.has(idx) ? <Check className="mr-2 h-3 w-3" /> : <Save className="mr-2 h-3 w-3" />}
                {savedIds.has(idx) ? "Saved" : "Save to Bank"}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
