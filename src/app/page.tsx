/**
 * Home Page - Entry point for the Multi-Agent UX Simulator
 * 
 * Displays the Feature Input Form when no simulation is active,
 * and switches to the SimulationView once personas are generated.
 * Also shows a loading overlay during persona generation.
 */

'use client';

import { useSimulation } from './hooks/useSimulation';
import { FeatureInputForm } from './features/persona/FeatureInputForm';
import { SimulationView } from './features/simulation/SimulationView';
import { SimulationHistory } from './features/simulation/SimulationHistory';
import { ErrorBanner } from './components/ui/ErrorBanner';
import { Header } from './components/ui/Header';

export default function Home() {
  const {
    currentSimulation,
    pastSimulations,
    isLoading,
    isInitializing,
    error,
    createSimulation,
    loadSimulation,
    deleteSimulation,
    resetSimulation,
    targetAgentCount,
  } = useSimulation();

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-mesh flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 rounded-full border-2 border-(--color-primary) border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-[var(--color-text-muted)] animate-pulse">Initializing Interface...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Show the simulation workspace once personas are generated */}
      {currentSimulation ? (
        <SimulationView />
      ) : (
        <main className="min-h-screen bg-mesh pt-16 pb-20">
          <Header />
          {/* Error banner */}
          {error && (
            <div className="fixed top-0 left-0 right-0 z-40">
              <ErrorBanner message={error} />
            </div>
          )}

          {/* Feature input form — the main landing experience */}
          <div className="relative z-10">
            <FeatureInputForm
              onSubmit={createSimulation}
              isLoading={isLoading}
            />
          </div>

          {/* Sub-divider for history */}
          {pastSimulations.length > 0 && (
            <div className="w-full max-w-7xl mx-auto px-4 mt-8">
              <div className="h-px w-full bg-gradient-to-r from-transparent via-black/5 dark:via-white/5 to-transparent" />
            </div>
          )}

          {/* History section — appears below the console */}
          <SimulationHistory 
            simulations={pastSimulations}
            onSelect={loadSimulation}
            onDelete={deleteSimulation}
          />
        </main>
      )}

    </>
  );
}
