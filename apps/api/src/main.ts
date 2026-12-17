import { systemClock } from './adapters/out/system-clock';
import { buildApp } from './app';
import { loadConfig } from './config';

/** Cloud Run kills the process 10 s after asking it to stop. */
const SHUTDOWN_TIMEOUT_MS = 8_000;

const config = loadConfig(process.env);
const app = await buildApp(config, systemClock);

let stopping = false;
const shutDown = async (signal: NodeJS.Signals) => {
  if (stopping) return;
  stopping = true;
  app.log.info(`${signal} received, shutting down`);
  setTimeout(() => {
    app.log.error('Shutdown took too long');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS).unref();
  try {
    await app.close();
  } catch (error) {
    app.log.error(error, 'Shutdown failed');
    process.exitCode = 1;
  }
};
process.on('SIGTERM', shutDown);
process.on('SIGINT', shutDown);

try {
  await app.listen({ host: config.HOST, port: config.PORT });
} catch (error) {
  app.log.fatal(error, 'Could not start');
  process.exit(1);
}
