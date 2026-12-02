import { connectDB, disconnectDB } from '../config/db';
import { Doctor } from '../modules/doctor/doctor.model';
import { Patient } from '../modules/patient/patient.model';

interface ExplainStage {
  stage?: string;
  indexName?: string;
  inputStage?: ExplainStage;
  inputStages?: ExplainStage[];
}

interface ExplainOutput {
  queryPlanner?: {
    winningPlan?: ExplainStage;
  };
  executionStats?: {
    nReturned?: number;
    executionTimeMillis?: number;
    totalKeysExamined?: number;
    totalDocsExamined?: number;
  };
}

interface IndexCheckSummary {
  query: string;
  stage: string;
  indexName: string;
  nReturned: number;
  keysExamined: number;
  docsExamined: number;
  timeMs: number;
}

function collectStages(stage?: ExplainStage, acc: ExplainStage[] = []): ExplainStage[] {
  if (!stage) return acc;
  acc.push(stage);
  if (stage.inputStage) collectStages(stage.inputStage, acc);
  if (stage.inputStages) {
    for (const child of stage.inputStages) {
      collectStages(child, acc);
    }
  }
  return acc;
}

function summarizeExplain(queryLabel: string, raw: unknown): IndexCheckSummary {
  const explain = raw as ExplainOutput;
  const stages = collectStages(explain.queryPlanner?.winningPlan);
  const indexStage = stages.find((s) => s.stage === 'IXSCAN' || s.stage === 'TEXT_MATCH');
  const collScan = stages.find((s) => s.stage === 'COLLSCAN');
  const stats = explain.executionStats;

  return {
    query: queryLabel,
    stage: collScan ? 'COLLSCAN' : (indexStage?.stage ?? stages[0]?.stage ?? 'UNKNOWN'),
    indexName: indexStage?.indexName ?? (collScan ? 'NONE' : 'N/A'),
    nReturned: stats?.nReturned ?? 0,
    keysExamined: stats?.totalKeysExamined ?? 0,
    docsExamined: stats?.totalDocsExamined ?? 0,
    timeMs: stats?.executionTimeMillis ?? 0,
  };
}

async function runVerification(): Promise<void> {
  try {
    await connectDB();

    const sampleDoctor = await Doctor.findOne().select('_id name specialization hospital').lean();
    if (!sampleDoctor) {
      console.error('[indexes] No doctors found in database. Run `npm run seed` first.');
      process.exitCode = 1;
      return;
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const searchToken = sampleDoctor.name.split(' ')[1] ?? 'Cardiology';

    const checks: { label: string; run: () => Promise<unknown> }[] = [
      {
        label: 'Doctors: default list (createdAt desc)',
        run: () => Doctor.find({}).sort({ createdAt: -1 }).limit(10).explain('executionStats'),
      },
      {
        label: 'Doctors: filter specialization + sort createdAt',
        run: () =>
          Doctor.find({ specialization: sampleDoctor.specialization })
            .sort({ createdAt: -1 })
            .limit(10)
            .explain('executionStats'),
      },
      {
        label: 'Doctors: filter hospital + sort createdAt',
        run: () =>
          Doctor.find({ hospital: sampleDoctor.hospital })
            .sort({ createdAt: -1 })
            .limit(10)
            .explain('executionStats'),
      },
      {
        label: 'Doctors: top by patientCount desc',
        run: () =>
          Doctor.find({})
            .sort({ patientCount: -1, createdAt: -1 })
            .limit(10)
            .explain('executionStats'),
      },
      {
        label: 'Doctors: text index search',
        run: () => Doctor.find({ $text: { $search: searchToken } }).explain('executionStats'),
      },
      {
        label: 'Patients: by doctor + sort createdAt desc',
        run: () =>
          Patient.find({ doctor: sampleDoctor._id })
            .sort({ createdAt: -1 })
            .limit(10)
            .explain('executionStats'),
      },
      {
        label: 'Patients: filter condition + sort createdAt desc',
        run: () =>
          Patient.find({ condition: 'cardiac' })
            .sort({ createdAt: -1 })
            .limit(10)
            .explain('executionStats'),
      },
      {
        label: 'Patients: filter doctor + condition',
        run: () =>
          Patient.find({ doctor: sampleDoctor._id, condition: 'cardiac' }).explain(
            'executionStats'
          ),
      },
      {
        label: 'Patients: date range (last 30d) + sort createdAt',
        run: () =>
          Patient.find({ createdAt: { $gte: thirtyDaysAgo } })
            .sort({ createdAt: -1 })
            .limit(10)
            .explain('executionStats'),
      },
      {
        label: 'Patients: text index search',
        run: () => Patient.find({ $text: { $search: '+880' } }).explain('executionStats'),
      },
    ];

    const results: IndexCheckSummary[] = [];
    for (const check of checks) {
      const raw = await check.run();
      results.push(summarizeExplain(check.label, raw));
    }

    console.table(results);

    const collScans = results.filter((r) => r.stage === 'COLLSCAN');
    if (collScans.length > 0) {
      console.error(`[indexes] Detected ${collScans.length} COLLSCAN query plan(s).`);
      process.exitCode = 1;
    } else {
      console.info(`[indexes] All ${results.length} query plans use indexes (0 COLLSCANs).`);
    }
  } catch (error) {
    console.error('[indexes] Verification failed:', error);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

void runVerification();
