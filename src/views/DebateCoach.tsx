import { useState, useRef, useEffect } from "react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Textarea } from "@/src/components/ui/textarea";
import { GoogleGenAI, Modality } from "@google/genai";
import Markdown from "react-markdown";
import { Loader2, Zap, Mic, Square, Volume2, MessageSquare, BrainCircuit, Users } from "lucide-react";
import { Banner } from "../components/Banner";
import { db, auth, collection, addDoc, serverTimestamp } from "@/src/firebase";
import { generateAIContent } from "../lib/ai";

export function DebateCoach() {
  const [mode, setMode] = useState<'text' | 'voice'>('text');
  const [thesis, setThesis] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodesRef = useRef<AudioBufferSourceNode[]>([]);
  const nextPlayTimeRef = useRef<number>(0);

  const handleChallenge = async () => {
    if (!thesis.trim()) return;
    setLoading(true);
    try {
      const prompt = `Act as a devil's advocate and debate coach. Challenge the following thesis statement: "${thesis}".
        Provide a structured response covering:
        1. Counterarguments
        2. Opposing perspectives
        3. Weaknesses in reasoning
        4. Suggestions to strengthen the argument.`;
      
      const resultText = await generateAIContent({
        prompt,
        systemInstruction: "You are a professional debate coach. Provide structured, challenging feedback."
      });

      setFeedback(resultText);
      
      // Save to history
      if (auth.currentUser && !auth.currentUser.isAnonymous) {
        await addDoc(collection(db, "history"), {
          userId: auth.currentUser.uid,
          tool: "Debate Coach",
          query: thesis,
          result: resultText.substring(0, 200) + "...",
          timestamp: serverTimestamp()
        });
      }

    } catch (error: any) {
      console.error(error);
      setFeedback(`### ⚠️ Error\n${error.message || "Error generating feedback. Please try again."}`);
    } finally {
      setLoading(false);
    }
  };

  const startVoicePractice = async () => {
    try {
      setIsRecording(true);
      const geminiKey = process.env.GEMINI_API_KEY;
      
      if (!geminiKey) {
        alert("Gemini API Key is missing. Vocal Practice requires a Gemini API Key.");
        stopVoicePractice();
        return;
      }

      const ai = new GoogleGenAI({ apiKey: geminiKey });

      playbackContextRef.current = new AudioContext({ sampleRate: 24000 });
      nextPlayTimeRef.current = playbackContextRef.current.currentTime;

      const sessionPromise = ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-09-2025",
        callbacks: {
          onopen: async () => {
            try {
              const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              streamRef.current = stream;
              audioContextRef.current = new AudioContext({ sampleRate: 16000 });
              const source = audioContextRef.current.createMediaStreamSource(stream);
              const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);

              processor.onaudioprocess = (e) => {
                const channelData = e.inputBuffer.getChannelData(0);
                const pcm16 = new Int16Array(channelData.length);
                for (let i = 0; i < channelData.length; i++) {
                  pcm16[i] = Math.max(-32768, Math.min(32767, channelData[i] * 32768));
                }
                const uint8Array = new Uint8Array(pcm16.buffer);
                let binaryString = '';
                for (let i = 0; i < uint8Array.length; i++) {
                  binaryString += String.fromCharCode(uint8Array[i]);
                }
                const base64Data = btoa(binaryString);
                sessionPromise.then((session: any) => {
                  session.sendRealtimeInput({
                    media: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
                  });
                });
              };

              source.connect(processor);
              processor.connect(audioContextRef.current.destination);
              processorRef.current = processor;
            } catch (err) {
              console.error("Microphone access denied or failed", err);
              stopVoicePractice();
            }
          },
          onmessage: (message: any) => {
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && playbackContextRef.current) {
              const binaryString = atob(base64Audio);
              const bytes = new Uint8Array(binaryString.length);
              for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
              }
              const pcm16 = new Int16Array(bytes.buffer);
              const audioBuffer = playbackContextRef.current.createBuffer(1, pcm16.length, 24000);
              const channelData = audioBuffer.getChannelData(0);
              for (let i = 0; i < pcm16.length; i++) {
                channelData[i] = pcm16[i] / 32768;
              }
              const source = playbackContextRef.current.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(playbackContextRef.current.destination);

              const currentTime = playbackContextRef.current.currentTime;
              if (nextPlayTimeRef.current < currentTime) {
                nextPlayTimeRef.current = currentTime;
              }
              source.start(nextPlayTimeRef.current);
              nextPlayTimeRef.current += audioBuffer.duration;
              sourceNodesRef.current.push(source);
            }

            if (message.serverContent?.interrupted) {
              sourceNodesRef.current.forEach(source => {
                try { source.stop(); } catch (e) {}
              });
              sourceNodesRef.current = [];
              if (playbackContextRef.current) {
                nextPlayTimeRef.current = playbackContextRef.current.currentTime;
              }
            }
          },
          onclose: () => {
            stopVoicePractice();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: "You are a strict but helpful debate coach. The user will practice their arguments with you verbally. Argue back to test their reasoning. Also, evaluate their confidence and the strength of their points based on their vocal delivery and content. Keep your responses concise and conversational.",
        },
      });

      sessionRef.current = await sessionPromise;

    } catch (error) {
      console.error("Error starting voice practice:", error);
      if (error instanceof Error && error.message.includes("429")) {
        alert("You have exceeded the Gemini API rate limit. Please wait a moment and try again.");
      } else {
        alert("Error starting voice practice. Please try again.");
      }
      stopVoicePractice();
    }
  };

  const stopVoicePractice = () => {
    setIsRecording(false);
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (playbackContextRef.current) {
      playbackContextRef.current.close();
      playbackContextRef.current = null;
    }
    sourceNodesRef.current = [];
    if (sessionRef.current) {
      try { sessionRef.current.close(); } catch (e) {}
      sessionRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopVoicePractice();
    };
  }, []);

  return (
    <div className="space-y-6">
      <Banner 
        title="Debate Coach"
        description="Master the art of persuasion with AI-powered devil's advocate debates."
        icon={<MessageSquare className="w-5 h-5 text-white" />}
        gradientClass="from-rose-600 to-orange-600"
      />

      <div className="flex justify-center">
        <div className="bg-white p-1 rounded-2xl border border-slate-100 shadow-sm inline-flex">
          <button
            onClick={() => { setMode('text'); stopVoicePractice(); }}
            className={`px-6 py-2 text-sm font-medium rounded-xl transition-all ${mode === 'text' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            Text Mode
          </button>
          <button
            onClick={() => setMode('voice')}
            className={`px-6 py-2 text-sm font-medium rounded-xl transition-all ${mode === 'voice' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            Vocal Practice
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="flex flex-col h-[350px] rounded-2xl border-slate-100 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">{mode === 'text' ? 'Your Thesis' : 'Vocal Practice'}</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-3">
            {mode === 'text' ? (
              <>
                <Textarea
                  placeholder="e.g., The benefits of artificial intelligence far outweigh its risks."
                  className="flex-1 resize-none bg-slate-50 rounded-xl border-slate-100 p-3 text-sm"
                  value={thesis}
                  onChange={(e) => setThesis(e.target.value)}
                />
                <Button onClick={handleChallenge} disabled={loading || !thesis.trim()} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2 text-sm">
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Zap className="mr-2 h-4 w-4" />}
                  Challenge Me
                </Button>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center space-y-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-500 ${isRecording ? 'bg-rose-100 shadow-[0_0_40px_rgba(225,29,72,0.3)]' : 'bg-white border border-slate-100'}`}>
                  <Mic className={`w-6 h-6 transition-colors duration-500 ${isRecording ? 'text-rose-600 animate-pulse' : 'text-slate-400'}`} />
                </div>
                <div className="text-center space-y-1">
                  {isRecording ? (
                    <Button onClick={stopVoicePractice} variant="destructive" size="sm" className="w-28 rounded-lg text-xs">
                      <Square className="mr-2 h-3 w-3" /> Stop
                    </Button>
                  ) : (
                    <Button onClick={startVoicePractice} className="bg-rose-600 hover:bg-rose-700 text-white w-28 rounded-lg text-xs" size="sm">
                      <Mic className="mr-2 h-3 w-3" /> Start
                    </Button>
                  )}
                  <p className="text-[10px] text-slate-500 max-w-[180px] mx-auto">
                    {isRecording ? "Listening..." : "Click to start."}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col h-[350px] overflow-hidden border-indigo-100 rounded-2xl shadow-sm">
          <CardHeader className="bg-indigo-50/50 pb-2">
            <CardTitle className="text-indigo-900 font-display text-lg">Devil's Advocate</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto pt-4">
            {mode === 'text' ? (
              feedback ? (
                <div className="prose prose-sm prose-slate max-w-none">
                  <Markdown>{feedback}</Markdown>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-sm text-center">
                  Your feedback will appear here once you submit a thesis.
                </div>
              )
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm text-center space-y-4">
                <Volume2 className={`w-12 h-12 ${isRecording ? 'text-indigo-400 animate-pulse' : 'text-slate-300'}`} />
                <p>
                  {isRecording 
                    ? "The AI is listening and will respond verbally. Make sure your volume is up!" 
                    : "Start a vocal practice session to hear the AI's feedback."}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
