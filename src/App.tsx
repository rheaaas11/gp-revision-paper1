import { useState, useEffect } from "react";
import { 
  BookOpen, 
  Lightbulb, 
  MessageSquare, 
  Video, 
  Globe2, 
  Library, 
  Scale,
  Menu,
  X,
  FileText,
  Leaf,
  History as HistoryIcon,
  LogOut,
  User as UserIcon
} from "lucide-react";
import { EssayAnalyzer } from "./views/EssayAnalyzer";
import { EvidenceTrove } from "./views/EvidenceTrove";
import { BiasDetector } from "./views/BiasDetector";
import { DebateCoach } from "./views/DebateCoach";
import { VideoAnalyzer } from "./views/VideoAnalyzer";
import { GlobalMap } from "./views/GlobalMap";
import { EvidenceBank } from "./views/EvidenceBank";
import { History } from "./views/History";
import { Login } from "./views/Login";
import { Button } from "./components/ui/button";
import { cn } from "./lib/utils";
import { auth, onAuthStateChanged, signOut } from "./firebase";

const TAB_GROUPS = [
  {
    label: "Analysis Tools",
    tabs: [
      { id: "essay", label: "Essay Analyzer", icon: BookOpen },
      { id: "bias", label: "Bias Detector", icon: Scale },
      { id: "video", label: "Video Analyzer", icon: Video },
    ]
  },
  {
    label: "Research Tools",
    tabs: [
      { id: "trove", label: "Evidence Trove", icon: Lightbulb },
      { id: "map", label: "Global Issues", icon: Globe2 },
      { id: "bank", label: "Evidence Bank", icon: Library },
    ]
  },
  {
    label: "Practice & History",
    tabs: [
      { id: "debate", label: "Debate Coach", icon: MessageSquare },
      { id: "history", label: "Research History", icon: HistoryIcon },
    ]
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState("essay");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const response = await fetch("/ai-service/health");
        const data = await response.json();
        console.log("Backend Health Check:", data);
      } catch (error) {
        console.error("Backend Health Check Failed:", error);
      }
    };
    checkHealth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const activeTabLabel = TAB_GROUPS.flatMap(g => g.tabs).find(t => t.id === activeTab)?.label || "";

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col md:flex-row font-sans text-[var(--color-text)]">
      {/* Sidebar Navigation */}
      <nav className={cn(
        "fixed inset-y-0 left-0 z-10 w-72 bg-white border-r border-slate-100 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex items-center gap-3 p-8">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white">
            <Leaf className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-slate-900">GPTree</h1>
            <p className="text-xs text-slate-500">AI STUDY PLATFORM</p>
          </div>
        </div>
        <div className="px-4 py-2 flex flex-col h-[calc(100%-120px)]">
          <div className="flex-1 space-y-6 overflow-y-auto">
            {TAB_GROUPS.map((group, groupIdx) => (
              <div key={group.label}>
                <h3 className="px-4 text-xs font-sans uppercase tracking-widest text-slate-400 mb-2">
                  {group.label}
                </h3>
                <div className="space-y-1">
                  {group.tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setActiveTab(tab.id);
                          setIsSidebarOpen(false);
                        }}
                        className={cn(
                          "w-full flex items-center gap-4 px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200",
                          activeTab === tab.id
                            ? "bg-indigo-50 text-indigo-700"
                            : "text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        <Icon className={cn("w-5 h-5", activeTab === tab.id ? "text-indigo-700" : "text-slate-400")} />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-auto pt-4 border-t border-slate-100 space-y-2">
            <div className="flex items-center gap-3 px-4 py-3">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName} className="w-8 h-8 rounded-full border border-slate-200" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                  <UserIcon className="w-4 h-4" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {user.isAnonymous ? "Guest User" : (user.displayName || "User")}
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  {user.isAnonymous ? "Limited Access Mode" : user.email}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-4 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 rounded-xl transition-all duration-200"
            >
              <LogOut className="w-5 h-5" />
              {user.isAnonymous ? "Exit Guest Mode" : "Sign Out"}
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-4 md:p-10 lg:p-16 relative">
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-2 bg-white rounded-lg border border-slate-100 shadow-sm"
            >
              <Menu className="w-5 h-5 text-slate-600" />
            </button>
            <h1 className="text-2xl font-display font-bold text-slate-900 flex items-center gap-3">
              {TAB_GROUPS.flatMap(g => g.tabs).find(t => t.id === activeTab)?.icon && (
                <div className="p-2 bg-white rounded-lg shadow-sm border border-slate-100">
                  {(() => {
                    const Icon = TAB_GROUPS.flatMap(g => g.tabs).find(t => t.id === activeTab)?.icon;
                    return Icon ? <Icon className="w-5 h-5 text-indigo-600" /> : null;
                  })()}
                </div>
              )}
              {activeTabLabel}
            </h1>
          </div>
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-slate-100 shadow-sm">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            <span className="text-sm font-medium text-slate-700">GPTree</span>
          </div>
        </header>

        <div className="max-w-7xl mx-auto h-full">
          {activeTab === "essay" && <EssayAnalyzer />}
          {activeTab === "bias" && <BiasDetector />}
          {activeTab === "trove" && <EvidenceTrove />}
          {activeTab === "debate" && <DebateCoach />}
          {activeTab === "video" && <VideoAnalyzer />}
          {activeTab === "map" && <GlobalMap />}
          {activeTab === "bank" && <EvidenceBank />}
          {activeTab === "history" && <History />}
        </div>
      </main>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-0 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
}
