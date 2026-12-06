export const isWorkbookTimeout = (error) =>
  error?.code === '57014' || /statement timeout/i.test(error?.message ?? '');

export async function saveStudentWorkbook(rows, saveBatch, progress, onProgress) {
  let batchSize = 20;
  while (progress.processed < rows.length) {
    const next = rows.slice(progress.processed, progress.processed + batchSize);
    let counts;
    try {
      counts = await saveBatch(next);
    } catch (error) {
      if (!isWorkbookTimeout(error) || next.length === 1) throw error;
      batchSize = Math.floor(next.length / 2);
      continue;
    }
    progress = {
      processed: progress.processed + next.length,
      dates: progress.dates + counts.dates,
      genders: progress.genders + counts.genders,
    };
    onProgress(progress);
  }
  return progress;
}
