import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { buildAgreementStatementHtml, type StatementPdfInput } from './pdfStatementHtml'

export { buildAgreementStatementHtml, type StatementPdfInput }

/** Exact A4 dimensions in PDF points (210mm x 297mm @ 72 DPI) */
const A4_WIDTH_PT = 595
const A4_HEIGHT_PT = 842

export async function generateAndShareAgreementStatementPdf(
  input: StatementPdfInput
): Promise<{ ok: boolean; uri?: string; message: string }> {
  try {
    const html = buildAgreementStatementHtml(input)
    const { uri } = await Print.printToFileAsync({
      html,
      width: A4_WIDTH_PT,
      height: A4_HEIGHT_PT,
    })

    const canShare = await Sharing.isAvailableAsync()
    if (canShare) {
      try {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Statement ${input.agreement.agreementReference}`,
          UTI: 'com.adobe.pdf',
        })
        return {
          ok: true,
          uri,
          message: 'A4 PDF statement generated.',
        }
      } catch (shareErr) {
        // In Expo Go, FilePermissionService scopes reads to ExperienceData while expo-print
        // writes to host cacheDir/Print/*.pdf; fall back to native Print / Save-as-PDF dialog.
        console.warn('[PdfStatement] Share sheet unavailable for URI, falling back to native print/PDF:', shareErr)
      }
    }

    await Print.printAsync({ html })
    return {
      ok: true,
      uri,
      message: 'A4 PDF statement opened for printing/saving.',
    }
  } catch (error: any) {
    console.warn('[PdfStatement] Failed to generate/share PDF:', error)
    return {
      ok: false,
      message: error?.message || 'Could not generate A4 PDF statement on this device.',
    }
  }
}
