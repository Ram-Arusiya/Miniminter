import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

async function main() {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });

  try {
    const { QUANTUM_MISSIONS, runAutonomousQuantumAgent } = await server.ssrLoadModule(
      '/src/quantum/agent.ts'
    );
    const { getTopologyById, HARDWARE_TOPOLOGIES } = await server.ssrLoadModule(
      '/src/quantum/topologies.ts'
    );

    const rows = [];
    for (const topoTemplate of HARDWARE_TOPOLOGIES) {
      for (const mission of QUANTUM_MISSIONS) {
        const topo = getTopologyById(topoTemplate.id);
        const run = runAutonomousQuantumAgent({
          prompt: mission.prompt,
          missionId: mission.id,
          topology: topo,
          noiseMultiplier: 1.0,
          enableZne: true,
        });

        const naiveCnots = run.routedSim.cnotEquivalentCount;
        const aiCnots = run.refinedSim.cnotEquivalentCount;
        const cnotReductionPct =
          naiveCnots > 0 ? Number((((naiveCnots - aiCnots) / naiveCnots) * 100).toFixed(1)) : 0;

        rows.push({
          topologyId: topo.id,
          topologyName: topo.shortName,
          missionId: mission.id,
          missionTitle: mission.title,
          logicalViolations: run.logicalSim.violations.length,
          naiveSwaps: run.routedSim.swapCount,
          naiveCnots,
          naiveDepth: run.routedSim.depth,
          naiveNoisyFidelityPct: Number((run.routedSim.noisyFidelity * 100).toFixed(2)),
          aiSwaps: run.refinedSim.swapCount,
          aiCnots,
          aiDepth: run.refinedSim.depth,
          aiIdealFidelityPct: Number((run.refinedSim.idealFidelity * 100).toFixed(2)),
          aiNoisyFidelityPct: Number((run.refinedSim.noisyFidelity * 100).toFixed(2)),
          aiZneFidelityPct: Number((run.refinedSim.zneMitigatedFidelity * 100).toFixed(2)),
          cnotReductionPct,
          hardwareValid: run.refinedSim.isHardwareValid,
        });
      }
    }

    const outDir = path.resolve(process.cwd(), 'benchmarks');
    fs.mkdirSync(outDir, { recursive: true });

    fs.writeFileSync(
      path.join(outDir, 'track08_results.json'),
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          totalScenarios: rows.length,
          allHardwareValid: rows.every((r) => r.hardwareValid),
          results: rows,
        },
        null,
        2
      )
    );

    const headers = Object.keys(rows[0]);
    const csvLines = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => JSON.stringify(r[h])).join(',')),
    ];
    fs.writeFileSync(path.join(outDir, 'track08_results.csv'), csvLines.join('\n'));

    console.log(`Generated ${rows.length} Track 08 benchmark rows in benchmarks/track08_results.{json,csv}`);
    const avgReduction =
      rows.reduce((s, r) => s + r.cnotReductionPct, 0) / Math.max(1, rows.length);
    console.log(`Average CNOT reduction across all 24 pairs: ${avgReduction.toFixed(1)}%`);
  } finally {
    await server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
