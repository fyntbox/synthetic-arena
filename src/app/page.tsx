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
import { GenerationModal } from './components/ui/GenerationModal';
import { ErrorBanner } from './components/ui/ErrorBanner';
import { Header } from './components/ui/Header';

export default function Home() {
  const {
    currentSimulation,
    pastSimulations,
    isLoading,
    error,
    createSimulation,
    loadSimulation,
    deleteSimulation,
    resetSimulation,
  } = useSimulation();

  // Show the simulation workspace once personas are generated
  if (currentSimulation) {
    return <SimulationView />;
  }

  // Show feature input form (landing state)
  return (
    <main className="min-h-screen bg-mesh pt-16 pb-20">
      <Header />
      {/* Error banner */}
      {error && (
        <div className="fixed top-0 left-0 right-0 z-40">
          <ErrorBanner message={error} />
        </div>
      )}

      {/* Feature input form — the main landing experience */}
      <FeatureInputForm
        onSubmit={createSimulation}
        isLoading={isLoading}
      />

      {/* History section — appears below the console */}
      <SimulationHistory 
        simulations={pastSimulations}
        onSelect={loadSimulation}
        onDelete={deleteSimulation}
      />

      {/* High-fidelity loading modal — forced to top-most stacking context */}
      <GenerationModal 
        isOpen={isLoading} 
        onCancel={resetSimulation}
      />
    </main>
  );
}
