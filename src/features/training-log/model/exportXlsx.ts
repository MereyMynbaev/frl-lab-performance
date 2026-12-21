import type { TrainingLogEntry } from '@/shared/api/contracts';

/**
 * Exports rows to an .xlsx workbook and starts the download.
 * ExcelJS (~940 kB) is loaded on demand with a dynamic import(): it becomes a separate
 * chunk that is downloaded only when the user actually clicks "Export XLSX".
 */
export async function exportLogXlsx(rows: readonly TrainingLogEntry[]) {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Training log');
  ws.columns = [
    { header: 'Record', key: 'id', width: 18 },
    { header: 'Experiment', key: 'experimentName', width: 36 },
    { header: 'Scenario', key: 'scenarioName', width: 26 },
    { header: 'Method', key: 'method', width: 16 },
    { header: 'Flow', key: 'flowPattern', width: 12 },
    { header: 'Seed', key: 'seed', width: 6 },
    { header: 'Episode', key: 'episode', width: 8 },
    { header: 'Reward', key: 'reward', width: 10 },
    { header: 'Mean queue, veh', key: 'meanQueue', width: 14 },
    { header: 'Waiting time, s', key: 'waitingTime', width: 14 },
    { header: 'Throughput, veh/h', key: 'throughput', width: 16 },
    { header: 'Epsilon', key: 'epsilon', width: 9 },
    { header: 'FedAvg round', key: 'aggregated', width: 12 },
    { header: 'Update traffic, MB', key: 'updateMb', width: 16 },
    { header: 'Duration, s', key: 'durationS', width: 11 },
  ];
  ws.addRows(rows as TrainingLogEntry[]);
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  const buffer = await wb.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `training-log-${rows.length}.xlsx` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
