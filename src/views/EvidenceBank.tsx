import { useState, useEffect } from "react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Search, Trash2, Database, Filter, Loader2 } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { Banner } from "../components/Banner";
import { db, auth, collection, query, where, getDocs, deleteDoc, doc, orderBy } from "@/src/firebase";

export function EvidenceBank() {
  const [evidenceList, setEvidenceList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const isGuest = auth.currentUser?.isAnonymous;

  const categories = ["All", "Technology", "Politics", "Economics", "Environment", "Society"];

  useEffect(() => {
    const fetchEvidence = async () => {
      if (!auth.currentUser || isGuest) {
        setLoading(false);
        return;
      }
      try {
        const q = query(
          collection(db, "evidence_bank"),
          where("userId", "==", auth.currentUser.uid),
          orderBy("savedAt", "desc")
        );
        const snapshot = await getDocs(q);
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setEvidenceList(items);
      } catch (error) {
        console.error("Error fetching evidence:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvidence();
  }, []);

  const handleRemoveEvidence = async (id: string) => {
    try {
      await deleteDoc(doc(db, "evidence_bank", id));
      setEvidenceList(prev => prev.filter(item => item.id !== id));
    } catch (error) {
      console.error("Error removing evidence:", error);
    }
  };

  const filteredEvidence = evidenceList.filter((ev) => {
    const matchesSearch = ev.title.toLowerCase().includes(searchQuery.toLowerCase()) || ev.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory && filterCategory !== "All" ? ev.category === filterCategory : true;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      <Banner 
        title="Evidence Bank"
        description="Manage and organize your saved research evidence for easy access."
        icon={<Database className="w-5 h-5 text-white" />}
        gradientClass="from-amber-600 to-orange-600"
      />

      <Card className="border-slate-100 bg-white rounded-2xl shadow-sm">
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search evidence..."
                className="pl-9 border-slate-100 bg-slate-50 rounded-xl p-3 text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
              {categories.map((cat) => (
                <Button
                  key={cat}
                  variant={filterCategory === cat || (cat === "All" && !filterCategory) ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterCategory(cat === "All" ? null : cat)}
                  className={cn(
                    "whitespace-nowrap rounded-lg text-xs",
                    filterCategory === cat || (cat === "All" && !filterCategory) 
                      ? "bg-indigo-600 text-white hover:bg-indigo-700" 
                      : "border-slate-100 text-slate-600 hover:bg-slate-50"
                  )}
                >
                  {cat}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      ) : isGuest ? (
        <div className="text-center py-12 text-slate-500 bg-white rounded-2xl border border-slate-100 p-8">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Database className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">Evidence Bank Disabled</h3>
          <p className="max-w-xs mx-auto text-sm">
            Saving evidence is not available in Guest Mode. Sign in with Google to build your personal evidence library.
          </p>
        </div>
      ) : filteredEvidence.length === 0 ? (
        <div className="text-center py-12 text-slate-500">
          <p>No evidence found. Try searching or saving some from the Evidence Trove.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEvidence.map((evidence) => (
            <Card key={evidence.id} className="flex flex-col hover:shadow-md transition-shadow border-slate-100 bg-white rounded-2xl">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-medium text-indigo-700">
                    {evidence.category}
                  </span>
                  <span className="text-[10px] text-slate-400">{evidence.type}</span>
                </div>
                <CardTitle className="text-sm mt-2 font-display text-slate-900">{evidence.title}</CardTitle>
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
                    <span className="text-slate-900">{evidence.source}</span>
                  )}
                </div>
              </CardContent>
              <div className="p-3 pt-0 mt-auto">
                <Button variant="ghost" size="sm" className="w-full text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg text-xs" onClick={() => handleRemoveEvidence(evidence.id)}>
                  <Trash2 className="mr-2 h-3 w-3" /> Remove
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
