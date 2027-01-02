import React, { useState } from 'react';
import {
  Briefcase,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Loader2,
  GraduationCap,
  TrendingUp,
  RotateCcw,
} from 'lucide-react';

interface CareerRecommendation {
  title: string;
  matchScore: number;
  description: string;
  tasks: string[];
  salary: string;
  roadmap: string[];
  glowingColor?: string;
}

interface CareerMatchResponse {
  verdictSummary: string;
  careers: CareerRecommendation[];
}

const SUBJECT_OPTIONS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'English & Writing',
  'History & Civics',
  'Economics',
  'Art & Design',
  'Geography',
  'Psychology',
  'Astronomy',
];

const LEARNING_STYLES = [
  'Hands-on building & experiments',
  'Solving puzzles, logic & code',
  'Helping people & communication',
  'Visual design & creative storytelling',
  'Analyzing data & discovering patterns',
];

export default function FutureCareerMatch() {
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['Mathematics', 'Computer Science']);
  const [learningStyle, setLearningStyle] = useState<string>(LEARNING_STYLES[1]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CareerMatchResponse | null>(null);

  const toggleSubject = (subject: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  const handleAnalyze = async () => {
    if (selectedSubjects.length === 0) {
      setError('Please pick at least one favorite subject to get career matches.');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/career-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjects: selectedSubjects,
          style: learningStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data?.careers) || data.careers.length === 0) {
        throw new Error(data?.error || 'Could not generate career matches right now. Please try again.');
      }
      setResult(data);
    } catch (err: any) {
      setError(err?.message || 'Unable to connect to the career matching service.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div id="neonova-career-match-lab" className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6 pb-20">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-100">
            <GraduationCap size={12} />
            <span>Stream &amp; Career Guidance</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Future Career Matcher
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Select the subjects you enjoy and how you love to learn. Get personalized career paths, daily responsibilities, and a clear study roadmap.
          </p>
        </div>
        {result && (
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setError(null);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer shrink-0"
          >
            <RotateCcw size={14} />
            <span>Start Over</span>
          </button>
        )}
      </div>

      {/* Selector Card */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-5 shadow-xs h-fit">
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Pick Favorite Subjects ({selectedSubjects.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_OPTIONS.map((subject) => {
                const active = selectedSubjects.includes(subject);
                return (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => toggleSubject(subject)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-300'
                    }`}
                  >
                    {subject}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              2. How Do You Like to Work?
            </h2>
            <div className="space-y-2">
              {LEARNING_STYLES.map((style) => {
                const active = learningStyle === style;
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setLearningStyle(style)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium border flex items-center justify-between transition-all cursor-pointer ${
                      active
                        ? 'bg-cyan-50 border-cyan-400 text-cyan-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{style}</span>
                    {active && <CheckCircle2 size={15} className="text-cyan-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
              <AlertCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={isLoading}
            onClick={handleAnalyze}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
          >
            {isLoading ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Matching Careers...</span>
              </>
            ) : (
              <>
                <Sparkles size={15} />
                <span>Find My Best Careers</span>
                <ArrowRight size={14} />
              </>
            )}
          </button>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-3 space-y-4">
          {!result && !isLoading && (
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-8 sm:p-12 text-center space-y-3 flex flex-col items-center justify-center min-h-[320px]">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
                <Briefcase size={24} />
              </div>
              <h3 className="text-sm font-bold text-slate-800">
                Discover Your Future Career Path
              </h3>
              <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                Choose your favorite school subjects on the left and click <strong>Find My Best Careers</strong> to see 3 personalized career matches with study roadmaps.
              </p>
            </div>
          )}

          {isLoading && (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3 min-h-[320px] flex flex-col items-center justify-center">
              <Loader2 size={28} className="animate-spin text-indigo-600" />
              <p className="text-xs font-semibold text-slate-700">
                Analyzing your subjects and learning style...
              </p>
            </div>
          )}

          {result && !isLoading && (
            <div className="space-y-4">
              {result.verdictSummary && (
                <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-950 leading-relaxed">
                  <div className="font-bold text-indigo-700 mb-1 flex items-center gap-1.5">
                    <TrendingUp size={14} />
                    <span>Your Strengths Summary</span>
                  </div>
                  <p>{result.verdictSummary}</p>
                </div>
              )}

              {result.careers.map((career, idx) => (
                <div
                  key={`${career.title}_${idx}`}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Match #{idx + 1}
                      </span>
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                        {career.title}
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold shrink-0">
                      {career.matchScore}% Match
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{career.description}</p>

                  {career.salary && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700">
                      <Briefcase size={12} className="text-blue-600" />
                      <span>Typical Range: {career.salary}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    {Array.isArray(career.tasks) && career.tasks.length > 0 && (
                      <div>
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          What You&apos;d Do
                        </h4>
                        <ul className="space-y-1 text-xs text-slate-700">
                          {career.tasks.map((task, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <CheckCircle2 size={13} className="text-cyan-600 shrink-0 mt-0.5" />
                              <span>{task}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {Array.isArray(career.roadmap) && career.roadmap.length > 0 && (
                      <div>
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Study Roadmap
                        </h4>
                        <ol className="space-y-1 text-xs text-slate-700">
                          {career.roadmap.map((step, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                {i + 1}
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
