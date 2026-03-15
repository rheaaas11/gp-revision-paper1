import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { db, auth, collection, query, where, getDocs, orderBy, deleteDoc, doc } from "@/src/firebase";
import { History as HistoryIcon, Trash2, Clock, Search, MessageSquare, Scale, Video, BookOpen } from "lucide-react";
import { Banner } from "../components/Banner";
import { Button } from "../components/ui/button";
import Markdown from "react-markdown";

export function History() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const isGuest = auth.currentUser?.isAnonymous;

  useEffect(() => {
    const fetchHistory = async () => {
      if (!auth.currentUser || isGuest) {
        setLoading(false);
        return;
      }
      try {
        const q = query(
          collection(db, "history"),
          where("userId", "==", auth.currentUser.uid),
          orderBy("timestamp", "desc")
        );
        const snapshot = await getDocs(q);
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setHistory(items);
      } catch (error) {
        console.error("Error fetching history:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, "history", id));
      setHistory(prev => prev.filter(item => item.id !== id));
    } catch (error) {
      console.error("Error deleting history:", error);
    }
  };

  const getToolIcon = (tool: string) => {
    switch (tool) {
      case "Evidence Trove": return <Search className="w-4 h-4" />;
      case "Debate Coach": return <MessageSquare className="w-4 h-4" />;
      case "Bias Detector": return <Scale className="w-4 h-4" />;
      case "Video Analyzer": return <Video className="w-4 h-4" />;
      case "Essay Analyzer": return <BookOpen className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <Banner 
        title="Research History"
        description="Review your past searches, analyses, and debate sessions."
        icon={<HistoryIcon className="w-5 h-5 text-white" />}
        gradientClass="from-slate-600 to-slate-800"
      />

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : isGuest ? (
        <div className="text-center py-12 text-slate-500 bg-white rounded-2xl border border-slate-100 p-8">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <HistoryIcon className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">History Disabled</h3>
          <p className="max-w-xs mx-auto text-sm">
            Research history is not saved in Guest Mode. Sign in with Google to track your research across sessions.
          </p>
        </div>
      ) : history.length === 0 ? (
        <div className="text-center py-12 text-slate-500 bg-white rounded-2xl border border-slate-100">
          <p>No history found. Start exploring to build your research log!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((item) => (
            <Card key={item.id} className="border-slate-100 rounded-2xl overflow-hidden hover:shadow-md transition-shadow">
              <CardHeader className="bg-slate-50/50 py-3 px-4 border-b border-slate-100">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-white rounded-lg border border-slate-200 text-slate-600">
                      {getToolIcon(item.tool)}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{item.tool}</h3>
                      <p className="text-[10px] text-slate-400">
                        {item.timestamp?.toDate().toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 w-8 p-0 text-slate-400 hover:text-red-500 hover:bg-red-50"
                    onClick={() => handleDelete(item.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Query</span>
                    <p className="text-sm text-slate-700 font-medium mt-1">{item.query}</p>
                  </div>
                  {item.result && (
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Result</span>
                      <div className="mt-1 text-xs text-slate-600 prose prose-xs max-w-none line-clamp-3">
                        <Markdown>{item.result}</Markdown>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
