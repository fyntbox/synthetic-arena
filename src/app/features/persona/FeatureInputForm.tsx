'use client';

import { useRef, useState } from 'react';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Upload, Check, Play, ArrowRight, FileText } from 'lucide-react';

interface FeatureInputFormProps {
  onSubmit: (data: {
    idea: string;
    targetAudience?: string;
    platform?: string;
    pricing?: string;
  }) => void;
  isLoading: boolean;
}

export function FeatureInputForm({ onSubmit, isLoading }: FeatureInputFormProps) {
  const [idea, setIdea] = useState('');
  const [seedContent, setSeedContent] = useState('');
  const [isUploadingSeed, setIsUploadingSeed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!idea.trim()) return;

    onSubmit({
      idea: idea.trim(),
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingSeed(true);
    try {
      const text = await file.text();
      setSeedContent(text);
      
      // Upload to Reality Seeds API automatically
      await fetch('/api/seeds/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: file.name,
          content: text,
        }),
      });
      
      // Extract Seeds
      await fetch('/api/seeds/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: file.name,
          content: text,
          domain: 'general',
        }),
      });

    } catch (error) {
      console.error('File read/upload error:', error);
    } finally {
      setIsUploadingSeed(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center p-4 md:p-8 font-sans">
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12">
        
        {/* Left Panel: SYSTEM STATUS */}
        <div className="bg-[#111] border border-white/5 rounded-2xl p-8 flex flex-col">
          <div className="mb-8">
            <h3 className="text-xs font-mono text-white/40 tracking-widest uppercase mb-4">System Status</h3>
            <h1 className="text-3xl font-semibold mb-3">Engine Standing By</h1>
            <p className="text-white/50 text-sm leading-relaxed">
              Upload narrative seeds, analytical reports, policy drafts, or story fragments. The graph, simulation, report, and interaction chain will be opened from one console.
            </p>
          </div>

          <div className="flex-1">
            <h3 className="text-xs font-mono text-white/40 tracking-widest uppercase mb-6">Sequence</h3>
            
            <div className="space-y-6">
              {[
                { num: '01', title: 'Ontology Generation', desc: 'Turn raw reports, notes, or fiction into structured entities, motives, and factual anchors.' },
                { num: '02', title: 'Graph Construction', desc: 'Assemble a living relationship graph that exposes the actors, tensions, and memory structure behind the scenario.' },
                { num: '03', title: 'Parallel Simulation', desc: 'Let platform-native agents interact across Twitter and Reddit style channels over multiple rounds.' },
                { num: '04', title: 'Report Generation', desc: 'Condense the trajectory into a readable prediction report with key turning points, risks, and confidence signals.' },
                { num: '05', title: 'Deep Interaction', desc: 'Interrogate the generated world through ReportAgent or by interviewing individual characters directly.' },
              ].map((step, idx) => (
                <div key={idx} className="flex gap-4">
                  <div className="w-8 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                    <span className="text-xs text-white/50 font-mono">{step.num}</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold mb-1 text-white/90">{step.title}</h4>
                    <p className="text-xs text-white/40 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Panel: ENGINE CONSOLE */}
        <div className="bg-[#111] border border-white/5 rounded-2xl p-8 flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xs font-mono text-white/40 tracking-widest uppercase mb-2">Engine Console</h3>
              <h2 className="text-2xl font-semibold">Seed the simulation</h2>
            </div>
            <div className="px-3 py-1 rounded-full border border-white/10 bg-white/5 text-[10px] font-mono tracking-wider text-white/40">
              PDF / MD / TXT
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col flex-1 space-y-8">
            
            {/* Section 01: Reality Seeds */}
            <div className="space-y-3">
              <h4 className="text-[10px] font-mono text-white/40 tracking-widest uppercase">01 / Reality Seeds</h4>
              
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-40 rounded-xl border border-dashed border-white/10 bg-white/[0.02] hover:bg-white/[0.04] transition-colors flex flex-col items-center justify-center cursor-pointer p-6 text-center group"
              >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  className="hidden" 
                  accept=".txt,.md,.json"
                  onChange={handleFileUpload}
                />
                {isUploadingSeed ? (
                  <div className="flex flex-col items-center">
                    <LoadingSpinner size="sm" />
                    <p className="text-sm font-medium mt-3 text-white/80">Processing Seed...</p>
                  </div>
                ) : seedContent ? (
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-xl bg-green-500/20 text-green-400 flex items-center justify-center mb-3">
                      <Check className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-medium text-white/80">Seed Uploaded & Processed</p>
                    <p className="text-xs text-white/40 mt-1">{seedContent.length} characters</p>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-white/90 mb-2">Drag files here or click to browse</p>
                    <p className="text-xs text-white/40 max-w-sm mx-auto leading-relaxed">
                      Upload the source material that should drive ontology extraction, graph construction, and the downstream simulation.
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Section 02: Simulation Prompt */}
            <div className="space-y-3 flex-1 flex flex-col">
              <h4 className="text-[10px] font-mono text-white/40 tracking-widest uppercase">02 / Simulation Prompt</h4>
              <textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Forecast how the uploaded material evolves once agents begin reacting across public platforms, memory layers, and narrative pressure surfaces."
                className="w-full flex-1 rounded-xl border border-white/5 bg-white/[0.02] p-4 text-sm text-white/90 placeholder-white/30 focus:border-white/20 focus:outline-none resize-none transition-colors"
                disabled={isLoading}
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!idea.trim() || isLoading}
              className="w-full py-4 rounded-xl bg-white text-black font-medium text-sm hover:bg-white/90 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3 mt-auto"
            >
              {isLoading ? (
                <>
                  <LoadingSpinner size="sm" />
                  <span className="font-semibold">Creating agents...</span>
                </>
              ) : (
                <>
                  <span>Start Engine</span>
                  <Play className="w-4 h-4 fill-black" />
                </>
              )}
            </button>
            
          </form>
        </div>
        
      </div>
    </div>
  );
}
