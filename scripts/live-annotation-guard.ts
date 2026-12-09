// Diagnostic safety state only; never used by the extension or persisted as product data.
export class LiveAnnotationGuard {
  private failedReports = new Set<string>();
  begin(chirpId: string) { this.failedReports.add(chirpId); }
  complete(chirpId: string) { this.failedReports.delete(chirpId); }
  assertSend(chirpId: string) {
    if (this.failedReports.has(chirpId))
      throw Error('Annotation verification failed for this report. Successfully repeat it or capture a new report before sending.');
  }
}
