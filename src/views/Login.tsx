import { useState } from "react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { auth, googleProvider, signInWithPopup, signInAnonymously, db, doc, setDoc, serverTimestamp } from "@/src/firebase";
import { Leaf, LogIn, Loader2, UserCircle } from "lucide-react";

export function Login() {
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      // Save user profile to Firestore
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        createdAt: serverTimestamp()
      }, { merge: true });

    } catch (error) {
      console.error("Login error:", error);
      alert("Failed to login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setGuestLoading(true);
    try {
      await signInAnonymously(auth);
    } catch (error) {
      console.error("Guest login error:", error);
      alert("Failed to sign in as guest. Please try again.");
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md rounded-3xl border-slate-100 shadow-xl overflow-hidden">
        <div className="bg-indigo-600 p-8 text-center text-white">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-2xl mb-4">
            <Leaf className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-display font-bold">Welcome to GPTree</h1>
          <p className="text-indigo-100 mt-2">Your AI-powered GP research companion</p>
        </div>
        <CardContent className="p-8 text-center">
          <p className="text-slate-600 mb-8">
            Sign in to save your evidence, track your research history, and access personalized debate coaching.
          </p>
          
          <div className="space-y-3">
            <Button 
              onClick={handleLogin} 
              disabled={loading || guestLoading}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white rounded-2xl py-6 text-lg font-medium flex items-center justify-center gap-3 transition-all"
            >
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <LogIn className="w-6 h-6" />
              )}
              {loading ? "Signing in..." : "Sign in with Google"}
            </Button>

            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-slate-100"></div>
              <span className="flex-shrink-0 mx-4 text-slate-400 text-xs uppercase tracking-widest">OR</span>
              <div className="flex-grow border-t border-slate-100"></div>
            </div>

            <Button 
              onClick={handleGuestLogin} 
              disabled={loading || guestLoading}
              variant="outline"
              className="w-full border-slate-200 hover:bg-slate-50 text-slate-700 rounded-2xl py-6 text-lg font-medium flex items-center justify-center gap-3 transition-all"
            >
              {guestLoading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <UserCircle className="w-6 h-6" />
              )}
              {guestLoading ? "Entering..." : "Continue as Guest"}
            </Button>
          </div>

          <p className="text-xs text-slate-400 mt-6">
            Guest mode does not save research history or evidence bank data.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
