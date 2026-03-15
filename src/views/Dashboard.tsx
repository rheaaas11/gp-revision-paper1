import React from 'react';
import { BookOpen, Search, MessageSquare, TrendingUp, Award, Zap } from 'lucide-react';

const QuickStartCard = ({ title, description, icon: Icon, color }: any) => (
  <div className="border border-[var(--color-border)] p-6 flex flex-col justify-between hover:border-[var(--color-primary)] transition-all">
    <div>
      <div className={`w-12 h-12 mb-4 flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6 text-[var(--color-bg)]" />
      </div>
      <h3 className="font-display text-xl font-bold text-[var(--color-primary)] mb-2">{title}</h3>
      <p className="text-sm text-[var(--color-primary)]/70 mb-6">{description}</p>
    </div>
    <button className="w-full py-2 border border-[var(--color-primary)] text-[var(--color-primary)] font-bold text-sm hover:bg-[var(--color-primary)] hover:text-[var(--color-bg)] transition-colors">
      Get Started
    </button>
  </div>
);

export const Dashboard = () => {
  return (
    <div className="space-y-12 animate-in fade-in duration-700">
      {/* Greeting */}
      <header>
        <h1 className="font-display text-5xl md:text-7xl font-bold text-[var(--color-primary)] leading-tight">
          Good evening, John.<br />
          <span className="text-[var(--color-accent)]">Ready to ace your GP?</span>
        </h1>
      </header>

      {/* Asymmetric Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quick Start - Large */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-8">
          <QuickStartCard 
            title="Essay Analyzer" 
            description="Get instant feedback on your essay structure and argumentation."
            icon={BookOpen}
            color="bg-[#1b4332]"
          />
          <QuickStartCard 
            title="Evidence Trove" 
            description="Browse curated evidence for common GP topics."
            icon={Search}
            color="bg-[#bc6c25]"
          />
          <QuickStartCard 
            title="Debate Coach" 
            description="Practice your counter-arguments in a simulated debate."
            icon={MessageSquare}
            color="bg-[#0a192f]"
          />
        </div>

        {/* Insight Widget */}
        <aside className="border-l-4 border-[var(--color-accent)] bg-[#fefae0]/50 p-8">
          <h2 className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary)]/50 mb-6">Daily GP Insight</h2>
          <blockquote className="font-display text-2xl italic text-[var(--color-primary)] mb-6">
            "The limits of my language mean the limits of my world."
          </blockquote>
          <p className="text-sm font-bold text-[var(--color-primary)]">— Ludwig Wittgenstein</p>
        </aside>
      </div>

      {/* Progress & Trending */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-12 border-t border-[var(--color-border)] pt-12">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-[var(--color-primary)] mb-6 flex items-center gap-2">
            <Award className="w-4 h-4" /> Your Progress
          </h2>
          <div className="flex flex-wrap gap-4">
            {['12 Essays Analyzed', '45 Evidence Saved', '8 Debates Practiced'].map(stat => (
              <span key={stat} className="px-4 py-2 border border-[var(--color-primary)] text-sm font-bold text-[var(--color-primary)]">
                {stat}
              </span>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-[var(--color-primary)] mb-6 flex items-center gap-2">
            <TrendingUp className="w-4 h-4" /> Trending Topics
          </h2>
          <div className="flex flex-wrap gap-3">
            {['AI Governance', 'Climate Finance', 'Digital Sovereignty', 'Urban Planning'].map(topic => (
              <span key={topic} className="px-3 py-1 bg-[var(--color-primary)] text-[var(--color-bg)] text-xs font-bold uppercase tracking-wider">
                {topic}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
