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
import { FullPageLoader } from './components/ui/LoadingSpinner';
import { ErrorBanner } from './components/ui/ErrorBanner';

export default function Home() {
  const {
    currentSimulation,
    isLoading,
    error,
    createSimulation,
  } = useSimulation();

  // Show the simulation workspace once personas are generated
  if (currentSimulation) {
    return <SimulationView />;
  }

  // Show feature input form (landing state)
  return (
    <main className="min-h-screen bg-mesh">
      {/* Loading overlay during persona generation */}
      {isLoading && <FullPageLoader message="Generating AI personas..." />}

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
    </main>
  );
}
